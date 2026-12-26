/* TempoTap expansion: Rhythm Trainer, practice log, tempo share codes, Friend Pack */
(() => {
  "use strict";
  const TT = window.TempoTap;
  if (!TT) return;
  const A = TT.api;
  const $ = (id) => document.getElementById(id);
  const toast = A.toast;
  const LOG_KEY = "jonidge.tempotap.practice";
  const RT_KEY = "jonidge.tempotap.trainer";

  /* ---------- count-in selector ---------- */
  const ci = $("countInSel");
  if (ci) {
    ci.value = String(A.state().countIn || 0);
    ci.addEventListener("change", () => { A.state().countIn = Math.max(0, Math.min(4, parseInt(ci.value, 10) || 0)); A.save(); });
  }

  /* ---------- practice log ---------- */
  function todayISO(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function loadLog() { try { const o = JSON.parse(localStorage.getItem(LOG_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function saveLog(o) { try { localStorage.setItem(LOG_KEY, JSON.stringify(o)); } catch (e) {} }
  function addMinutes(min, day) {
    min = Math.max(0, Math.min(600, +min || 0));
    if (!min) return;
    const log = loadLog(); const k = day || todayISO();
    log[k] = Math.round(((+log[k] || 0) + min) * 10) / 10;
    saveLog(log); renderLog();
  }
  function streak(log) {
    let n = 0; const d = new Date();
    if (!(+log[todayISO(d)] > 0)) d.setDate(d.getDate() - 1);
    while (+log[todayISO(d)] > 0) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function renderLog() {
    const log = loadLog();
    const today = +log[todayISO()] || 0;
    $("plToday").textContent = (Math.round(today * 10) / 10) + " min today";
    let week = 0, total = 0, days = 0;
    const d = new Date();
    for (let i = 0; i < 7; i++) { const x = new Date(d); x.setDate(d.getDate() - i); week += +log[todayISO(x)] || 0; }
    Object.keys(log).forEach((k) => { if (+log[k] > 0) { total += +log[k]; days++; } });
    const box = $("plStats");
    box.innerHTML = "";
    [["Today", Math.round(today) + " min"], ["7 days", Math.round(week) + " min"], ["All time", Math.round(total) + " min"], ["Streak", streak(log) + (streak(log) === 1 ? " day" : " days")]].forEach(([a, b]) => {
      const el = document.createElement("div"); el.className = "jx-stat";
      const s = document.createElement("strong"); s.textContent = b;
      const t = document.createElement("span"); t.textContent = a;
      el.append(s, t); box.appendChild(el);
    });
    const c = $("plCanvas"); const ctx = c.getContext("2d");
    const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    const vals = [];
    for (let i = 13; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); vals.push({ k: todayISO(x), v: +log[todayISO(x)] || 0, label: String(x.getDate()) }); }
    const max = Math.max(10, ...vals.map((v) => v.v));
    const cs = getComputedStyle(document.body);
    const accent = cs.getPropertyValue("--accent").trim() || "#ffb347";
    const muted = cs.getPropertyValue("--muted").trim() || "#999";
    const bw = W / 14;
    vals.forEach((v, i) => {
      const h = (H - 28) * (v.v / max);
      ctx.fillStyle = accent;
      ctx.fillRect(i * bw + 4, H - 20 - h, bw - 8, h);
      ctx.fillStyle = muted; ctx.font = "12px system-ui"; ctx.textAlign = "center";
      ctx.fillText(v.label, i * bw + bw / 2, H - 5);
    });
  }
  $("plAddBtn").addEventListener("click", () => {
    const m = parseInt($("plMinutes").value, 10);
    if (!(m >= 1)) { toast("Enter at least 1 minute."); return; }
    addMinutes(m); toast(m + " min added to today");
  });

  /* ---------- rhythm trainer ---------- */
  const EX = [];
  function ex(id, type, title, desc, o) { EX.push(Object.assign({ id, type, title, desc, grade: EX.length + 1 }, o)); }
  ex("s1", "sub", "Quarter notes", "Tap once on every beat at 80 BPM.", { bpm: 80, beats: 4, taps: 1 });
  ex("s2", "sub", "Eighth notes", "Tap two even notes per beat at 80 BPM.", { bpm: 80, beats: 4, taps: 2 });
  ex("s3", "sub", "Triplets", "Tap three even notes per beat at 72 BPM.", { bpm: 72, beats: 4, taps: 3 });
  ex("s4", "sub", "Sixteenth notes", "Tap four even notes per beat at 70 BPM.", { bpm: 70, beats: 4, taps: 4 });
  ex("s5", "sub", "Quintuplets", "Tap five even notes per beat at 66 BPM.", { bpm: 66, beats: 4, taps: 5 });
  ex("s6", "sub", "Sextuplets", "Tap six even notes per beat at 60 BPM.", { bpm: 60, beats: 4, taps: 6 });
  ex("m1", "meter", "Waltz 3/4", "Tap each beat of a 3-beat bar at 90 BPM.", { bpm: 90, beats: 3, taps: 1 });
  ex("m2", "meter", "Five beats 5/4", "Keep the 5-beat bar steady at 84 BPM.", { bpm: 84, beats: 5, taps: 1 });
  ex("m3", "meter", "Compound 6/8", "Tap all six eighths of a 6/8 bar at 60 BPM.", { bpm: 60, beats: 6, taps: 1 });
  ex("m4", "meter", "Seven 7/8", "Tap all seven eighths of a 7/8 bar at 56 BPM.", { bpm: 56, beats: 7, taps: 1 });
  ex("m5", "meter", "Nine 9/8", "Tap all nine eighths of a 9/8 bar at 52 BPM.", { bpm: 52, beats: 9, taps: 1 });
  ex("m6", "meter", "Twelve 12/8", "Tap the four dotted-quarter pulses of 12/8 at 50 BPM.", { bpm: 50, beats: 12, taps: 1, group: 3 });
  ex("p1", "poly", "3 against 2", "Click plays 2; tap 3 evenly in the same span. 60 BPM.", { bpm: 60, clickN: 2, tapN: 3, cycles: 8 });
  ex("p2", "poly", "2 against 3", "Click plays 3; tap 2 evenly in the same span. 60 BPM.", { bpm: 60, clickN: 3, tapN: 2, cycles: 8 });
  ex("p3", "poly", "4 against 3", "Click plays 3; tap 4 evenly. 56 BPM.", { bpm: 56, clickN: 3, tapN: 4, cycles: 8 });
  ex("p4", "poly", "3 against 4", "Click plays 4; tap 3 evenly. 56 BPM.", { bpm: 56, clickN: 4, tapN: 3, cycles: 8 });
  ex("p5", "poly", "5 against 4", "Click plays 4; tap 5 evenly. 50 BPM.", { bpm: 50, clickN: 4, tapN: 5, cycles: 6 });
  ex("p6", "poly", "5 against 3", "Click plays 3; tap 5 evenly. 48 BPM.", { bpm: 48, clickN: 3, tapN: 5, cycles: 6 });
  ex("g1", "gap", "Gap: 1 bar silent", "4 bars play, then 1 bar goes silent. Keep tapping. 90 BPM.", { bpm: 90, beats: 4, playBars: 4, gapBars: 1, rounds: 3 });
  ex("g2", "gap", "Gap: 2 bars silent", "3 bars play, then 2 bars silent. 90 BPM.", { bpm: 90, beats: 4, playBars: 3, gapBars: 2, rounds: 3 });
  ex("g3", "gap", "Gap: every other bar", "Alternate one audible bar and one silent bar. 84 BPM.", { bpm: 84, beats: 4, playBars: 1, gapBars: 1, rounds: 4 });
  ex("g4", "gap", "Gap: 3 bars silent", "2 bars play, then 3 bars silent. 80 BPM.", { bpm: 80, beats: 4, playBars: 2, gapBars: 3, rounds: 3 });
  ex("g5", "gap", "Gap in 3/4", "2 bars of 3/4 play, then 2 silent bars. 96 BPM.", { bpm: 96, beats: 3, playBars: 2, gapBars: 2, rounds: 3 });
  ex("g6", "gap", "Long gap", "1 bar plays, then 4 bars silent. 76 BPM.", { bpm: 76, beats: 4, playBars: 1, gapBars: 4, rounds: 3 });
  ex("r1", "ramp", "Ramp 60 → 90", "Tempo rises 5 BPM every 2 bars until 90. Tap every beat.", { bpm: 60, target: 90, step: 5, bars: 2, beats: 4 });
  ex("r2", "ramp", "Ramp 80 → 120", "Tempo rises 5 BPM every 2 bars until 120.", { bpm: 80, target: 120, step: 5, bars: 2, beats: 4 });
  ex("r3", "ramp", "Ramp 100 → 140", "Tempo rises 4 BPM every 2 bars until 140.", { bpm: 100, target: 140, step: 4, bars: 2, beats: 4 });
  ex("r4", "ramp", "Ramp down 120 → 80", "Tempo drops 5 BPM every 2 bars until 80.", { bpm: 120, target: 80, step: -5, bars: 2, beats: 4 });
  ex("r5", "ramp", "Ramp 90 → 150 sixteenths", "Tap two notes per beat while tempo climbs to 150.", { bpm: 90, target: 150, step: 6, bars: 2, beats: 4, taps: 2 });
  ex("r6", "ramp", "Ramp 70 → 110 in 5/4", "Five-beat bars climbing from 70 to 110 BPM.", { bpm: 70, target: 110, step: 5, bars: 2, beats: 5 });

  function loadRT() { try { const o = JSON.parse(localStorage.getItem(RT_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function saveRT(o) { try { localStorage.setItem(RT_KEY, JSON.stringify(o)); } catch (e) {} }
  let filter = "all";
  let current = null;
  const TYPES = [["all", "All"], ["sub", "Subdivisions"], ["meter", "Odd meters"], ["poly", "Polyrhythms"], ["gap", "Gap-click"], ["ramp", "Tempo ramps"]];

  function renderFilters() {
    const box = $("rtFilters"); box.innerHTML = "";
    TYPES.forEach(([id, name]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip" + (filter === id ? " active" : "");
      b.textContent = name; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(filter === id));
      b.addEventListener("click", () => { filter = id; renderFilters(); renderList(); });
      box.appendChild(b);
    });
  }
  function renderList() {
    const done = loadRT();
    const passed = EX.filter((e) => done[e.id] && done[e.id].pass).length;
    $("rtProgress").textContent = passed + "/30 exercises";
    const ul = $("rtList"); ul.innerHTML = "";
    EX.filter((e) => filter === "all" || e.type === filter).forEach((e) => {
      const b = document.createElement("button"); b.type = "button";
      b.className = "rt-item" + (current && current.id === e.id ? " active" : "");
      const mark = done[e.id] && done[e.id].pass ? "✓ " : "";
      b.textContent = mark + e.grade + ". " + e.title + (done[e.id] ? " · best " + done[e.id].best + "%" : "");
      b.addEventListener("click", () => selectEx(e));
      ul.appendChild(b);
    });
  }
  function selectEx(e) {
    stopEx();
    current = e;
    $("rtPlay").hidden = false;
    $("rtTitle").textContent = e.grade + ". " + e.title;
    $("rtDesc").textContent = e.desc;
    $("rtResult").textContent = "";
    renderList();
    drawRT([]);
  }

  let actx = null;
  let run = null;
  function audio() {
    if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
    if (actx && actx.state === "suspended") actx.resume();
    return actx;
  }
  function blip(t, freq, gain) {
    const c = audio(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = "square"; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.07);
  }

  function buildTimeline(e) {
    // returns { clicks:[{t, accent}], targets:[t], end }
    const clicks = [], targets = [];
    let t = 0;
    if (e.type === "poly") {
      const cycle = (60 / e.bpm) * Math.max(e.clickN, e.tapN);
      for (let c = 0; c < e.cycles; c++) {
        for (let i = 0; i < e.clickN; i++) clicks.push({ t: t + (i / e.clickN) * cycle, accent: i === 0 });
        for (let i = 0; i < e.tapN; i++) targets.push(t + (i / e.tapN) * cycle);
        t += cycle;
      }
      return { clicks, targets, end: t };
    }
    let bpm = e.bpm;
    const beats = e.beats;
    const tapsPer = e.taps || 1;
    const group = e.group || 1;
    let bar = 0, barsInStep = 0;
    const maxBars = e.type === "ramp" ? 80 : (e.playBars + e.gapBars) * (e.rounds || 1);
    while (bar < maxBars) {
      const silent = e.type === "gap" && (bar % (e.playBars + e.gapBars)) >= e.playBars;
      const beat = 60 / bpm;
      for (let b = 0; b < beats; b++) {
        const bt = t + b * beat;
        if (!silent && b % group === 0) clicks.push({ t: bt, accent: b === 0 });
        if (b % group === 0) {
          const span = beat * group;
          for (let k = 0; k < tapsPer; k++) targets.push(bt + (k / tapsPer) * span);
        }
      }
      t += beat * beats;
      bar++;
      if (e.type === "ramp") {
        barsInStep++;
        if (barsInStep >= e.bars) {
          barsInStep = 0;
          let nb = bpm + e.step;
          if (e.step > 0 ? nb >= e.target : nb <= e.target) { bpm = e.target; if (bar > 2 && Math.abs(bpm - e.target) < 0.01 && nb === e.target) { /* continue one more bar at target */ } }
          else bpm = nb;
        }
        if (bpm === e.target && bar >= 2) {
          // stop after two bars at the target
          const atTargetBars = Math.abs((e.target - e.bpm) / e.step);
          if (bar >= Math.ceil(atTargetBars) * e.bars + 2) break;
        }
      }
    }
    return { clicks, targets, end: t };
  }

  function startEx() {
    if (!current) return;
    const c = audio();
    if (!c) { toast("Audio isn't available in this browser"); return; }
    if (A.isPlaying()) A.stop();
    stopEx();
    const tl = buildTimeline(current);
    const lead = 0.8;
    const t0 = c.currentTime + lead;
    tl.clicks.forEach((k) => blip(t0 + k.t, k.accent ? 1400 : 900, k.accent ? 0.35 : 0.22));
    run = { ex: current, tl, t0, taps: [], perf0: performance.now() + lead * 1000, timer: 0 };
    $("rtResult").textContent = "Listen for the count… then tap along.";
    run.timer = setInterval(() => {
      if (!run) return;
      const now = c.currentTime - run.t0;
      drawRT(run.taps, now);
      if (now > run.tl.end + 0.6) finishEx();
    }, 80);
  }
  function stopEx() {
    if (run) { clearInterval(run.timer); run = null; }
  }
  function tapEx() {
    if (!run) { toast("Start an exercise first."); return; }
    const t = actx.currentTime - run.t0;
    run.taps.push(t);
    blip(actx.currentTime, 600, 0.08);
  }
  function finishEx() {
    if (!run) return;
    const r = run; stopEx();
    const targets = r.tl.targets;
    const tol = 0.12;
    let hits = 0;
    const used = new Set();
    r.taps.forEach((tp) => {
      let best = -1, bd = tol;
      targets.forEach((g, i) => { const d = Math.abs(g - tp); if (!used.has(i) && d <= bd) { bd = d; best = i; } });
      if (best >= 0) { used.add(best); hits++; }
    });
    const score = targets.length ? Math.round(100 * hits / targets.length) : 0;
    const extra = Math.max(0, r.taps.length - hits);
    const adj = Math.max(0, score - Math.round(extra * 100 / Math.max(1, targets.length) * 0.5));
    const pass = adj >= 70;
    const all = loadRT();
    const prev = all[r.ex.id] || { best: 0, pass: false };
    all[r.ex.id] = { best: Math.max(prev.best, adj), pass: prev.pass || pass };
    saveRT(all);
    $("rtResult").textContent = (pass ? "Passed" : "Keep going") + " · " + adj + "% on time (" + hits + "/" + targets.length + " targets)" + (extra ? ", " + extra + " extra tap" + (extra === 1 ? "" : "s") : "") + ".";
    addMinutes(Math.max(0.2, r.tl.end / 60));
    renderList();
    drawRT(r.taps, null, targets);
  }
  function drawRT(taps, now, targets) {
    const c = $("rtCanvas"); const ctx = c.getContext("2d");
    const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    const tl = run ? run.tl : (targets ? { targets, end: Math.max(1, ...targets) + 0.5, clicks: [] } : null);
    ctx.fillStyle = "rgba(128,128,128,.15)"; ctx.fillRect(0, H / 2 - 1, W, 2);
    if (!tl) return;
    const end = Math.max(0.5, tl.end);
    (tl.targets || []).forEach((g) => { const x = 8 + (W - 16) * g / end; ctx.fillStyle = "rgba(120,180,255,.8)"; ctx.fillRect(x - 1, 16, 2, H - 40); });
    (taps || []).forEach((tp) => { const x = 8 + (W - 16) * tp / end; ctx.fillStyle = "#ffb347"; ctx.beginPath(); ctx.arc(x, H / 2, 5, 0, Math.PI * 2); ctx.fill(); });
    if (now != null) { const x = 8 + (W - 16) * Math.max(0, Math.min(1, now / end)); ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, H - 8); ctx.stroke(); }
  }
  $("rtStartBtn").addEventListener("click", startEx);
  $("rtStopBtn").addEventListener("click", () => { stopEx(); $("rtResult").textContent = "Stopped."; });
  $("rtTapBtn").addEventListener("click", tapEx);
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && run && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); tapEx(); }
  });

  /* ---------- share codes ---------- */
  function b64urlEncode(str) { const bytes = new TextEncoder().encode(str); let bin = ""; bytes.forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlDecode(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length > 16000) throw new Error("bad");
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(b, (ch) => ch.charCodeAt(0)));
  }
  const sigIds = () => A.SIGS.map((s) => s.id);
  const subIds = () => A.SUBS.map((s) => s.id);
  function songPack(s) {
    return { n: s.name, b: s.bpm, g: s.sig, u: s.sub, k: s.kit, p: s.pattern, s: s.section || "", o: s.notes || "", c: s.countIn || 0 };
  }
  function makeTempoCode() {
    const st = A.state();
    return "TT1." + b64urlEncode(JSON.stringify({ v: 1, kind: "tempo", b: st.bpm, g: st.sig, u: st.sub, k: st.kit, p: A.pattern().slice(), sp: st.subPatterns || {}, c: st.countIn || 0 }));
  }
  function makeSetCode() {
    const st = A.state();
    return "TT1." + b64urlEncode(JSON.stringify({ v: 1, kind: "set", songs: st.setlist.slice(0, 60).map(songPack) }));
  }
  function parseCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 18000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/);
    if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    s = s.replace(/\s+/g, "");
    if (!s.startsWith("TT1.")) return null;
    try {
      const o = JSON.parse(b64urlDecode(s.slice(4)));
      if (!o || o.v !== 1) return null;
      if (o.kind === "set") {
        if (!Array.isArray(o.songs) || !o.songs.length || o.songs.length > 60) return null;
        const songs = o.songs.filter((x) => x && typeof x.n === "string");
        return songs.length ? { kind: "set", songs } : null;
      }
      if (o.kind !== "tempo") return null;
      const bpm = Math.round(+o.b);
      if (!(bpm >= 30 && bpm <= 240)) return null;
      if (!sigIds().includes(o.g) || !subIds().includes(o.u)) return null;
      return { kind: "tempo", bpm, sig: o.g, sub: o.u, kit: o.k, pattern: Array.isArray(o.p) ? o.p : null, subPatterns: o.sp && typeof o.sp === "object" ? o.sp : null, countIn: Math.max(0, Math.min(4, Math.round(+o.c || 0))) };
    } catch (e) { return null; }
  }
  function cleanPattern(p, beats) {
    if (!Array.isArray(p)) return null;
    const out = p.slice(0, beats).map((x) => [0, 1, 2, 3].includes(+x) ? +x : 2);
    return out.length === beats ? out : null;
  }
  function importParsed(p) {
    const st = A.state();
    if (p.kind === "tempo") {
      st.bpm = p.bpm; st.sig = p.sig; st.sub = p.sub;
      const kit = A.KITS.find((k) => k.id === p.kit);
      if (kit && (!kit.pro || A.isPro()) && (!kit.friend || A.friendPack())) st.kit = kit.id;
      const beats = A.SIGS.find((x) => x.id === p.sig).beats;
      const pat = cleanPattern(p.pattern, beats);
      if (pat) st.patterns[p.sig] = pat;
      if (p.subPatterns) {
        Object.keys(p.subPatterns).forEach((k) => {
          if (!subIds().includes(k)) return;
          const arr = p.subPatterns[k];
          if (Array.isArray(arr) && arr.length <= 16) st.subPatterns[k] = arr.map((x) => [0, 1, 2, 3].includes(+x) ? +x : 1);
        });
      }
      st.countIn = p.countIn;
      if (ci) ci.value = String(st.countIn);
      A.save(); A.syncBpm(); A.renderChips(); A.renderBeats();
      return 1;
    }
    let added = 0;
    p.songs.forEach((x) => {
      if (!A.isPro() && st.setlist.length >= A.FREE_SONGS) return;
      const sig = sigIds().includes(x.g) ? x.g : "4/4";
      const beats = A.SIGS.find((s) => s.id === sig).beats;
      st.setlist.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + added,
        name: String(x.n).trim().slice(0, 40) || "Shared song",
        bpm: Math.max(30, Math.min(240, Math.round(+x.b) || 100)),
        sig, sub: subIds().includes(x.u) ? x.u : "quarter",
        kit: A.KITS.some((k) => k.id === x.k) ? x.k : "woodblock",
        pattern: cleanPattern(x.p, beats) || undefined,
        section: typeof x.s === "string" ? x.s.slice(0, 30) : "",
        notes: typeof x.o === "string" ? x.o.slice(0, 200) : "",
        countIn: Math.max(0, Math.min(4, Math.round(+x.c || 0)))
      });
      added++;
    });
    A.save(); A.renderSetlist();
    return added;
  }
  function describe(p) {
    if (!p) return "";
    if (p.kind === "set") return p.songs.length + (p.songs.length === 1 ? " song" : " songs") + ": " + p.songs.map((s) => s.n).join(", ");
    return p.bpm + " BPM · " + p.sig + " · " + p.sub;
  }
  function preview(input) {
    const p = parseCode(input);
    $("ttSharePreview").textContent = p ? describe(p) : (String(input || "").trim() ? "This code could not be read." : "");
    return p;
  }
  $("ttMakeBtn").addEventListener("click", () => { $("ttShareOut").value = makeTempoCode(); toast("Tempo code created"); });
  $("ttMakeSetBtn").addEventListener("click", () => {
    if (!A.state().setlist.length) { toast("Save a song to the setlist first."); return; }
    $("ttShareOut").value = makeSetCode(); toast("Setlist code created");
  });
  $("ttCopyBtn").addEventListener("click", async () => {
    const v = $("ttShareOut").value; if (!v) { toast("Create a code first."); return; }
    try { await navigator.clipboard.writeText(v); toast("Code copied"); } catch (e) { $("ttShareOut").select(); toast("Select and copy the code"); }
  });
  $("ttPreviewBtn").addEventListener("click", () => preview($("ttShareIn").value));
  $("ttImportBtn").addEventListener("click", () => {
    const p = preview($("ttShareIn").value);
    if (!p) { toast("This code could not be read."); return; }
    const n = importParsed(p);
    if (!n) { A.openPaywall("Unlimited setlist songs"); return; }
    toast(p.kind === "set" ? n + (n === 1 ? " song" : " songs") + " added as a copy" : "Tempo applied from the shared code");
  });

  const FRIEND_ITEMS = ["Friend Glass click kit", "Friend Laser click kit", "Friend Ember theme"];
  function renderFriend() {
    $("friendPackStatus").textContent = A.friendPack() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 2 bonus click kits and 1 bonus theme.";
  }
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: "TempoTap " + A.state().bpm + " BPM", data: { code: makeTempoCode() } }),
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        const p = parseCode(code);
        if (!p) return false;
        $("ttShareIn").value = String(code);
        $("ttSharePreview").textContent = "A friend shared " + describe(p) + ". Tap “Add copy” to use it.";
        return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { A.setFriendPack(true); renderFriend(); toast("Friend Pack unlocked: 2 bonus click kits and 1 bonus theme."); }
  };

  window.TempoTapHooks = {
    onStop: (ms) => { if (ms > 3000) addMinutes(ms / 60000); }
  };
  window.TempoTap.counts = (() => {
    const base = window.TempoTap.counts;
    return () => Object.assign(base(), { exercises: EX.length, exerciseTypes: ["sub", "meter", "poly", "gap", "ramp"] });
  })();

  renderFilters(); renderList(); renderLog(); renderFriend();
  try { const q = new URLSearchParams(location.search).get("challenge"); if (q && !window.JonidgeInvite) window.JonidgeAppShare.applyChallenge(q); } catch (e) {}
})();
