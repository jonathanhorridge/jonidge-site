/* WinJar expansion: multiple jars, prompts, recaps, replay, seasonal themes, share codes, Friend Pack. Jonidge. */
(() => {
  "use strict";
  const W = window.WinJar && window.WinJar.api;
  if (!W) return;
  const { $, save, renderAll, toast, uid, iso, parseISO, addDays, validISO } = W;
  const st = () => W.state();
  const refresh = () => { save(); renderAll(); W.rebuildJar(false); };

  /* ---------- multiple jars ---------- */
  function renderJars() {
    const s = st();
    const sel = $("#jarSel");
    sel.innerHTML = "";
    s.jars.forEach((j) => { const o = document.createElement("option"); o.value = j.id; o.textContent = j.emoji + " " + j.name + " (" + s.entries.filter((e) => W.jarOf(e) === j.id).length + ")"; sel.appendChild(o); });
    if (s.jars.length > 1) { const o = document.createElement("option"); o.value = "all"; o.textContent = "🫙 All jars (" + s.entries.length + ")"; sel.appendChild(o); }
    sel.value = s.activeJar;
    $("#jarDelBtn").disabled = s.activeJar === "main" || s.activeJar === "all";
    $("#jarRenameBtn").disabled = s.activeJar === "all";
  }
  $("#jarSel").addEventListener("change", (e) => { st().activeJar = e.target.value; refresh(); });
  $("#jarAddBtn").addEventListener("click", () => {
    const s = st();
    if (!W.isPro() && s.jars.length >= 2) { W.openPaywall("More than 2 jars is part of WinJar Pro."); return; }
    if (s.jars.length >= 12) { toast("Up to 12 jars."); return; }
    const name = (prompt("Name this jar (a goal or a person)", "Family wins") || "").trim().slice(0, 24);
    if (!name) return;
    const emoji = (prompt("Emoji for this jar", "🫙") || "🫙").trim().slice(0, 4) || "🫙";
    const j = { id: uid(), name, emoji };
    s.jars.push(j); s.activeJar = j.id; s.welcomed = true;
    refresh(); toast("Jar “" + name + "” created");
  });
  $("#jarRenameBtn").addEventListener("click", () => {
    const s = st();
    const j = s.jars.find((x) => x.id === s.activeJar); if (!j) return;
    const name = (prompt("Rename jar", j.name) || "").trim().slice(0, 24);
    if (!name) return;
    j.name = name; refresh();
  });
  $("#jarDelBtn").addEventListener("click", () => {
    const s = st();
    const j = s.jars.find((x) => x.id === s.activeJar);
    if (!j || j.id === "main") { toast("The main jar can't be deleted."); return; }
    W.confirmAction("Delete jar?", "“" + j.name + "” will be removed. Its marbles move to “My wins”.", "Delete", () => {
      s.entries.forEach((e) => { if (W.jarOf(e) === j.id) e.jar = "main"; });
      s.jars = s.jars.filter((x) => x.id !== j.id); s.activeJar = "main";
      refresh(); toast("Jar deleted");
    });
  });

  /* ---------- prompts ---------- */
  const PROMPTS = [
    "What made you smile today?", "Which small win are you proud of?", "Who made your day a little brighter?", "What tasty thing did you enjoy?",
    "What did you finish today?", "Which moment would you like to remember?", "What went better than expected?", "What are you grateful for right now?",
    "What did you learn today?", "Which song, film or book made you happy?", "Where did you enjoy being today?", "What kind thing did someone do?",
    "What kind thing did you do for someone?", "Which task felt good to tick off?", "What made you laugh?", "What progress did you make toward a goal?",
    "What part of today felt easy and pleasant?", "Which view or place did you enjoy?", "What did you create or make?", "Who did you enjoy spending time with?",
    "What comfort are you glad to have?", "Which habit went well today?", "What surprised you in a good way?", "What are you looking forward to?",
    "What did you do just for fun?", "Which meal or drink was a highlight?", "What did you fix or improve?", "What helped your day go smoothly?",
    "Which compliment did you receive or give?", "What outdoor moment did you enjoy?", "What skill got a little better?", "What are you proud of from this week?",
    "Which small detail did you notice and enjoy?", "What did you share with someone?", "What went right at work or school?", "Which plan came together?",
    "What made your home feel nice today?", "What are you thankful for about a friend?", "What are you thankful for about your family?", "Which win deserves a marble today?",
    "What did you try for the first time?", "What challenge did you get through?", "What felt cozy today?", "Which conversation did you enjoy?",
    "What did you cook or bake?", "What hobby time did you enjoy?", "What good news did you hear?", "Which animal or pet moment made you smile?",
    "What did you do that your past self would cheer for?", "What simple pleasure did you enjoy?", "What did you organize or tidy?", "Which goal moved forward today?",
    "What are you glad you said yes to?", "What are you glad you said no to?", "What moment of quiet did you enjoy?", "Which team or group win happened?",
    "What did you read or watch that you loved?", "What gift, big or small, did you receive?", "What would you put in a jar of good memories?", "What is one win from today, however small?"
  ];
  let promptIdx = Math.floor(Math.random() * PROMPTS.length);
  function showPrompt() { $("#promptText").textContent = "💭 " + PROMPTS[promptIdx]; }
  $("#promptNextBtn").addEventListener("click", () => { promptIdx = (promptIdx + 1 + Math.floor(Math.random() * 3)) % PROMPTS.length; showPrompt(); });
  $("#promptUseBtn").addEventListener("click", () => { const n = $("#noteInput"); if (!n.value.trim()) n.value = ""; n.placeholder = PROMPTS[promptIdx]; n.focus(); });
  showPrompt();

  /* ---------- engraving toggle & seasons ---------- */
  $("#engraveToggle").addEventListener("change", (e) => { st().engraveOn = e.target.checked; refresh(); });
  function renderSeasons() {
    const box = $("#seasonBtns");
    if (!box.childElementCount) {
      [["spring", "🌸 Spring"], ["summer", "☀️ Summer"], ["autumn", "🍂 Autumn"], ["winter", "❄️ Winter"]].forEach(([id, label]) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost small"; b.dataset.season = id; b.textContent = label;
        b.addEventListener("click", () => {
          const t = W.BGS.find((x) => x.season === id);
          if (t.pro && !W.isPro()) { W.openPaywall(t.name + " is a Pro theme."); return; }
          st().bg = t.id; save(); renderAll(); W.rebuildJar(false); toast(t.name + " theme applied");
        });
        box.appendChild(b);
      });
    }
    $("#engraveToggle").checked = st().engraveOn !== false;
  }

  /* ---------- recaps ---------- */
  function download(c, name, label) {
    c.toBlob((blob) => {
      if (!blob) { toast("Could not create the image."); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(label + " downloaded");
    }, "image/png");
  }
  function weekStart(d) { const i = st().monday ? (d.getDay() + 6) % 7 : d.getDay(); return addDays(d, -i); }
  function recap(kind) {
    const s = st();
    const today = new Date();
    let from, to, title;
    if (kind === "week") { from = weekStart(today); to = addDays(from, 6); title = "Weekly wins recap"; }
    else { from = new Date(today.getFullYear(), today.getMonth(), 1); to = new Date(today.getFullYear(), today.getMonth() + 1, 0); title = "Monthly wins recap"; }
    const f = iso(from), t = iso(to);
    const list = s.entries.filter((e) => W.inActiveJar(e) && e.date >= f && e.date <= t).sort((a, b) => a.date.localeCompare(b.date));
    const bg = W.effBg();
    const Wd = 1080, Hd = 1350, c = document.createElement("canvas"); c.width = Wd; c.height = Hd;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, Wd, Hd); g.addColorStop(0, bg.a); g.addColorStop(1, bg.b); ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Hd);
    const ink = bg.dark ? "#f4f0ff" : "#2a2340", muted = bg.dark ? "#c3bce0" : "#6b6386";
    const FONT = 'ui-rounded, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center"; ctx.fillStyle = ink;
    ctx.font = "800 72px " + FONT; ctx.fillText(title, Wd / 2, 140);
    ctx.font = "600 36px " + FONT; ctx.fillStyle = muted;
    const range = from.toLocaleDateString(undefined, { day: "numeric", month: "short" }) + " – " + to.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    ctx.fillText(W.activeJarName() + " · " + range, Wd / 2, 200);
    // mini jar snapshot
    const jw = 420, jh = 470;
    const sim = W.createSim(jw, jh);
    const r = W.radiusFor(sim, list.length);
    list.slice(-120).forEach((e) => { W.addBall(sim, e, false); });
    sim.balls.forEach((b) => { b.r = r; });
    W.settleSim(sim);
    ctx.save(); ctx.translate((Wd - jw) / 2, 240); W.renderSim(ctx, sim); ctx.restore();
    ctx.fillStyle = ink; ctx.font = "800 64px " + FONT;
    ctx.fillText(list.length + (list.length === 1 ? " win" : " wins"), Wd / 2, 790);
    const days = new Set(list.map((e) => e.date)).size;
    const counts = {}; list.forEach((e) => { counts[e.cat] = (counts[e.cat] || 0) + 1; });
    const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    ctx.font = "600 34px " + FONT; ctx.fillStyle = muted;
    ctx.fillText(days + (days === 1 ? " day" : " days") + " with a win" + (top ? " · top: " + W.catById(top).emoji + " " + W.catById(top).name : ""), Wd / 2, 845);
    ctx.textAlign = "left"; ctx.fillStyle = ink; ctx.font = "600 32px " + FONT;
    const highlights = list.filter((e) => e.note).slice(-6);
    highlights.forEach((e, i) => {
      const cat = W.catById(e.cat);
      let line = cat.emoji + " " + e.note;
      while (ctx.measureText(line).width > 900 && line.length > 4) line = line.slice(0, -2);
      if (line !== cat.emoji + " " + e.note) line += "…";
      ctx.fillText(line, 100, 920 + i * 52);
    });
    if (!highlights.length) { ctx.textAlign = "center"; ctx.fillStyle = muted; ctx.fillText(list.length ? "Wins without notes still count!" : "No wins logged in this period yet.", Wd / 2, 960); }
    ctx.textAlign = "center"; ctx.fillStyle = muted; ctx.font = "600 28px " + FONT;
    ctx.fillText("WinJar · gratitude & wins journal · Jonidge", Wd / 2, 1300);
    download(c, "winjar-" + kind + "-recap-" + iso(today) + ".png", (kind === "week" ? "Weekly" : "Monthly") + " recap card");
  }
  $("#recapWeekBtn").addEventListener("click", () => recap("week"));
  $("#recapMonthBtn").addEventListener("click", () => recap("month"));

  /* ---------- yearly replay ---------- */
  let replaying = false;
  $("#replayBtn").addEventListener("click", () => {
    if (replaying) return;
    const y = new Date().getFullYear();
    const list = st().entries.filter((e) => W.inActiveJar(e) && parseISO(e.date).getFullYear() === y).sort((a, b) => a.date.localeCompare(b.date) || a.created - b.created);
    if (!list.length) { toast("No wins in " + y + " yet."); return; }
    const canvas = $("#jar");
    replaying = true;
    $("#replayBtn").textContent = "■ Stop replay";
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cssW = canvas.width / dpr, cssH = canvas.height / dpr;
    let i = 0;
    const stepMs = Math.max(60, Math.min(400, 9000 / list.length));
    const tick = () => {
      if (!replaying) return;
      i++;
      const sim = W.createSim(cssW, cssH);
      const shown = list.slice(0, i);
      const r = W.radiusFor(sim, list.length);
      shown.forEach((e) => W.addBall(sim, e, false));
      sim.balls.forEach((b) => { b.r = r; });
      W.settleSim(sim, 240);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      W.renderSim(ctx, sim);
      const last = shown[shown.length - 1];
      $("#replayStatus").textContent = "Replay " + y + ": " + i + " / " + list.length + " · " + parseISO(last.date).toLocaleDateString(undefined, { day: "numeric", month: "short" });
      if (i >= list.length) { stop(true); return; }
      setTimeout(tick, stepMs);
    };
    const stop = (done) => {
      replaying = false;
      $("#replayBtn").textContent = "▶ Yearly jar replay";
      if (done) $("#replayStatus").textContent = "Replay finished: " + list.length + (list.length === 1 ? " win" : " wins") + " in " + y + ".";
      W.rebuildJar(false);
    };
    $("#replayBtn").onclick = () => { if (replaying) { stop(false); $("#replayStatus").textContent = "Replay stopped."; $("#replayBtn").onclick = null; } };
    tick();
  });

  /* ---------- milestones ---------- */
  function renderMilestones() {
    const s = st();
    const list = s.entries.filter(W.inActiveJar);
    const stk = W.streaks();
    const box = $("#milestoneBox");
    box.innerHTML = "";
    const marks = [10, 25, 50, 100, 250, 500];
    const nextMark = marks.find((m) => m > list.length);
    const streakMarks = [3, 7, 14, 30, 60, 100, 365];
    const nextStreak = streakMarks.find((m) => m > stk.longest);
    [["Wins in jar", list.length], ["Next jar milestone", nextMark ? nextMark + " wins" : "All reached"], ["Longest streak", stk.longest + (stk.longest === 1 ? " day" : " days")], ["Next streak goal", nextStreak ? nextStreak + " days" : "All reached"]].forEach(([k, v]) => {
      const d = document.createElement("div"); d.className = "jx-stat";
      const b = document.createElement("strong"); b.textContent = String(v);
      const sp = document.createElement("span"); sp.textContent = k;
      d.append(b, sp); box.appendChild(d);
    });
  }

  /* ---------- share codes ---------- */
  function b64urlEncode(str) { const bytes = new TextEncoder().encode(str); let bin = ""; bytes.forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlDecode(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length > 12000) throw new Error("bad");
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(b, (ch) => ch.charCodeAt(0)));
  }
  function makeCode() {
    const s = st();
    const cats = s.categories.filter((c) => c.custom).slice(0, 20).map((c) => ({ n: c.name, e: c.emoji, c: c.color }));
    return "WJ1." + b64urlEncode(JSON.stringify({ v: 1, n: W.activeJarName(), j: s.jar, m: s.marble, b: s.bg, c: cats }));
  }
  function parseCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 14000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/);
    if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    s = s.replace(/\s+/g, "");
    if (!s.startsWith("WJ1.")) return null;
    try {
      const o = JSON.parse(b64urlDecode(s.slice(4)));
      if (!o || o.v !== 1) return null;
      return { name: typeof o.n === "string" ? o.n.slice(0, 24) : "Shared jar", jar: typeof o.j === "string" ? o.j : "", marble: typeof o.m === "string" ? o.m : "", bg: typeof o.b === "string" ? o.b : "", cats: Array.isArray(o.c) ? o.c.filter((c) => c && typeof c.n === "string").slice(0, 20) : [] };
    } catch (e) { return null; }
  }
  function importJar(p) {
    const s = st();
    if (s.jars.length >= 12) { toast("Up to 12 jars."); return false; }
    let name = p.name === "All jars" ? "Shared jar" : p.name, n = 2;
    while (s.jars.some((j) => j.name === name)) { name = p.name.slice(0, 20) + " (" + n++ + ")"; }
    const j = { id: uid(), name, emoji: "🫙" };
    s.jars.push(j); s.activeJar = j.id; s.welcomed = true;
    p.cats.forEach((c) => {
      if (s.categories.some((x) => x.name.toLowerCase() === c.n.toLowerCase())) return;
      s.categories.push({ id: "c" + uid(), name: c.n.slice(0, 24), emoji: typeof c.e === "string" && c.e ? c.e.slice(0, 4) : "⭐", color: /^#[0-9a-f]{6}$/i.test(c.c) ? c.c : "#6a4cf5", custom: true });
    });
    refresh();
    return true;
  }
  $("#wjMakeBtn").addEventListener("click", () => { $("#wjShareOut").value = makeCode(); toast("Jar code created"); });
  $("#wjCopyBtn").addEventListener("click", async () => { const v = $("#wjShareOut").value; if (!v) { toast("Create a jar code first."); return; } try { await navigator.clipboard.writeText(v); toast("Code copied"); } catch (e) { $("#wjShareOut").select(); toast("Select and copy the code"); } });
  function preview(input) {
    const p = parseCode(input);
    $("#wjSharePreview").textContent = p ? "Jar “" + p.name + "”" + (p.cats.length ? " with " + p.cats.length + " custom " + (p.cats.length === 1 ? "category" : "categories") : "") + ": " + p.cats.map((c) => (c.e || "⭐") + " " + c.n).join(", ") : (String(input || "").trim() ? "This code could not be read." : "");
    return p;
  }
  $("#wjPreviewBtn").addEventListener("click", () => preview($("#wjShareIn").value));
  $("#wjImportBtn").addEventListener("click", () => {
    const p = preview($("#wjShareIn").value);
    if (!p) { toast("This code could not be read."); return; }
    if (importJar(p)) toast("Shared jar added as a new copy");
  });

  const FRIEND_ITEMS = ["Friend Firefly theme", "Friend Paper Lantern theme", "Friend Stardust theme"];
  function renderFriend() { $("#friendPackStatus").textContent = W.friendPack() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus jar themes."; }
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: "WinJar · " + W.activeJarName(), data: { code: makeCode() } }),
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        const p = parseCode(code);
        if (!p) return false;
        $("#wjShareIn").value = String(code);
        preview(code);
        $("#wjSharePreview").textContent = "A friend shared " + $("#wjSharePreview").textContent + ". Tap “Add copy” to add it as a new jar.";
        return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { W.setFriendPack(true); renderAll(); renderFriend(); toast("Friend Pack unlocked: 3 bonus jar themes."); }
  };

  function refreshAll() { renderJars(); renderSeasons(); renderMilestones(); renderFriend(); }
  ["click", "change", "submit"].forEach((t) => document.addEventListener(t, () => setTimeout(refreshAll, 0), true));
  refreshAll();
  try { const q = new URLSearchParams(location.search).get("challenge"); if (q && !window.JonidgeInvite) window.JonidgeAppShare.applyChallenge(q); } catch (e) {}
  void validISO;
})();
