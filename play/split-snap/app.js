(() => {
  "use strict";
  const KEY = "jonidge.splitsnap.v1";
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const CURRENCIES = [
    { code: "CHF", name: "Swiss franc", d: 2 }, { code: "EUR", name: "Euro", d: 2 }, { code: "USD", name: "US dollar", d: 2 },
    { code: "GBP", name: "Pound sterling", d: 2 }, { code: "CAD", name: "Canadian dollar", d: 2 }, { code: "AUD", name: "Australian dollar", d: 2 },
    { code: "JPY", name: "Japanese yen", d: 0 }, { code: "SEK", name: "Swedish krona", d: 2 }, { code: "NOK", name: "Norwegian krone", d: 2 },
    { code: "DKK", name: "Danish krone", d: 2 }, { code: "PLN", name: "Polish złoty", d: 2 }, { code: "CZK", name: "Czech koruna", d: 2 },
    { code: "NZD", name: "New Zealand dollar", d: 2 }, { code: "SGD", name: "Singapore dollar", d: 2 }, { code: "INR", name: "Indian rupee", d: 2 },
    { code: "MXN", name: "Mexican peso", d: 2 },
    { code: "CNY", name: "Chinese yuan", d: 2 }, { code: "HKD", name: "Hong Kong dollar", d: 2 }, { code: "KRW", name: "South Korean won", d: 0 },
    { code: "THB", name: "Thai baht", d: 2 }, { code: "IDR", name: "Indonesian rupiah", d: 0 }, { code: "MYR", name: "Malaysian ringgit", d: 2 },
    { code: "PHP", name: "Philippine peso", d: 2 }, { code: "VND", name: "Vietnamese dong", d: 0 }, { code: "TWD", name: "New Taiwan dollar", d: 2 },
    { code: "BRL", name: "Brazilian real", d: 2 }, { code: "ARS", name: "Argentine peso", d: 2 }, { code: "CLP", name: "Chilean peso", d: 0 },
    { code: "COP", name: "Colombian peso", d: 2 }, { code: "PEN", name: "Peruvian sol", d: 2 }, { code: "ZAR", name: "South African rand", d: 2 },
    { code: "TRY", name: "Turkish lira", d: 2 }, { code: "AED", name: "UAE dirham", d: 2 }, { code: "SAR", name: "Saudi riyal", d: 2 },
    { code: "ILS", name: "Israeli new shekel", d: 2 }, { code: "EGP", name: "Egyptian pound", d: 2 }, { code: "HUF", name: "Hungarian forint", d: 0 },
    { code: "RON", name: "Romanian leu", d: 2 }, { code: "BGN", name: "Bulgarian lev", d: 2 }, { code: "ISK", name: "Icelandic króna", d: 0 },
  ];
  // Offline reference rates: units of each currency per 1 USD. Editable, not live market rates.
  const REF_RATES = { CHF: 0.88, EUR: 0.92, USD: 1, GBP: 0.79, CAD: 1.36, AUD: 1.52, JPY: 150, SEK: 10.5, NOK: 10.8, DKK: 6.87, PLN: 3.95, CZK: 23.2, NZD: 1.66, SGD: 1.34, INR: 83.5, MXN: 17.1, CNY: 7.2, HKD: 7.8, KRW: 1350, THB: 35.5, IDR: 15800, MYR: 4.6, PHP: 57, VND: 25000, TWD: 32, BRL: 5.0, ARS: 950, CLP: 940, COP: 4000, PEN: 3.75, ZAR: 18.5, TRY: 34, AED: 3.67, SAR: 3.75, ILS: 3.7, EGP: 49, HUF: 360, RON: 4.6, BGN: 1.8, ISK: 138 };
  const FRIEND_KEY = "jonidge.splitsnap.friendPack";
  let friendPack = false;
  try { friendPack = localStorage.getItem(FRIEND_KEY) === "1"; } catch (e) {}
  const TIPS = [0, 5, 10, 12, 15, 18, 20, 25];
  const ROUNDS = [
    { id: "none", name: "No rounding" }, { id: "up1", name: "Up to whole" }, { id: "near1", name: "Nearest whole" },
    { id: "down1", name: "Down to whole" }, { id: "up05", name: "Up to 0.05" }, { id: "near05", name: "Nearest 0.05" },
  ];
  const CATS = [
    { id: "food", name: "Food & drinks", icon: "🍽️" }, { id: "stay", name: "Lodging", icon: "🏠" }, { id: "travel", name: "Transport", icon: "🚆" },
    { id: "fuel", name: "Fuel", icon: "⛽" }, { id: "fun", name: "Activities", icon: "🎟️" }, { id: "shop", name: "Groceries & shopping", icon: "🛒" },
    { id: "other", name: "Other", icon: "📦" },
  ];
  const THEMES = [
    { id: "mint", name: "Mint", pro: false, c: ["#4fd1a5", "#ffb454", "#0d1f1c"] },
    { id: "ocean", name: "Ocean", pro: false, c: ["#4cc3ff", "#7ce0d3", "#071a26"] },
    { id: "plum", name: "Plum", pro: false, c: ["#d29bff", "#ff9bc8", "#1a1024"] },
    { id: "sunset", name: "Sunset", pro: true, c: ["#ff9a62", "#ffd166", "#22120f"] },
    { id: "slate", name: "Slate", pro: true, c: ["#c9d4e0", "#8fa3b8", "#111418"] },
    { id: "citrus", name: "Citrus", pro: true, c: ["#cbe35a", "#ffb347", "#171a0b"] },
    { id: "paper", name: "Paper", pro: true, c: ["#1f8a6a", "#e08a1e", "#f5f1e8"] },
    { id: "berry", name: "Berry", pro: true, c: ["#ff7aa8", "#ffc2d6", "#200d18"] },
    { id: "fp-lagoon", name: "Friend Lagoon", pro: false, friend: true, c: ["#3ee0c4", "#7ab8ff", "#06202a"] },
    { id: "fp-honey", name: "Friend Honey", pro: false, friend: true, c: ["#f0b429", "#ff8a5c", "#241806"] },
    { id: "fp-orchid", name: "Friend Orchid", pro: false, friend: true, c: ["#e08cff", "#ffb3e6", "#1c0c28"] },
  ];
  const FREE_HISTORY = 5;
  const COLORS = ["#4fd1a5", "#ffb454", "#6aa8ff", "#ff7aa8", "#c59bff", "#cbe35a", "#ff9a62", "#4fe0d2"];

  const defaults = () => ({
    currency: "CHF", theme: "mint", pro: false, tab: "quick",
    quick: { sub: "", tax: "", people: 2, tip: 15, tipBase: "sub", round: "none", adjust: [] },
    items: { name: "", people: [], items: [], tax: "", tip: "" },
    trip: { name: "", people: [], expenses: [] },
    history: [],
    trips: null, activeTrip: null, rates: null, recurring: [],
  });
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      const s = defaults();
      if (!raw || typeof raw !== "object") { s.trips = [Object.assign({ id: "trip-main", recurring: [] }, s.trip)]; s.activeTrip = "trip-main"; s.trip = s.trips[0]; s.rates = Object.assign({}, REF_RATES); return s; }
      Object.assign(s, raw);
      s.quick = Object.assign(defaults().quick, raw.quick || {});
      s.items = Object.assign(defaults().items, raw.items || {});
      s.trip = Object.assign(defaults().trip, raw.trip || {});
      for (const k of ["history"]) if (!Array.isArray(s[k])) s[k] = [];
      for (const k of ["people", "items"]) if (!Array.isArray(s.items[k])) s.items[k] = [];
      for (const k of ["people", "expenses"]) if (!Array.isArray(s.trip[k])) s.trip[k] = [];
      if (!Array.isArray(s.quick.adjust)) s.quick.adjust = [];
      if (!CURRENCIES.some((c) => c.code === s.currency)) s.currency = "CHF";
      if (!THEMES.some((t) => t.id === s.theme) || (THEMES.find((t) => t.id === s.theme) || {}).friend && !friendPack) s.theme = "mint";
      if (!Array.isArray(s.trips) || !s.trips.length) {
        const t0 = Object.assign({ id: "trip-main", people: [], expenses: [], name: "" }, s.trip);
        s.trips = [t0];
        s.activeTrip = t0.id;
      }
      s.trips.forEach((t) => { if (!t.id) t.id = uid(); if (!Array.isArray(t.people)) t.people = []; if (!Array.isArray(t.expenses)) t.expenses = []; if (!Array.isArray(t.recurring)) t.recurring = []; });
      if (!s.trips.some((t) => t.id === s.activeTrip)) s.activeTrip = s.trips[0].id;
      s.trip = s.trips.find((t) => t.id === s.activeTrip);
      s.rates = Object.assign({}, REF_RATES, s.rates && typeof s.rates === "object" ? s.rates : {});
      return s;
    } catch (e) { return defaults(); }
  }
  function save() {
    if (Array.isArray(state.trips)) {
      const a = state.trips.find((t) => t.id === state.activeTrip);
      if (a && state.trip !== a) { /* trip replaced by history load */ const i = state.trips.indexOf(a); state.trips[i] = Object.assign(state.trip, { id: a.id, recurring: a.recurring || [] }); state.trip = state.trips[i]; }
      else if (a) state.trip = a;
    }
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  let state = load();
  const isPro = () => !!state.pro;

  const num = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/[^0-9.\-]/g, "")); return isFinite(n) ? n : 0; };
  const curInfo = () => CURRENCIES.find((c) => c.code === state.currency) || CURRENCIES[0];
  const dec = () => curInfo().d;
  const unit = () => Math.pow(10, -dec());
  function fmt(n) {
    const d = dec();
    const v = Math.abs(n) < unit() / 2 ? 0 : n;
    return state.currency + " " + v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  const roundTo = (n, step, mode) => {
    const q = n / step;
    const r = mode === "up" ? Math.ceil(q - 1e-9) : mode === "down" ? Math.floor(q + 1e-9) : Math.round(q);
    return r * step;
  };
  // split cents proportionally by weights, largest remainder method, returns array in currency units
  function allocate(total, weights) {
    const f = Math.pow(10, dec());
    const cents = Math.round(total * f);
    const sum = weights.reduce((a, b) => a + b, 0);
    if (sum <= 0 || !weights.length) return weights.map(() => 0);
    const raw = weights.map((w) => (cents * w) / sum);
    const base = raw.map((x) => Math.floor(x + 1e-9));
    let left = cents - base.reduce((a, b) => a + b, 0);
    const order = raw.map((x, i) => ({ i, frac: x - base[i] })).sort((a, b) => b.frac - a.frac);
    for (let k = 0; left > 0 && k < order.length; k++, left--) base[order[k].i]++;
    return base.map((c) => c / f);
  }

  // ---------------- QUICK ----------------
  function quickPeople() { return clamp(Math.round(+state.quick.people || 1), 1, 99); }
  function ensureAdjust() {
    const n = quickPeople();
    const a = state.quick.adjust;
    while (a.length < n) a.push({ w: 1, extra: 0 });
    a.length = n;
    a.forEach((x) => { if (!(+x.w > 0)) x.w = +x.w === 0 ? 0 : 1; });
  }
  function quickCalc() {
    const q = state.quick;
    const sub = Math.max(0, num(q.sub));
    const tax = sub * Math.max(0, num(q.tax)) / 100;
    const tip = (q.tipBase === "total" ? sub + tax : sub) * Math.max(0, num(q.tip)) / 100;
    const total = sub + tax + tip;
    const n = quickPeople();
    ensureAdjust();
    const weights = q.adjust.map((a) => Math.max(0, +a.w || 0));
    const extras = q.adjust.map((a) => +a.extra || 0);
    const extraSum = extras.reduce((a, b) => a + b, 0);
    const base = allocate(total - extraSum, weights.some((w) => w > 0) ? weights : weights.map(() => 1));
    let shares = base.map((b, i) => b + extras[i]);
    const before = shares.slice();
    const r = q.round;
    if (r !== "none") {
      const step = r.endsWith("05") && dec() === 2 ? 0.05 : 1;
      const mode = r.startsWith("up") ? "up" : r.startsWith("down") ? "down" : "near";
      shares = shares.map((s) => roundTo(s, step, mode));
    }
    return { sub, tax, tip, total, shares, before, n };
  }
  function renderQuick() {
    const q = state.quick;
    $("qCurSym").textContent = state.currency;
    const tc = $("qTipChips"); tc.innerHTML = "";
    TIPS.forEach((t) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(+q.tip === t && !$("qTipCustom").value));
      b.textContent = t + "%";
      b.addEventListener("click", () => { q.tip = t; $("qTipCustom").value = ""; save(); renderQuick(); });
      tc.appendChild(b);
    });
    $("qTipOut").textContent = (Math.round(num(q.tip) * 100) / 100) + "%";
    document.querySelectorAll("#qTipBase button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === q.tipBase)));
    const rc = $("qRound"); rc.innerHTML = "";
    ROUNDS.forEach((r) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(q.round === r.id));
      b.textContent = dec() === 0 && r.id.endsWith("05") ? r.name.replace("0.05", "1") : r.name;
      if (dec() === 0 && r.id.endsWith("05")) return;
      b.addEventListener("click", () => { q.round = r.id; save(); renderQuick(); });
      rc.appendChild(b);
    });
    renderUneven();
    renderQuickResult();
  }
  function renderUneven() {
    ensureAdjust();
    const box = $("qUneven");
    const active = document.activeElement;
    const focusKey = active && active.dataset ? active.dataset.k : null;
    box.innerHTML = "";
    const head = document.createElement("div"); head.className = "uneven-row uneven-head";
    head.innerHTML = "<span>Person</span><span>Weight</span><span>Extra ±</span>";
    box.appendChild(head);
    state.quick.adjust.forEach((a, i) => {
      const row = document.createElement("div"); row.className = "uneven-row";
      const lab = document.createElement("span"); lab.textContent = "Person " + (i + 1);
      const w = document.createElement("input"); w.type = "text"; w.inputMode = "decimal"; w.value = a.w; w.dataset.k = "w" + i; w.setAttribute("aria-label", "Weight for person " + (i + 1));
      const ex = document.createElement("input"); ex.type = "text"; ex.inputMode = "decimal"; ex.value = a.extra || ""; ex.placeholder = "0"; ex.dataset.k = "e" + i; ex.setAttribute("aria-label", "Extra for person " + (i + 1));
      w.addEventListener("input", () => { a.w = Math.max(0, num(w.value)); save(); renderQuickResult(); });
      ex.addEventListener("input", () => { a.extra = num(ex.value); save(); renderQuickResult(); });
      row.append(lab, w, ex); box.appendChild(row);
    });
    if (focusKey) { const el = box.querySelector('[data-k="' + focusKey + '"]'); if (el) el.focus(); }
  }
  function renderQuickResult() {
    const c = quickCalc();
    const even = c.shares.every((s) => Math.abs(s - c.shares[0]) < unit() / 2);
    $("qPer").textContent = even ? fmt(c.shares[0] || 0) : fmt(Math.min(...c.shares)) + " – " + fmt(Math.max(...c.shares));
    const collected = c.shares.reduce((a, b) => a + b, 0);
    const diff = collected - c.total;
    $("qPerNote").textContent = c.n + (c.n === 1 ? " person" : " people") + (even ? "" : " · uneven split") + (Math.abs(diff) >= unit() / 2 ? " · rounding " + (diff > 0 ? "+" : "−") + fmt(Math.abs(diff)).replace(state.currency + " ", "") : "");
    $("qLSub").textContent = fmt(c.sub);
    $("qLTax").textContent = fmt(c.tax) + (num(state.quick.tax) ? " (" + num(state.quick.tax) + "%)" : "");
    $("qLTip").textContent = fmt(c.tip) + " (" + (Math.round(num(state.quick.tip) * 100) / 100) + "%)";
    $("qLTotal").textContent = fmt(c.total);
    const ul = $("qSplit"); ul.innerHTML = "";
    if (!even || c.n <= 12) {
      c.shares.forEach((s, i) => {
        const li = document.createElement("li");
        li.innerHTML = "<span></span><b></b>";
        li.querySelector("span").textContent = "Person " + (i + 1);
        li.querySelector("b").textContent = fmt(s);
        ul.appendChild(li);
      });
      if (c.n > 12 && even) ul.innerHTML = "";
    }
  }
  function quickSummary() {
    const c = quickCalc();
    const q = state.quick;
    const L = ["SplitSnap · Bill summary", "------------------------", "Subtotal: " + fmt(c.sub)];
    if (c.tax) L.push("Tax (" + num(q.tax) + "%): " + fmt(c.tax));
    L.push("Tip (" + (Math.round(num(q.tip) * 100) / 100) + "%): " + fmt(c.tip));
    L.push("Total: " + fmt(c.total), "People: " + c.n, "");
    const even = c.shares.every((s) => Math.abs(s - c.shares[0]) < unit() / 2);
    if (even) L.push("Each person pays: " + fmt(c.shares[0] || 0));
    else c.shares.forEach((s, i) => L.push("Person " + (i + 1) + ": " + fmt(s)));
    L.push("", "Calculated with SplitSnap by Jonidge");
    return L.join("\n");
  }

  // ---------------- ITEMIZED ----------------
  const I = () => state.items;
  function personColor(i) { return COLORS[i % COLORS.length]; }
  function renderItemPeople() {
    const box = $("iPeople"); box.innerHTML = "";
    if (!I().people.length) { const s = document.createElement("span"); s.className = "muted small"; s.textContent = "Add the people sharing this receipt."; box.appendChild(s); }
    I().people.forEach((p, i) => {
      const c = document.createElement("span"); c.className = "pchip"; c.style.setProperty("--c", personColor(i));
      c.innerHTML = '<span class="dot"></span><span class="nm"></span><button type="button" class="x" aria-label="Remove person">✕</button>';
      c.querySelector(".nm").textContent = p.name;
      c.querySelector(".x").addEventListener("click", () => {
        I().people = I().people.filter((x) => x.id !== p.id);
        I().items.forEach((it) => { it.shares = it.shares.filter((id) => id !== p.id); });
        save(); renderItems();
      });
      box.appendChild(c);
    });
  }
  function itemAmount(it) { return Math.max(0, num(it.price)) * Math.max(1, Math.round(+it.qty || 1)); }
  function renderItemList() {
    const ul = $("iItems"); ul.innerHTML = "";
    if (!I().items.length) { const li = document.createElement("li"); li.className = "empty"; li.textContent = "No items yet."; ul.appendChild(li); return; }
    I().items.forEach((it) => {
      const li = document.createElement("li");
      const head = document.createElement("div"); head.className = "item-head";
      const nm = document.createElement("b"); nm.textContent = it.name + ((+it.qty || 1) > 1 ? " × " + it.qty : "");
      const amt = document.createElement("span"); amt.className = "amt"; amt.textContent = fmt(itemAmount(it));
      const del = document.createElement("button"); del.type = "button"; del.className = "icon-mini"; del.textContent = "✕"; del.setAttribute("aria-label", "Delete item");
      del.addEventListener("click", () => { I().items = I().items.filter((x) => x.id !== it.id); save(); renderItems(); });
      head.append(nm, amt, del);
      const as = document.createElement("div"); as.className = "item-assign";
      const allIds = I().people.map((p) => p.id);
      const sharedAll = !it.shares.length || it.shares.length === allIds.length;
      I().people.forEach((p, i) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "pchip"; b.style.setProperty("--c", personColor(i));
        const on = !it.shares.length || it.shares.includes(p.id);
        b.setAttribute("aria-pressed", String(on));
        b.textContent = p.name;
        b.addEventListener("click", () => {
          let cur = it.shares.length ? it.shares.slice() : allIds.slice();
          if (cur.includes(p.id)) cur = cur.filter((x) => x !== p.id); else cur.push(p.id);
          if (!cur.length) cur = allIds.slice();
          it.shares = cur.length === allIds.length ? [] : cur;
          save(); renderItems();
        });
        as.appendChild(b);
      });
      if (sharedAll && I().people.length) { const t = document.createElement("span"); t.className = "muted small"; t.textContent = "shared by all"; t.style.alignSelf = "center"; as.appendChild(t); }
      li.append(head, as); ul.appendChild(li);
    });
  }
  function itemsCalc() {
    const people = I().people;
    const sub = I().items.reduce((a, it) => a + itemAmount(it), 0);
    const tax = sub * Math.max(0, num(I().tax)) / 100;
    const tip = sub * Math.max(0, num(I().tip)) / 100;
    const own = people.map(() => 0);
    I().items.forEach((it) => {
      const ids = it.shares.length ? it.shares.filter((id) => people.some((p) => p.id === id)) : people.map((p) => p.id);
      if (!ids.length) return;
      const parts = allocate(itemAmount(it), ids.map(() => 1));
      ids.forEach((id, k) => { own[people.findIndex((p) => p.id === id)] += parts[k]; });
    });
    const weights = own.some((x) => x > 0) ? own : own.map(() => 1);
    const taxParts = allocate(tax, weights);
    const tipParts = allocate(tip, weights);
    const rows = people.map((p, i) => ({ name: p.name, items: own[i], tax: taxParts[i], tip: tipParts[i], total: own[i] + taxParts[i] + tipParts[i] }));
    return { sub, tax, tip, total: sub + tax + tip, rows };
  }
  function renderItemsResult() {
    const c = itemsCalc();
    $("iTotal").textContent = fmt(c.total);
    $("iLSub").textContent = fmt(c.sub);
    $("iLTax").textContent = fmt(c.tax);
    $("iLTip").textContent = fmt(c.tip);
    const ul = $("iSplit"); ul.innerHTML = "";
    if (!c.rows.length) { ul.innerHTML = '<li class="empty">Add people to see the split.</li>'; return; }
    c.rows.forEach((r) => {
      const li = document.createElement("li");
      const s = document.createElement("span"); s.textContent = r.name;
      const sm = document.createElement("small"); sm.className = "muted"; sm.textContent = "  items " + fmt(r.items).replace(state.currency + " ", "");
      s.appendChild(sm);
      const b = document.createElement("b"); b.textContent = fmt(r.total);
      li.append(s, b); ul.appendChild(li);
    });
  }
  function renderItems() { renderItemPeople(); renderItemList(); renderItemsResult(); }
  function itemsSummary() {
    const c = itemsCalc();
    const L = ["SplitSnap · " + (I().name.trim() || "Itemized receipt"), "------------------------"];
    I().items.forEach((it) => {
      const names = it.shares.length ? I().people.filter((p) => it.shares.includes(p.id)).map((p) => p.name).join(", ") : "everyone";
      L.push("• " + it.name + ((+it.qty || 1) > 1 ? " × " + it.qty : "") + ": " + fmt(itemAmount(it)) + " (" + names + ")");
    });
    L.push("", "Items: " + fmt(c.sub));
    if (c.tax) L.push("Tax (" + num(I().tax) + "%): " + fmt(c.tax));
    if (c.tip) L.push("Tip (" + num(I().tip) + "%): " + fmt(c.tip));
    L.push("Total: " + fmt(c.total), "", "Each person owes:");
    c.rows.forEach((r) => L.push("• " + r.name + ": " + fmt(r.total)));
    L.push("", "Calculated with SplitSnap by Jonidge");
    return L.join("\n");
  }
  function itemsCsv() {
    const c = itemsCalc();
    const rows = [["Person", "Items share", "Tax share", "Tip share", "Total owed", "Currency"]];
    c.rows.forEach((r) => rows.push([r.name, r.items.toFixed(dec()), r.tax.toFixed(dec()), r.tip.toFixed(dec()), r.total.toFixed(dec()), state.currency]));
    rows.push([]);
    rows.push(["Item", "Qty", "Price", "Amount", "Shared by"]);
    I().items.forEach((it) => rows.push([it.name, String(+it.qty || 1), num(it.price).toFixed(dec()), itemAmount(it).toFixed(dec()), it.shares.length ? I().people.filter((p) => it.shares.includes(p.id)).map((p) => p.name).join("; ") : "everyone"]));
    return rows;
  }

  // ---------------- TRIP ----------------
  const TR = () => state.trip;
  let editingExp = null;
  let shareSel = new Set();
  function renderTripPeople() {
    const box = $("tPeople"); box.innerHTML = "";
    if (!TR().people.length) { const s = document.createElement("span"); s.className = "muted small"; s.textContent = "Add the members of your group."; box.appendChild(s); }
    TR().people.forEach((p, i) => {
      const c = document.createElement("span"); c.className = "pchip"; c.style.setProperty("--c", personColor(i));
      c.innerHTML = '<span class="dot"></span><span class="nm"></span><button type="button" class="x" aria-label="Remove member">✕</button>';
      c.querySelector(".nm").textContent = p.name;
      c.querySelector(".x").addEventListener("click", () => {
        const used = TR().expenses.some((e) => e.payer === p.id || e.shares.includes(p.id));
        if (used) { toast("Remove this member's expenses first"); return; }
        TR().people = TR().people.filter((x) => x.id !== p.id);
        shareSel.delete(p.id);
        save(); renderTrip();
      });
      box.appendChild(c);
    });
    const ps = $("tExpPayer"); const prev = ps.value; ps.innerHTML = "";
    TR().people.forEach((p) => { const o = document.createElement("option"); o.value = p.id; o.textContent = p.name; ps.appendChild(o); });
    if (TR().people.some((p) => p.id === prev)) ps.value = prev;
    renderShareSel();
  }
  function renderShareSel() {
    const box = $("tExpShares"); box.innerHTML = "";
    const ids = TR().people.map((p) => p.id);
    shareSel = new Set([...shareSel].filter((id) => ids.includes(id)));
    TR().people.forEach((p, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "pchip"; b.style.setProperty("--c", personColor(i));
      b.textContent = p.name;
      b.setAttribute("aria-pressed", String(shareSel.has(p.id)));
      b.addEventListener("click", () => { if (shareSel.has(p.id)) shareSel.delete(p.id); else shareSel.add(p.id); renderShareSel(); });
      box.appendChild(b);
    });
  }
  const pname = (id) => { const p = TR().people.find((x) => x.id === id); return p ? p.name : "?"; };
  function renderExpenses() {
    const ul = $("tExpenses"); ul.innerHTML = "";
    $("tExpCount").textContent = TR().expenses.length + (TR().expenses.length === 1 ? " expense" : " expenses");
    if (!TR().expenses.length) { ul.innerHTML = '<li class="empty muted">No expenses yet.</li>'; return; }
    TR().expenses.slice().reverse().forEach((e) => {
      const li = document.createElement("li");
      const cat = CATS.find((c) => c.id === e.cat) || CATS[6];
      const info = document.createElement("div"); info.className = "info";
      const b = document.createElement("b"); b.textContent = cat.icon + " " + (e.desc || cat.name);
      const sm = document.createElement("small");
      sm.innerHTML = '<span class="cat-tag"></span>';
      sm.querySelector(".cat-tag").textContent = cat.name;
      sm.appendChild(document.createTextNode(pname(e.payer) + " paid · split between " + (e.shares.length === TR().people.length ? "everyone" : e.shares.map(pname).join(", "))));
      info.append(b, sm);
      const amt = document.createElement("span"); amt.className = "amt"; amt.textContent = fmt(e.amount);
      const ed = document.createElement("button"); ed.type = "button"; ed.className = "icon-mini"; ed.textContent = "✎"; ed.setAttribute("aria-label", "Edit expense");
      ed.addEventListener("click", () => startEditExp(e));
      const del = document.createElement("button"); del.type = "button"; del.className = "icon-mini"; del.textContent = "✕"; del.setAttribute("aria-label", "Delete expense");
      del.addEventListener("click", () => { TR().expenses = TR().expenses.filter((x) => x.id !== e.id); if (editingExp === e.id) cancelEditExp(); save(); renderTrip(); });
      li.append(info, amt, ed, del); ul.appendChild(li);
    });
  }
  function startEditExp(e) {
    editingExp = e.id;
    $("tExpDesc").value = e.desc; $("tExpAmount").value = String(e.amount); $("tExpPayer").value = e.payer; $("tExpCat").value = e.cat;
    shareSel = new Set(e.shares); renderShareSel();
    $("tExpTitle").textContent = "Edit expense"; $("tExpSubmit").textContent = "Save changes"; $("tExpCancel").hidden = false;
    $("tExpDesc").focus();
  }
  function cancelEditExp() {
    editingExp = null;
    $("tExpForm").reset(); $("tExpTitle").textContent = "Add expense"; $("tExpSubmit").textContent = "Add expense"; $("tExpCancel").hidden = true;
    shareSel = new Set(TR().people.map((p) => p.id)); renderShareSel();
  }
  function tripCalc() {
    const people = TR().people;
    const f = Math.pow(10, dec());
    const bal = {}; people.forEach((p) => (bal[p.id] = 0));
    let total = 0;
    const cats = {};
    TR().expenses.forEach((e) => {
      const shares = e.shares.filter((id) => bal[id] !== undefined);
      if (!shares.length || bal[e.payer] === undefined) return;
      total += e.amount;
      cats[e.cat] = (cats[e.cat] || 0) + e.amount;
      bal[e.payer] += Math.round(e.amount * f);
      const parts = allocate(e.amount, shares.map(() => 1));
      shares.forEach((id, k) => { bal[id] -= Math.round(parts[k] * f); });
    });
    const balances = people.map((p) => ({ id: p.id, name: p.name, cents: bal[p.id] }));
    return { total, balances, cats, transfers: settle(balances) };
  }
  // Settlement plan: clear exact matches first, then settle the largest debts against the
  // largest credits. Produces at most n-1 transfers, and nobody passes money through.
  function settleGreedy(balances) {
    const d = balances.filter((x) => x.cents < 0).map((x) => ({ id: x.id, name: x.name, c: -x.cents }));
    const cr = balances.filter((x) => x.cents > 0).map((x) => ({ id: x.id, name: x.name, c: x.cents }));
    const out = [];
    for (const dd of d) {
      if (dd.c === 0) continue;
      const m = cr.find((x) => x.c === dd.c);
      if (m) { out.push({ from: dd, to: m, amount: dd.c }); dd.c = 0; m.c = 0; }
    }
    d.sort((a, b) => b.c - a.c);
    cr.sort((a, b) => b.c - a.c);
    let i = 0, j = 0;
    while (i < d.length && j < cr.length) {
      if (d[i].c === 0) { i++; continue; }
      if (cr[j].c === 0) { j++; continue; }
      const amt = Math.min(d[i].c, cr[j].c);
      out.push({ from: d[i], to: cr[j], amount: amt });
      d[i].c -= amt; cr[j].c -= amt;
    }
    return out;
  }
  // Minimal-transfer settlement: split people into as many zero-sum groups as possible,
  // then settle each group. Minimum transfers = people with non-zero balance − groups.
  function settle(balances) {
    const nz = balances.filter((b) => b.cents !== 0);
    const n = nz.length;
    if (n <= 1) return [];
    if (n > 14) return settleGreedy(balances);
    const full = (1 << n) - 1;
    const sum = new Array(1 << n).fill(0);
    for (let m = 1; m <= full; m++) {
      const bit = m & -m;
      const i = Math.log2(bit);
      sum[m] = sum[m ^ bit] + nz[i].cents;
    }
    const zero = [];
    for (let m = 1; m <= full; m++) if (sum[m] === 0) zero.push(m);
    const memo = new Map();
    function best(mask) {
      if (mask === 0) return 0;
      if (memo.has(mask)) return memo.get(mask);
      const low = mask & -mask;
      let b = 1;
      for (const z of zero) {
        if ((z & low) && (z & mask) === z) b = Math.max(b, 1 + best(mask ^ z));
      }
      memo.set(mask, b);
      return b;
    }
    // reconstruct groups
    const groups = [];
    let mask = full;
    while (mask) {
      const low = mask & -mask;
      let chosen = mask; // fallback whole remainder if no zero subset split found beyond greedy
      let found = false;
      for (const z of zero) {
        if ((z & low) && (z & mask) === z && 1 + best(mask ^ z) === best(mask)) { chosen = z; found = true; break; }
      }
      if (!found) chosen = mask;
      const g = [];
      for (let i = 0; i < n; i++) if (chosen & (1 << i)) g.push(nz[i]);
      groups.push(g);
      mask ^= chosen;
    }
    const out = [];
    groups.forEach((g) => settleGreedy(g).forEach((t) => out.push(t)));
    return out;
  }
  const fromCents = (c) => c / Math.pow(10, dec());
  function renderTripResult() {
    const c = tripCalc();
    $("tTotal").textContent = fmt(c.total);
    const bl = $("tBalances"); bl.innerHTML = "";
    if (!c.balances.length) bl.innerHTML = '<li class="empty">Add members to start.</li>';
    c.balances.forEach((b) => {
      const li = document.createElement("li");
      const s = document.createElement("span"); s.textContent = b.name;
      const v = document.createElement("b");
      const amt = fromCents(b.cents);
      v.textContent = b.cents > 0 ? "gets back " + fmt(amt) : b.cents < 0 ? "owes " + fmt(-amt) : "settled";
      v.className = b.cents > 0 ? "pos" : b.cents < 0 ? "neg" : "muted";
      li.append(s, v); bl.appendChild(li);
    });
    const st = $("tSettle"); st.innerHTML = "";
    if (!c.transfers.length) st.innerHTML = '<li class="empty">All settled up ✨</li>';
    c.transfers.forEach((t) => {
      const li = document.createElement("li");
      const s = document.createElement("span"); s.textContent = t.from.name + " → " + t.to.name;
      const v = document.createElement("b"); v.textContent = fmt(fromCents(t.amount));
      li.append(s, v); st.appendChild(li);
    });
    const cl = $("tCats"); cl.innerHTML = "";
    const keys = Object.keys(c.cats);
    if (!keys.length) cl.innerHTML = '<li class="empty">No expenses yet.</li>';
    keys.sort((a, b) => c.cats[b] - c.cats[a]).forEach((k) => {
      const cat = CATS.find((x) => x.id === k) || CATS[6];
      const li = document.createElement("li");
      const s = document.createElement("span"); s.textContent = cat.icon + " " + cat.name;
      const v = document.createElement("b"); v.textContent = fmt(c.cats[k]) + " · " + Math.round((c.cats[k] / c.total) * 100) + "%";
      li.append(s, v); cl.appendChild(li);
    });
  }
  function renderTrip() { renderTripPeople(); renderExpenses(); renderTripResult(); }
  function tripSummary() {
    const c = tripCalc();
    const L = ["SplitSnap · " + (TR().name.trim() || "Group trip"), "------------------------", "Trip total: " + fmt(c.total), "Members: " + TR().people.map((p) => p.name).join(", "), "", "Expenses:"];
    TR().expenses.forEach((e) => L.push("• " + (e.desc || "Expense") + ": " + fmt(e.amount) + " (paid by " + pname(e.payer) + ")"));
    L.push("", "Balances:");
    c.balances.forEach((b) => { const a = fromCents(b.cents); L.push("• " + b.name + ": " + (b.cents > 0 ? "gets back " + fmt(a) : b.cents < 0 ? "owes " + fmt(-a) : "settled")); });
    L.push("", "Who owes whom:");
    if (!c.transfers.length) L.push("• All settled up");
    c.transfers.forEach((t) => L.push("• " + t.from.name + " → " + t.to.name + ": " + fmt(fromCents(t.amount))));
    L.push("", "Calculated with SplitSnap by Jonidge");
    return L.join("\n");
  }
  function tripCsv() {
    const c = tripCalc();
    const rows = [["Description", "Category", "Amount", "Currency", "Paid by", "Shared by"]];
    TR().expenses.forEach((e) => { const cat = CATS.find((x) => x.id === e.cat) || CATS[6]; rows.push([e.desc, cat.name, e.amount.toFixed(dec()), state.currency, pname(e.payer), e.shares.map(pname).join("; ")]); });
    rows.push([]); rows.push(["Member", "Balance"]);
    c.balances.forEach((b) => rows.push([b.name, fromCents(b.cents).toFixed(dec())]));
    rows.push([]); rows.push(["From", "To", "Amount"]);
    c.transfers.forEach((t) => rows.push([t.from.name, t.to.name, fromCents(t.amount).toFixed(dec())]));
    return rows;
  }

  // ---------------- history ----------------
  function addHistory(entry) {
    if (!isPro() && state.history.length >= FREE_HISTORY) { openPaywall("Unlimited saved history (free tier keeps " + FREE_HISTORY + ")"); return; }
    state.history.unshift(Object.assign({ id: uid(), ts: Date.now(), currency: state.currency }, entry));
    save(); renderHistory(); toast("Saved");
  }
  function renderHistory() {
    const ul = $("history"); ul.innerHTML = "";
    $("histCount").textContent = state.history.length + " saved" + (!isPro() ? " · " + Math.min(state.history.length, FREE_HISTORY) + "/" + FREE_HISTORY + " free" : "");
    if (!state.history.length) { ul.innerHTML = '<li class="empty">Nothing saved yet. Save a bill, receipt or trip to find it here.</li>'; return; }
    state.history.forEach((h) => {
      const li = document.createElement("li");
      const info = document.createElement("button"); info.type = "button"; info.className = "info";
      const b = document.createElement("b"); b.textContent = h.name;
      const sm = document.createElement("small");
      const d = new Date(h.ts);
      sm.textContent = ({ quick: "Quick bill", items: "Itemized receipt", trip: "Group trip" })[h.type] + " · " + d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
      info.append(b, sm);
      info.addEventListener("click", () => loadHistory(h));
      const amt = document.createElement("span"); amt.className = "amt"; amt.textContent = h.currency + " " + Number(h.total).toFixed((CURRENCIES.find((c) => c.code === h.currency) || { d: 2 }).d);
      const del = document.createElement("button"); del.type = "button"; del.className = "icon-mini"; del.textContent = "✕"; del.setAttribute("aria-label", "Delete saved entry");
      del.addEventListener("click", () => { state.history = state.history.filter((x) => x.id !== h.id); save(); renderHistory(); });
      li.append(info, amt, del); ul.appendChild(li);
    });
  }
  function loadHistory(h) {
    const snap = structuredClone(h.snapshot);
    if (h.currency) state.currency = h.currency;
    if (h.type === "quick") { state.quick = snap; $("qSub").value = snap.sub; $("qTax").value = snap.tax; $("qPeople").value = snap.people; }
    if (h.type === "items") { state.items = snap; $("iName").value = snap.name; $("iTax").value = snap.tax; $("iTip").value = snap.tip; }
    if (h.type === "trip") { state.trip = snap; $("tName").value = snap.name; }
    save(); syncCurrency(); setTab(h.type); renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast("Loaded " + h.name);
  }

  // ---------------- common UI ----------------
  let toastTimer = 0;
  function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400); }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); toast("Summary copied"); return; } catch (e) {}
    try {
      const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); toast("Summary copied");
    } catch (e) { toast("Copy isn't available here"); }
  }
  function downloadCsv(rows, filename) {
    if (!isPro()) { openPaywall("CSV export"); return; }
    const csv = rows.map((r) => r.map((c) => { const s = String(c == null ? "" : c); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(",")).join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast("CSV exported");
  }
  let lastFocus = null;
  function openModal(id) { lastFocus = document.activeElement; $(id).hidden = false; }
  function closeModal(id) { $(id).hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
  function setTab(t) {
    state.tab = t; save();
    document.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
    ["quick", "items", "trip"].forEach((k) => { $("panel-" + k).hidden = k !== t; });
  }
  function syncCurrency() { $("currency").value = state.currency; }
  function renderAll() { renderQuick(); renderItems(); renderTrip(); renderHistory(); renderThemes(); }

  function renderThemes() {
    const g = $("themeGrid"); g.innerHTML = "";
    THEMES.forEach((t) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "theme-swatch"; b.setAttribute("aria-pressed", String(t.id === state.theme));
      const i = document.createElement("i"); i.style.background = "linear-gradient(135deg," + t.c[0] + " 0 50%," + t.c[1] + " 50% 75%," + t.c[2] + " 75%)";
      b.appendChild(i);
      const s = document.createElement("span"); s.textContent = t.name; b.appendChild(s);
      if (t.pro && !isPro()) { const p = document.createElement("span"); p.className = "pro-badge"; p.textContent = "PRO"; b.appendChild(p); }
      if (t.friend) { b.classList.add("friend-swatch"); const p = document.createElement("span"); p.className = "pro-badge"; p.textContent = friendPack ? "FRIEND" : "🎁"; b.appendChild(p); }
      b.addEventListener("click", () => { if (t.friend && !friendPack) { toast("Friend Pack theme: share an invite or redeem a friend code to unlock."); return; } if (t.pro && !isPro()) return openPaywall(t.name + " theme"); applyTheme(t.id); renderThemes(); });
      g.appendChild(b);
    });
  }
  function applyTheme(id) {
    const t = THEMES.find((x) => x.id === id) || THEMES[0];
    if ((t.pro && !isPro()) || (t.friend && !friendPack)) id = "mint";
    state.theme = id; save();
    if (id === "mint") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", id);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", (THEMES.find((x) => x.id === id) || THEMES[0]).c[2]);
  }

  // ---------------- monetization ----------------
  const SLUG = "split-snap";
  function buildMonetizationUI() {
    $("proModal").querySelector(".modal").innerHTML = '<div class="modal-head"><h3 id="proTitle">SplitSnap Pro</h3><button class="icon-btn" type="button" data-close="proModal" aria-label="Close">✕</button></div>' +
      '<p class="pay-lead" id="payLead">Unlock every theme, CSV exports and unlimited saved history.</p>' +
      '<ul class="pro-list">' +
      '<li><span>🎨</span><div><b>All 8 color themes</b><small>Free tier includes 3 themes</small></div></li>' +
      '<li><span>🗂️</span><div><b>Unlimited saved bills, receipts &amp; trips</b><small>Free tier keeps the ' + FREE_HISTORY + ' most recent saves open for new ones</small></div></li>' +
      '<li><span>📊</span><div><b>CSV export</b><small>Open receipts and trip ledgers in any spreadsheet</small></div></li>' +
      '<li><span>🚫</span><div><b>No ads</b><small>A clean calculator screen</small></div></li>' +
      '</ul>' +
      '<div class="plans" role="radiogroup" aria-label="Plan">' +
      '<button type="button" class="plan" data-plan="monthly" role="radio" aria-checked="false"><b>Monthly</b><span class="price">$2.99</span><small>per month</small></button>' +
      '<button type="button" class="plan best" data-plan="yearly" role="radio" aria-checked="true"><em>Best Value</em><b>Yearly</b><span class="price">$14.99</span><small>per year</small></button>' +
      '<button type="button" class="plan" data-plan="lifetime" role="radio" aria-checked="false"><b>Lifetime</b><span class="price">$29.99</span><small>one-time</small></button>' +
      '</div>' +
      '<button class="btn btn-primary pay-cta" id="payCta" type="button">Continue with Yearly</button>' +
      '<div class="pay-links"><button class="link-btn" id="restoreBtn" type="button">Restore Purchases</button></div>' +
      '<div class="demo-box"><label class="switch"><input type="checkbox" id="demoPro"><span></span> Demo Mode on Web: Toggle Pro Preview</label><small class="muted">Preview only — no billing, no purchase.</small></div>' +
      '<p class="pay-legal muted"><a href="../../' + SLUG + '/privacy/">Privacy Policy</a> · <a href="../../' + SLUG + '/terms/">Terms</a></p>';
    $("proModal").querySelector("[data-close]").addEventListener("click", () => closeModal("proModal"));

    const ad = document.createElement("div"); ad.className = "ad-slot"; ad.id = "adSlot";
    ad.innerHTML = '<span>Ad Space — Free Tier · Remove with Pro</span><button type="button" class="link-btn" id="adRemove">Go Pro</button>';
    document.body.appendChild(ad);

    const info = document.createElement("section"); info.className = "card info-card history-card"; info.id = "settingsInfo";
    info.innerHTML = '<h3>Settings &amp; info</h3>' +
      '<div class="info-row"><span>Plan</span><b id="planLabel">Free</b></div>' +
      '<div class="info-actions"><button class="btn" id="infoPro" type="button">SplitSnap Pro</button><button class="btn" id="infoRestore" type="button">Restore Purchases</button></div>' +
      '<p class="info-links"><a href="../../' + SLUG + '/privacy/">Privacy Policy</a> · <a href="../../' + SLUG + '/terms/">Terms</a> · <a href="mailto:jonidge@yahoo.com">jonidge@yahoo.com</a></p>' +
      '<p class="muted small">SplitSnap by Jonidge · An offline calculator for splitting shared costs. Not a payment or banking service. Your data stays on this device.</p>';
    document.querySelector("main").appendChild(info);
  }
  let selectedPlan = "yearly";
  function openPaywall(reason) { $("payLead").textContent = reason ? reason + " is part of SplitSnap Pro." : "Unlock every theme, CSV exports and unlimited saved history."; $("demoPro").checked = isPro(); openModal("proModal"); }
  function setPro(on, source) {
    state.pro = !!on; save(); applyTheme(state.theme); applyProUI();
    window.dispatchEvent(new CustomEvent("jonidge:prochange", { detail: { pro: state.pro, source: source || "app" } }));
  }
  function applyProUI() {
    const pro = isPro();
    $("adSlot").hidden = pro;
    document.body.classList.toggle("has-ad", !pro);
    $("planLabel").textContent = pro ? "Pro (preview)" : "Free";
    $("proBtn").textContent = pro ? "Pro ✓" : "Pro";
    const dp = $("demoPro"); if (dp) dp.checked = pro;
    [$("iCsv"), $("tCsv")].forEach((b) => { b.innerHTML = "Export CSV" + (pro ? "" : ' <span class="pro-badge">PRO</span>'); });
    renderThemes(); renderHistory();
  }
  function restore() {
    let stored = false;
    try { stored = !!JSON.parse(localStorage.getItem(KEY) || "{}").pro; } catch (e) {}
    if (stored || isPro()) { setPro(true, "restore"); toast("Pro preview restored"); }
    else toast("No previous purchase found on this device (demo)");
  }

  // ---------------- events ----------------
  function bind() {
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) closeModal(m.id); }));
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-close]"); if (b) closeModal(b.dataset.close); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.querySelectorAll(".modal-backdrop").forEach((m) => { if (!m.hidden) closeModal(m.id); }); });
    document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));

    const cs = $("currency");
    CURRENCIES.forEach((c) => { const o = document.createElement("option"); o.value = c.code; o.textContent = c.code; o.title = c.name; cs.appendChild(o); });
    cs.addEventListener("change", () => { state.currency = cs.value; if (dec() === 0 && state.quick.round.endsWith("05")) state.quick.round = "none"; save(); renderAll(); });

    // quick
    $("qSub").addEventListener("input", (e) => { state.quick.sub = e.target.value; save(); renderQuickResult(); });
    $("qTax").addEventListener("input", (e) => { state.quick.tax = e.target.value; save(); renderQuickResult(); });
    $("qPeople").addEventListener("input", (e) => { state.quick.people = clamp(Math.round(+e.target.value || 1), 1, 99); save(); renderUneven(); renderQuickResult(); });
    $("qTipCustom").addEventListener("input", (e) => { if (e.target.value !== "") state.quick.tip = Math.max(0, num(e.target.value)); save(); renderQuick(); });
    document.querySelectorAll("#qTipBase button").forEach((b) => b.addEventListener("click", () => { state.quick.tipBase = b.dataset.v; save(); renderQuick(); }));
    $("qCopy").addEventListener("click", () => copyText(quickSummary()));
    $("qSave").addEventListener("click", () => { const c = quickCalc(); addHistory({ type: "quick", name: "Bill " + fmt(c.total) + " · " + c.n + " people", total: c.total, snapshot: structuredClone(state.quick) }); });

    // items
    $("iName").addEventListener("input", (e) => { I().name = e.target.value; save(); });
    $("iPersonForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const n = $("iPersonName").value.trim(); if (!n) return;
      if (I().people.some((p) => p.name.toLowerCase() === n.toLowerCase())) { toast("That name is already on the receipt"); return; }
      I().people.push({ id: uid(), name: n }); $("iPersonName").value = ""; save(); renderItems();
    });
    $("iItemForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const price = num($("iItemPrice").value);
      if (!(price > 0)) { toast("Enter an item price"); return; }
      if (!I().people.length) { toast("Add people first"); return; }
      I().items.push({ id: uid(), name: $("iItemName").value.trim() || "Item " + (I().items.length + 1), price, qty: clamp(Math.round(+$("iItemQty").value || 1), 1, 99), shares: [] });
      $("iItemName").value = ""; $("iItemPrice").value = ""; $("iItemQty").value = "1"; save(); renderItems();
    });
    $("iTax").addEventListener("input", (e) => { I().tax = e.target.value; save(); renderItemsResult(); });
    $("iTip").addEventListener("input", (e) => { I().tip = e.target.value; save(); renderItemsResult(); });
    $("iCopy").addEventListener("click", () => copyText(itemsSummary()));
    $("iCsv").addEventListener("click", () => downloadCsv(itemsCsv(), "splitsnap-receipt.csv"));
    $("iSave").addEventListener("click", () => { const c = itemsCalc(); addHistory({ type: "items", name: I().name.trim() || "Receipt " + fmt(c.total), total: c.total, snapshot: structuredClone(I()) }); });

    // trip
    const catSel = $("tExpCat");
    CATS.forEach((c) => { const o = document.createElement("option"); o.value = c.id; o.textContent = c.icon + " " + c.name; catSel.appendChild(o); });
    $("tName").addEventListener("input", (e) => { TR().name = e.target.value; save(); });
    $("tPersonForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const n = $("tPersonName").value.trim(); if (!n) return;
      if (TR().people.some((p) => p.name.toLowerCase() === n.toLowerCase())) { toast("That member is already in the group"); return; }
      const p = { id: uid(), name: n };
      TR().people.push(p); shareSel.add(p.id); $("tPersonName").value = ""; save(); renderTrip();
    });
    $("tAllBtn").addEventListener("click", () => { const all = TR().people.every((p) => shareSel.has(p.id)); shareSel = all ? new Set() : new Set(TR().people.map((p) => p.id)); renderShareSel(); });
    $("tExpForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const amount = num($("tExpAmount").value);
      if (!(amount > 0)) { toast("Enter an amount"); return; }
      if (TR().people.length < 1) { toast("Add members first"); return; }
      const shares = TR().people.filter((p) => shareSel.has(p.id)).map((p) => p.id);
      if (!shares.length) { toast("Choose who shares this expense"); return; }
      const data = { desc: $("tExpDesc").value.trim(), amount, payer: $("tExpPayer").value || TR().people[0].id, cat: $("tExpCat").value || "other", shares };
      if (editingExp) { const ex = TR().expenses.find((x) => x.id === editingExp); if (ex) Object.assign(ex, data); }
      else TR().expenses.push(Object.assign({ id: uid() }, data));
      cancelEditExp(); save(); renderTrip();
    });
    $("tExpCancel").addEventListener("click", cancelEditExp);
    $("tCopy").addEventListener("click", () => copyText(tripSummary()));
    $("tCsv").addEventListener("click", () => downloadCsv(tripCsv(), "splitsnap-trip.csv"));
    $("tSave").addEventListener("click", () => { const c = tripCalc(); addHistory({ type: "trip", name: TR().name.trim() || "Trip " + fmt(c.total), total: c.total, snapshot: structuredClone(TR()) }); });
    $("tNew").addEventListener("click", () => { state.trip = { name: "", people: [], expenses: [] }; $("tName").value = ""; cancelEditExp(); save(); renderTrip(); toast("New trip started"); });

    $("themeBtn").addEventListener("click", () => { renderThemes(); openModal("themeModal"); });
    $("proBtn").addEventListener("click", () => openPaywall());
    document.querySelectorAll(".plan").forEach((p) => p.addEventListener("click", () => {
      selectedPlan = p.dataset.plan;
      document.querySelectorAll(".plan").forEach((x) => x.setAttribute("aria-checked", String(x === p)));
      $("payCta").textContent = "Continue with " + p.querySelector("b").textContent;
    }));
    $("payCta").addEventListener("click", () => window.JonidgeMonetization.purchase(selectedPlan));
    $("restoreBtn").addEventListener("click", restore);
    $("infoRestore").addEventListener("click", restore);
    $("infoPro").addEventListener("click", () => openPaywall());
    $("adRemove").addEventListener("click", () => openPaywall("Removing ads"));
    $("demoPro").addEventListener("change", (e) => { setPro(e.target.checked, "demo"); toast(e.target.checked ? "Pro preview ON" : "Pro preview OFF — Free tier"); });
  }

  // init
  buildMonetizationUI();
  bind();
  applyTheme(state.theme);
  syncCurrency();
  $("qSub").value = state.quick.sub; $("qTax").value = state.quick.tax; $("qPeople").value = quickPeople();
  $("iName").value = I().name; $("iTax").value = I().tax; $("iTip").value = I().tip;
  $("tName").value = TR().name;
  shareSel = new Set(TR().people.map((p) => p.id));
  setTab(["quick", "items", "trip"].includes(state.tab) ? state.tab : "quick");
  renderAll();
  applyProUI();

  window.SplitSnap = {
    counts: () => ({ currencies: CURRENCIES.length, themes: THEMES.filter((t) => !t.friend).length, friendThemes: THEMES.filter((t) => t.friend).length, trips: (state.trips || []).length }),
    api: {
      $, state: () => state, save, isPro, openPaywall, toast, uid, fmt, dec, num, CURRENCIES, REF_RATES, THEMES, CATS,
      renderAll, renderTrip, tripCalc, tripSummary, tripCsv, settle, fromCents, pname, applyTheme, renderThemes,
      TR: () => TR(),
      switchTrip: (id) => { if (!state.trips.some((t) => t.id === id)) return; state.activeTrip = id; state.trip = state.trips.find((t) => t.id === id); save(); $("tName").value = state.trip.name || ""; renderAll(); },
      friendPack: () => friendPack,
      setFriendPack: (on) => { friendPack = !!on; try { localStorage.setItem(FRIEND_KEY, friendPack ? "1" : "0"); } catch (e) {} renderThemes(); },
    }
  };
  window.JonidgeMonetization = {
    app: SLUG, isPro,
    setProPreview: (on) => setPro(!!on, "hook"),
    purchase: (plan) => {
      window.dispatchEvent(new CustomEvent("jonidge:purchase", { detail: { app: SLUG, plan } }));
      toast("Demo mode: purchases aren't active on the web. Use the Pro Preview switch to try Pro.");
      return Promise.resolve({ ok: false, demo: true, plan });
    },
    restorePurchases: () => { restore(); return Promise.resolve({ pro: isPro(), demo: true }); },
    showPaywall: () => openPaywall(),
    adSlot: () => $("adSlot"),
  };
  Object.assign(window.SplitSnap, { getState: () => state, quickCalc, itemsCalc, tripCalc, quickSummary, itemsSummary, tripSummary });
})();

// Offline support: cache the app shell (relative paths, works under any subfolder)
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
