/* UnitSwift expansion: custom units UI, presets, widget previews, share codes, Friend Pack */
(() => {
  "use strict";
  const US = window.UnitSwift;
  if (!US || !US.api) return;
  const A = US.api;
  const $ = (id) => document.getElementById(id);
  const st = () => A.state();
  const toast = A.toast;

  const PRESETS = [
    ["length", "km", "mi", "km → mi"], ["length", "cm", "in", "cm → in"], ["length", "m", "ft", "m → ft"],
    ["weight", "kg", "lb", "kg → lb"], ["weight", "g", "oz", "g → oz"],
    ["temperature", "c", "f", "°C → °F"], ["volume", "l", "gal", "L → gal"],
    ["speed", "kmh", "mph", "km/h → mph"], ["area", "m2", "ft2", "m² → ft²"],
    ["currency", "CHF", "EUR", "CHF → EUR"], ["currency", "USD", "CHF", "USD → CHF"],
    ["cooking", "cup", "g", "cup → g"], ["energy", "kcal", "kJ", "kcal → kJ"],
    ["pressure", "bar", "psi", "bar → psi"], ["angle", "deg", "rad", "deg → rad"],
    ["type", "px", "pt", "px → pt"], ["pace", "minkm", "minmi", "min/km → min/mi"],
    ["fuel", "l100", "mpgus", "L/100 km → mpg"], ["datarate", "mbps", "MBs", "Mbit/s → MB/s"],
    ["kidshoe", "kid:eu", "kid:us", "Kids EU → US"], ["power", "kw", "hp", "kW → hp"],
    ["torque", "nm", "lbft", "N·m → lb·ft"], ["frequency", "hz", "rpm", "Hz → rpm"],
    ["data", "GB", "MB", "GB → MB"],
  ];
  const WIDGETS = [["pair", "Pair"], ["big", "Big result"], ["list", "All units"], ["stack", "Stacked"], ["compact", "Compact"], ["banner", "Banner"], ["duo", "Duo"], ["tile", "Tile"]];
  let widget = "pair";

  function renderCustom() {
    if (!Array.isArray(st().customUnits)) st().customUnits = [];
    const list = st().customUnits;
    $("customCount").textContent = list.length + (list.length === 1 ? " unit" : " units");
    const ul = $("cuList"); ul.innerHTML = "";
    if (!list.length) ul.innerHTML = '<li class="muted">No custom units yet. Open the Custom Units category after adding one.</li>';
    list.forEach((u) => {
      const li = document.createElement("li");
      const s = document.createElement("span");
      s.textContent = "1 " + u.name + " = " + u.factor + " base";
      const del = document.createElement("button"); del.type = "button"; del.className = "btn btn-ghost small-btn"; del.textContent = "Remove";
      del.addEventListener("click", () => { st().customUnits = st().customUnits.filter((x) => x.id !== u.id); A.save(); renderCustom(); A.renderAll(); });
      li.append(s, del); ul.appendChild(li);
    });
  }
  $("cuAdd").addEventListener("click", () => {
    const name = $("cuName").value.trim().slice(0, 24);
    const factor = A.num($("cuFactor").value);
    if (!name || !(factor > 0)) { toast("Enter a name and a positive factor."); return; }
    if (!Array.isArray(st().customUnits)) st().customUnits = [];
    if (st().customUnits.length >= 24) { toast("Up to 24 custom units."); return; }
    st().customUnits.push({ id: "cu-" + Date.now().toString(36), name, factor });
    $("cuName").value = ""; $("cuFactor").value = "";
    A.save(); renderCustom(); A.renderAll(); toast("Custom unit added");
  });

  function renderPresets() {
    const box = $("presetChips"); box.innerHTML = "";
    PRESETS.forEach(([cat, from, to, label]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = label;
      b.addEventListener("click", () => {
        const c = A.CATS.find((x) => x.id === cat);
        if (c && c.pro && !A.isPro()) { A.openPaywall(c.name); return; }
        st().cat = cat;
        st().sel[cat] = { from, to };
        A.save(); A.renderAll(); renderWidget();
        toast(label);
      });
      box.appendChild(b);
    });
    $("presetCount").textContent = PRESETS.length + " presets";
  }

  function renderWidgetChips() {
    const box = $("widgetChips"); box.innerHTML = "";
    WIDGETS.forEach(([id, name]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip" + (widget === id ? " active" : "");
      b.textContent = name;
      b.addEventListener("click", () => { widget = id; renderWidgetChips(); renderWidget(); });
      box.appendChild(b);
    });
  }
  function renderWidget() {
    const s = st();
    const cat = s.cat;
    const box = $("widgetPreview");
    box.className = "widget-preview wp-" + widget;
    box.innerHTML = "";
    if (cat === "discount") { box.textContent = "Discount calculator"; return; }
    const sel = A.sel(cat);
    const fromEl = $("fromValue");
    const toEl = $("toValue");
    const a = document.createElement("div");
    a.className = "wp-line";
    a.textContent = (fromEl ? fromEl.textContent : "") + " " + sel.from + " = " + (toEl ? toEl.textContent : "") + " " + sel.to;
    box.appendChild(a);
    if (widget === "list") {
      const ul = document.createElement("ul");
      A.unitsFor(cat).slice(0, 8).forEach(([u, n]) => {
        const li = document.createElement("li");
        const v = A.convert(cat, sel.from, u, A.num(fromEl ? fromEl.textContent : "1"));
        li.textContent = n + ": " + A.fmtNum(v, cat);
        ul.appendChild(li);
      });
      box.appendChild(ul);
    }
  }

  function b64urlEncode(str) { const bytes = new TextEncoder().encode(str); let bin = ""; bytes.forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlDecode(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length > 16000) throw new Error("bad");
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(b, (ch) => ch.charCodeAt(0)));
  }
  function makeCode() {
    const s = st();
    return "US1." + b64urlEncode(JSON.stringify({ v: 1, pins: (s.pins || []).slice(0, 30), custom: (s.customUnits || []).slice(0, 24).map((u) => ({ n: u.name, f: u.factor })) }));
  }
  function parseCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 18000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/);
    if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    s = s.replace(/\s+/g, "");
    if (!s.startsWith("US1.")) return null;
    try {
      const o = JSON.parse(b64urlDecode(s.slice(4)));
      if (!o || o.v !== 1) return null;
      if (!Array.isArray(o.pins) && !Array.isArray(o.custom)) return null;
      return { pins: Array.isArray(o.pins) ? o.pins : [], custom: Array.isArray(o.custom) ? o.custom : [] };
    } catch (e) { return null; }
  }
  function importPack(p) {
    const s = st();
    if (!Array.isArray(s.pins)) s.pins = [];
    if (!Array.isArray(s.customUnits)) s.customUnits = [];
    let added = 0;
    p.pins.forEach((pin) => {
      if (!pin || typeof pin !== "object" || typeof pin.cat !== "string") return;
      if (!A.CATS.some((c) => c.id === pin.cat)) return;
      const copy = Object.assign({}, pin);
      s.pins.push(copy); added++;
    });
    p.custom.forEach((u) => {
      if (!u || typeof u.n !== "string" || !(+u.f > 0)) return;
      s.customUnits.push({ id: "cu-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: u.n.slice(0, 24), factor: +u.f });
      added++;
    });
    A.save(); A.renderAll(); renderCustom();
    return added;
  }
  function preview(input) {
    const p = parseCode(input);
    $("usSharePreview").textContent = p ? p.pins.length + " pinned conversions, " + p.custom.length + " custom units" : (String(input || "").trim() ? "This code could not be read." : "");
    return p;
  }
  $("usMakeBtn").addEventListener("click", () => { $("usShareOut").value = makeCode(); toast("Preset code created"); });
  $("usCopyBtn").addEventListener("click", async () => { const v = $("usShareOut").value; if (!v) { toast("Create a preset code first."); return; } try { await navigator.clipboard.writeText(v); toast("Code copied"); } catch (e) { $("usShareOut").select(); toast("Select and copy the code"); } });
  $("usTextBtn").addEventListener("click", async () => {
    const fu = $("fromUnit"), tu = $("toUnit");
    const text = ($("fromValue").textContent || "") + " " + (fu && fu.selectedOptions[0] ? fu.selectedOptions[0].textContent : "") + " = " + ($("toValue").textContent || "") + " " + (tu && tu.selectedOptions[0] ? tu.selectedOptions[0].textContent : "");
    try { await navigator.clipboard.writeText(text); toast("Conversion copied"); } catch (e) { $("usShareOut").value = text; toast("Select and copy the conversion"); }
  });
  $("usPreviewBtn").addEventListener("click", () => preview($("usShareIn").value));
  $("usImportBtn").addEventListener("click", () => {
    const p = preview($("usShareIn").value);
    if (!p) { toast("This code could not be read."); return; }
    const n = importPack(p);
    toast(n ? n + " item" + (n === 1 ? "" : "s") + " added as a copy" : "Nothing new to add");
  });

  const FRIEND_ITEMS = ["Friend Lagoon theme", "Friend Honey theme", "Friend Orchid theme"];
  function renderFriend() { $("friendPackStatus").textContent = A.friendPack() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus themes."; }
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: "UnitSwift presets", data: { code: makeCode() } }),
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        const p = parseCode(code);
        if (!p) return false;
        $("usShareIn").value = String(code);
        $("usSharePreview").textContent = "A friend shared " + p.pins.length + " pinned conversions and " + p.custom.length + " custom units. Tap “Add copy” to add them.";
        return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { A.setFriendPack(true); renderFriend(); toast("Friend Pack unlocked: 3 bonus themes."); }
  };
  window.UnitSwift.counts = (() => {
    const base = US.counts;
    return () => Object.assign(base(), { presets: PRESETS.length, widgetLayouts: WIDGETS.length });
  })();

  renderCustom(); renderPresets(); renderWidgetChips(); renderWidget(); renderFriend();
  document.addEventListener("click", () => setTimeout(renderWidget, 0), true);
  try { const q = new URLSearchParams(location.search).get("challenge"); if (q && !window.JonidgeInvite) window.JonidgeAppShare.applyChallenge(q); } catch (e) {}
})();
