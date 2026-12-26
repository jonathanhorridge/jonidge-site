/* QuickDock expansion: routines, stats, monthly review, reminders, board share codes, Friend Pack. Jonidge. */
(() => {
  "use strict";
  const Q = window.QuickDock && window.QuickDock.api;
  if (!Q) return;
  const { $, save, renderAll, toast, uid, iso, parseISO, addDays, todayISO } = Q;
  const st = () => Q.state();
  const refresh = () => { save(); renderAll(); renderExtras(); };

  /* ---------- routines ---------- */
  function renderRoutines() {
    const s = st();
    if (!Array.isArray(s.routines)) s.routines = [];
    const box = $("#routineList");
    box.innerHTML = "";
    const di = todayISO();
    s.routines.forEach((r) => {
      const card = document.createElement("div"); card.className = "routine-card";
      const head = document.createElement("div"); head.className = "routine-head";
      const steps = r.steps.map((id) => s.habits.find((h) => h.id === id)).filter(Boolean);
      const done = steps.filter((h) => Q.isDone(h, di)).length;
      const title = document.createElement("strong"); title.textContent = r.emoji + " " + r.name + " · " + done + "/" + steps.length;
      const edit = document.createElement("button"); edit.type = "button"; edit.className = "btn ghost small"; edit.textContent = "Edit";
      edit.addEventListener("click", () => openRoutineEditor(r));
      head.append(title, edit); card.appendChild(head);
      const ol = document.createElement("ol"); ol.className = "routine-steps";
      let nextMarked = false;
      steps.forEach((h, i) => {
        const li = document.createElement("li");
        const isDone = Q.isDone(h, di);
        li.className = isDone ? "done" : (!nextMarked ? "next" : "");
        if (!isDone) nextMarked = true;
        const b = document.createElement("button"); b.type = "button"; b.className = "routine-step";
        b.textContent = (i + 1) + ". " + h.emoji + " " + h.name + (isDone ? " ✓" : "");
        b.setAttribute("aria-label", h.name + (isDone ? " done" : " · tap to complete"));
        b.addEventListener("click", () => {
          if (Q.isDone(h, di)) { toast(h.name + " is already done · tap − on its tile to undo"); return; }
          const tile = $('#board .tile[data-id="' + h.id + '"] .tile-main');
          if (tile) tile.click();
          else { if (!s.log[di]) s.log[di] = {}; s.log[di][h.id] = Math.min(h.target, Q.countOf(di, h.id) + 1); save(); renderAll(); }
          setTimeout(renderRoutines, 0);
        });
        li.appendChild(b); ol.appendChild(li);
      });
      if (!steps.length) { const li = document.createElement("li"); li.textContent = "No steps yet. Tap Edit to add habits."; ol.appendChild(li); }
      card.appendChild(ol);
      box.appendChild(card);
    });
    $("#routineEmpty").hidden = s.routines.length > 0;
  }
  function openRoutineEditor(r) {
    const s = st();
    let dlg = $("#routineDialog");
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.className = "modal"; dlg.id = "routineDialog";
      dlg.innerHTML = '<form method="dialog" id="routineForm"><h2 id="routineDlgTitle">Routine</h2>' +
        '<div class="field"><label for="routineName">Name</label><input type="text" id="routineName" maxlength="30" autocomplete="off"></div>' +
        '<div class="field"><span class="field-label">Steps in order</span><ol class="routine-edit" id="routineSteps"></ol></div>' +
        '<div class="jx-row"><select id="routineAddStep" aria-label="Habit to add"></select><button type="button" class="btn ghost small" id="routineAddStepBtn">+ Add step</button></div>' +
        '<div class="modal-actions"><button type="button" class="btn danger ghost" id="routineDelete">Delete</button><span class="spacer"></span><button type="button" class="btn ghost" id="routineCancel">Cancel</button><button type="submit" class="btn primary">Save</button></div></form>';
      document.body.appendChild(dlg);
    }
    let steps = r ? r.steps.slice() : [];
    const renderSteps = () => {
      const ol = $("#routineSteps"); ol.innerHTML = "";
      steps.forEach((id, i) => {
        const h = s.habits.find((x) => x.id === id); if (!h) return;
        const li = document.createElement("li");
        const sp = document.createElement("span"); sp.textContent = (i + 1) + ". " + h.emoji + " " + h.name;
        const up = document.createElement("button"); up.type = "button"; up.className = "btn ghost small"; up.textContent = "↑"; up.setAttribute("aria-label", "Move up");
        up.addEventListener("click", () => { if (i > 0) { [steps[i - 1], steps[i]] = [steps[i], steps[i - 1]]; renderSteps(); } });
        const dn = document.createElement("button"); dn.type = "button"; dn.className = "btn ghost small"; dn.textContent = "↓"; dn.setAttribute("aria-label", "Move down");
        dn.addEventListener("click", () => { if (i < steps.length - 1) { [steps[i + 1], steps[i]] = [steps[i], steps[i + 1]]; renderSteps(); } });
        const rm = document.createElement("button"); rm.type = "button"; rm.className = "btn ghost small"; rm.textContent = "✕"; rm.setAttribute("aria-label", "Remove step");
        rm.addEventListener("click", () => { steps.splice(i, 1); renderSteps(); });
        li.append(sp, up, dn, rm); ol.appendChild(li);
      });
      const sel = $("#routineAddStep"); sel.innerHTML = "";
      s.habits.filter((h) => !steps.includes(h.id)).forEach((h) => { const o = document.createElement("option"); o.value = h.id; o.textContent = h.emoji + " " + h.name; sel.appendChild(o); });
    };
    $("#routineDlgTitle").textContent = r ? "Edit routine" : "New routine";
    $("#routineName").value = r ? r.name : "";
    $("#routineDelete").hidden = !r;
    renderSteps();
    $("#routineAddStepBtn").onclick = () => { const v = $("#routineAddStep").value; if (v && !steps.includes(v)) { steps.push(v); renderSteps(); } };
    $("#routineCancel").onclick = () => dlg.close();
    $("#routineDelete").onclick = () => { s.routines = s.routines.filter((x) => x !== r); dlg.close(); refresh(); toast("Routine deleted"); };
    $("#routineForm").onsubmit = (e) => {
      e.preventDefault();
      const name = $("#routineName").value.trim().slice(0, 30);
      if (!name) { toast("Please name the routine."); return; }
      steps = steps.filter((id) => s.habits.some((h) => h.id === id));
      if (r) { r.name = name; r.steps = steps; } else s.routines.push({ id: uid(), name, emoji: "🔁", steps });
      dlg.close(); refresh(); toast("Routine saved");
    };
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }
  $("#routineAddBtn").addEventListener("click", () => {
    const s = st();
    if (!Q.isPro() && s.routines.length >= 2) { Q.openPaywall("More than 2 routines is part of QuickDock Pro."); return; }
    if (!s.habits.length) { toast("Add a habit first."); return; }
    openRoutineEditor(null);
  });

  /* ---------- stats ---------- */
  function dayFracFor(h, d) {
    const di = iso(d);
    if (Q.isSkipped(h, di)) return null;
    if (!Q.scheduled(h, d)) return null;
    return Math.min(1, Q.countOf(di, h.id) / h.target);
  }
  function renderStats() {
    const s = st();
    const sel = $("#statsHabitSel");
    const prev = sel.value;
    sel.innerHTML = "";
    const all = document.createElement("option"); all.value = ""; all.textContent = "All habits"; sel.appendChild(all);
    s.habits.forEach((h) => { const o = document.createElement("option"); o.value = h.id; o.textContent = h.emoji + " " + h.name; sel.appendChild(o); });
    sel.value = s.habits.some((h) => h.id === prev) ? prev : "";
    const habit = s.habits.find((h) => h.id === sel.value) || null;
    const today = new Date();
    const fracOn = (d) => {
      if (!habit) return Q.dayProgress(d);
      const f = dayFracFor(habit, d);
      return { frac: f == null ? 0 : f, due: f == null ? 0 : 1, done: f >= 1 ? 1 : 0 };
    };
    // summary numbers over last 30 days
    let due = 0, sum = 0, full = 0;
    for (let i = 0; i < 30; i++) { const p = fracOn(addDays(today, -i)); if (p.due) { due++; sum += p.frac; if (p.frac >= 1) full++; } }
    const stk = Q.streaks();
    const box = $("#qdStatBox"); box.innerHTML = "";
    [["30-day completion", due ? Math.round((sum / due) * 100) + "%" : "—"], ["Full days (30d)", full], ["Current streak", stk.current], ["Best streak", stk.best]].forEach(([k, v]) => {
      const d = document.createElement("div"); d.className = "jx-stat";
      const b = document.createElement("strong"); b.textContent = String(v);
      const sp = document.createElement("span"); sp.textContent = k;
      d.append(b, sp); box.appendChild(d);
    });
    // heatmap 16 weeks
    const heat = $("#qdHeat"); heat.innerHTML = "";
    const end = Q.weekStartOf(today);
    for (let c = 15; c >= 0; c--) {
      const ws = addDays(end, -c * 7);
      const col = document.createElement("div"); col.className = "qd-heat-col";
      for (let r = 0; r < 7; r++) {
        const d = addDays(ws, r);
        const cell = document.createElement("i");
        if (iso(d) > todayISO()) cell.className = "future";
        else { const p = fracOn(d); cell.style.opacity = p.due ? String(0.18 + 0.82 * p.frac) : "0.08"; if (!p.due) cell.classList.add("off"); }
        if (iso(d) === todayISO()) cell.classList.add("today");
        cell.title = iso(d);
        col.appendChild(cell);
      }
      heat.appendChild(col);
    }
    // trend last 8 weeks
    const cv = $("#qdTrend");
    const cssW = cv.clientWidth || 300, cssH = 150;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = cssW * dpr; cv.height = cssH * dpr;
    const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cssW, cssH);
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#0f9488";
    const vals = [];
    for (let w = 7; w >= 0; w--) {
      const ws = addDays(end, -w * 7);
      let dd = 0, sm = 0;
      for (let r = 0; r < 7; r++) { const d = addDays(ws, r); if (iso(d) > todayISO()) continue; const p = fracOn(d); if (p.due) { dd++; sm += p.frac; } }
      vals.push(dd ? sm / dd : 0);
    }
    const padL = 30, padB = 22, top = 10;
    ctx.strokeStyle = "rgba(128,128,128,.3)"; ctx.lineWidth = 1;
    [0, 0.5, 1].forEach((f) => { const y = top + (cssH - top - padB) * (1 - f); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(cssW - 6, y); ctx.stroke(); ctx.fillStyle = "rgba(128,128,128,.9)"; ctx.font = "11px system-ui"; ctx.textAlign = "right"; ctx.fillText(Math.round(f * 100) + "", padL - 4, y + 4); });
    const xAt = (i) => padL + (cssW - padL - 10) * (i / 7);
    const yAt = (v) => top + (cssH - top - padB) * (1 - v);
    ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.beginPath();
    vals.forEach((v, i) => { if (i) ctx.lineTo(xAt(i), yAt(v)); else ctx.moveTo(xAt(i), yAt(v)); });
    ctx.stroke();
    ctx.fillStyle = accent;
    vals.forEach((v, i) => { ctx.beginPath(); ctx.arc(xAt(i), yAt(v), 4, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = "rgba(128,128,128,.9)"; ctx.font = "11px system-ui"; ctx.textAlign = "center";
    ctx.fillText("8 weeks ago", xAt(0) + 20, cssH - 6); ctx.fillText("this week", xAt(7) - 16, cssH - 6);
    // per-habit history
    const hh = $("#qdHabitHist"); hh.innerHTML = "";
    const habits = habit ? [habit] : s.habits;
    habits.forEach((h) => {
      const row = document.createElement("div"); row.className = "qd-hh-row";
      const lab = document.createElement("span"); lab.className = "qd-hh-name"; lab.textContent = h.emoji + " " + h.name;
      const cells = document.createElement("span"); cells.className = "qd-hh-cells";
      let dcount = 0, dn = 0;
      for (let i = 27; i >= 0; i--) {
        const d = addDays(today, -i);
        const f = dayFracFor(h, d);
        const c = document.createElement("i");
        if (f == null) c.className = "off"; else { dcount++; if (f >= 1) dn++; c.style.background = h.color; c.style.opacity = String(0.15 + 0.85 * f); }
        if (Q.isSkipped(h, iso(d))) { c.className = "skip"; c.textContent = ""; }
        cells.appendChild(c);
      }
      const pct = document.createElement("em"); pct.textContent = dcount ? Math.round((dn / dcount) * 100) + "%" : "—";
      row.append(lab, cells, pct); hh.appendChild(row);
    });
    $("#habitHistTitle").textContent = "Per-habit history · last 28 days";
  }
  $("#statsHabitSel").addEventListener("change", renderStats);

  /* ---------- monthly review ---------- */
  $("#monthReviewBtn").addEventListener("click", () => {
    const s = st();
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const t = Q.theme();
    const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
    const FONT = 'ui-rounded, "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = t.ink; ctx.textAlign = "center";
    ctx.font = "800 70px " + FONT; ctx.fillText(now.toLocaleDateString(undefined, { month: "long", year: "numeric" }) + " review", W / 2, 130);
    // month grid
    const lead = s.monday ? (first.getDay() + 6) % 7 : first.getDay();
    const cell = 110, gx = (W - cell * 7) / 2, gy = 200;
    let due = 0, sum = 0, perfect = 0;
    for (let d = 1; d <= dim; d++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), d);
      const i = lead + d - 1;
      const x = gx + (i % 7) * cell, y = gy + Math.floor(i / 7) * cell;
      const p = iso(dt) <= todayISO() ? Q.dayProgress(dt) : { due: 0, frac: 0, perfect: false };
      if (p.due) { due++; sum += p.frac; if (p.perfect) perfect++; }
      ctx.fillStyle = t.card; ctx.fillRect(x + 6, y + 6, cell - 12, cell - 12);
      if (p.due) { ctx.globalAlpha = 0.15 + 0.75 * p.frac; ctx.fillStyle = t.accent; ctx.fillRect(x + 6, y + 6, cell - 12, cell - 12); ctx.globalAlpha = 1; }
      ctx.fillStyle = t.ink; ctx.font = "700 28px " + FONT; ctx.textAlign = "center"; ctx.fillText(String(d), x + cell / 2, y + cell / 2 + 10);
    }
    const rows = Math.ceil((lead + dim) / 7);
    let y = gy + rows * cell + 70;
    ctx.fillStyle = t.ink; ctx.font = "800 54px " + FONT;
    ctx.fillText((due ? Math.round((sum / due) * 100) : 0) + "% average completion", W / 2, y);
    ctx.font = "600 36px " + FONT;
    ctx.fillText(perfect + " perfect " + (perfect === 1 ? "day" : "days") + " · best streak " + Q.streaks().best, W / 2, y + 56);
    y += 120;
    const per = s.habits.map((h) => { let dd = 0, dn = 0; for (let d = 1; d <= dim; d++) { const dt = new Date(now.getFullYear(), now.getMonth(), d); if (iso(dt) > todayISO()) break; const f = dayFracFor(h, dt); if (f != null) { dd++; if (f >= 1) dn++; } } return { h, pct: dd ? dn / dd : 0 }; }).sort((a, b) => b.pct - a.pct).slice(0, 5);
    ctx.textAlign = "left";
    per.forEach((r, i) => {
      const yy = y + i * 62;
      ctx.fillStyle = t.ink; ctx.font = "700 32px " + FONT; ctx.fillText(r.h.emoji + " " + r.h.name, 110, yy);
      ctx.fillStyle = "rgba(128,128,128,.25)"; ctx.fillRect(560, yy - 26, 340, 30);
      ctx.fillStyle = r.h.color; ctx.fillRect(560, yy - 26, 340 * r.pct, 30);
      ctx.fillStyle = t.ink; ctx.textAlign = "right"; ctx.fillText(Math.round(r.pct * 100) + "%", 990, yy); ctx.textAlign = "left";
    });
    ctx.textAlign = "center"; ctx.fillStyle = t.ink; ctx.globalAlpha = 0.6; ctx.font = "600 28px " + FONT;
    ctx.fillText("QuickDock · Jonidge", W / 2, 1310); ctx.globalAlpha = 1;
    c.toBlob((blob) => {
      if (!blob) { toast("Could not create the image."); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "quickdock-monthly-review-" + iso(now).slice(0, 7) + ".png";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast("Monthly review card downloaded");
    }, "image/png");
  });

  /* ---------- reminders (local) ---------- */
  const REM_KEY = "jonidge.quickdock.reminders";
  let reminders = [];
  try { const r = JSON.parse(localStorage.getItem(REM_KEY) || "[]"); if (Array.isArray(r)) reminders = r.filter((x) => x && typeof x.habit === "string" && /^\d{2}:\d{2}$/.test(x.time)); } catch (e) {}
  const saveRem = () => { try { localStorage.setItem(REM_KEY, JSON.stringify(reminders)); } catch (e) {} };
  function renderReminders() {
    const s = st();
    const sel = $("#remHabit"); const prev = sel.value; sel.innerHTML = "";
    s.habits.forEach((h) => { const o = document.createElement("option"); o.value = h.id; o.textContent = h.emoji + " " + h.name; sel.appendChild(o); });
    if (s.habits.some((h) => h.id === prev)) sel.value = prev;
    const ul = $("#remList"); ul.innerHTML = "";
    reminders = reminders.filter((r) => s.habits.some((h) => h.id === r.habit));
    reminders.forEach((r, i) => {
      const h = s.habits.find((x) => x.id === r.habit);
      const li = document.createElement("li");
      const sp = document.createElement("span"); sp.textContent = r.time + " · " + h.emoji + " " + h.name;
      const del = document.createElement("button"); del.type = "button"; del.className = "btn ghost small"; del.textContent = "Remove";
      del.addEventListener("click", () => { reminders.splice(i, 1); saveRem(); renderReminders(); });
      li.append(sp, del); ul.appendChild(li);
    });
    const sup = "Notification" in window;
    $("#remStatus").textContent = !sup ? "Notifications aren't available here; reminders show as in-app messages while QuickDock is open." : Notification.permission === "granted" ? "Notifications allowed." : "Tap “Add reminder” to allow notifications.";
  }
  $("#remAddBtn").addEventListener("click", async () => {
    const habit = $("#remHabit").value, time = $("#remTime").value;
    if (!habit || !/^\d{2}:\d{2}$/.test(time)) { toast("Pick a habit and a time."); return; }
    if ("Notification" in window && Notification.permission === "default") { try { Promise.resolve(Notification.requestPermission()).then(() => renderReminders()).catch(() => {}); } catch (e) {} }
    reminders.push({ habit, time, last: "" }); saveRem(); renderReminders(); toast("Reminder added for " + time);
  });
  setInterval(() => {
    const now = new Date();
    const hm = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    const di = todayISO();
    reminders.forEach((r) => {
      if (r.time !== hm || r.last === di) return;
      r.last = di; saveRem();
      const h = st().habits.find((x) => x.id === r.habit);
      if (!h || Q.isDone(h, di) || Q.isSkipped(h, di)) return;
      const body = "Time for " + h.emoji + " " + h.name;
      if ("Notification" in window && Notification.permission === "granted") { try { new Notification("QuickDock reminder", { body, icon: "./icon.svg" }); } catch (e) { toast(body); } }
      else toast(body);
    });
  }, 20000);

  /* ---------- share codes ---------- */
  function b64urlEncode(str) { const bytes = new TextEncoder().encode(str); let bin = ""; bytes.forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlDecode(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length > 16000) throw new Error("bad");
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(b, (ch) => ch.charCodeAt(0)));
  }
  function makeCode() {
    const s = st();
    const hs = s.habits.slice(0, 40);
    const idx = new Map(hs.map((h, i) => [h.id, i]));
    return "QD1." + b64urlEncode(JSON.stringify({
      v: 1, n: "QuickDock board",
      h: hs.map((h) => ({ n: h.name, e: h.emoji, t: h.target, u: h.unit, c: h.color, g: h.group, m: h.timer, f: h.freq, d: h.days, w: h.weekly, i: h.interval, o: h.note || "" })),
      r: (s.routines || []).slice(0, 20).map((r) => ({ n: r.name, s: r.steps.filter((id) => idx.has(id)).map((id) => idx.get(id)) }))
    }));
  }
  function parseCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 18000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/);
    if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    s = s.replace(/\s+/g, "");
    if (!s.startsWith("QD1.")) return null;
    try {
      const o = JSON.parse(b64urlDecode(s.slice(4)));
      if (!o || o.v !== 1 || !Array.isArray(o.h) || !o.h.length || o.h.length > 40) return null;
      const hs = o.h.filter((h) => h && typeof h.n === "string" && h.n.trim());
      if (!hs.length) return null;
      return { name: typeof o.n === "string" ? o.n.slice(0, 30) : "Shared board", habits: hs, routines: Array.isArray(o.r) ? o.r.filter((r) => r && typeof r.n === "string" && Array.isArray(r.s)).slice(0, 20) : [] };
    } catch (e) { return null; }
  }
  const FREQS = ["daily", "weekdays", "weekends", "custom", "weekly", "interval"];
  function importBoard(p) {
    const s = st();
    const ids = [];
    let added = 0;
    p.habits.forEach((h) => {
      if (!Q.isPro() && s.habits.length >= Q.FREE_HABITS) { ids.push(null); return; }
      const nh = {
        id: uid(), name: h.n.trim().slice(0, 30), emoji: typeof h.e === "string" && h.e ? h.e.slice(0, 8) : "⭐",
        target: Math.max(1, Math.min(99, parseInt(h.t, 10) || 1)), unit: typeof h.u === "string" ? h.u.slice(0, 12) : "",
        color: /^#[0-9a-f]{6}$/i.test(h.c) ? h.c : Q.COLORS[0], group: ["morning", "afternoon", "evening", "anytime"].includes(h.g) ? h.g : "anytime",
        timer: Math.max(1, Math.min(180, parseInt(h.m, 10) || 15)), freq: FREQS.includes(h.f) ? h.f : "daily",
        days: Array.isArray(h.d) ? h.d.filter((x) => Number.isInteger(x) && x >= 0 && x <= 6) : [1, 2, 3, 4, 5],
        weekly: Math.max(1, Math.min(7, parseInt(h.w, 10) || 3)), interval: Math.max(2, Math.min(60, parseInt(h.i, 10) || 2)), start: todayISO(),
        note: typeof h.o === "string" ? h.o.slice(0, 140) : ""
      };
      s.habits.push(nh); ids.push(nh.id); added++;
    });
    if (!Array.isArray(s.routines)) s.routines = [];
    p.routines.forEach((r) => {
      const steps = r.s.filter((i) => Number.isInteger(i) && ids[i]).map((i) => ids[i]);
      if (steps.length) s.routines.push({ id: uid(), name: r.n.slice(0, 30), emoji: "🔁", steps });
    });
    refresh();
    return added;
  }
  $("#qdMakeBtn").addEventListener("click", () => { $("#qdShareOut").value = makeCode(); toast("Board code created"); });
  $("#qdCopyBtn").addEventListener("click", async () => { const v = $("#qdShareOut").value; if (!v) { toast("Create a board code first."); return; } try { await navigator.clipboard.writeText(v); toast("Code copied"); } catch (e) { $("#qdShareOut").select(); toast("Select and copy the code"); } });
  function preview(input) {
    const p = parseCode(input);
    $("#qdSharePreview").textContent = p ? p.habits.length + (p.habits.length === 1 ? " habit" : " habits") + (p.routines.length ? ", " + p.routines.length + (p.routines.length === 1 ? " routine" : " routines") : "") + ": " + p.habits.map((h) => (h.e || "⭐") + " " + h.n).join(", ") : (String(input || "").trim() ? "This code could not be read." : "");
    return p;
  }
  $("#qdPreviewBtn").addEventListener("click", () => preview($("#qdShareIn").value));
  $("#qdImportBtn").addEventListener("click", () => {
    const p = preview($("#qdShareIn").value);
    if (!p) { toast("This code could not be read."); return; }
    const n = importBoard(p);
    if (!n) { Q.openPaywall("The free version holds up to " + Q.FREE_HABITS + " habits."); return; }
    toast(n + (n === 1 ? " habit" : " habits") + " added as a copy" + (n < p.habits.length ? " (free limit reached)" : ""));
  });

  const FRIEND_ITEMS = ["Friend Lagoon theme", "Friend Orchard theme", "Friend Cosmos theme"];
  function renderFriend() { $("#friendPackStatus").textContent = Q.friendPack() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus themes."; }
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: "QuickDock habit board (" + st().habits.length + " habits)", data: { code: makeCode() } }),
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        const p = parseCode(code);
        if (!p) return false;
        $("#qdShareIn").value = String(code);
        preview(code);
        $("#qdSharePreview").textContent = "A friend shared a board with " + $("#qdSharePreview").textContent + ". Tap “Add copy” to add it.";
        return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { Q.setFriendPack(true); renderAll(); renderFriend(); toast("Friend Pack unlocked: 3 bonus themes."); }
  };

  function renderExtras() { renderRoutines(); renderStats(); renderReminders(); renderFriend(); const c = window.QuickDock.counts(); const tc = $("#tplCount"); if (tc) tc.textContent = c.templatePacks + " packs · " + c.templates + " templates"; }
  ["click", "change", "submit"].forEach((t) => document.addEventListener(t, () => setTimeout(renderExtras, 0), true));
  window.addEventListener("resize", () => renderStats());
  renderExtras();
  try { const q = new URLSearchParams(location.search).get("challenge"); if (q && !window.JonidgeInvite) window.JonidgeAppShare.applyChallenge(q); } catch (e) {}
})();
