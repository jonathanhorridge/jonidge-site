/* Lumenquay — UI and game loop */
(function () {
  "use strict";
  const LQ = window.LQ;
  const SAVE_KEY = "lumenquay.save.v1";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // ---------- i18n-ready strings ----------
  const STR = {
    tend: "Tend the lamp",
    lockedSector: "Unlit",
    link: "Link",
    linked: "Linked",
    buy: "Buy",
    max: "Max",
    owned: "owned",
    level: "Lv",
    maxed: "Maxed"
  };

  let S = load() || LQ.newState();
  let tab = "lights";
  let lastTick = performance.now();
  let saveTimer = 0;
  let listSig = "";
  let flareActive = false;
  let challenge = null;

  // ---------- persistence ----------
  function sanitize(o) {
    const base = LQ.newState();
    if (!o || typeof o !== "object") return base;
    const s = Object.assign(base, o);
    s.gens = base.gens.map((_, i) => Math.max(0, Math.floor(Number((o.gens || [])[i]) || 0)));
    s.links = base.links.map((_, i) => !!(o.links || [])[i]);
    for (const k of ["up", "chartUp", "starUp", "ach", "seen", "stats", "settings"]) {
      if (!o[k] || typeof o[k] !== "object") s[k] = base[k];
    }
    s.stats = Object.assign(LQ.newState().stats, s.stats);
    s.settings = Object.assign(LQ.newState().settings, s.settings);
    for (const k of ["oil", "cargo", "charts", "starlogs", "runOil", "totalOil", "totalCharts", "horizonCharts", "weatherT", "shipT", "boostT"]) {
      if (!isFinite(s[k]) || s[k] < 0) s[k] = 0;
    }
    return s;
  }
  function load() {
    try { const raw = localStorage.getItem(SAVE_KEY); return raw ? sanitize(JSON.parse(raw)) : null; } catch (e) { return null; }
  }
  function save() { try { S.lastSave = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
  function encode(s) { return "LQ1." + btoa(unescape(encodeURIComponent(JSON.stringify(s)))); }
  function decode(str) {
    str = String(str || "").trim();
    if (!str.startsWith("LQ1.")) throw new Error("bad");
    return sanitize(JSON.parse(decodeURIComponent(escape(atob(str.slice(4))))));
  }

  // ---------- helpers ----------
  const F = (n) => LQ.format(n, S.settings.notation);
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 2600);
  }
  let audio = null;
  function sfx(kind) {
    if (!S.settings.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      const o = audio.createOscillator(), g = audio.createGain();
      const now = audio.currentTime;
      const f = { tap: 520, buy: 660, ship: 330, ach: 880, flare: 990, prestige: 440 }[kind] || 500;
      o.type = kind === "ship" ? "sine" : "triangle";
      o.frequency.setValueAtTime(f, now);
      if (kind === "prestige" || kind === "ach") o.frequency.exponentialRampToValueAtTime(f * 1.5, now + 0.25);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.12, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (kind === "tap" ? 0.08 : 0.3));
      o.connect(g).connect(audio.destination);
      o.start(now); o.stop(now + 0.35);
    } catch (e) {}
  }
  function floater(text, x, y, cls) {
    if (S.settings.reducedMotion) return;
    const f = document.createElement("span");
    f.className = "floater" + (cls ? " " + cls : "");
    f.textContent = text; f.style.left = x + "px"; f.style.top = y + "px";
    $("#floaters").appendChild(f);
    setTimeout(() => f.remove(), 1000);
  }

  // ---------- coast canvas ----------
  const canvas = $("#sea"), ctx = canvas.getContext("2d");
  const ships = [];
  let beamAngle = -0.6;
  function resizeCanvas() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function drawScene(dt) {
    const r = canvas.getBoundingClientRect(), W = r.width, H = r.height;
    const w = LQ.milestoneDone(S, "weather") ? LQ.weatherAt(S.weatherT) : "clear";
    const sky = { clear: ["#0b1a33", "#16345c"], dusk: ["#2a1f45", "#6a3d5a"], fog: ["#3a4656", "#5d6a78"], storm: ["#0a1020", "#1a2436"] }[w];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // stars
    if (w === "clear" || w === "storm") {
      ctx.fillStyle = "rgba(255,255,255,.7)";
      for (let i = 0; i < 28; i++) { const x = (i * 97) % W, y = (i * 53) % (H * 0.45); ctx.fillRect(x, y, 1.5, 1.5); }
    }
    const horizon = H * 0.58;
    ctx.fillStyle = w === "fog" ? "#4a5866" : "#0a2742";
    ctx.fillRect(0, horizon, W, H - horizon);
    // waves
    ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 1;
    const t = S.settings.reducedMotion ? 0 : performance.now() / 1000;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      const y = horizon + 10 + k * 14;
      for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y + Math.sin(x / 18 + t * (1 + k * 0.3)) * 2);
      ctx.stroke();
    }
    // distant islands with lights, based on sectors opened
    const open = LQ.sectorsOpen(S);
    for (let i = 1; i < open; i++) {
      const x = W * (0.08 + i * 0.14) % (W * 0.95);
      const ix = i % 2 ? W * (0.55 + i * 0.06) : W * (0.05 + i * 0.05);
      const iy = horizon - 2;
      ctx.fillStyle = "#081a2c";
      ctx.beginPath(); ctx.ellipse(ix, iy + 2, 16 + i * 2, 6, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#e9e2d2"; ctx.fillRect(ix - 2, iy - 14, 4, 14);
      ctx.fillStyle = "#ffd978"; ctx.fillRect(ix - 3, iy - 17, 6, 3);
      if (w !== "fog") { ctx.fillStyle = "rgba(255,217,120,.18)"; ctx.beginPath(); ctx.arc(ix, iy - 15, 9, 0, Math.PI * 2); ctx.fill(); }
    }
    // ships
    for (const sh of ships) {
      sh.p += dt / sh.dur;
      const x = W * (1.05 - sh.p * 0.62);
      const y = horizon + 14 + sh.lane * 12 + Math.sin(t * 2 + sh.lane) * 1.5;
      ctx.fillStyle = "#1b1f2a";
      ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.lineTo(x + 9, y + 6); ctx.lineTo(x - 10, y + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#c9b28a"; ctx.fillRect(x - 4, y - 8, 8, 8);
      ctx.fillStyle = "#ffd978"; ctx.fillRect(x + 6, y - 3, 2, 2);
    }
    for (let i = ships.length - 1; i >= 0; i--) if (ships[i].p >= 1) ships.splice(i, 1);

    // main lighthouse
    const lx = W * 0.5, base = H - 6;
    // beam
    if (!S.settings.reducedMotion) beamAngle += dt * 0.6;
    const lampY = base - 118 * Math.min(1, H / 210) ;
    const ly = Math.max(26, H * 0.36);
    const reach = w === "fog" ? W * 0.28 : W * 0.7;
    for (const dir of [1, -1]) {
      const a = dir === 1 ? beamAngle : beamAngle + Math.PI;
      const ax = Math.cos(a) * dir, ay = Math.sin(a) * 0.35;
      const bg = ctx.createRadialGradient(lx, ly, 4, lx, ly, reach);
      bg.addColorStop(0, "rgba(255,226,150,.55)"); bg.addColorStop(1, "rgba(255,226,150,0)");
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(lx, ly);
      const cx = lx + Math.cos(a) * reach * dir, cy = ly + Math.sin(a) * reach * 0.3;
      ctx.lineTo(cx - Math.sin(a) * 26, cy + Math.cos(a) * 26);
      ctx.lineTo(cx + Math.sin(a) * 26, cy - Math.cos(a) * 26);
      ctx.closePath(); ctx.fill();
    }
    const sc = Math.min(1.25, H / 210);
    ctx.save(); ctx.translate(lx, base); ctx.scale(sc, sc);
    // cliff
    ctx.fillStyle = "#1a2230"; ctx.beginPath(); ctx.moveTo(-70, 0); ctx.quadraticCurveTo(-20, -22, 30, -14); ctx.quadraticCurveTo(60, -10, 80, 0); ctx.closePath(); ctx.fill();
    // tower
    ctx.fillStyle = "#f1ebdf"; ctx.beginPath(); ctx.moveTo(-15, -12); ctx.lineTo(-10, -92); ctx.lineTo(10, -92); ctx.lineTo(15, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#d9483b"; ctx.fillRect(-13.6, -40, 27.2, 10); ctx.fillRect(-12.2, -68, 24.4, 10);
    ctx.fillStyle = "#2b2f3a"; ctx.fillRect(-13, -104, 26, 12);
    ctx.fillStyle = "#ffe08a"; ctx.fillRect(-9, -102, 18, 8);
    ctx.fillStyle = "#2b2f3a"; ctx.beginPath(); ctx.moveTo(-15, -104); ctx.lineTo(0, -116); ctx.lineTo(15, -104); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#3a2a22"; ctx.fillRect(-4, -24, 8, 12);
    ctx.restore();
    // fog overlay
    if (w === "fog") { ctx.fillStyle = "rgba(210,218,226,.28)"; ctx.fillRect(0, 0, W, H); }
    if (w === "storm" && !S.settings.reducedMotion && Math.random() < 0.02) { ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(0, 0, W, H); }
    if (w === "storm") {
      ctx.strokeStyle = "rgba(180,200,230,.25)";
      for (let i = 0; i < 20; i++) { const x = (i * 71 + t * 200) % W, y = (i * 37 + t * 300) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 9); ctx.stroke(); }
    }
  }

  // ---------- map ----------
  const NODE_ICONS = ["🏠", "🏮", "⚓", "🪨", "🏝️", "🗼", "🌅"];
  const NODE_SHORT = ["Quay", "Cliff", "Harbor", "Rocks", "Isles", "Far", "Horizon"];
  function renderMap() {
    const open = LQ.sectorsOpen(S);
    const routes = LQ.milestoneDone(S, "routes");
    let html = "";
    LQ.SECTORS.forEach((sec, i) => {
      const isOpen = i < open;
      const linkedL = i > 0 && S.links[i - 1], linkedR = i < S.links.length && S.links[i];
      html += '<div class="node' + (isOpen ? " open" : "") + (linkedL || linkedR ? " linked" : "") + '" title="' + sec.name + (!isOpen ? " · " + F(sec.need) + " oil" : "") + '"><span class="ni">' + NODE_ICONS[i] + '</span><span class="nl">' + (isOpen ? NODE_SHORT[i] : STR.lockedSector) + "</span>" + (!isOpen ? "<small>" + F(sec.need) + "</small>" : "") + "</div>";
      if (i < LQ.SECTORS.length - 1) html += '<div class="conn' + (S.links[i] ? ' on' : '') + '" aria-hidden="true"></div>';
    });
    const map = $("#map");
    if (map.dataset.sig !== html) { map.innerHTML = html; map.dataset.sig = html; }
  }

  // ---------- lists ----------
  function buyCount(i) {
    const m = S.settings.buy;
    if (m === "max") return LQ.maxAffordable(S, i);
    return m;
  }
  function genCard(i) {
    const g = LQ.GENS[i];
    const mode = S.settings.buy;
    const n = mode === "max" ? Math.max(1, LQ.maxAffordable(S, i)) : mode;
    const cost = LQ.genCost(S, i, n);
    const afford = mode === "max" ? LQ.maxAffordable(S, i) > 0 : S.oil >= cost;
    const each = g.rate * S.gens[i];
    return '<div class="card"><span class="ci">' + g.icon + '</span><div class="ct"><b>' + g.name + " · " + S.gens[i] + '</b><small>' + g.desc + '</small><small class="meta">' + F(each) + " oil/s base</small></div>" +
      '<button type="button" class="buy" data-gen="' + i + '"' + (afford ? "" : " disabled") + ">" + STR.buy + " " + (mode === "max" ? STR.max : "×" + n) + "<small>" + F(cost) + " oil</small></button></div>";
  }
  function upCard(u) {
    const cur = u.cur === "cargo" ? S.cargo : S.oil;
    return '<div class="card"><span class="ci">' + ({ tap: "👆", global: "🔆", gen: "🛠️", ships: "📦", weather: "🌫️", routes: "🧭", offline: "🌙" }[u.kind] || "✦") + '</span><div class="ct"><b>' + u.name + "</b><small>" + u.desc + '</small></div>' +
      '<button type="button" class="buy ' + (u.cur === "cargo" ? "cargo" : "") + '" data-up="' + u.id + '"' + (cur >= u.cost ? "" : " disabled") + ">" + F(u.cost) + "<small>" + (u.cur === "cargo" ? "cargo" : "oil") + "</small></button></div>";
  }
  function levelCard(u, lvl, cost, cur, kind, attr) {
    const maxed = lvl >= u.max;
    return '<div class="card"><span class="ci">' + (kind === "chart" ? "🗺️" : "⭐") + '</span><div class="ct"><b>' + u.name + " · " + STR.level + " " + lvl + "/" + u.max + "</b><small>" + u.desc + '</small></div>' +
      '<button type="button" class="buy ' + kind + '" ' + attr + '="' + u.id + '"' + (maxed || cur < cost ? " disabled" : "") + ">" + (maxed ? STR.maxed : F(cost)) + "<small>" + (kind === "chart" ? "charts" : "starlogs") + "</small></button></div>";
  }

  function renderTab(force) {
    const body = $("#tabbody");
    let html = "";
    if (tab === "lights") {
      const vis = [];
      for (let i = 0; i < LQ.GENS.length; i++) if (LQ.genVisible(S, i)) vis.push(i);
      html += vis.map(genCard).join("");
      const next = vis.length;
      if (next < LQ.GENS.length) html += '<p class="note wide">More lights appear as the coast grows. Next: ' + LQ.GENS[next].name + ".</p>";
      if (S.settings.autobuy || S.pro) {
        html += '<div class="card wide"><span class="ci">🤖</span><div class="ct"><b>Auto-buy stations</b><small>Buys the most efficient affordable station every few seconds.</small></div><button type="button" class="btn" id="autoToggle">' + (S.autoOn ? "On" : "Off") + "</button></div>";
      }
    } else if (tab === "upgrades") {
      const ups = LQ.UPGRADES.filter(u => LQ.upgradeVisible(S, u));
      const order = ["tap", "global", "gen", "ships", "weather", "routes", "offline"];
      const names = { tap: "Lamp tending", global: "Brighter coast", gen: "Station improvements", ships: "Harbor & cargo", weather: "Weather", routes: "Signal routes", offline: "Night watch" };
      if (!ups.length) html += '<p class="note wide">No upgrades available yet. Keep the lamp burning.</p>';
      for (const k of order) {
        const list = ups.filter(u => u.kind === k).sort((a, b) => a.cost - b.cost);
        if (!list.length) continue;
        html += '<h3 class="section-title">' + names[k] + "</h3>" + list.map(upCard).join("");
      }
    } else if (tab === "harbor") {
      if (!LQ.milestoneDone(S, "ships")) html += '<p class="note wide">Ships have not found your light yet. Earn 150 oil in this watch to attract them.</p>';
      else {
        html += '<div class="card wide"><span class="ci">⛵</span><div class="ct"><b>Ship arrivals</b><small>A cargo ship arrives every ' + LQ.shipInterval(S).toFixed(1) + " s, delivering about " + F(LQ.shipCargo(S)) + " cargo.</small><small class=\"meta\">Ships guided: " + S.stats.ships + " · Fog deliveries pay extra.</small></div></div>";
      }
      if (LQ.milestoneDone(S, "routes")) {
        html += '<h3 class="section-title">Signal routes</h3><p class="note wide">Link neighboring lights on the coast map with cargo. Each link: +8% oil and +12% cargo. Linked routes: ' + LQ.routeCount(S) + "/" + S.links.length + ".</p>";
        S.links.forEach((on, i) => {
          const avail = LQ.sectorsOpen(S) >= i + 2;
          const c = LQ.linkCost(S, i);
          html += '<div class="card"><span class="ci">' + (on ? "🔗" : "🧭") + '</span><div class="ct"><b>' + LQ.SECTORS[i].name + " → " + LQ.SECTORS[i + 1].name + "</b><small>" + (on ? "Linked." : avail ? "Both lights are lit." : "Light the next stretch of coast first.") + '</small></div>' +
            (on ? "" : '<button type="button" class="buy cargo" data-link="' + i + '"' + (!avail || S.cargo < c ? " disabled" : "") + ">" + F(c) + "<small>cargo</small></button>") + "</div>";
        });
      }
      html += '<div class="card wide"><span class="ci">🏮</span><div class="ct"><b>Bonus lantern</b><small>×2 oil and cargo for 3 minutes after an optional simulated ad.</small></div><button type="button" class="btn" id="harborBoost">' + (S.boostT > 0 ? LQ.fmtTime(S.boostT) : "Light") + "</button></div>";
    } else if (tab === "watch") {
      const g = LQ.chartsGain(S);
      html += '<div class="card wide"><span class="ci">🗺️</span><div class="ct"><b>New Watch</b><small>Chart a new watch: reset oil, cargo, stations, upgrades and routes, and earn Charts. Each Chart you hold or spent gives a growing oil bonus (+10% × √Charts).</small><small class="meta">Oil earned this watch: ' + F(S.runOil) + " · Charts on offer: " + F(g) + "</small></div>" +
        '<button type="button" class="buy chart" id="prestigeBtn"' + (g >= 1 ? "" : " disabled") + ">" + (g >= 1 ? "+" + F(g) : "Locked") + "<small>charts</small></button></div>";
      if (S.stats.prestiges > 0 || S.charts > 0) {
        html += '<h3 class="section-title">Chart upgrades</h3>';
        html += LQ.CHART_UPS.map(u => levelCard(u, S.chartUp[u.id] || 0, LQ.chartCost(S, u.id), S.charts, "chart", "data-chart")).join("");
      }
      const sg = LQ.starGain(S);
      if (LQ.milestoneDone(S, "horizon") || S.stats.prestiges >= 2) {
        html += '<div class="card wide"><span class="ci">⭐</span><div class="ct"><b>Horizon Turn</b><small>Turn the horizon: reset the watch and your Charts, and earn Starlogs. Needs ' + F(LQ.horizonNeed(S)) + " Charts earned since the last turn (you have " + F(S.horizonCharts) + ").</small></div>" +
          '<button type="button" class="buy star" id="horizonBtn"' + (sg >= 1 ? "" : " disabled") + ">" + (sg >= 1 ? "+" + F(sg) : "Locked") + "<small>starlogs</small></button></div>";
      }
      if (S.stats.horizons > 0 || S.starlogs > 0) {
        html += '<h3 class="section-title">Starlog upgrades</h3>';
        html += LQ.STAR_UPS.map(u => levelCard(u, S.starUp[u.id] || 0, LQ.starCost(S, u.id), S.starlogs, "star", "data-star")).join("");
      }
    } else if (tab === "log") {
      html += '<h3 class="section-title">Milestones</h3>';
      html += LQ.MILESTONES.map(m => { const d = LQ.milestoneDone(S, m.id); return '<div class="card' + (d ? "" : " locked") + '"><span class="ci">' + (d ? "✅" : "🔒") + '</span><div class="ct"><b>' + m.name + "</b><small>" + m.desc + "</small></div></div>"; }).join("");
      const got = Object.keys(S.ach).length;
      html += '<h3 class="section-title">Achievements · ' + got + "/" + LQ.ACH.length + ' · each +1% oil</h3>';
      html += LQ.ACH.map(a => '<div class="card' + (S.ach[a.id] ? "" : " locked") + '"><span class="ci">' + (S.ach[a.id] ? "🏅" : "▫️") + '</span><div class="ct"><b>' + a.name + "</b><small>" + a.desc + "</small></div></div>").join("");
      html += '<h3 class="section-title">Statistics</h3><p class="note wide">Lamp taps: ' + F(S.stats.taps) + " · Ships guided: " + F(S.stats.ships) + " · Storms weathered: " + S.stats.storms + " · New watches: " + S.stats.prestiges + " · Horizon turns: " + S.stats.horizons + " · Total oil earned: " + F(S.totalOil) + " · Time at the lamp: " + LQ.fmtTime(S.stats.playTime) + "</p>";
      if (challenge) html += '<div class="card wide"><span class="ci">🏁</span><div class="ct"><b>Friend challenge</b><small>' + challenge + "</small></div></div>";
    }
    // Structure = html without dynamic numbers/disabled flags. Rebuild only when structure changes,
    // otherwise patch text and disabled state in place so buttons are never detached mid-tap.
    const strip = (h) => h.replace(/ disabled/g, "").replace(/>[^<]*</g, "><");
    const sig = tab + "|" + strip(html);
    if (force || sig !== listSig) {
      body.innerHTML = html; listSig = sig;
    } else {
      const tmp = document.createElement("div");
      tmp.innerHTML = html;
      const patch = (oldEl, newEl) => {
        if (oldEl.nodeType !== newEl.nodeType) return false;
        if (oldEl.nodeType === 3) { if (oldEl.nodeValue !== newEl.nodeValue) oldEl.nodeValue = newEl.nodeValue; return true; }
        if (oldEl.nodeType !== 1) return true;
        if (oldEl.tagName !== newEl.tagName) return false;
        for (const at of ["disabled", "class"]) {
          if (newEl.hasAttribute(at)) { if (oldEl.getAttribute(at) !== newEl.getAttribute(at)) oldEl.setAttribute(at, newEl.getAttribute(at)); }
          else if (oldEl.hasAttribute(at) && at === "disabled") oldEl.removeAttribute(at);
        }
        if (oldEl.tagName === "BUTTON" && oldEl.id === "autoToggle" && oldEl.textContent !== newEl.textContent) oldEl.textContent = newEl.textContent;
        const oc = oldEl.childNodes, nc = newEl.childNodes;
        if (oc.length !== nc.length) { oldEl.innerHTML = newEl.innerHTML; return true; }
        for (let i = 0; i < oc.length; i++) if (!patch(oc[i], nc[i])) oldEl.replaceChild(nc[i].cloneNode(true), oc[i]);
        return true;
      };
      const oc = Array.from(body.childNodes), nc = Array.from(tmp.childNodes);
      if (oc.length !== nc.length) body.innerHTML = html;
      else for (let i = 0; i < oc.length; i++) if (!patch(oc[i], nc[i])) body.replaceChild(nc[i].cloneNode(true), oc[i]);
    }
    $("#buybar").style.display = tab === "lights" ? "" : "none";
  }

  // ---------- header ----------
  function renderHeader() {
    $("#oilVal").textContent = F(S.oil);
    $("#oilRate").textContent = F(LQ.production(S)) + "/s";
    const shipsOn = LQ.milestoneDone(S, "ships");
    $("#resCargo").hidden = !shipsOn;
    $("#cargoVal").textContent = F(S.cargo);
    $("#resCharts").hidden = !(S.stats.prestiges > 0 || S.charts > 0);
    $("#chartsVal").textContent = F(S.charts);
    $("#resStars").hidden = !(S.stats.horizons > 0 || S.starlogs > 0);
    $("#starsVal").textContent = F(S.starlogs);
    $("#tapVal").textContent = "+" + F(LQ.tapValue(S));
    const wb = $("#weatherBar");
    if (LQ.milestoneDone(S, "weather")) {
      wb.hidden = false;
      const w = LQ.weatherAt(S.weatherT);
      const info = { clear: ["☀", "Clear night"], dusk: ["🌆", "Dusk · stronger taps"], fog: ["🌫", "Fog night · ships pay more"], storm: ["⛈", "Storm · lights dimmed"] }[w];
      $("#weatherIcon").textContent = info[0]; $("#weatherName").textContent = info[1];
      const left = LQ.weatherLeft(S.weatherT);
      $("#weatherLeft").textContent = LQ.fmtTime(left);
      $("#weatherFill").style.width = Math.max(0, Math.min(100, 100 - left / 35 * 100)) + "%";
    } else wb.hidden = true;
    const bt = $("#boostTag");
    bt.hidden = !(S.boostT > 0);
    bt.textContent = "×2 " + LQ.fmtTime(S.boostT);
    const mb = $("#mainBoostBtn");
    if (mb) mb.textContent = S.boostT > 0 ? "▶ 2× " + LQ.fmtTime(S.boostT) : "▶ 2× boost";
    // goal line
    const open = LQ.sectorsOpen(S);
    let goal = "";
    if (open < LQ.SECTORS.length) goal = "Next coast: " + LQ.SECTORS[open].name + " at " + F(LQ.SECTORS[open].need) + " oil this watch.";
    else goal = "The whole coast is lit, out to the Horizon Reach.";
    if (LQ.chartsGain(S) >= 1) goal += " A new watch would earn " + F(LQ.chartsGain(S)) + " Charts.";
    $("#goalLine").textContent = goal;
    document.body.classList.toggle("reduced", !!S.settings.reducedMotion);
  }

  // ---------- tutorial ----------
  const TUT = [
    "Welcome, keeper! Tap the lamp to make lamp oil.",
    "Open Lights and buy a Wick Trimmer. Lights make oil on their own.",
    "Soon ships will arrive with cargo, and the coast will grow. Fog and storms change the night.",
    "Check Upgrades often. When a new watch is ready, Charts make every future watch brighter."
  ];
  function renderTutorial() {
    const el = $("#tutorial");
    if (S.tutorial >= TUT.length) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = "<p>" + TUT[S.tutorial] + '</p><button type="button" id="tutNext">' + (S.tutorial === TUT.length - 1 ? "Start" : "Next") + "</button>";
    $("#tutNext").onclick = () => { S.tutorial++; renderTutorial(); save(); };
  }

  // ---------- offline ----------
  function checkOffline() {
    const away = (Date.now() - (S.lastSave || Date.now())) / 1000;
    if (away < 60 || S.totalOil <= 0) return;
    const r = LQ.applyOffline(S, away);
    $("#offlineBody").innerHTML = "<p>You were away for <b>" + LQ.fmtTime(r.away) + "</b>. The keepers tended the lights for " + LQ.fmtTime(r.seconds) + (r.capped ? " (offline cap " + LQ.fmtTime(LQ.offlineCap(S)) + ")" : "") + " at " + Math.round(r.eff * 100) + "% efficiency.</p>" +
      "<p>Lamp oil gathered: <b>" + F(r.oil) + "</b><br>Cargo delivered: <b>" + F(Math.max(0, r.cargo)) + "</b></p>" +
      (S.pro ? "" : '<p class="muted">Pro preview adds 8 offline hours.</p>');
    $("#offlineDlg").showModal();
  }

  // ---------- events ----------
  $("#lampBtn").addEventListener("click", (e) => {
    const v = LQ.tap(S);
    sfx("tap");
    const sc = $("#scene").getBoundingClientRect();
    const x = (e.clientX || sc.left + sc.width / 2) - sc.left;
    const y = (e.clientY || sc.top + sc.height / 2) - sc.top;
    floater("+" + F(v), Math.min(sc.width - 60, Math.max(4, x - 10)), Math.max(10, y - 10));
    if (S.tutorial === 0) { S.tutorial = 1; renderTutorial(); }
    LQ.checkAchievements(S);
  });
  $("#flareBtn").addEventListener("click", () => {
    if (!flareActive) return;
    flareActive = false; $("#flareBtn").hidden = true;
    const v = LQ.catchFlare(S);
    sfx("flare"); toast("Flare caught! +" + F(v) + " oil");
  });
  function showFlare() {
    flareActive = true;
    const b = $("#flareBtn"), sc = $("#scene").getBoundingClientRect();
    b.style.left = (sc.width * (0.08 + Math.random() * 0.7)) + "px";
    b.style.top = (sc.height * (0.08 + Math.random() * 0.3)) + "px";
    b.hidden = false;
    setTimeout(() => { if (flareActive) { flareActive = false; b.hidden = true; } }, 9000);
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.tab) { tab = t.dataset.tab; $$("#tabs button").forEach(b => b.setAttribute("aria-selected", b === t ? "true" : "false")); renderTab(true); return; }
    if (t.dataset.buy) { S.settings.buy = t.dataset.buy === "max" ? "max" : Number(t.dataset.buy); $$("#buybar button").forEach(b => b.classList.toggle("on", b === t)); renderTab(true); return; }
    if (t.dataset.gen != null) { const n = LQ.buyGen(S, Number(t.dataset.gen), S.settings.buy); if (n) { sfx("buy"); renderTab(true); } return; }
    if (t.dataset.up) { if (LQ.buyUpgrade(S, t.dataset.up)) { sfx("buy"); renderTab(true); } return; }
    if (t.dataset.link != null) { if (LQ.buyLink(S, Number(t.dataset.link))) { sfx("buy"); toast("Signal route linked"); renderMap(); renderTab(true); } return; }
    if (t.dataset.chart) { if (LQ.buyChart(S, t.dataset.chart)) { sfx("buy"); renderTab(true); } return; }
    if (t.dataset.star) { if (LQ.buyStar(S, t.dataset.star)) { sfx("buy"); renderTab(true); } return; }
    if (t.id === "autoToggle") { S.autoOn = !S.autoOn; renderTab(true); return; }
    if (t.id === "prestigeBtn") { openPrestige("prestige"); return; }
    if (t.id === "horizonBtn") { openPrestige("horizon"); return; }
    if (t.id === "harborBoost") { $("#boostDlg").showModal(); return; }
    if (t.hasAttribute("data-close")) { t.closest("dialog").close(); return; }
  });

  let prestigeMode = "prestige";
  function openPrestige(mode) {
    prestigeMode = mode;
    if (mode === "prestige") {
      $("#prTitle").textContent = "Chart a new watch?";
      $("#prestigeBody").innerHTML = "<p>You will earn <b>" + F(LQ.chartsGain(S)) + " Charts</b>.</p><p>Oil, cargo, stations, upgrades and signal routes reset. Charts, Starlogs, chart upgrades and achievements stay." + ((S.chartUp.ck_keep || 0) > 0 ? " Standing Orders keeps your " + S.chartUp.ck_keep + " most expensive upgrades." : "") + "</p>";
      $("#prestigeConfirm").textContent = "Chart a new watch";
    } else {
      $("#prTitle").textContent = "Turn the horizon?";
      $("#prestigeBody").innerHTML = "<p>You will earn <b>" + F(LQ.starGain(S)) + " Starlogs</b>.</p><p>The watch resets, and Charts are reset" + ((S.starUp.st_keep || 0) > 0 ? ", but Constellation Log keeps your Chart upgrades." : " along with Chart upgrades.") + " Starlogs and their upgrades stay.</p>";
      $("#prestigeConfirm").textContent = "Turn the horizon";
    }
    $("#prestigeDlg").showModal();
  }
  $("#prestigeConfirm").addEventListener("click", () => {
    const got = prestigeMode === "prestige" ? LQ.prestige(S) : LQ.horizon(S);
    $("#prestigeDlg").close();
    if (got) { sfx("prestige"); toast((prestigeMode === "prestige" ? "New watch charted: +" : "Horizon turned: +") + F(got) + (prestigeMode === "prestige" ? " Charts" : " Starlogs")); }
    renderTab(true); renderMap(); save();
    if (window.JonidgeInvite && JonidgeInvite.maybePrompt) { try { JonidgeInvite.maybePrompt("Challenge a friend"); } catch (e) {} }
  });

  // settings
  $("#settingsBtn").addEventListener("click", () => { syncSettings(); $("#settingsDlg").showModal(); });
  function syncSettings() {
    $("#setSound").checked = !!S.settings.sound;
    $("#setMotion").checked = !!S.settings.reducedMotion;
    $("#setNotation").value = S.settings.notation;
    $("#proPreview").checked = !!S.pro;
    renderThemes();
  }
  $("#setSound").addEventListener("change", (e) => { S.settings.sound = e.target.checked; save(); });
  $("#setMotion").addEventListener("change", (e) => { S.settings.reducedMotion = e.target.checked; });
  $("#setNotation").addEventListener("change", (e) => { S.settings.notation = e.target.value; renderTab(true); });
  $("#saveBtn").addEventListener("click", () => { save(); toast("Saved"); });
  $("#exportBtn").addEventListener("click", () => { save(); $("#saveText").value = encode(S); $("#saveText").select(); try { navigator.clipboard && navigator.clipboard.writeText($("#saveText").value); } catch (e) {} toast("Save exported"); });
  $("#importBtn").addEventListener("click", () => {
    try { const n = decode($("#saveText").value); S = n; save(); renderTab(true); syncSettings(); applyTheme(); toast("Save imported"); }
    catch (e) { toast("That save string could not be read"); }
  });
  $("#resetBtn").addEventListener("click", () => $("#confirmDlg").showModal());
  $("#resetConfirm").addEventListener("click", () => { S = LQ.newState(); save(); $("#confirmDlg").close(); $("#settingsDlg").close(); renderTutorial(); renderTab(true); toast("Progress reset"); });

  // pro + ads (placeholders)
  $("#proBtn").addEventListener("click", () => { $("#proPreview").checked = !!S.pro; $("#proDlg").showModal(); });
  $("#adUpgrade").addEventListener("click", () => { $("#proPreview").checked = !!S.pro; $("#proDlg").showModal(); });
  $("#proPreview").addEventListener("change", (e) => { S.pro = e.target.checked; applyPro(); save(); toast(S.pro ? "Pro preview on (demo)" : "Pro preview off"); });
  function applyPro() {
    $("#adSlot").hidden = !!S.pro;
    if (S.pro) S.settings.autobuy = true; else S.settings.autobuy = (S.chartUp.ck_auto || 0) > 0;
    applyTheme();
  }
  $("#mainBoostBtn").addEventListener("click", () => { if (!$("#boostDlg").open) $("#boostDlg").showModal(); });
  $("#boostBtn").addEventListener("click", () => { $("#settingsDlg").close(); $("#boostDlg").showModal(); });
  let adTimer = null;
  $("#boostWatch").addEventListener("click", () => {
    const btn = $("#boostWatch"); btn.disabled = true;
    let p = 0;
    clearInterval(adTimer);
    adTimer = setInterval(() => {
      p += 10; $("#adProgress").style.width = p + "%";
      if (p >= 100) {
        clearInterval(adTimer); btn.disabled = false; $("#adProgress").style.width = "0%";
        S.boostT = Math.max(S.boostT, 0) + 180;
        $("#boostDlg").close(); toast("Bonus lantern lit: ×2 for 3 minutes");
      }
    }, 300);
  });

  // themes
  const THEMES = [
    { id: "night", name: "Night Watch", pro: false },
    { id: "dawn", name: "Dawn Watch", pro: true },
    { id: "aurora", name: "Aurora Shore", pro: true },
    { id: "brass", name: "Brass Lamp Room", pro: true },
    { id: "seaglass", name: "Sea-glass (friend)", friend: true },
    { id: "copper", name: "Copper beam (friend)", friend: true },
    { id: "starlight", name: "Starlight wake (friend)", friend: true }
  ];
  function friendUnlocked() { try { return localStorage.getItem("jonidge.invite.friendPack.lumenquay") === "1" || (window.JonidgeInvite && JonidgeInvite.isFriendPackUnlocked("lumenquay")); } catch (e) { return false; } }
  function renderThemes() {
    const fu = friendUnlocked();
    $("#themeNote").textContent = "Themes are cosmetic." + (fu ? " Friend Pack unlocked." : " Friend themes unlock with Invite a Friend.");
    $("#themes").innerHTML = THEMES.map(t => {
      const locked = (t.pro && !S.pro) || (t.friend && !fu);
      return '<button type="button" data-theme="' + t.id + '" class="' + ((S.theme || "night") === t.id ? "on" : "") + '"' + (locked ? " disabled" : "") + ">" + t.name + (locked ? " 🔒" : "") + "</button>";
    }).join("");
  }
  $("#themes").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; S.theme = b.dataset.theme; applyTheme(); renderThemes(); save(); });
  function applyTheme() {
    document.body.className = document.body.className.replace(/theme-\S+/g, "").trim();
    const t = S.theme || "night";
    const def = THEMES.find(x => x.id === t);
    if (def && ((def.pro && !S.pro) || (def.friend && !friendUnlocked()))) return;
    if (t !== "night") document.body.classList.add("theme-" + t);
    document.body.classList.toggle("reduced", !!S.settings.reducedMotion);
  }

  $("#inviteBtn").addEventListener("click", () => { const sd = $("#settingsDlg"); if (sd.open) sd.close(); if (window.JonidgeInvite) JonidgeInvite.openModal(); else toast("Invite is unavailable"); });

  window.JonidgeAppShare = {
    friendPackItems: ["Sea-glass lamp", "Copper beam", "Starlight wake"],
    getSharePayload: () => ({ label: "Ships guided: " + S.stats.ships + " · Watches: " + S.stats.prestiges, data: { ships: S.stats.ships, watches: S.stats.prestiges, oil: Math.floor(S.totalOil) } }),
    applyChallenge: (p) => {
      const d = (p && p.data) || {};
      challenge = "A friend guided " + (Number(d.ships) || 0) + " ships over " + (Number(d.watches) || 0) + " watches. Can you beat that? Your own save is untouched.";
      tab = "log"; $$("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === "log" ? "true" : "false"));
      renderTab(true); toast("Friend challenge received");
      return true;
    },
    onFriendPackUnlocked: () => { S.friend = true; renderThemes(); toast("Friend Pack unlocked: 3 bonus themes"); }
  };

  // ---------- loop ----------
  let autoT = 0;
  function loop(now) {
    let dt = (now - lastTick) / 1000; lastTick = now;
    if (dt > 5) dt = 5;
    const ev = LQ.tick(S, dt);
    for (const e of ev) {
      if (e.type === "ship") { ships.push({ p: 0, dur: 6, lane: ships.length % 3 }); if (ships.length < 4 && Math.random() < 0.3) sfx("ship"); }
      if (e.type === "storm") toast("The storm passed. Harbor bonus +" + F(e.cargo) + " cargo");
      if (e.type === "flare" && !flareActive) showFlare();
      if (e.type === "ach") { toast("Achievement: " + e.name); sfx("ach"); }
      if (e.type === "ship" && S.tutorial === 1 && S.gens[0] > 0) { S.tutorial = 2; renderTutorial(); }
    }
    if ((S.settings.autobuy || S.pro) && S.autoOn) {
      autoT += dt;
      if (autoT > 3) {
        autoT = 0;
        let best = -1, bs = 0; const before = LQ.production(S);
        for (let i = 0; i < LQ.GENS.length; i++) {
          if (!LQ.genVisible(S, i)) continue;
          const c = LQ.genCost(S, i, 1); if (c > S.oil * 0.5) continue;
          S.gens[i]++; const gain = LQ.production(S) - before; S.gens[i]--;
          const sc = (gain + LQ.GENS[i].rate * 0.01) / c; if (sc > bs) { bs = sc; best = i; }
        }
        if (best >= 0) LQ.buyGen(S, best, 1);
      }
    }
    S.settings.autobuy = S.pro || (S.chartUp.ck_auto || 0) > 0;
    drawScene(dt);
    renderHeader();
    renderMap();
    renderTab(false);
    saveTimer += dt;
    if (saveTimer > 10) { saveTimer = 0; save(); }
    requestAnimationFrame(loop);
  }

  // ---------- boot ----------
  window.addEventListener("resize", resizeCanvas);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); else { lastTick = performance.now(); checkOffline(); } });
  window.addEventListener("pagehide", save);
  $$("#buybar button").forEach(b => b.classList.toggle("on", (b.dataset.buy === "max" ? "max" : Number(b.dataset.buy)) === S.settings.buy));
  resizeCanvas();
  applyPro();
  checkOffline();
  renderTutorial();
  renderTab(true);
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(() => {});
  requestAnimationFrame((n) => { lastTick = n; loop(n); });
  window.__lumenquay = { get state() { return S; }, LQ, save };
})();
