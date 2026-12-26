/* SplitSnap expansion: trips, recurring expenses, payment notes, reference rates, exports, share codes, Friend Pack */
(() => {
  "use strict";
  const SS = window.SplitSnap;
  if (!SS || !SS.api) return;
  const A = SS.api;
  const $ = (id) => document.getElementById(id);
  const st = () => A.state();
  const toast = A.toast;

  function trips() { return st().trips || []; }
  function active() { return A.TR(); }

  function renderTrips() {
    const sel = $("tripSel");
    const cur = st().activeTrip;
    sel.innerHTML = "";
    trips().forEach((t, i) => {
      const o = document.createElement("option");
      o.value = t.id;
      o.textContent = (t.name || "").trim() || ("Trip " + (i + 1));
      sel.appendChild(o);
    });
    sel.value = cur;
    $("tripCount").textContent = trips().length + (trips().length === 1 ? " trip" : " trips");
  }
  $("tripSel").addEventListener("change", () => { A.switchTrip($("tripSel").value); renderExtras(); });
  $("tripAddBtn").addEventListener("click", () => {
    if (!A.isPro() && trips().length >= 2) { A.openPaywall("More than 2 trips"); return; }
    const t = { id: A.uid(), name: "", people: [], expenses: [], recurring: [] };
    trips().push(t);
    A.switchTrip(t.id);
    renderExtras();
    toast("New trip created");
  });
  $("tripDupBtn").addEventListener("click", () => {
    if (!A.isPro() && trips().length >= 2) { A.openPaywall("More than 2 trips"); return; }
    const src = active();
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = A.uid();
    copy.name = ((src.name || "Trip").trim() + " copy").slice(0, 40);
    trips().push(copy);
    A.switchTrip(copy.id);
    renderExtras();
    toast("Trip duplicated");
  });
  $("tripDelBtn").addEventListener("click", () => {
    if (trips().length <= 1) { toast("Keep at least one trip."); return; }
    const id = st().activeTrip;
    st().trips = trips().filter((t) => t.id !== id);
    A.switchTrip(st().trips[0].id);
    renderExtras();
    toast("Trip deleted");
  });

  function renderRecurring() {
    const t = active();
    if (!Array.isArray(t.recurring)) t.recurring = [];
    $("recCount").textContent = String(t.recurring.length);
    const ul = $("recList"); ul.innerHTML = "";
    if (!t.recurring.length) { ul.innerHTML = '<li class="muted">No recurring expenses on this trip.</li>'; return; }
    t.recurring.forEach((r) => {
      const li = document.createElement("li");
      const s = document.createElement("span");
      s.textContent = r.desc + " · " + A.fmt(r.amount) + " · " + r.every;
      const add = document.createElement("button"); add.type = "button"; add.className = "btn btn-ghost small-btn"; add.textContent = "Add this period";
      add.addEventListener("click", () => {
        const people = t.people;
        if (!people.length) { toast("Add members first."); return; }
        t.expenses.push({ id: A.uid(), desc: r.desc, amount: r.amount, payer: r.payer && people.some((p) => p.id === r.payer) ? r.payer : people[0].id, shares: people.map((p) => p.id), cat: r.cat || "other" });
        A.save(); A.renderTrip(); toast("Added “" + r.desc + "” to this trip");
      });
      const del = document.createElement("button"); del.type = "button"; del.className = "btn btn-ghost small-btn"; del.textContent = "Remove";
      del.addEventListener("click", () => { t.recurring = t.recurring.filter((x) => x.id !== r.id); A.save(); renderRecurring(); });
      li.append(s, add, del); ul.appendChild(li);
    });
  }
  $("recAddBtn").addEventListener("click", () => {
    const t = active();
    const desc = $("recDesc").value.trim();
    const amount = A.num($("recAmount").value);
    if (!desc || !(amount > 0)) { toast("Enter a description and an amount."); return; }
    if (!Array.isArray(t.recurring)) t.recurring = [];
    const payer = t.people[0] ? t.people[0].id : null;
    t.recurring.push({ id: A.uid(), desc: desc.slice(0, 40), amount, every: $("recEvery").value, payer, cat: "other" });
    $("recDesc").value = ""; $("recAmount").value = "";
    A.save(); renderRecurring(); toast("Recurring expense saved");
  });

  function renderNotes() {
    const t = active();
    const ul = $("noteList"); ul.innerHTML = "";
    if (!t.people.length) { ul.innerHTML = '<li class="muted">Add members to the open trip to write payment notes.</li>'; return; }
    t.people.forEach((p) => {
      const li = document.createElement("li");
      const s = document.createElement("span"); s.textContent = p.name;
      const inp = document.createElement("input"); inp.type = "text"; inp.maxLength = 80; inp.value = p.note || "";
      inp.placeholder = "Payment note"; inp.setAttribute("aria-label", "Payment note for " + p.name);
      inp.addEventListener("change", () => { p.note = inp.value.trim().slice(0, 80); A.save(); });
      li.append(s, inp); ul.appendChild(li);
    });
  }

  function renderRates() {
    const s = st();
    if (!s.rates) s.rates = Object.assign({}, A.REF_RATES);
    const sel = $("rateFrom");
    const prev = sel.value || s.currency;
    sel.innerHTML = "";
    A.CURRENCIES.forEach((c) => { const o = document.createElement("option"); o.value = c.code; o.textContent = c.code + " · " + c.name; sel.appendChild(o); });
    sel.value = A.CURRENCIES.some((c) => c.code === prev) ? prev : s.currency;
    const grid = $("rateGrid"); grid.innerHTML = "";
    A.CURRENCIES.forEach((c) => {
      const lab = document.createElement("label");
      lab.textContent = c.code;
      const inp = document.createElement("input"); inp.type = "text"; inp.inputMode = "decimal";
      inp.value = String(s.rates[c.code] != null ? s.rates[c.code] : "");
      inp.setAttribute("aria-label", c.code + " reference rate");
      inp.addEventListener("change", () => {
        const v = A.num(inp.value);
        if (v > 0) { s.rates[c.code] = v; A.save(); showConv(); }
        else inp.value = String(s.rates[c.code]);
      });
      lab.appendChild(inp); grid.appendChild(lab);
    });
    showConv();
  }
  function showConv() {
    const s = st();
    const total = A.tripCalc().total || 0;
    const from = s.currency;
    const to = $("rateFrom").value || from;
    const rf = +s.rates[from] || 1, rt = +s.rates[to] || 1;
    const conv = total / rf * rt;
    $("rateOut").textContent = A.fmt(total) + " ≈ " + to + " " + conv.toFixed(2) + " (reference)";
  }
  $("rateFrom").addEventListener("change", showConv);
  $("ratesReset").addEventListener("click", () => { st().rates = Object.assign({}, A.REF_RATES); A.save(); renderRates(); toast("Reference rates reset"); });

  function summaryLines() {
    const t = active();
    const c = A.tripCalc();
    const L = ["SplitSnap · " + ((t.name || "").trim() || "Group trip"), "Trip total: " + A.fmt(c.total), "Members: " + t.people.map((p) => p.name).join(", "), ""];
    L.push("Balances:");
    c.balances.forEach((b) => L.push("• " + b.name + ": " + (b.cents > 0 ? "gets back " + A.fmt(A.fromCents(b.cents)) : b.cents < 0 ? "owes " + A.fmt(-A.fromCents(b.cents)) : "settled") + (noteOf(b.id) ? " — " + noteOf(b.id) : "")));
    L.push("", "Who owes whom (fewest transfers):");
    if (!c.transfers.length) L.push("• All settled up");
    c.transfers.forEach((x) => L.push("• " + x.from.name + " → " + x.to.name + ": " + A.fmt(A.fromCents(x.amount))));
    L.push("", "Not a payment or banking service.");
    return L;
  }
  function noteOf(id) { const p = active().people.find((x) => x.id === id); return p && p.note ? p.note : ""; }

  function drawCard() {
    const c = document.createElement("canvas");
    c.width = 1080; c.height = 1350;
    const ctx = c.getContext("2d");
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue("--bg").trim() || "#0d1f1c";
    const text = cs.getPropertyValue("--text").trim() || "#f4fff9";
    const accent = cs.getPropertyValue("--accent").trim() || "#4fd1a5";
    ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, c.width, 18);
    ctx.fillStyle = text; ctx.textAlign = "left";
    const lines = summaryLines();
    let y = 90;
    lines.forEach((ln, i) => {
      ctx.font = (i === 0 ? "700 48px" : "400 32px") + " system-ui, sans-serif";
      ctx.fillText(ln.slice(0, 62), 64, y);
      y += i === 0 ? 70 : 46;
    });
    ctx.font = "600 26px system-ui, sans-serif";
    ctx.fillStyle = accent;
    ctx.fillText("SplitSnap by Jonidge", 64, 1300);
    return c;
  }
  $("ssPngBtn").addEventListener("click", () => {
    const c = drawCard();
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "splitsnap-summary.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast("Summary image saved");
    }, "image/png");
  });
  $("ssPrintBtn").addEventListener("click", () => {
    const w = window.open("", "_blank");
    if (!w) { toast("Allow pop-ups to open the printable summary."); return; }
    const lines = summaryLines().map((l) => "<p>" + l.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[ch])) + "</p>").join("");
    w.document.write("<!doctype html><title>SplitSnap summary</title><body style='font-family:system-ui;padding:24px'>" + lines + "<script>window.print()<\/script></body>");
    w.document.close();
  });

  function b64urlEncode(str) { const bytes = new TextEncoder().encode(str); let bin = ""; bytes.forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlDecode(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length > 20000) throw new Error("bad");
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(b, (ch) => ch.charCodeAt(0)));
  }
  function makeCode() {
    const t = active();
    const idx = new Map(t.people.map((p, i) => [p.id, i]));
    return "SS1." + b64urlEncode(JSON.stringify({
      v: 1, n: t.name || "", cur: st().currency,
      p: t.people.map((p) => ({ n: p.name, o: p.note || "" })),
      e: t.expenses.slice(0, 200).map((e) => ({ d: e.desc, a: e.amount, p: idx.get(e.payer), s: e.shares.map((id) => idx.get(id)).filter((x) => x != null), c: e.cat })),
      r: (t.recurring || []).slice(0, 40).map((r) => ({ d: r.desc, a: r.amount, e: r.every }))
    }));
  }
  function parseCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 22000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/);
    if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    s = s.replace(/\s+/g, "");
    if (!s.startsWith("SS1.")) return null;
    try {
      const o = JSON.parse(b64urlDecode(s.slice(4)));
      if (!o || o.v !== 1 || !Array.isArray(o.p)) return null;
      return o;
    } catch (e) { return null; }
  }
  function importTrip(o) {
    if (!A.isPro() && trips().length >= 2) { A.openPaywall("More than 2 trips"); return false; }
    const people = o.p.filter((p) => p && typeof p.n === "string" && p.n.trim()).slice(0, 40).map((p) => ({ id: A.uid(), name: p.n.trim().slice(0, 24), note: typeof p.o === "string" ? p.o.slice(0, 80) : "" }));
    const expenses = (Array.isArray(o.e) ? o.e : []).slice(0, 200).map((e) => {
      if (!e || !(+e.a > 0)) return null;
      const payer = people[e.p] ? people[e.p].id : (people[0] && people[0].id);
      const shares = (Array.isArray(e.s) ? e.s : []).map((i) => people[i] && people[i].id).filter(Boolean);
      if (!payer || !shares.length) return null;
      return { id: A.uid(), desc: typeof e.d === "string" ? e.d.slice(0, 40) : "Expense", amount: +e.a, payer, shares, cat: typeof e.c === "string" ? e.c : "other" };
    }).filter(Boolean);
    const recurring = (Array.isArray(o.r) ? o.r : []).slice(0, 40).filter((r) => r && typeof r.d === "string" && +r.a > 0).map((r) => ({ id: A.uid(), desc: r.d.slice(0, 40), amount: +r.a, every: ["weekly", "monthly", "yearly"].includes(r.e) ? r.e : "monthly" }));
    const t = { id: A.uid(), name: (typeof o.n === "string" ? o.n : "Shared trip").slice(0, 40), people, expenses, recurring };
    trips().push(t);
    A.switchTrip(t.id);
    return true;
  }
  function preview(input) {
    const p = parseCode(input);
    $("ssSharePreview").textContent = p ? ((p.n || "Shared trip") + " · " + p.p.length + (p.p.length === 1 ? " member" : " members") + " · " + (Array.isArray(p.e) ? p.e.length : 0) + " expenses") : (String(input || "").trim() ? "This code could not be read." : "");
    return p;
  }
  $("ssMakeBtn").addEventListener("click", () => { $("ssShareOut").value = makeCode(); toast("Trip code created"); });
  $("ssCopyBtn").addEventListener("click", async () => { const v = $("ssShareOut").value; if (!v) { toast("Create a share code first."); return; } try { await navigator.clipboard.writeText(v); toast("Code copied"); } catch (e) { $("ssShareOut").select(); toast("Select and copy the code"); } });
  $("ssPreviewBtn").addEventListener("click", () => preview($("ssShareIn").value));
  $("ssImportBtn").addEventListener("click", () => {
    const p = preview($("ssShareIn").value);
    if (!p) { toast("This code could not be read."); return; }
    if (!importTrip(p)) return;
    renderExtras();
    toast("Trip added as a copy");
  });

  const FRIEND_ITEMS = ["Friend Lagoon theme", "Friend Honey theme", "Friend Orchid theme"];
  function renderFriend() { $("friendPackStatus").textContent = A.friendPack() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus themes."; }
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: "SplitSnap trip " + ((active().name || "").trim() || "summary"), data: { code: makeCode() } }),
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        const p = parseCode(code);
        if (!p) return false;
        $("ssShareIn").value = String(code);
        preview(code);
        $("ssSharePreview").textContent = "A friend shared " + $("ssSharePreview").textContent + ". Tap “Add copy” to add it as a new trip.";
        return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { A.setFriendPack(true); renderFriend(); toast("Friend Pack unlocked: 3 bonus themes."); }
  };

  function renderExtras() { renderTrips(); renderRecurring(); renderNotes(); renderRates(); renderFriend(); }
  ["click", "change", "submit", "input"].forEach((ev) => document.addEventListener(ev, () => setTimeout(() => { renderTrips(); renderNotes(); showConv(); }, 0), true));
  renderExtras();
  try { const q = new URLSearchParams(location.search).get("challenge"); if (q && !window.JonidgeInvite) window.JonidgeAppShare.applyChallenge(q); } catch (e) {}
})();
