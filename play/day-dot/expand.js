/* DayDot expansion: profiles, categories, archive & history, share codes, .ics, photo background, poster exports, Friend Pack. Jonidge. */
(() => {
  "use strict";
  const D = window.DayDot && window.DayDot.api;
  if (!D) return;
  const { $, $$, save, renderAll, toast, uid, iso, parseISO, validISO, addDays, daysBetween, startOfDay } = D;
  const st = () => D.state();

  /* ---------- profiles ---------- */
  function syncProfiles() {
    const s = st();
    if (!Array.isArray(s.profiles) || !s.profiles.length) s.profiles = [{ id: "main", name: "Me", events: [] }];
    if (!s.profiles.some((p) => p.id === s.activeProfile)) s.activeProfile = s.profiles[0].id;
  }
  function renderProfiles() {
    syncProfiles();
    const s = st();
    const sel = $("#profileSel");
    sel.innerHTML = "";
    s.profiles.forEach((p) => { const o = document.createElement("option"); o.value = p.id; o.textContent = p.name + " (" + (p.id === s.activeProfile ? s.events.length : (p.events || []).length) + ")"; sel.appendChild(o); });
    sel.value = s.activeProfile;
    $("#profileDelBtn").disabled = s.profiles.length < 2;
  }
  $("#profileSel").addEventListener("change", (e) => {
    const s = st(); syncProfiles();
    const cur = s.profiles.find((p) => p.id === s.activeProfile); if (cur) cur.events = s.events;
    const next = s.profiles.find((p) => p.id === e.target.value); if (!next) return;
    s.activeProfile = next.id; s.events = D.cleanEvents(next.events || []); s.selectedEvent = null;
    save(); renderAll(); toast("Profile: " + next.name);
  });
  $("#profileAddBtn").addEventListener("click", () => {
    const s = st(); syncProfiles();
    if (!D.isPro() && s.profiles.length >= 1) { D.openPaywall("Multiple profiles are part of DayDot Pro."); return; }
    if (s.profiles.length >= 8) { toast("Up to 8 profiles."); return; }
    const name = (prompt("Name for the new profile", "Profile " + (s.profiles.length + 1)) || "").trim().slice(0, 24);
    if (!name) return;
    const cur = s.profiles.find((p) => p.id === s.activeProfile); if (cur) cur.events = s.events;
    const p = { id: uid(), name, events: [] };
    s.profiles.push(p); s.activeProfile = p.id; s.events = []; s.selectedEvent = null;
    save(); renderAll(); toast("Profile “" + name + "” created");
  });
  $("#profileRenameBtn").addEventListener("click", () => {
    const s = st(); syncProfiles();
    const p = s.profiles.find((x) => x.id === s.activeProfile); if (!p) return;
    const name = (prompt("Rename profile", p.name) || "").trim().slice(0, 24);
    if (!name) return;
    p.name = name; save(); renderAll();
  });
  $("#profileDelBtn").addEventListener("click", () => {
    const s = st(); syncProfiles();
    if (s.profiles.length < 2) return;
    const p = s.profiles.find((x) => x.id === s.activeProfile);
    D.confirmAction("Delete profile?", "“" + p.name + "” and its countdowns will be removed.", "Delete", () => {
      s.profiles = s.profiles.filter((x) => x.id !== p.id);
      s.activeProfile = s.profiles[0].id; s.events = D.cleanEvents(s.profiles[0].events || []); s.selectedEvent = null;
      save(); renderAll(); toast("Profile deleted");
    });
  });

  /* ---------- categories ---------- */
  function fillCats() {
    const f = $("#catFilter");
    if (!f.options.length) {
      const all = document.createElement("option"); all.value = "all"; all.textContent = "All categories"; f.appendChild(all);
      D.CATEGORIES.forEach((c) => { const o = document.createElement("option"); o.value = c.id; o.textContent = c.icon + " " + c.name; f.appendChild(o); });
    }
    f.value = st().categoryFilter || "all";
    const ec = $("#evCategory");
    if (!ec.options.length) D.CATEGORIES.forEach((c) => { const o = document.createElement("option"); o.value = c.id; o.textContent = c.icon + " " + c.name; ec.appendChild(o); });
  }
  $("#catFilter").addEventListener("change", (e) => { st().categoryFilter = e.target.value; save(); renderAll(); });
  $("#evRule").addEventListener("change", () => { $("#evIntervalField").hidden = $("#evRule").value !== "custom"; });

  /* ---------- archive & history ---------- */
  function isPast(ev, today) { const i = D.eventInfo(ev, today); return !ev.countUp && D.ruleOf(ev) === "none" && i.days < 0; }
  $("#archivePastBtn").addEventListener("click", () => {
    const today = startOfDay(new Date());
    const list = st().events.filter((e) => !e.archived && isPast(e, today));
    if (!list.length) { toast("No past countdowns to archive."); return; }
    list.forEach((e) => { e.archived = true; });
    save(); renderAll(); toast(list.length + (list.length === 1 ? " countdown" : " countdowns") + " archived");
  });
  function renderHistory() {
    const s = st();
    const today = startOfDay(new Date());
    const active = s.events.filter((e) => !e.archived);
    const archived = s.events.filter((e) => e.archived);
    const upcoming = active.filter((e) => !e.countUp && D.eventInfo(e, today).days >= 0).length;
    const milestones = active.filter((e) => e.countUp).length;
    const past = active.filter((e) => isPast(e, today)).length;
    const box = $("#historyStats");
    box.innerHTML = "";
    [["Active", active.length], ["Upcoming", upcoming], ["Milestones", milestones], ["Past", past], ["Archived", archived.length]].forEach(([k, v]) => {
      const d = document.createElement("div"); d.className = "jx-stat";
      const b = document.createElement("strong"); b.textContent = String(v);
      const sp = document.createElement("span"); sp.textContent = k;
      d.append(b, sp); box.appendChild(d);
    });
    const ul = $("#archiveList"); ul.innerHTML = "";
    archived.forEach((ev) => {
      const li = document.createElement("li");
      const span = document.createElement("span");
      span.textContent = ev.icon + " " + ev.title + " · " + D.fmtDate(parseISO(ev.date), { day: "numeric", month: "short", year: "numeric" });
      const rb = document.createElement("button"); rb.type = "button"; rb.className = "btn ghost small"; rb.textContent = "Restore";
      rb.addEventListener("click", () => { ev.archived = false; save(); renderAll(); toast("Restored “" + ev.title + "”"); });
      const db = document.createElement("button"); db.type = "button"; db.className = "btn ghost small"; db.textContent = "Delete";
      db.addEventListener("click", () => D.confirmAction("Delete archived countdown?", "“" + ev.title + "” will be removed permanently.", "Delete", () => {
        s.events = s.events.filter((x) => x.id !== ev.id); save(); renderAll();
      }));
      li.append(span, rb, db); ul.appendChild(li);
    });
    $("#archiveEmpty").hidden = archived.length > 0;
    const bars = $("#catBars"); bars.innerHTML = "";
    const counts = D.CATEGORIES.map((c) => ({ c, n: s.events.filter((e) => e.category === c.id).length })).filter((x) => x.n);
    const max = Math.max(1, ...counts.map((x) => x.n));
    counts.forEach(({ c, n }) => {
      const row = document.createElement("div"); row.className = "jx-bar";
      const lab = document.createElement("span"); lab.textContent = c.icon + " " + c.name;
      const track = document.createElement("i"); const fill = document.createElement("b"); fill.style.width = (n / max * 100) + "%"; track.appendChild(fill);
      const num = document.createElement("em"); num.textContent = String(n);
      row.append(lab, track, num); bars.appendChild(row);
    });
  }

  /* ---------- photo background ---------- */
  $("#photoPickBtn").addEventListener("click", () => $("#photoFile").click());
  $("#photoFile").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { toast("Please choose a PNG, JPEG or WebP image."); return; }
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const max = 1400; const k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        D.setPhoto(c.toDataURL("image/jpeg", 0.82));
        st().bgStyle = "photo"; save(); renderAll(); toast("Photo background set");
      };
      im.onerror = () => toast("Could not read that image.");
      im.src = String(r.result);
    };
    r.readAsDataURL(f);
  });
  $("#photoClearBtn").addEventListener("click", () => { D.setPhoto(""); if (st().bgStyle === "photo") st().bgStyle = "gradient"; save(); renderAll(); });
  $("#photoDim").addEventListener("input", (e) => { st().photoDim = Number(e.target.value); save(); D.renderPreview(); });
  $$("#bgSeg button").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.bg === "photo" && !D.photo()) { $("#photoFile").click(); }
  }));

  /* ---------- extra exports ---------- */
  function dl(c, name, label) {
    c.toBlob((blob) => {
      if (!blob) { toast("Could not create the image."); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(label + " downloaded");
    }, "image/png");
  }
  function posterCanvas() {
    const W = 1600, H = 2200, c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d"); const th = D.theme(); const now = new Date(); const today = startOfDay(now);
    D.wallpaperBackground(ctx, W, H, th);
    const ys = D.yearStats(today);
    D.text(ctx, ys.y + " in dots", W / 2, 190, 110, th.fg, 800, "center");
    D.text(ctx, D.fmtDate(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), W / 2, 270, 44, th.muted, 600, "center");
    D.placeWidget(ctx, 140, 340, 1320, 640, "medium", "year", now, th);
    // month mini grids
    const cols = 4, rows = 3, gx = 140, gy = 1040, gw = (1320 - 3 * 30) / cols, gh = 300;
    for (let m = 0; m < 12; m++) {
      const x = gx + (m % cols) * (gw + 30), y = gy + Math.floor(m / cols) * (gh + 30);
      D.roundRect(ctx, x, y, gw, gh, 36); ctx.fillStyle = th.bg; ctx.globalAlpha = 0.7; ctx.fill(); ctx.globalAlpha = 1;
      const dim = new Date(ys.y, m + 1, 0).getDate();
      D.text(ctx, new Date(ys.y, m, 1).toLocaleDateString(undefined, { month: "long" }), x + 24, y + 46, 30, th.fg, 700);
      const cell = Math.min((gw - 48) / 7, (gh - 90) / 5.2);
      for (let d = 1; d <= dim; d++) {
        const i = d - 1, cx = x + 24 + (i % 7) * cell + cell / 2, cy = y + 70 + Math.floor(i / 7) * cell + cell / 2;
        const dt = new Date(ys.y, m, d);
        const diff = daysBetween(today, dt);
        ctx.fillStyle = diff < 0 ? th.past : diff === 0 ? th.today : th.future;
        ctx.beginPath(); ctx.arc(cx, cy, cell * 0.32, 0, Math.PI * 2); ctx.fill();
        if (diff === 0) { ctx.strokeStyle = th.today; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, cell * 0.46, 0, Math.PI * 2); ctx.stroke(); }
      }
    }
    const pct = ((ys.doy / ys.total) * 100).toFixed(1);
    D.text(ctx, pct + "% of " + ys.y + " · " + (ys.doy - 1) + " days passed · " + (ys.total - ys.doy) + " days left", W / 2, 2100, 40, th.fg, 700, "center");
    D.text(ctx, "DayDot · Jonidge", W / 2, 2160, 30, th.muted, 600, "center");
    return c;
  }
  function lockCanvas() {
    const W = 1170, H = 2532, c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d"); const th = D.theme(); const now = new Date();
    D.wallpaperBackground(ctx, W, H, th);
    D.placeWidget(ctx, 135, 520, 900, 900, "large", "lock", now, th);
    D.placeWidget(ctx, 135, 1500, 900, 425, "medium", "ring", now, th);
    D.text(ctx, "DayDot · Jonidge", W / 2, 2440, 30, th.muted, 600, "center");
    return c;
  }
  $("#downloadBtn").addEventListener("click", (e) => {
    const f = $("#exportFormat").value;
    if (f !== "poster" && f !== "lockcard") return;
    e.stopImmediatePropagation();
    if (!D.isPro()) { D.openPaywall((f === "poster" ? "The year-in-dots poster" : "The lock-screen card") + " is part of DayDot Pro."); return; }
    if (f === "poster") dl(posterCanvas(), "daydot-year-poster-" + iso(new Date()) + ".png", "Year-in-dots poster (1600×2200)");
    else dl(lockCanvas(), "daydot-lockscreen-" + iso(new Date()) + ".png", "Lock-screen card (1170×2532)");
  }, true);

  /* ---------- share codes ---------- */
  const B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  function b64urlEncode(str) {
    const bytes = new TextEncoder().encode(str); let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlDecode(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length > 20000) throw new Error("bad");
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
    const bytes = Uint8Array.from(b, (ch) => ch.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
  function compactEvent(e) {
    return { t: e.title, d: e.date, i: e.icon, c: e.color, r: D.ruleOf(e), n: e.interval || 14, u: e.countUp ? 1 : 0, k: e.category || "other", g: e.tags || [] };
  }
  function expandEvent(o) {
    if (!o || typeof o !== "object") return null;
    return { title: o.t, date: o.d, icon: o.i, color: o.c, repeatRule: o.r, repeat: o.r === "yearly", interval: o.n, countUp: !!o.u, category: o.k, tags: o.g };
  }
  function makeCode(events, label) {
    return "DD1." + b64urlEncode(JSON.stringify({ v: 1, l: String(label || "DayDot countdowns").slice(0, 40), e: events.map(compactEvent) }));
  }
  function parseCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 24000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/);
    if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    s = s.replace(/\s+/g, "");
    if (!s.startsWith("DD1.")) return null;
    try {
      const obj = JSON.parse(b64urlDecode(s.slice(4)));
      if (!obj || obj.v !== 1 || !Array.isArray(obj.e) || !obj.e.length || obj.e.length > 60) return null;
      const evs = D.cleanEvents(obj.e.map(expandEvent).filter(Boolean));
      if (!evs.length) return null;
      return { label: typeof obj.l === "string" ? obj.l.slice(0, 40) : "Shared countdowns", events: evs };
    } catch (e) { return null; }
  }
  function importEvents(evs) {
    const s = st();
    let added = 0;
    for (const e of evs) {
      if (!D.isPro() && s.events.length >= D.FREE_EVENTS) break;
      const copy = Object.assign({}, e, { id: uid(), archived: false, tags: (e.tags || []).slice() });
      s.events.push(copy); added++;
    }
    save(); renderAll();
    return added;
  }
  $("#shareMakeBtn").addEventListener("click", () => {
    const evs = D.activeEvents();
    if (!evs.length) { toast("Add a countdown first."); return; }
    const prof = (st().profiles || []).find((p) => p.id === st().activeProfile);
    $("#shareOut").value = makeCode(evs, prof ? prof.name + " countdowns" : "DayDot countdowns");
    toast("Share code created for " + evs.length + (evs.length === 1 ? " countdown" : " countdowns"));
  });
  $("#shareCopyBtn").addEventListener("click", async () => {
    const v = $("#shareOut").value; if (!v) { toast("Create a share code first."); return; }
    try { await navigator.clipboard.writeText(v); toast("Code copied"); } catch (e) { $("#shareOut").select(); toast("Select and copy the code"); }
  });
  function previewInto(input) {
    const p = parseCode(input);
    $("#sharePreview").textContent = p ? "“" + p.label + "”: " + p.events.map((e) => e.icon + " " + e.title + " (" + e.date + ")").join(", ") : (String(input || "").trim() ? "This code could not be read." : "");
    return p;
  }
  $("#sharePreviewBtn").addEventListener("click", () => previewInto($("#shareIn").value));
  $("#shareImportBtn").addEventListener("click", () => {
    const p = previewInto($("#shareIn").value);
    if (!p) { toast("This code could not be read."); return; }
    const n = importEvents(p.events);
    if (!n) { D.openPaywall("The free version holds up to " + D.FREE_EVENTS + " countdowns."); return; }
    toast(n + (n === 1 ? " shared countdown" : " shared countdowns") + " added as a copy" + (n < p.events.length ? " (free limit reached)" : ""));
  });

  /* ---------- .ics ---------- */
  function icsEscape(s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }
  $("#icsExportBtn").addEventListener("click", () => {
    const evs = D.activeEvents();
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Jonidge//DayDot//EN", "CALSCALE:GREGORIAN"];
    evs.forEach((e) => {
      const d = e.date.replace(/-/g, "");
      const end = iso(addDays(parseISO(e.date), 1)).replace(/-/g, "");
      lines.push("BEGIN:VEVENT", "UID:" + e.id + "@daydot.jonidge", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), "DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + end, "SUMMARY:" + icsEscape(e.title));
      const r = D.ruleOf(e);
      if (r === "yearly") lines.push("RRULE:FREQ=YEARLY");
      else if (r === "monthly") lines.push("RRULE:FREQ=MONTHLY");
      else if (r === "weekly") lines.push("RRULE:FREQ=WEEKLY");
      else if (r === "custom") lines.push("RRULE:FREQ=DAILY;INTERVAL=" + (e.interval || 14));
      if (e.category && e.category !== "other") lines.push("CATEGORIES:" + icsEscape(e.category));
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    const blob = new Blob([lines.join("\r\n") + "\r\n"], { type: "text/calendar" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "daydot-countdowns-" + iso(new Date()) + ".ics";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast("Calendar file exported (" + evs.length + ")");
  });
  $("#icsImportBtn").addEventListener("click", () => $("#icsFile").click());
  $("#icsFile").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const txt = String(r.result).replace(/\r?\n[ \t]/g, "");
      const blocks = txt.split(/BEGIN:VEVENT/i).slice(1);
      const evs = [];
      blocks.forEach((b) => {
        const body = b.split(/END:VEVENT/i)[0];
        const sm = body.match(/^SUMMARY[^:\r\n]*:(.*)$/mi);
        const dm = body.match(/^DTSTART[^:\r\n]*:(\d{4})(\d{2})(\d{2})/mi);
        if (!dm) return;
        const date = dm[1] + "-" + dm[2] + "-" + dm[3];
        if (!validISO(date)) return;
        const rr = body.match(/^RRULE[^:\r\n]*:(.*)$/mi);
        let rule = "none", interval = 14;
        if (rr) {
          const v = rr[1].toUpperCase();
          if (/FREQ=YEARLY/.test(v)) rule = "yearly"; else if (/FREQ=MONTHLY/.test(v)) rule = "monthly"; else if (/FREQ=WEEKLY/.test(v)) rule = "weekly";
          else if (/FREQ=DAILY/.test(v)) { rule = "custom"; const im = v.match(/INTERVAL=(\d+)/); interval = im ? Math.max(1, Math.min(365, Number(im[1]))) : 1; }
        }
        const title = (sm ? sm[1] : "Imported event").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\n/gi, " ").replace(/\\\\/g, "\\").trim().slice(0, 40) || "Imported event";
        evs.push({ title, date, icon: D.ICONS[0], color: "#3b8eea", repeatRule: rule, repeat: rule === "yearly", interval, category: "other", tags: [] });
      });
      if (!evs.length) { toast("No events found in that calendar file."); return; }
      const n = importEvents(D.cleanEvents(evs));
      toast(n ? n + " calendar " + (n === 1 ? "event" : "events") + " imported" : "Free limit reached. Pro imports more countdowns.");
    };
    r.readAsText(f);
  });

  /* ---------- Friend Pack + share adapter ---------- */
  const FRIEND_ITEMS = ["Friend Aurora theme", "Friend Confetti theme", "Friend Twilight theme"];
  function renderFriend() {
    $("#friendPackStatus").textContent = D.friendPack() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus themes.";
  }
  window.JonidgeAppShare = {
    getSharePayload: () => {
      const evs = D.activeEvents();
      const prof = (st().profiles || []).find((p) => p.id === st().activeProfile);
      return { label: (prof ? prof.name : "My") + " DayDot countdowns (" + evs.length + ")", data: { code: makeCode(evs.length ? evs : [{ title: "DayDot", date: iso(new Date()), icon: "🎉", color: "#f0603a" }], "DayDot countdowns") } };
    },
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        const p = parseCode(code);
        if (!p) return false;
        $("#shareIn").value = String(code);
        previewInto(code);
        $("#sharePreview").textContent = "A friend shared " + $("#sharePreview").textContent + " — tap “Add copy” to import.";
        $("#shareTitle").scrollIntoView({ block: "center" });
        return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { D.setFriendPack(true); renderAll(); renderFriend(); toast("Friend Pack unlocked: 3 bonus themes."); }
  };

  /* ---------- refresh hook ---------- */
  function refresh() {
    fillCats(); renderProfiles(); renderHistory(); renderFriend();
    $("#photoDim").value = String(st().photoDim == null ? 35 : st().photoDim);
    $("#photoField").hidden = false;
    const c = window.DayDot.counts();
    $("#tplCount").textContent = c.templates + " templates · " + c.icons + " icons";
  }
  const baseRenderAll = renderAll;
  // renderAll is internal; observe DOM changes after interactions instead.
  ["click", "change", "submit"].forEach((t) => document.addEventListener(t, () => setTimeout(refresh, 0), true));
  refresh();
  // incoming link ?challenge=
  try {
    const q = new URLSearchParams(location.search).get("challenge");
    if (q && !window.JonidgeInvite) window.JonidgeAppShare.applyChallenge(q);
  } catch (e) { /* ignore */ }
  void baseRenderAll; void B32;
})();
