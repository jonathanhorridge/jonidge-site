/* DayDot — Year progress, grids & countdown widgets. Jonidge. */
(() => {
  "use strict";

  const KEY = "jonidge.daydot.v1";
  const PRO_KEY = "jonidge.daydot.proPreview";
  const FRIEND_KEY = "jonidge.daydot.friendPack";
  const PHOTO_KEY = "jonidge.daydot.photo";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const THEMES = [
    { id: "sunrise", name: "Sunrise", pro: false, bg: "#fff6ec", bg2: "#ffe3c7", fg: "#3a2418", muted: "#9a6f55", past: "#f0603a", today: "#3a2418", future: "#f3cdb0", accent: "#f0603a" },
    { id: "paper", name: "Paper", pro: false, bg: "#fbfaf7", bg2: "#efede6", fg: "#1f1f1d", muted: "#7d7a72", past: "#1f1f1d", today: "#e0452b", future: "#dcd8cd", accent: "#e0452b" },
    { id: "dusk", name: "Dusk", pro: true, bg: "#221a3d", bg2: "#3a2a63", fg: "#f4efff", muted: "#b3a6d9", past: "#b79cff", today: "#ffd166", future: "#43366e", accent: "#b79cff" },
    { id: "forest", name: "Forest", pro: true, bg: "#10261d", bg2: "#1d4434", fg: "#eaf7ef", muted: "#8fb8a3", past: "#5fd39a", today: "#f4e7b0", future: "#244f3d", accent: "#5fd39a" },
    { id: "blossom", name: "Blossom", pro: true, bg: "#fff0f5", bg2: "#ffd9e6", fg: "#4a1f33", muted: "#a3667f", past: "#e7548a", today: "#4a1f33", future: "#f6c6d7", accent: "#e7548a" },
    { id: "ocean", name: "Ocean", pro: true, bg: "#0b2239", bg2: "#123c5e", fg: "#e8f6ff", muted: "#8db4d1", past: "#4cc3f0", today: "#ffe08a", future: "#1c4468", accent: "#4cc3f0" },
    { id: "midnight", name: "Midnight", pro: true, bg: "#0d0f14", bg2: "#1a1e28", fg: "#f2f4f8", muted: "#8d95a6", past: "#e6e9f0", today: "#ff7a59", future: "#2a3040", accent: "#ff7a59" },
    { id: "citrus", name: "Citrus", pro: true, bg: "#fffbe6", bg2: "#fff0b3", fg: "#3b3100", muted: "#8a7a2e", past: "#f2b705", today: "#3b7a2a", future: "#f1e3a0", accent: "#d99a00" },
    { id: "lavender", name: "Lavender", pro: true, bg: "#f4f0ff", bg2: "#e3dafd", fg: "#2e2456", muted: "#7a6fa8", past: "#7b61e8", today: "#f28ab2", future: "#d9cff8", accent: "#7b61e8" },
    { id: "slate", name: "Slate", pro: true, bg: "#e9edf2", bg2: "#d3dbe5", fg: "#1d2733", muted: "#62707f", past: "#3d5a80", today: "#ee6c4d", future: "#c3cedb", accent: "#3d5a80" },
    { id: "ember", name: "Ember", pro: true, bg: "#2a1210", bg2: "#4a1f18", fg: "#fff1ea", muted: "#d39a88", past: "#ff6b3d", today: "#ffd166", future: "#5a2a22", accent: "#ff6b3d" },
    { id: "mint", name: "Mint", pro: true, bg: "#ecfbf5", bg2: "#d2f3e6", fg: "#12382b", muted: "#5c8a78", past: "#1faa7a", today: "#12382b", future: "#bfe8d7", accent: "#1faa7a" },
    { id: "coral", name: "Coral Reef", pro: true, bg: "#fff1ec", bg2: "#ffd8cc", fg: "#4a1d12", muted: "#a3634f", past: "#ff6f59", today: "#1f7a8c", future: "#f7c9ba", accent: "#ff6f59" },
    { id: "glacier", name: "Glacier", pro: true, bg: "#f1f8fb", bg2: "#d8ecf5", fg: "#12303d", muted: "#5f8294", past: "#2f9cc4", today: "#12303d", future: "#c5e1ee", accent: "#2f9cc4" },
    { id: "sand", name: "Desert Sand", pro: true, bg: "#fbf3e4", bg2: "#f0dfc0", fg: "#3f2d17", muted: "#8f7550", past: "#c98a3a", today: "#3f2d17", future: "#e6d2ad", accent: "#c98a3a" },
    { id: "neon", name: "Neon Night", pro: true, bg: "#0a0a1a", bg2: "#1a1040", fg: "#f0f4ff", muted: "#9a92c9", past: "#ff3fd1", today: "#3fffe0", future: "#2a2258", accent: "#ff3fd1" },
    { id: "rose", name: "Rose Gold", pro: true, bg: "#fdf1ee", bg2: "#f6dcd4", fg: "#4a2a26", muted: "#a37a72", past: "#c97b6a", today: "#4a2a26", future: "#efcfc6", accent: "#c97b6a" },
    { id: "moss", name: "Moss", pro: true, bg: "#f3f6ea", bg2: "#e0e8cc", fg: "#26301a", muted: "#6f7d58", past: "#6b8e3a", today: "#d9822b", future: "#d3dcbd", accent: "#6b8e3a" },
    { id: "ink", name: "Ink", pro: true, bg: "#f4f4f2", bg2: "#e2e2de", fg: "#111111", muted: "#6a6a66", past: "#111111", today: "#2f6df6", future: "#d0d0cb", accent: "#2f6df6" },
    { id: "berry", name: "Berry", pro: true, bg: "#2a0f2e", bg2: "#4a1a4f", fg: "#fdeeff", muted: "#c79bcc", past: "#e05bd8", today: "#ffd166", future: "#55205a", accent: "#e05bd8" },
    { id: "sky", name: "Sky", pro: true, bg: "#eaf4ff", bg2: "#cfe6ff", fg: "#102a43", muted: "#5b7a99", past: "#3a86ff", today: "#ff9f1c", future: "#bcd9f7", accent: "#3a86ff" },
    { id: "copper", name: "Copper", pro: true, bg: "#1d1612", bg2: "#33261e", fg: "#fbeee3", muted: "#b89a86", past: "#d98a52", today: "#f5d7a1", future: "#3f2f26", accent: "#d98a52" },
    { id: "sage", name: "Sage", pro: true, bg: "#eef3ee", bg2: "#d9e4da", fg: "#1f2e24", muted: "#667a6c", past: "#7a9e87", today: "#1f2e24", future: "#c9d8cc", accent: "#7a9e87" },
    { id: "plum", name: "Plum", pro: true, bg: "#f7eef7", bg2: "#ead6ea", fg: "#3a1d3d", muted: "#87658a", past: "#8e4585", today: "#f2a541", future: "#dfc6df", accent: "#8e4585" },
    { id: "fp-aurora", name: "Friend Aurora", pro: false, friend: true, bg: "#071a2b", bg2: "#123a4a", fg: "#eafff8", muted: "#8fc7bd", past: "#4ef0b0", today: "#c58bff", future: "#1b4656", accent: "#4ef0b0" },
    { id: "fp-confetti", name: "Friend Confetti", pro: false, friend: true, bg: "#fffdf5", bg2: "#fff1d6", fg: "#2b2340", muted: "#7d7396", past: "#ff5d8f", today: "#3ec1d3", future: "#f3e3c0", accent: "#ff5d8f" },
    { id: "fp-twilight", name: "Friend Twilight", pro: false, friend: true, bg: "#1b1440", bg2: "#3b2366", fg: "#fff4e6", muted: "#b9a6d6", past: "#ffb347", today: "#ff6f91", future: "#3a2a66", accent: "#ffb347" }
  ];
  const ICONS = ["🎉", "🎂", "✈️", "🏖️", "🎁", "🏁", "🎓", "💍", "🎄", "🏔️", "💼", "❤️", "🏡", "🎵", "⚽", "📚", "🚀", "📝", "🎯", "🌴",
    "🚂", "🚗", "🚲", "⛵", "🏕️", "🗺️", "🧳", "🌋", "🏝️", "🎡", "🎢", "🎠", "🎪", "🎭", "🎬", "🎨", "🎤", "🎧", "🎸", "🎹",
    "🥁", "🎮", "🎲", "🧩", "🏆", "🥇", "🏅", "🏀", "🏈", "⚾", "🎾", "🏐", "🏉", "🎱", "🏓", "🏸", "🥊", "🥋", "⛳", "🏹",
    "🎣", "🤿", "🏊", "🚴", "🏃", "🧘", "🏋️", "⛷️", "🏂", "🏄", "🐶", "🐱", "🐰", "🦊", "🐻", "🐼", "🐨", "🎃", "🌷", "☀️"];
  const COLORS = ["#f0603a", "#f2a93b", "#3fb37f", "#3b8eea", "#8a6cf0", "#e7548a", "#2bb3b1", "#6b7280"];
  const TEMPLATES = [
    { id: "vacation", label: "Vacation", icon: "🏖️", color: "#3b8eea", days: 60 },
    { id: "birthday", label: "Birthday", icon: "🎂", color: "#e7548a", days: 45, repeat: true },
    { id: "launch", label: "Launch", icon: "🚀", color: "#8a6cf0", days: 30 },
    { id: "exam", label: "Exam", icon: "📝", color: "#f2a93b", days: 21 },
    { id: "holiday", label: "Holiday", icon: "🎄", color: "#3fb37f", days: 0, fixed: "12-25", repeat: true },
    { id: "goal", label: "Goal", icon: "🎯", color: "#f0603a", days: 90 },
    { id: "wedding", label: "Wedding", icon: "💍", color: "#e7548a", days: 180, cat: "celebration" },
    { id: "graduation", label: "Graduation", icon: "🎓", color: "#8a6cf0", days: 120, cat: "study" },
    { id: "concert", label: "Concert", icon: "🎵", color: "#8a6cf0", days: 40, cat: "fun" },
    { id: "festival", label: "Festival", icon: "🎪", color: "#f2a93b", days: 75, cat: "fun" },
    { id: "roadtrip", label: "Road trip", icon: "🚗", color: "#3b8eea", days: 35, cat: "travel" },
    { id: "flight", label: "Flight", icon: "✈️", color: "#3b8eea", days: 21, cat: "travel" },
    { id: "camping", label: "Camping", icon: "🏕️", color: "#3fb37f", days: 50, cat: "travel" },
    { id: "cruise", label: "Cruise", icon: "⛵", color: "#2bb3b1", days: 90, cat: "travel" },
    { id: "newjob", label: "New job", icon: "💼", color: "#6b7280", days: 14, cat: "work" },
    { id: "deadline", label: "Project deadline", icon: "🏁", color: "#f0603a", days: 28, cat: "work" },
    { id: "payday", label: "Payday", icon: "🎁", color: "#3fb37f", days: 0, monthly: true, cat: "work" },
    { id: "moving", label: "Moving day", icon: "🏡", color: "#f2a93b", days: 45, cat: "home" },
    { id: "newhome", label: "New home", icon: "🏡", color: "#3fb37f", days: 100, cat: "home" },
    { id: "marathon", label: "Race day", icon: "🏃", color: "#f0603a", days: 84, cat: "sport" },
    { id: "match", label: "Big match", icon: "⚽", color: "#3fb37f", days: 10, cat: "sport" },
    { id: "anniversary", label: "Anniversary", icon: "❤️", color: "#e7548a", days: 60, repeat: true, cat: "family" },
    { id: "reunion", label: "Family reunion", icon: "🏡", color: "#f2a93b", days: 70, cat: "family" },
    { id: "party", label: "Party", icon: "🎉", color: "#e7548a", days: 18, cat: "celebration" },
    { id: "newyear", label: "New Year", icon: "🎉", color: "#f2a93b", days: 0, fixed: "01-01", repeat: true, cat: "holiday" },
    { id: "halloween", label: "Halloween", icon: "🎃", color: "#f0603a", days: 0, fixed: "10-31", repeat: true, cat: "holiday" },
    { id: "spring", label: "Spring holiday", icon: "🌷", color: "#e7548a", days: 0, fixed: "04-05", repeat: true, cat: "holiday" },
    { id: "summerstart", label: "Summer starts", icon: "☀️", color: "#f2a93b", days: 0, fixed: "06-21", repeat: true, cat: "holiday" },
    { id: "courseend", label: "Course ends", icon: "📚", color: "#3b8eea", days: 56, cat: "study" },
    { id: "sincestart", label: "Days since start", icon: "🚀", color: "#8a6cf0", days: -30, countUp: true, cat: "goal" }
  ];
  const CATEGORIES = [
    { id: "travel", name: "Travel", icon: "✈️" }, { id: "celebration", name: "Celebration", icon: "🎉" },
    { id: "holiday", name: "Holiday", icon: "🎄" }, { id: "family", name: "Family & friends", icon: "🏡" },
    { id: "work", name: "Work", icon: "💼" }, { id: "study", name: "Study", icon: "📚" },
    { id: "sport", name: "Sport", icon: "⚽" }, { id: "home", name: "Home", icon: "🔑" },
    { id: "fun", name: "Fun & culture", icon: "🎪" }, { id: "goal", name: "Goals", icon: "🎯" },
    { id: "other", name: "Other", icon: "📌" }
  ];
  const CAT_IDS = CATEGORIES.map((c) => c.id);
  const REPEAT_RULES = ["none", "yearly", "monthly", "weekly", "custom"];
  const SIZES = {
    small: { label: "Small · 2×2", w: 340, h: 340 },
    medium: { label: "Medium · 4×2", w: 720, h: 340 },
    large: { label: "Large · 4×4", w: 720, h: 720 }
  };
  const VIEWS = ["year", "month", "week", "day", "countdown", "timeline", "dashboard", "ring", "bignum", "lock"];
  const SHAPES = ["circle", "square", "rounded", "diamond", "star", "heart"];
  const BGS = ["solid", "gradient", "grid", "photo"];
  let friendPack = false;
  try { friendPack = localStorage.getItem(FRIEND_KEY) === "1"; } catch (e) { /* ignore */ }
  let photoURL = "";
  try { photoURL = localStorage.getItem(PHOTO_KEY) || ""; } catch (e) { /* ignore */ }
  let photoImg = null;
  function loadPhoto(cb) {
    if (!photoURL || !/^data:image\/(png|jpeg|webp);base64,/.test(photoURL)) { photoImg = null; return; }
    const im = new Image();
    im.onload = () => { photoImg = im; if (cb) cb(); };
    im.onerror = () => { photoImg = null; };
    im.src = photoURL;
  }
  loadPhoto(() => { try { renderPreview(); } catch (e) { /* not ready */ } });
  const FONTS = {
    rounded: 'ui-rounded, "Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif',
    sans: 'system-ui, "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif',
    serif: 'Georgia, "Times New Roman", "Liberation Serif", serif',
    mono: 'ui-monospace, "Cascadia Mono", Menlo, Consolas, "Liberation Mono", monospace'
  };
  const FREE_EVENTS = 5;
  const PRO_EXPORTS = ["phone", "desktop"];

  /* ---------- dates (local time, no timezone drift) ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parseISO = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const daysBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dayOfYear = (d) => daysBetween(new Date(d.getFullYear(), 0, 1), d) + 1;
  const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
  const fmtDate = (d, opts = { weekday: "short", day: "numeric", month: "short", year: "numeric" }) => d.toLocaleDateString(undefined, opts);
  const validISO = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parseISO(s)) === s;
  const hex = (s) => /^#[0-9a-f]{6}$/i.test(s);
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;

  /* ---------- state ---------- */
  function starters() {
    const t = startOfDay(new Date());
    const mk = (title, date, icon, color, repeat, countUp) => ({ id: uid(), title, date: iso(date), icon, color, repeat: !!repeat, countUp: !!countUp });
    return [
      mk("New Year's Day", new Date(t.getFullYear() + 1, 0, 1), "🎉", "#f2a93b", true),
      mk("Weekend escape", addDays(t, ((6 - t.getDay() + 7) % 7) || 7), "🏔️", "#3fb37f"),
      mk("Birthday", addDays(t, 48), "🎂", "#e7548a", true),
      mk("Summer holiday", addDays(t, 170), "🏖️", "#3b8eea"),
      mk("Started a new project", addDays(t, -32), "🚀", "#8a6cf0", false, true)
    ];
  }
  const defaults = () => ({
    v: 2, view: "year", size: "medium", theme: "sunrise", shape: "circle", bgStyle: "gradient", font: "rounded",
    monday: true, highlightToday: true, showIcons: true, selectedEvent: null, events: starters(),
    custom: { on: false, bg: "#fff6ec", bg2: "#ffe3c7", past: "#f0603a", today: "#3a2418", future: "#f3cdb0", fg: "#3a2418" },
    profiles: [{ id: "main", name: "Me", events: [] }], activeProfile: "main", categoryFilter: "all", photoDim: 35
  });

  function cleanEvents(arr) {
    return arr.filter((e) => e && typeof e.title === "string" && validISO(e.date)).map((e) => ({
      id: typeof e.id === "string" ? e.id : uid(),
      title: e.title.slice(0, 40),
      date: e.date,
      icon: ICONS.includes(e.icon) ? e.icon : "🎉",
      color: hex(e.color) ? e.color : COLORS[0],
      repeat: !!e.repeat,
      countUp: !!e.countUp,
      repeatRule: REPEAT_RULES.includes(e.repeatRule) ? e.repeatRule : (e.repeat ? "yearly" : "none"),
      interval: Number.isInteger(e.interval) && e.interval >= 1 && e.interval <= 365 ? e.interval : 14,
      category: CAT_IDS.includes(e.category) ? e.category : "other",
      tags: Array.isArray(e.tags) ? e.tags.filter((t) => typeof t === "string").map((t) => t.trim().slice(0, 20)).filter(Boolean).slice(0, 6) : [],
      archived: !!e.archived,
      note: typeof e.note === "string" ? e.note.slice(0, 80) : ""
    }));
  }
  function ruleOf(ev) { return REPEAT_RULES.includes(ev.repeatRule) ? ev.repeatRule : (ev.repeat ? "yearly" : "none"); }
  const RULE_LABEL = { none: "", yearly: "yearly", monthly: "monthly", weekly: "weekly", custom: "custom" };

  /* profiles: the active profile's countdowns live in state.events; others are stored in state.profiles */
  function cleanProfiles(raw, activeEvents) {
    const list = Array.isArray(raw) ? raw.filter((p) => p && typeof p.id === "string" && typeof p.name === "string").slice(0, 8) : [];
    const out = list.map((p) => ({ id: p.id.slice(0, 24), name: p.name.slice(0, 24) || "Profile", events: Array.isArray(p.events) ? cleanEvents(p.events) : [] }));
    if (!out.length) out.push({ id: "main", name: "Me", events: [] });
    return out;
  }
  function sanitize(raw) {
    const d = defaults();
    if (!raw || typeof raw !== "object") return d;
    const s = Object.assign({}, d);
    if (VIEWS.includes(raw.view)) s.view = raw.view;
    if (SIZES[raw.size]) s.size = raw.size;
    if (THEMES.some((t) => t.id === raw.theme)) s.theme = raw.theme;
    if (SHAPES.includes(raw.shape)) s.shape = raw.shape;
    if (raw.shape === "square" && raw.v !== 2) s.shape = "rounded"; // legacy "square" meant rounded square
    if (BGS.includes(raw.bgStyle)) s.bgStyle = raw.bgStyle;
    if (FONTS[raw.font]) s.font = raw.font;
    ["monday", "highlightToday", "showIcons"].forEach((k) => { if (typeof raw[k] === "boolean") s[k] = raw[k]; });
    if (Array.isArray(raw.events)) s.events = cleanEvents(raw.events);
    if (raw.custom && typeof raw.custom === "object") {
      s.custom = Object.assign({}, d.custom);
      Object.keys(d.custom).forEach((k) => { if (k !== "on" && hex(raw.custom[k])) s.custom[k] = raw.custom[k]; });
      s.custom.on = !!raw.custom.on;
    }
    s.selectedEvent = typeof raw.selectedEvent === "string" ? raw.selectedEvent : null;
    s.profiles = cleanProfiles(raw.profiles);
    s.activeProfile = s.profiles.some((p) => p.id === raw.activeProfile) ? raw.activeProfile : s.profiles[0].id;
    s.categoryFilter = raw.categoryFilter === "all" || CAT_IDS.includes(raw.categoryFilter) ? raw.categoryFilter : "all";
    if (Number.isFinite(raw.photoDim)) s.photoDim = Math.max(0, Math.min(80, Math.round(raw.photoDim)));
    return s;
  }

  let state = defaults();
  try { const raw = localStorage.getItem(KEY); if (raw) state = sanitize(JSON.parse(raw)); } catch (e) { state = defaults(); }
  function save() {
    const prof = (state.profiles || []).find((p) => p.id === state.activeProfile);
    if (prof) prof.events = state.events;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
  }

  /* ---------- monetization ---------- */
  let proPreview = false;
  try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) { /* ignore */ }
  const isPro = () => proPreview;
  function setProPreview(on) {
    proPreview = !!on;
    try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) { /* ignore */ }
    applyPlan();
    renderAll();
  }
  function applyPlan() {
    $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => { c.checked = proPreview; });
    const st = $("#planStatus");
    st.textContent = proPreview ? "✦ Pro" : "Free";
    st.classList.toggle("pro", proPreview);
    $("#adSlot").hidden = proPreview;
    document.body.classList.toggle("has-ad", !proPreview);
    $("#upgradeBtn").hidden = proPreview;
  }

  function theme() {
    const t = baseTheme();
    if (state.bgStyle === "photo" && photoImg) return Object.assign({}, t, { fg: "#ffffff", muted: "rgba(255,255,255,.82)", future: "rgba(255,255,255,.38)" });
    return t;
  }
  function baseTheme() {
    const base = THEMES.find((t) => t.id === state.theme) || THEMES[0];
    if (state.custom.on && isPro()) {
      const c = state.custom;
      return { id: "custom", name: "Custom", bg: c.bg, bg2: c.bg2, fg: c.fg, muted: c.fg, past: c.past, today: c.today, future: c.future, accent: c.past };
    }
    if (base.friend && !friendPack) return THEMES[0];
    if (base.pro && !isPro()) return THEMES[0];
    return base;
  }
  const fontStack = () => FONTS[state.font] || FONTS.rounded;

  /* ---------- event math ---------- */
  function addMonthsClamped(d, n) {
    const y = d.getFullYear(), m = d.getMonth() + n;
    const ty = y + Math.floor(m / 12), tm = ((m % 12) + 12) % 12;
    return new Date(ty, tm, Math.min(d.getDate(), daysInMonth(ty, tm)));
  }
  function nextOccurrence(ev, today) {
    const d = parseISO(ev.date);
    const rule = ruleOf(ev);
    if (ev.countUp || rule === "none") return d;
    if (daysBetween(today, d) > 0) return d;
    if (rule === "yearly") {
      const mk = (yy) => (d.getMonth() === 1 && d.getDate() === 29 && !isLeap(yy)) ? new Date(yy, 1, 28) : new Date(yy, d.getMonth(), d.getDate());
      let cand = mk(today.getFullYear());
      if (daysBetween(today, cand) < 0) cand = mk(today.getFullYear() + 1);
      return cand;
    }
    if (rule === "monthly") {
      let n = (today.getFullYear() - d.getFullYear()) * 12 + (today.getMonth() - d.getMonth());
      let cand = addMonthsClamped(d, Math.max(0, n));
      if (daysBetween(today, cand) < 0) cand = addMonthsClamped(d, Math.max(0, n) + 1);
      return cand;
    }
    const step = rule === "weekly" ? 7 : Math.max(1, ev.interval || 14);
    const diff = daysBetween(d, today);
    const k = Math.ceil(diff / step);
    return addDays(d, k * step);
  }
  function eventInfo(ev, today = startOfDay(new Date())) {
    const target = nextOccurrence(ev, today);
    const days = daysBetween(today, target);
    return { target, days, since: ev.countUp ? daysBetween(parseISO(ev.date), today) : null };
  }
  function activeEvents() { return state.events.filter((e) => !e.archived); }
  function sortedEvents() {
    const today = startOfDay(new Date());
    return activeEvents().slice().sort((a, b) => {
      const da = eventInfo(a, today).days, db = eventInfo(b, today).days;
      const pa = da < 0 && !a.countUp ? 1 : 0, pb = db < 0 && !b.countUp ? 1 : 0;
      return pa - pb || (pa ? db - da : da - db);
    });
  }
  function currentEvent() {
    const list = sortedEvents();
    return list.find((e) => e.id === state.selectedEvent) || list.find((e) => !e.countUp) || list[0] || null;
  }

  /* year stats */
  function yearStats(today = startOfDay(new Date())) {
    const y = today.getFullYear();
    const total = isLeap(y) ? 366 : 365;
    const doy = dayOfYear(today);
    let weekendsLeft = 0, workdaysLeft = 0, weekendDaysLeft = 0;
    for (let d = addDays(today, 1); d.getFullYear() === y; d = addDays(d, 1)) {
      if (isWeekend(d)) { weekendDaysLeft++; if (d.getDay() === 6 || (d.getDay() === 0 && d.getMonth() === 0 && d.getDate() === 1)) weekendsLeft++; }
      else workdaysLeft++;
    }
    // weekends left = remaining Saturdays (a weekend is counted by its Saturday; a lone Sunday on Jan 1 edge handled above)
    return { y, total, doy, weekendsLeft, workdaysLeft, weekendDaysLeft };
  }
  function weekInfo(today = startOfDay(new Date())) {
    const dow = today.getDay();
    const idx = state.monday ? (dow + 6) % 7 : dow; // 0..6 within week
    const start = addDays(today, -idx);
    return { idx, start, days: Array.from({ length: 7 }, (_, i) => addDays(start, i)) };
  }

  /* ---------- drawing helpers ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function dot(ctx, cx, cy, size, shape) {
    const r = size / 2;
    ctx.beginPath();
    if (shape === "square") {
      ctx.rect(cx - r, cy - r, size, size);
    } else if (shape === "rounded") {
      const rr = size * 0.28, x = cx - r, y = cy - r;
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + size, y, x + size, y + size, rr);
      ctx.arcTo(x + size, y + size, x, y + size, rr);
      ctx.arcTo(x, y + size, x, y, rr);
      ctx.arcTo(x, y, x + size, y, rr);
      ctx.closePath();
    } else if (shape === "diamond") {
      const k = r * 1.15;
      ctx.moveTo(cx, cy - k); ctx.lineTo(cx + k, cy); ctx.lineTo(cx, cy + k); ctx.lineTo(cx - k, cy); ctx.closePath();
    } else if (shape === "star") {
      const R = r * 1.2, ri = R * 0.47;
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? ri : R;
        const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
    } else if (shape === "heart") {
      const s = size * 1.12, x = cx - s / 2, y = cy - s / 2 + s * 0.04;
      ctx.moveTo(x + s / 2, y + s * 0.92);
      ctx.bezierCurveTo(x - s * 0.08, y + s * 0.55, x + s * 0.02, y + s * 0.08, x + s / 2, y + s * 0.3);
      ctx.bezierCurveTo(x + s * 0.98, y + s * 0.08, x + s * 1.08, y + s * 0.55, x + s / 2, y + s * 0.92);
      ctx.closePath();
    } else {
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  function text(ctx, str, x, y, size, color, weight = 600, align = "left", baseline = "alphabetic") {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px " + fontStack();
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(String(str), x, y);
  }
  function fitSize(ctx, str, maxW, size, weight = 700) {
    let s = size;
    ctx.font = weight + " " + s + "px " + fontStack();
    while (ctx.measureText(String(str)).width > maxW && s > 9) { s -= 1; ctx.font = weight + " " + s + "px " + fontStack(); }
    return s;
  }
  function ellipsize(ctx, str, maxW, size, weight = 700) {
    ctx.font = weight + " " + size + "px " + fontStack();
    if (ctx.measureText(str).width <= maxW) return str;
    let s = str;
    while (s.length > 1 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
    return s + "…";
  }

  function gridLayout(n, x, y, w, h, gapRatio = 0.42, fixedCols = 0) {
    let best = null;
    const tryCols = fixedCols ? [fixedCols] : Array.from({ length: Math.max(1, n) }, (_, i) => i + 1);
    for (const cols of tryCols) {
      const rows = Math.ceil(n / cols);
      const cell = Math.min(w / (cols + (cols - 1) * gapRatio), h / (rows + (rows - 1) * gapRatio));
      if (!best || cell > best.cell) best = { cols, rows, cell };
    }
    const gap = best.cell * gapRatio;
    const gw = best.cols * best.cell + (best.cols - 1) * gap;
    const gh = best.rows * best.cell + (best.rows - 1) * gap;
    return Object.assign(best, { gap, x0: x + (w - gw) / 2, y0: y + (h - gh) / 2 });
  }
  function drawGrid(ctx, n, done, todayIdx, box, shape, colors, fixedCols = 0, highlightToday = true) {
    if (n <= 0 || box.w <= 0 || box.h <= 0) return null;
    const g = gridLayout(n, box.x, box.y, box.w, box.h, 0.42, fixedCols);
    for (let i = 0; i < n; i++) {
      const c = i % g.cols, r = Math.floor(i / g.cols);
      const cx = g.x0 + c * (g.cell + g.gap) + g.cell / 2;
      const cy = g.y0 + r * (g.cell + g.gap) + g.cell / 2;
      const isToday = i === todayIdx;
      if (isToday && highlightToday) {
        ctx.fillStyle = colors.today;
        dot(ctx, cx, cy, g.cell * 1.18, shape);
        ctx.strokeStyle = colors.today; ctx.globalAlpha = .35; ctx.lineWidth = Math.max(1.5, g.cell * .18);
        ctx.beginPath(); ctx.arc(cx, cy, g.cell * 0.95, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = i < done ? colors.past : colors.future;
        dot(ctx, cx, cy, g.cell, shape);
      }
    }
    return g;
  }

  function paintBackground(ctx, x, y, w, h, th) {
    if (state.bgStyle === "photo" && photoImg) {
      const iw = photoImg.naturalWidth || photoImg.width, ih = photoImg.naturalHeight || photoImg.height;
      const k = Math.max(w / iw, h / ih);
      const dw = iw * k, dh = ih * k;
      ctx.drawImage(photoImg, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      ctx.fillStyle = "rgba(0,0,0," + ((state.photoDim || 0) / 100).toFixed(2) + ")";
      ctx.fillRect(x, y, w, h);
      return;
    }
    if (state.bgStyle === "solid") { ctx.fillStyle = th.bg; ctx.fill(); return; }
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, th.bg); grad.addColorStop(1, th.bg2);
    ctx.fillStyle = grad; ctx.fill();
    if (state.bgStyle === "grid") {
      const step = Math.min(w, h) / 12;
      ctx.save();
      ctx.strokeStyle = th.fg; ctx.globalAlpha = 0.08; ctx.lineWidth = Math.max(1, step * 0.04);
      ctx.beginPath();
      for (let gx = x + step; gx < x + w; gx += step) { ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); }
      for (let gy = y + step; gy < y + h; gy += step) { ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); }
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ---------- widget content renderers ---------- */
  function drawYear(ctx, size, inner, u, th, today) {
    const ys = yearStats(today);
    const { total, doy, y } = ys;
    const left = total - doy;
    const pct = Math.round((doy / total) * 100);
    const shape = state.shape;
    if (size === "small") {
      text(ctx, y + " · " + pct + "%", inner.x, inner.y + 22 * u, 22 * u, th.fg, 700);
      drawGrid(ctx, total, doy - 1, doy - 1, { x: inner.x, y: inner.y + 36 * u, w: inner.w, h: inner.h - 62 * u }, shape, th, 0, state.highlightToday);
      text(ctx, left + " days left", inner.x, inner.y + inner.h, 19 * u, th.muted, 600);
    } else if (size === "medium") {
      const colW = inner.w * 0.33;
      text(ctx, String(y), inner.x, inner.y + 30 * u, 28 * u, th.muted, 700);
      text(ctx, pct + "%", inner.x, inner.y + 104 * u, 74 * u, th.fg, 800);
      text(ctx, "of the year", inner.x, inner.y + 136 * u, 22 * u, th.muted, 600);
      text(ctx, (doy - 1) + " passed", inner.x, inner.y + inner.h - 30 * u, 20 * u, th.fg, 600);
      text(ctx, left + " days left", inner.x, inner.y + inner.h - 2 * u, 20 * u, th.accent, 700);
      drawGrid(ctx, total, doy - 1, doy - 1, { x: inner.x + colW, y: inner.y, w: inner.w - colW, h: inner.h }, shape, th, 0, state.highlightToday);
    } else {
      const H = inner.h;
        text(ctx, "Year " + y, inner.x, inner.y + H * 0.05, 28 * u, th.muted, 700);
        text(ctx, pct + "%", inner.x, inner.y + H * 0.285, 76 * u, th.fg, 800);
        ctx.font = "800 " + 76 * u + "px " + fontStack();
        const pctW = ctx.measureText(pct + "%").width;
        text(ctx, "complete", inner.x + pctW + 14 * u, inner.y + H * 0.265, 26 * u, th.muted, 600);
        drawGrid(ctx, total, doy - 1, doy - 1, { x: inner.x, y: inner.y + H * 0.32, w: inner.w, h: H * 0.50 }, shape, th, 0, state.highlightToday);
        const pa = (doy - 1) + " passed", pb = "  ·  ", pc = left + " left";
        ctx.font = "600 " + 24 * u + "px " + fontStack(); const wa = ctx.measureText(pa).width;
        const wb = ctx.measureText(pb).width;
        text(ctx, pa, inner.x, inner.y + H * 0.91, 24 * u, th.fg, 600);
        text(ctx, pb, inner.x + wa, inner.y + H * 0.91, 24 * u, th.muted, 600);
        text(ctx, pc, inner.x + wa + wb, inner.y + H * 0.91, 24 * u, th.accent, 700);
        text(ctx, ys.weekendsLeft + (ys.weekendsLeft === 1 ? " weekend · " : " weekends · ") + ys.workdaysLeft + " workdays left", inner.x, inner.y + H * 0.985, 21 * u, th.muted, 600);
    }
  }

  function drawDay(ctx, size, inner, u, th, now) {
    const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const frac = secs / 86400;
    const pct = Math.floor(frac * 100);
    const blocks = 48;
    const doneBlocks = Math.floor(frac * blocks);
    const hh = pad(now.getHours()), mm = pad(now.getMinutes());
    const leftH = Math.floor((86400 - secs) / 3600), leftM = Math.floor(((86400 - secs) % 3600) / 60);
    const weekday = now.toLocaleDateString(undefined, { weekday: "long" });
    const shape = state.shape;
    if (size === "small") {
      text(ctx, weekday, inner.x, inner.y + 22 * u, 22 * u, th.muted, 700);
      text(ctx, hh + ":" + mm, inner.x, inner.y + 84 * u, 62 * u, th.fg, 800);
      drawGrid(ctx, blocks, doneBlocks, doneBlocks, { x: inner.x, y: inner.y + 104 * u, w: inner.w, h: inner.h - 140 * u }, shape, th, 8, state.highlightToday);
      text(ctx, pct + "% of today", inner.x, inner.y + inner.h, 19 * u, th.accent, 700);
    } else if (size === "medium") {
      text(ctx, weekday + " · " + fmtDate(now, { day: "numeric", month: "long" }), inner.x, inner.y + 24 * u, 22 * u, th.muted, 700);
      text(ctx, hh + ":" + mm, inner.x, inner.y + 112 * u, 86 * u, th.fg, 800);
      text(ctx, pct + "% of today · " + leftH + "h " + leftM + "m left", inner.x, inner.y + 150 * u, 21 * u, th.accent, 700);
      drawGrid(ctx, blocks, doneBlocks, doneBlocks, { x: inner.x, y: inner.y + inner.h - 74 * u, w: inner.w, h: 64 * u }, shape, th, 24, state.highlightToday);
    } else {
      text(ctx, weekday, inner.x, inner.y + 30 * u, 28 * u, th.muted, 700);
      text(ctx, fmtDate(now, { day: "numeric", month: "long", year: "numeric" }), inner.x + inner.w, inner.y + 30 * u, 24 * u, th.muted, 600, "right");
      text(ctx, hh + ":" + mm, inner.x + inner.w / 2, inner.y + 190 * u, 150 * u, th.fg, 800, "center");
      text(ctx, pct + "% of today", inner.x + inner.w / 2, inner.y + 240 * u, 30 * u, th.accent, 700, "center");
      drawGrid(ctx, 24, now.getHours(), now.getHours(), { x: inner.x, y: inner.y + 280 * u, w: inner.w, h: inner.h - 280 * u - 70 * u }, shape, th, 6, state.highlightToday);
      text(ctx, "Each dot is one hour · " + leftH + "h " + leftM + "m left today", inner.x + inner.w / 2, inner.y + inner.h - 4 * u, 22 * u, th.muted, 600, "center");
    }
  }

  function drawWeek(ctx, size, inner, u, th, now) {
    const today = startOfDay(now);
    const wi = weekInfo(today);
    const dayFrac = (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400;
    const pct = Math.round(((wi.idx + dayFrac) / 7) * 100);
    const ys = yearStats(today);
    const jan1 = new Date(today.getFullYear(), 0, 1);
    const shift = state.monday ? (jan1.getDay() + 6) % 7 : jan1.getDay();
    const weekNo = Math.floor((ys.doy - 1 + shift) / 7) + 1;
    const shape = state.shape;
    const labels = wi.days.map((d) => d.toLocaleDateString(undefined, { weekday: "narrow" }));
    const drawDays = (bx, by, bw, bh, showLabels) => {
      const labH = showLabels ? bh * 0.28 : 0;
      const cell = Math.min(bw / 7, bh - labH);
      const gx = bx + (bw - cell * 7) / 2;
      const cy = by + labH + (bh - labH) / 2;
      for (let i = 0; i < 7; i++) {
        const cx = gx + i * cell + cell / 2;
        if (showLabels) text(ctx, labels[i], cx, by + labH * 0.72, Math.max(10, cell * 0.3), i === wi.idx ? th.fg : th.muted, 700, "center");
        if (i === wi.idx && state.highlightToday) {
          ctx.fillStyle = th.today; dot(ctx, cx, cy, cell * 0.74, shape);
        } else {
          ctx.fillStyle = i < wi.idx ? th.past : th.future; dot(ctx, cx, cy, cell * 0.58, shape);
        }
      }
    };
    const range = fmtDate(wi.days[0], { day: "numeric", month: "short" }) + " – " + fmtDate(wi.days[6], { day: "numeric", month: "short" });
    if (size === "small") {
      text(ctx, "Week " + weekNo, inner.x, inner.y + 22 * u, 22 * u, th.muted, 700);
      text(ctx, pct + "%", inner.x, inner.y + 84 * u, 58 * u, th.fg, 800);
      drawDays(inner.x, inner.y + 104 * u, inner.w, inner.h - 134 * u, true);
      text(ctx, (6 - wi.idx) + " days left this week", inner.x, inner.y + inner.h, 17 * u, th.accent, 700);
    } else if (size === "medium") {
      const colW = inner.w * 0.36;
      text(ctx, "Week " + weekNo, inner.x, inner.y + 28 * u, 26 * u, th.muted, 700);
      text(ctx, pct + "%", inner.x, inner.y + 108 * u, 74 * u, th.fg, 800);
      text(ctx, "of the week", inner.x, inner.y + 138 * u, 21 * u, th.muted, 600);
      text(ctx, range, inner.x, inner.y + inner.h - 2 * u, fitSize(ctx, range, colW - 8, 19 * u, 600), th.accent, 600);
      drawDays(inner.x + colW, inner.y + 20 * u, inner.w - colW, inner.h - 40 * u, true);
    } else {
      const H = inner.h;
      text(ctx, "Week " + weekNo, inner.x, inner.y + H * 0.06, 28 * u, th.muted, 700);
      
      text(ctx, pct + "%", inner.x, inner.y + H * 0.31, 84 * u, th.fg, 800);
      ctx.font = "800 " + 84 * u + "px " + fontStack();
      const pwid = ctx.measureText(pct + "%").width;
      text(ctx, "of the week", inner.x + pwid + 16 * u, inner.y + H * 0.29, fitSize(ctx, "of the week", inner.w - pwid - 16 * u, 28 * u, 600), th.muted, 600);
      drawDays(inner.x, inner.y + H * 0.36, inner.w, H * 0.50, true);
      const foot = range + " · " + (6 - wi.idx) + " days left this week";
      text(ctx, foot, inner.x + inner.w / 2, inner.y + H * 0.985, fitSize(ctx, foot, inner.w, 22 * u, 700), th.accent, 700, "center");
    }
  }

  function drawMonth(ctx, size, inner, u, th, today) {
    const y = today.getFullYear(), m = today.getMonth();
    const dim = daysInMonth(y, m);
    const first = new Date(y, m, 1).getDay();
    const offset = state.monday ? (first + 6) % 7 : first;
    const monthName = today.toLocaleDateString(undefined, { month: "long" });
    const dnum = today.getDate();
    const shape = state.shape;
    const letters = state.monday ? ["M", "T", "W", "T", "F", "S", "S"] : ["S", "M", "T", "W", "T", "F", "S"];
    const drawM = (bx, by, bw, bh, showLetters) => {
      const rows = Math.ceil((offset + dim) / 7);
      const headH = showLetters ? bh * 0.12 : 0;
      const cellW = bw / 7, cellH = (bh - headH) / rows;
      const cell = Math.min(cellW, cellH);
      const gx = bx + (bw - cell * 7) / 2;
      if (showLetters) letters.forEach((L, i) => text(ctx, L, gx + i * cell + cell / 2, by + headH * 0.7, Math.max(9, cell * 0.34), th.muted, 700, "center"));
      for (let d = 1; d <= dim; d++) {
        const idx = offset + d - 1;
        const cx = gx + (idx % 7) * cell + cell / 2;
        const cy = by + headH + Math.floor(idx / 7) * cellH + cellH / 2;
        if (d === dnum && state.highlightToday) { ctx.fillStyle = th.today; dot(ctx, cx, cy, cell * 0.78, shape); }
        else { ctx.fillStyle = d < dnum ? th.past : th.future; dot(ctx, cx, cy, cell * 0.62, shape); }
      }
    };
    if (size === "small") {
      text(ctx, monthName, inner.x, inner.y + 22 * u, 24 * u, th.fg, 700);
      text(ctx, dnum + "/" + dim, inner.x + inner.w, inner.y + 22 * u, 20 * u, th.muted, 600, "right");
      drawM(inner.x, inner.y + 36 * u, inner.w, inner.h - 36 * u, false);
    } else if (size === "medium") {
      const colW = inner.w * 0.4;
      text(ctx, monthName, inner.x, inner.y + 30 * u, fitSize(ctx, monthName, colW - 10, 34 * u), th.fg, 700);
      text(ctx, String(y), inner.x, inner.y + 62 * u, 22 * u, th.muted, 600);
      text(ctx, "Day " + dnum, inner.x, inner.y + 130 * u, 44 * u, th.accent, 800);
      text(ctx, "of " + dim, inner.x, inner.y + 160 * u, 22 * u, th.muted, 600);
      text(ctx, (dim - dnum) + " days left", inner.x, inner.y + inner.h - 2 * u, 20 * u, th.fg, 600);
      drawM(inner.x + colW, inner.y, inner.w - colW, inner.h, true);
    } else {
      text(ctx, monthName + " " + y, inner.x, inner.y + inner.h * 0.07, 36 * u, th.fg, 700);


      drawM(inner.x, inner.y + 60 * u, inner.w, inner.h - 60 * u - 46 * u, true);
      text(ctx, (dim - dnum) + " days left in " + monthName, inner.x + inner.w / 2, inner.y + inner.h - 2 * u, 22 * u, th.muted, 600, "center");
    }
  }

  function countdownParts(ev, today) {
    const info = eventInfo(ev, today);
    if (ev.countUp) {
      const n = Math.max(0, info.since);
      return { big: String(n), unit: n === 1 ? "day since" : "days since", days: info.days, target: parseISO(ev.date), n };
    }
    const days = info.days;
    return {
      big: days === 0 ? "Today" : String(Math.abs(days)),
      unit: days === 0 ? "It's the day!" : days > 0 ? (days === 1 ? "day to go" : "days to go") : (days === -1 ? "day ago" : "days ago"),
      days, target: info.target, n: Math.abs(days)
    };
  }
  const withIcon = (ev) => (state.showIcons ? ev.icon + "  " : "") + ev.title;

  function drawCountdown(ctx, size, inner, u, th, today) {
    const ev = currentEvent();
    if (!ev) {
      text(ctx, "No countdowns", inner.x + inner.w / 2, inner.y + inner.h / 2 - 6 * u, 26 * u, th.fg, 700, "center");
      text(ctx, "Add one in the app", inner.x + inner.w / 2, inner.y + inner.h / 2 + 26 * u, 19 * u, th.muted, 600, "center");
      return;
    }
    const p = countdownParts(ev, today);
    const shape = state.shape;
    const colors = { past: ev.color, today: th.today, future: th.future };
    const label = withIcon(ev);
    const dateStr = fmtDate(p.target, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    if (size === "small") {
      text(ctx, ellipsize(ctx, label, inner.w, 22 * u), inner.x, inner.y + 22 * u, 22 * u, th.muted, 700);
      text(ctx, p.big, inner.x, inner.y + 118 * u, p.big === "Today" ? 64 * u : fitSize(ctx, p.big, inner.w, 100 * u, 800), th.fg, 800);
      text(ctx, p.unit, inner.x, inner.y + 150 * u, 22 * u, ev.color, 700);
      text(ctx, fmtDate(p.target, { day: "numeric", month: "short", year: "numeric" }), inner.x, inner.y + inner.h, 18 * u, th.muted, 600);
    } else if (size === "medium") {
      const colW = inner.w * 0.46;
      text(ctx, ellipsize(ctx, label, colW - 8, 24 * u), inner.x, inner.y + 26 * u, 24 * u, th.muted, 700);
      text(ctx, p.big, inner.x, inner.y + 140 * u, p.big === "Today" ? 70 * u : fitSize(ctx, p.big, colW - 10, 110 * u, 800), th.fg, 800);
      text(ctx, p.unit, inner.x, inner.y + 176 * u, 24 * u, ev.color, 700);
      text(ctx, dateStr, inner.x, inner.y + inner.h - 2 * u, 19 * u, th.muted, 600);
      if (ev.countUp) {
        const n = Math.max(1, Math.min(p.n, 100));
        drawGrid(ctx, n, n, -1, { x: inner.x + colW, y: inner.y, w: inner.w - colW, h: inner.h }, shape, colors, 0, false);
      } else if (p.days > 0) {
        const n = Math.min(p.days, 100);
        drawGrid(ctx, n, 0, -1, { x: inner.x + colW, y: inner.y, w: inner.w - colW, h: inner.h }, shape, colors, 0, false);
      } else {
        text(ctx, ev.icon, inner.x + colW + (inner.w - colW) / 2, inner.y + inner.h / 2, 120 * u, th.fg, 400, "center", "middle");
      }
    } else {
      const H = inner.h, cx = inner.x + inner.w / 2;
      if (state.showIcons) text(ctx, ev.icon, cx, inner.y + H * 0.08, 64 * u, th.fg, 400, "center", "middle");
      const tSize = fitSize(ctx, ev.title, inner.w, 34 * u);
      text(ctx, ev.title, cx, inner.y + H * 0.23, tSize, th.muted, 700, "center");
      text(ctx, p.big, cx, inner.y + H * 0.52, p.big === "Today" ? 70 * u : fitSize(ctx, p.big, inner.w, 96 * u, 800), th.fg, 800, "center");
      text(ctx, p.unit, cx, inner.y + H * 0.61, 30 * u, ev.color, 700, "center");
      const n = ev.countUp ? Math.min(p.n, 120) : (p.days > 0 ? Math.min(p.days, 120) : 0);
      if (n > 0) drawGrid(ctx, n, ev.countUp ? n : 0, -1, { x: inner.x + inner.w * 0.08, y: inner.y + H * 0.65, w: inner.w * 0.84, h: H * 0.24 }, shape, colors, 0, false);
      const dl = fmtDate(p.target, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      text(ctx, dl, cx, inner.y + H * 0.985, fitSize(ctx, dl, inner.w, 22 * u, 600), th.muted, 600, "center");
    }
  }

  function timelineItems(today) {
    const items = [];
    activeEvents().forEach((ev) => {
      const p = countdownParts(ev, today);
      items.push({ ev, date: p.target, days: ev.countUp ? -Math.max(0, p.since) : p.days, countUp: ev.countUp, p });
    });
    items.sort((a, b) => a.date - b.date);
    return items;
  }
  function drawTimeline(ctx, size, inner, u, th, today) {
    const items = timelineItems(today);
    const maxRows = size === "small" ? 3 : size === "medium" ? 4 : 8;
    text(ctx, "Milestones", inner.x, inner.y + 24 * u, (size === "small" ? 22 : 26) * u, th.fg, 700);
    text(ctx, fmtDate(today, { day: "numeric", month: "short" }), inner.x + inner.w, inner.y + 24 * u, 18 * u, th.muted, 600, "right");
    if (!items.length) { text(ctx, "Add countdowns or milestones", inner.x, inner.y + 70 * u, 18 * u, th.muted, 600); return; }
    // prefer showing upcoming first, include recent past if room
    const upcoming = items.filter((i) => i.days >= 0 || i.countUp);
    const shown = (upcoming.length >= maxRows ? upcoming : items.slice(Math.max(0, items.length - maxRows))).slice(0, maxRows);
    const top = inner.y + 44 * u;
    const rowH = (inner.y + inner.h - top) / maxRows;
    const lx = inner.x + 9 * u;
    ctx.strokeStyle = th.future; ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.moveTo(lx, top + rowH * 0.35); ctx.lineTo(lx, top + rowH * (shown.length - 0.6)); ctx.stroke();
    shown.forEach((it, i) => {
      const cy = top + rowH * (i + 0.42);
      ctx.fillStyle = it.ev.color;
      ctx.beginPath(); ctx.arc(lx, cy, 8 * u, 0, Math.PI * 2); ctx.fill();
      const tx = lx + 22 * u;
      const right = it.countUp ? it.p.big + "d since" : it.days === 0 ? "today" : it.days > 0 ? it.days + "d" : Math.abs(it.days) + "d ago";
      const fs = (size === "small" ? 17 : 21) * u;
      ctx.font = "700 " + fs + "px " + fontStack();
      const rw = ctx.measureText(right).width;
      const title = (state.showIcons && size !== "small" ? it.ev.icon + " " : "") + it.ev.title;
      text(ctx, ellipsize(ctx, title, inner.x + inner.w - tx - rw - 12 * u, fs, 700), tx, cy + fs * 0.1, fs, th.fg, 700, "left", "middle");
      text(ctx, right, inner.x + inner.w, cy + fs * 0.1, fs, it.ev.color, 800, "right", "middle");
      if (size === "large" && rowH > fs * 2.3) text(ctx, fmtDate(it.date, { day: "numeric", month: "short", year: "numeric" }), tx, cy + fs * 1.05, 15 * u, th.muted, 600, "left", "middle");
    });
  }

  function ringProgress(ctx, cx, cy, r, lw, frac, track, color) {
    ctx.save();
    ctx.lineWidth = lw; ctx.lineCap = "round";
    ctx.strokeStyle = track;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = color;
    ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, frac))); ctx.stroke();
    ctx.restore();
  }
  function countdownProgress(ev, today) {
    if (!ev) return { frac: 0, p: null };
    const p = countdownParts(ev, today);
    if (ev.countUp) return { frac: 1, p };
    const start = parseISO(ev.date);
    const rule = ruleOf(ev);
    let span = 0;
    if (rule !== "none" && daysBetween(start, p.target) > 0) {
      if (rule === "yearly") span = 365; else if (rule === "monthly") span = 30; else if (rule === "weekly") span = 7; else span = ev.interval || 14;
    } else span = Math.max(1, daysBetween(start, p.target) + Math.max(0, p.days));
    const frac = p.days <= 0 ? 1 : 1 - Math.min(1, p.days / Math.max(span, p.days));
    return { frac, p };
  }
  function drawRing(ctx, size, inner, u, th, today) {
    const ev = currentEvent();
    const ys = yearStats(today);
    const { frac, p } = ev ? countdownProgress(ev, today) : { frac: ys.doy / ys.total, p: null };
    const color = ev ? ev.color : th.past;
    const big = p ? p.big : Math.round((ys.doy / ys.total) * 100) + "%";
    const unit = p ? p.unit : "of the year";
    const label = ev ? withIcon(ev) : "Year progress";
    if (size === "medium") {
      const r = inner.h * 0.4, cx = inner.x + r + 6 * u, cy = inner.y + inner.h / 2;
      ringProgress(ctx, cx, cy, r, 20 * u, frac, th.future, color);
      text(ctx, big, cx, cy + 6 * u, big === "Today" ? 40 * u : fitSize(ctx, big, r * 1.5, 64 * u, 800), th.fg, 800, "center", "middle");
      text(ctx, unit, cx, cy + 40 * u, 15 * u, th.muted, 600, "center", "middle");
      const tx = cx + r + 28 * u, tw = inner.x + inner.w - tx;
      text(ctx, ellipsize(ctx, label, tw, 26 * u), tx, inner.y + inner.h * 0.32, 26 * u, th.fg, 700, "left", "middle");
      text(ctx, Math.round(frac * 100) + "% there", tx, inner.y + inner.h * 0.52, 22 * u, color, 700, "left", "middle");
      if (p) text(ctx, fmtDate(p.target, { day: "numeric", month: "short", year: "numeric" }), tx, inner.y + inner.h * 0.7, 18 * u, th.muted, 600, "left", "middle");
      return;
    }
    const top = size === "large" ? 40 * u : 26 * u;
    text(ctx, ellipsize(ctx, label, inner.w, (size === "large" ? 30 : 20) * u), inner.x + inner.w / 2, inner.y + top * 0.6, (size === "large" ? 30 : 20) * u, th.muted, 700, "center", "middle");
    const r = Math.min(inner.w, inner.h - top) * 0.42, cx = inner.x + inner.w / 2, cy = inner.y + top + (inner.h - top) / 2;
    ringProgress(ctx, cx, cy, r, r * 0.16, frac, th.future, color);
    text(ctx, big, cx, cy - r * 0.05, big === "Today" ? r * 0.5 : fitSize(ctx, big, r * 1.4, r * 0.8, 800), th.fg, 800, "center", "middle");
    text(ctx, unit, cx, cy + r * 0.42, r * 0.2, th.muted, 600, "center", "middle");
  }
  function drawBigNum(ctx, size, inner, u, th, today) {
    const ev = currentEvent();
    const ys = yearStats(today);
    const p = ev ? countdownParts(ev, today) : null;
    const big = p ? p.big : String(ys.total - ys.doy);
    const unit = p ? p.unit : "days left in " + ys.y;
    const label = ev ? withIcon(ev) : "This year";
    const cx = inner.x + inner.w / 2;
    const lab = (size === "large" ? 32 : 22) * u;
    text(ctx, ellipsize(ctx, label, inner.w, lab), cx, inner.y + lab, lab, th.muted, 700, "center", "middle");
    const maxH = inner.h * (size === "small" ? 0.62 : 0.66);
    const fs = Math.min(maxH, fitSize(ctx, big, inner.w * 0.96, maxH, 800));
    text(ctx, big, cx, inner.y + inner.h * 0.55, fs, th.fg, 800, "center", "middle");
    text(ctx, unit, cx, inner.y + inner.h - (size === "large" ? 50 : 30) * u, (size === "large" ? 30 : 20) * u, ev ? ev.color : th.past, 700, "center", "middle");
    if (size !== "small" && p) text(ctx, fmtDate(p.target, { weekday: "short", day: "numeric", month: "short", year: "numeric" }), cx, inner.y + inner.h - 4 * u, (size === "large" ? 22 : 16) * u, th.muted, 600, "center", "middle");
  }
  function drawLock(ctx, size, inner, u, th, now) {
    const today = startOfDay(now);
    const cx = inner.x + inner.w / 2;
    const dateStr = fmtDate(now, { weekday: "long", day: "numeric", month: "long" });
    const clock = pad(now.getHours()) + ":" + pad(now.getMinutes());
    const ev = currentEvent();
    const p = ev ? countdownParts(ev, today) : null;
    const line = ev ? withIcon(ev) + " · " + (ev.countUp ? p.big + " " + p.unit : p.days === 0 ? "today!" : p.big + " " + p.unit) : "No countdown yet";
    const ys = yearStats(today);
    const pill = (pcx, py, maxW, fs, ph) => {
      ctx.font = "700 " + fs + "px " + fontStack();
      let lt = ellipsize(ctx, line, maxW - ph * 0.8, fs, 700);
      if (lt !== line && ev) {
        const shortLine = (state.showIcons ? ev.icon + " " : "") + (ev.countUp ? p.big + " " + p.unit : p.days === 0 ? "today!" : p.big + " " + p.unit);
        lt = ellipsize(ctx, shortLine, maxW - ph * 0.8, fs, 700);
      }
      const pw = Math.min(maxW, ctx.measureText(lt).width + ph * 0.8);
      roundRect(ctx, pcx - pw / 2, py - ph / 2, pw, ph, ph / 2);
      ctx.fillStyle = th.fg; ctx.globalAlpha = 0.14; ctx.fill(); ctx.globalAlpha = 1;
      text(ctx, lt, pcx, py, fs, th.fg, 700, "center", "middle");
    };
    if (size === "medium") {
      text(ctx, dateStr, inner.x, inner.y + 22 * u, 22 * u, th.muted, 600);
      text(ctx, Math.round((ys.doy / ys.total) * 100) + "% of " + ys.y, inner.x + inner.w, inner.y + 22 * u, 20 * u, th.muted, 600, "right");
      text(ctx, clock, inner.x, inner.y + inner.h * 0.56, fitSize(ctx, clock, inner.w * 0.7, 120 * u, 700), th.fg, 700, "left", "middle");
      ctx.font = "700 " + 22 * u + "px " + fontStack();
      const lt = ellipsize(ctx, line, inner.w, 22 * u, 700);
      text(ctx, lt, inner.x, inner.y + inner.h - 8 * u, 22 * u, ev ? ev.color : th.muted, 700);
      return;
    }
    const k = size === "large" ? 1.5 : 1;
    text(ctx, dateStr, cx, inner.y + 22 * u * k, fitSize(ctx, dateStr, inner.w, 24 * u * k, 600), th.muted, 600, "center", "middle");
    const clockSize = Math.min(fitSize(ctx, clock, inner.w * 0.92, 150 * u * k, 700), inner.h * 0.42);
    text(ctx, clock, cx, inner.y + inner.h * 0.42, clockSize, th.fg, 700, "center", "middle");
    pill(cx, inner.y + inner.h * 0.74, inner.w, 20 * u * k, 44 * u * k);
    if (size === "large") text(ctx, (ys.doy - 1) + " days into " + ys.y + " · " + (ys.total - ys.doy) + " to go", cx, inner.y + inner.h - 8 * u, 22 * u, th.muted, 600, "center", "middle");
  }

  /* Draw one widget of a given size into ctx at (x, y). */
  function drawWidget(ctx, x, y, w, h, size, view = state.view, now = new Date()) {
    const th = theme();
    const today = startOfDay(now);
    const radius = Math.min(w, h) * 0.13;
    ctx.save();
    roundRect(ctx, x, y, w, h, radius);
    paintBackground(ctx, x, y, w, h, th);
    ctx.clip();
    const pad = Math.min(w, h) * 0.085;
    const inner = { x: x + pad, y: y + pad, w: w - pad * 2, h: h - pad * 2 };
    const u = Math.min(w, h) / 340;
    if (view === "dashboard") drawDashboard(ctx, x, y, w, h, size, now, th);
    else if (view === "year") drawYear(ctx, size, inner, u, th, today);
    else if (view === "day") drawDay(ctx, size, inner, u, th, now);
    else if (view === "week") drawWeek(ctx, size, inner, u, th, now);
    else if (view === "month") drawMonth(ctx, size, inner, u, th, today);
    else if (view === "timeline") drawTimeline(ctx, size, inner, u, th, today);
    else if (view === "ring") drawRing(ctx, size, inner, u, th, today);
    else if (view === "bignum") drawBigNum(ctx, size, inner, u, th, today);
    else if (view === "lock") drawLock(ctx, size, inner, u, th, now);
    else drawCountdown(ctx, size, inner, u, th, today);
    ctx.restore();
  }

  /* Dashboard: composite of mini tiles. Tiles are drawn as separate small widgets on a board. */
  function drawDashboard(ctx, x, y, w, h, size, now, th) {
    const gap = Math.min(w, h) * 0.045;
    const tiles = [];
    if (size === "small") {
      // 2x2 mini tiles
      const t = (w - gap * 3) / 2;
      const views = ["year", "month", "week", "countdown"];
      views.forEach((v, i) => tiles.push({ v, x: x + gap + (i % 2) * (t + gap), y: y + gap + Math.floor(i / 2) * (t + gap), w: t, h: t, s: "small" }));
    } else if (size === "medium") {
      const t = (h - gap * 2);
      const sq = (w - gap * 3 - t) ;
      void sq;
      // left: medium-ish year, right: two stacked? simpler: three squares
      const s3 = (w - gap * 4) / 3;
      const top = y + (h - s3) / 2;
      ["year", "week", "countdown"].forEach((v, i) => tiles.push({ v, x: x + gap + i * (s3 + gap), y: top, w: s3, h: s3, s: "small" }));
    } else {
      const cw = (w - gap * 3) / 2;
      const topH = (h - gap * 3) * 0.36;
      tiles.push({ v: "year", x: x + gap, y: y + gap, w: w - gap * 2, h: topH, s: "medium" });
      const rest = h - gap * 3 - topH;
      const rh = (rest - gap) / 2;
      [["month", 0, 0], ["week", 1, 0], ["countdown", 0, 1], ["timeline", 1, 1]].forEach(([v, cx, cy]) => {
        tiles.push({ v, x: x + gap + cx * (cw + gap), y: y + gap * 2 + topH + cy * (rh + gap), w: cw, h: rh, s: "small" });
      });
    }
    tiles.forEach((t) => {
      ctx.save();
      // tile surface slightly contrasting
      roundRect(ctx, t.x, t.y, t.w, t.h, Math.min(t.w, t.h) * 0.14);
      ctx.fillStyle = th.bg; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = th.fg; ctx.globalAlpha = 0.08; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1;
      ctx.clip();
      const pad = Math.min(t.w, t.h) * 0.09;
      const inner = { x: t.x + pad, y: t.y + pad, w: t.w - pad * 2, h: t.h - pad * 2 };
      const u = Math.min(t.w, t.h) / 340 * (t.s === "medium" ? 1.25 : 1);
      const today = startOfDay(now);
      if (t.s === "medium" && t.v === "year") drawYear(ctx, "medium", inner, Math.min(t.w / 720, t.h / 340), th, today);
      else if (t.v === "year") drawYear(ctx, "small", inner, u, th, today);
      else if (t.v === "month") drawMonth(ctx, "small", inner, u, th, today);
      else if (t.v === "week") drawWeek(ctx, "small", inner, u, th, now);
      else if (t.v === "timeline") drawTimeline(ctx, "small", inner, u, th, today);
      else drawCountdown(ctx, "small", inner, u, th, today);
      ctx.restore();
    });
  }

  /* ---------- preview ---------- */
  const preview = $("#preview");
  function renderPreview() {
    const s = SIZES[state.size];
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    preview.width = Math.round(s.w * dpr);
    preview.height = Math.round(s.h * dpr);
    const stage = $("#stage");
    const availW = Math.max(200, stage.clientWidth - 32);
    const maxH = window.innerWidth < 900 ? 400 : 440;
    const scale = Math.min(availW / s.w, maxH / s.h, 1);
    preview.style.width = Math.round(s.w * scale) + "px";
    preview.style.height = Math.round(s.h * scale) + "px";
    const ctx = preview.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, s.w, s.h);
    drawWidget(ctx, 0, 0, s.w, s.h, state.size);
    $("#sizeTag").textContent = s.label;
  }

  /* ---------- exports ---------- */
  function wallpaperBackground(ctx, W, H, th) {
    if (state.bgStyle === "photo" && photoImg) {
      const iw = photoImg.naturalWidth || photoImg.width, ih = photoImg.naturalHeight || photoImg.height;
      const k = Math.max(W / iw, H / ih);
      ctx.drawImage(photoImg, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k);
      ctx.fillStyle = "rgba(0,0,0," + ((state.photoDim || 0) / 100).toFixed(2) + ")"; ctx.fillRect(0, 0, W, H);
      return;
    }
    if (state.bgStyle === "solid") { ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H); }
    else {
      const bg = ctx.createLinearGradient(0, 0, W * 0.6, H);
      bg.addColorStop(0, th.bg2); bg.addColorStop(0.55, th.bg); bg.addColorStop(1, th.bg2);
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    }
    if (state.bgStyle === "grid") {
      ctx.save(); ctx.strokeStyle = th.fg; ctx.globalAlpha = .07; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let gx = 60; gx < W; gx += 60) { ctx.moveTo(gx, 0); ctx.lineTo(gx, H); }
      for (let gy = 60; gy < H; gy += 60) { ctx.moveTo(0, gy); ctx.lineTo(W, gy); }
      ctx.stroke(); ctx.restore();
    }
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(W * 0.88, H * 0.16, Math.min(W, H) * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = th.past; ctx.beginPath(); ctx.arc(W * 0.08, H * 0.88, Math.min(W, H) * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function placeWidget(ctx, x, y, w, h, size, view, now, th) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.26)"; ctx.shadowBlur = Math.min(w, h) * 0.07; ctx.shadowOffsetY = Math.min(w, h) * 0.025;
    roundRect(ctx, x, y, w, h, Math.min(w, h) * 0.13); ctx.fillStyle = th.bg; ctx.fill();
    ctx.restore();
    const s = SIZES[size];
    ctx.save(); ctx.translate(x, y); ctx.scale(w / s.w, h / s.h);
    drawWidget(ctx, 0, 0, s.w, s.h, size, view, now);
    ctx.restore();
  }

  function exportCanvas(format) {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");
    const th = theme();
    const now = new Date();
    if (format === "widget") {
      const s = SIZES[state.size];
      const k = 3;
      c.width = s.w * k; c.height = s.h * k;
      ctx.scale(k, k);
      drawWidget(ctx, 0, 0, s.w, s.h, state.size, state.view, now);
    } else if (format === "square") {
      c.width = 1080; c.height = 1080;
      wallpaperBackground(ctx, 1080, 1080, th);
      const s = SIZES[state.size];
      const k = Math.min(1080 * 0.84 / s.w, 1080 * 0.8 / s.h);
      const w = s.w * k, h = s.h * k;
      placeWidget(ctx, (1080 - w) / 2, (1080 - h) / 2 - 10, w, h, state.size, state.view, now, th);
      text(ctx, "DayDot · Jonidge", 540, 1040, 26, th.muted, 600, "center");
    } else if (format === "wide") {
      c.width = 1200; c.height = 600;
      wallpaperBackground(ctx, 1200, 600, th);
      placeWidget(ctx, 60, 55, 1080, 490, "medium", state.view, now, th);
    } else if (format === "phone") {
      const W = 1170, H = 2532;
      c.width = W; c.height = H;
      wallpaperBackground(ctx, W, H, th);
      const hh = pad(now.getHours()), mm = pad(now.getMinutes());
      text(ctx, now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }), W / 2, 330, 46, th.muted, 600, "center");
      text(ctx, hh + ":" + mm, W / 2, 600, 250, th.fg, 700, "center");
      const mainView = state.view === "dashboard" ? "year" : state.view;
      placeWidget(ctx, (W - 940) / 2, 760, 940, 940, "large", mainView, now, th);
      const sw = 450, gap = 40;
      const left = (W - sw * 2 - gap) / 2;
      const pair = mainView === "countdown" ? ["year", "week"] : ["countdown", mainView === "year" ? "month" : "year"];
      pair.forEach((v, i) => placeWidget(ctx, left + i * (sw + gap), 1780, sw, sw, "small", v, now, th));
    } else {
      const W = 1920, H = 1080;
      c.width = W; c.height = H;
      wallpaperBackground(ctx, W, H, th);
      const mainView = state.view;
      if (mainView === "dashboard") {
        placeWidget(ctx, 120, 180, 720, 720, "large", "dashboard", now, th);
      } else {
        placeWidget(ctx, 120, 180, 720, 720, "large", mainView, now, th);
      }
      placeWidget(ctx, 900, 180, 900, 425, "medium", mainView === "year" ? "month" : "year", now, th);
      placeWidget(ctx, 900, 655, 430, 245, "medium", "week", now, th);
      placeWidget(ctx, 1370, 655, 430, 245, "medium", mainView === "countdown" ? "timeline" : "countdown", now, th);
      text(ctx, now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), W - 120, 110, 34, th.muted, 600, "right");
    }
    return c;
  }

  function download(format) {
    if (PRO_EXPORTS.includes(format) && !isPro()) { openPaywall("HD wallpaper exports are part of DayDot Pro."); return; }
    const c = exportCanvas(format);
    const name = "daydot-" + state.view + "-" + (format === "widget" ? state.size : format) + "-" + iso(new Date()) + ".png";
    const trigger = (href, revoke) => {
      const a = document.createElement("a");
      a.href = href; a.download = name; a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
      if (revoke) setTimeout(() => URL.revokeObjectURL(href), 4000);
      const labels = { widget: "Widget card", square: "Square widget (1080×1080)", wide: "Wide widget (1200×600)", phone: "Phone wallpaper (1170×2532)", desktop: "Desktop wallpaper (1920×1080)" };
      toast(labels[format] + " downloaded");
      $("#exportHint").textContent = "Saved " + name;
    };
    if (c.toBlob) c.toBlob((blob) => { if (!blob) { toast("Could not create the image."); return; } trigger(URL.createObjectURL(blob), true); }, "image/png");
    else trigger(c.toDataURL("image/png"), false);
  }

  /* ---------- UI rendering ---------- */
  function renderStats() {
    const now = new Date();
    const today = startOfDay(now);
    const ys = yearStats(today);
    const pct = (ys.doy / ys.total) * 100;
    $("#todayLabel").textContent = fmtDate(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    $("#yearPill").textContent = String(ys.y);
    $("#statPct").textContent = pct.toFixed(1) + "%";
    $("#statPassed").textContent = String(ys.doy - 1);
    $("#statLeft").textContent = String(ys.total - ys.doy);
    $("#yearBar").style.width = pct.toFixed(2) + "%";
    const jan1 = new Date(ys.y, 0, 1);
    const shift = state.monday ? (jan1.getDay() + 6) % 7 : jan1.getDay();
    $("#statWeek").textContent = String(Math.floor((ys.doy - 1 + shift) / 7) + 1);
    const wi = weekInfo(today);
    const dayFrac = (now.getHours() * 3600 + now.getMinutes() * 60) / 86400;
    $("#statWeekPct").textContent = Math.round(((wi.idx + dayFrac) / 7) * 100) + "%";
    const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    $("#statDayPct").textContent = Math.floor(secs / 864) + "%";
    const dim = daysInMonth(ys.y, today.getMonth());
    $("#statMonthPct").textContent = Math.round((today.getDate() / dim) * 100) + "%";
    $("#statWeekends").textContent = String(ys.weekendsLeft);
    const swLabel = $("#statWeekends").nextElementSibling;
    if (swLabel) swLabel.textContent = ys.weekendsLeft === 1 ? "weekend left" : "weekends left";
    $("#statWorkdays").textContent = String(ys.workdaysLeft);
  }

  function renderControls() {
    $$("#sizeSeg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.size === state.size)));
    $$("#viewTabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === state.view)));
    $$("#shapeSeg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.shape === state.shape)));
    $$("#bgSeg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.bg === state.bgStyle)));
    $("#fontSel").value = state.font;
    const sw = $("#themeSwatches");
    sw.innerHTML = "";
    const customOn = state.custom.on && isPro();
    THEMES.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "swatch"; b.dataset.theme = t.id;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(!customOn && t.id === state.theme && !(t.pro && !isPro())));
      const locked = (t.pro && !isPro()) || (t.friend && !friendPack);
      b.setAttribute("aria-label", t.name + (t.friend && !friendPack ? " (Friend Pack)" : locked ? " (Pro)" : ""));
      b.title = t.name + (t.friend && !friendPack ? " · Friend Pack" : locked ? " · Pro" : "");
      if (t.friend) b.classList.add("friend-swatch");
      b.style.background = "linear-gradient(135deg," + t.bg + "," + t.bg2 + ")";
      b.innerHTML = '<span class="dots"><i style="background:' + t.past + '"></i><i style="background:' + t.today + '"></i><i style="background:' + t.past + '"></i><i style="background:' + t.future + '"></i></span>' + (locked ? '<span class="pro-tag" aria-hidden="true">' + (t.friend ? "🎁" : "✦") + '</span>' : "");
      b.addEventListener("click", () => {
        if (t.friend && !friendPack) { toast("Friend Pack theme: share an invite or redeem a friend code to unlock."); return; }
        if (locked) { openPaywall(t.name + " is a Pro theme."); return; }
        state.theme = t.id; state.custom.on = false; save(); renderAll();
      });
      sw.appendChild(b);
    });
    const th = baseTheme();
    $("#themeName").textContent = customOn ? "Custom" : theme().name;
    $("#customToggle").checked = customOn;
    $("#customColors").classList.toggle("disabled", !customOn);
    const c = state.custom;
    $("#ccBg").value = c.on ? c.bg : th.bg; $("#ccBg2").value = c.on ? c.bg2 : th.bg2;
    $("#ccPast").value = c.on ? c.past : th.past; $("#ccToday").value = c.on ? c.today : th.today;
    $("#ccFuture").value = c.on ? c.future : th.future; $("#ccFg").value = c.on ? c.fg : th.fg;
    $("#mondayToggle").checked = state.monday;
    $("#todayToggle").checked = state.highlightToday;
    $("#iconsToggle").checked = state.showIcons;
    $("#eventPickerField").hidden = !["countdown", "ring", "bignum", "lock"].includes(state.view);
    $$("#bgSeg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.bg === state.bgStyle)));
    // mark pro exports in the select
    $$("#exportFormat option").forEach((o) => {
      const base = o.dataset.base || (o.dataset.base = o.textContent);
      o.textContent = base + (PRO_EXPORTS.includes(o.value) && !isPro() ? " ✦ Pro" : "");
    });
  }

  function renderTemplates() {
    const box = $("#templates");
    if (box.childElementCount) return;
    TEMPLATES.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tpl"; b.dataset.tpl = t.id;
      b.textContent = t.icon + " " + t.label;
      b.addEventListener("click", () => {
        const today = startOfDay(new Date());
        let date;
        if (t.fixed) {
          const [m, d] = t.fixed.split("-").map(Number);
          date = new Date(today.getFullYear(), m - 1, d);
          if (daysBetween(today, date) < 0) date = new Date(today.getFullYear() + 1, m - 1, d);
        } else date = addDays(today, t.days);
        openEventDialog(null, { title: t.label === "Goal" ? "My goal" : t.label, date: iso(date), icon: t.icon, color: t.color, repeat: !!t.repeat, repeatRule: t.monthly ? "monthly" : t.repeat ? "yearly" : "none", countUp: !!t.countUp, category: t.cat || "other" });
      });
      box.appendChild(b);
    });
  }

  const pencil = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/></svg>';
  function renderEvents() {
    const list = $("#eventList");
    const today = startOfDay(new Date());
    const cur = currentEvent();
    list.innerHTML = "";
    const sortedAll = sortedEvents();
    const sorted = state.categoryFilter === "all" ? sortedAll : sortedAll.filter((ev) => ev.category === state.categoryFilter);
    $("#eventEmpty").hidden = sorted.length > 0;
    if (!sorted.length && sortedAll.length) $("#eventEmpty").textContent = "No countdowns in this category.";
    else $("#eventEmpty").textContent = "No countdowns yet. Pick a template or add one.";
    sorted.forEach((ev) => {
      const p = countdownParts(ev, today);
      const li = document.createElement("li");
      li.className = "event" + (cur && cur.id === ev.id && state.view === "countdown" ? " selected" : "");
      li.dataset.id = ev.id;
      const meta = document.createElement("button");
      meta.type = "button"; meta.className = "meta";
      meta.setAttribute("aria-label", "Show " + ev.title + " in the widget");
      const strong = document.createElement("strong"); strong.textContent = ev.title;
      const small = document.createElement("small");
      const rl = ruleOf(ev);
      const cat = CATEGORIES.find((c) => c.id === ev.category);
      small.textContent = fmtDate(p.target, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + (rl !== "none" && !ev.countUp ? " · " + (rl === "custom" ? "every " + ev.interval + " days" : RULE_LABEL[rl]) : "") + (ev.countUp ? " · count up" : "") + (cat && ev.category !== "other" ? " · " + cat.icon + " " + cat.name : "") + (ev.tags && ev.tags.length ? " · #" + ev.tags.join(" #") : "");
      meta.append(strong, small);
      meta.addEventListener("click", () => { state.selectedEvent = ev.id; state.view = "countdown"; save(); renderAll(); });
      const ico = document.createElement("span"); ico.className = "ico"; ico.textContent = ev.icon;
      ico.style.background = ev.color + "2e";
      const d = document.createElement("span"); d.className = "days";
      const b = document.createElement("b");
      const ds = document.createElement("small");
      if (ev.countUp) { b.textContent = p.big; ds.textContent = "since"; }
      else { b.textContent = p.days === 0 ? "🎉" : String(Math.abs(p.days)); ds.textContent = p.days === 0 ? "today" : (p.days > 0 ? (p.days === 1 ? "day" : "days") : "days ago"); }
      d.append(b, ds);
      const edit = document.createElement("button");
      edit.type = "button"; edit.className = "edit"; edit.innerHTML = pencil;
      edit.setAttribute("aria-label", "Edit " + ev.title);
      edit.addEventListener("click", () => openEventDialog(ev));
      const arch = document.createElement("button");
      arch.type = "button"; arch.className = "edit arch"; arch.textContent = "🗄";
      arch.setAttribute("aria-label", "Archive " + ev.title);
      arch.title = "Archive";
      arch.addEventListener("click", () => { ev.archived = true; if (state.selectedEvent === ev.id) state.selectedEvent = null; save(); renderAll(); toast("“" + ev.title + "” moved to the archive"); });
      li.append(ico, meta, d, arch, edit);
      list.appendChild(li);
    });
    const picker = $("#eventPicker");
    picker.innerHTML = "";
    sortedAll.forEach((ev) => {
      const o = document.createElement("option");
      o.value = ev.id; o.textContent = ev.icon + " " + ev.title;
      picker.appendChild(o);
    });
    if (cur) picker.value = cur.id;
    picker.disabled = sortedAll.length === 0;
  }

  function renderTimeline() {
    const ol = $("#timelineList");
    const today = startOfDay(new Date());
    const items = timelineItems(today);
    ol.innerHTML = "";
    const add = (cls, title, sub, color) => {
      const li = document.createElement("li");
      li.className = cls; if (color) li.style.setProperty("--c", color);
      const t = document.createElement("div"); t.className = "t-title"; t.textContent = title;
      const s = document.createElement("div"); s.className = "t-sub"; s.textContent = sub;
      li.append(t, s); ol.appendChild(li);
    };
    let todayPlaced = false;
    items.forEach((it) => {
      const isPast = !it.countUp && it.days < 0;
      if (!todayPlaced && !isPast && it.days >= 0 && !it.countUp) { add("now", "Today", fmtDate(today, { weekday: "long", day: "numeric", month: "long" })); todayPlaced = true; }
      const sub = fmtDate(it.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + " · " +
        (it.countUp ? it.p.big + " days since" : it.days === 0 ? "today" : it.days > 0 ? "in " + it.days + (it.days === 1 ? " day" : " days") : Math.abs(it.days) + " days ago");
      add(isPast ? "past" : "", it.ev.icon + " " + it.ev.title, sub, it.ev.color);
    });
    if (!todayPlaced) add("now", "Today", fmtDate(today, { weekday: "long", day: "numeric", month: "long" }));
    if (!items.length) add("", "No milestones yet", "Add a countdown or a count-up milestone.");
  }

  function renderAll() {
    renderControls();
    renderStats();
    renderTemplates();
    renderEvents();
    renderTimeline();
    renderPreview();
  }

  /* ---------- dialogs ---------- */
  function openDialog(dlg) { if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", ""); }
  function closeDialog(dlg) { if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); }

  let editingId = null;
  let evIcon = ICONS[0], evColor = COLORS[0];
  function buildPickers() {
    const ib = $("#evIcons"); ib.innerHTML = "";
    ICONS.forEach((ic) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "icon-opt"; b.textContent = ic; b.dataset.icon = ic;
      b.setAttribute("role", "radio"); b.setAttribute("aria-label", "Icon " + ic);
      b.addEventListener("click", () => { evIcon = ic; syncPickers(); });
      ib.appendChild(b);
    });
    const cb = $("#evColors"); cb.innerHTML = "";
    COLORS.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "color-opt"; b.style.background = c; b.dataset.color = c;
      b.setAttribute("role", "radio"); b.setAttribute("aria-label", "Color " + c);
      b.addEventListener("click", () => { evColor = c; syncPickers(); });
      cb.appendChild(b);
    });
  }
  function syncPickers() {
    $$("#evIcons .icon-opt").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.icon === evIcon)));
    $$("#evColors .color-opt").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.color.toLowerCase() === evColor.toLowerCase())));
    $("#evCustomColor").value = evColor;
  }
  function openEventDialog(ev, preset) {
    if (!ev && !isPro() && state.events.length >= FREE_EVENTS) {
      openPaywall("The free version holds up to " + FREE_EVENTS + " countdowns. Pro makes them unlimited.");
      return;
    }
    editingId = ev ? ev.id : null;
    const src = ev || preset || null;
    $("#eventDialogTitle").textContent = ev ? "Edit countdown" : "New countdown";
    $("#evTitle").value = src ? src.title : "";
    $("#evDate").value = src ? src.date : iso(addDays(new Date(), 30));
    $("#evRepeat").checked = src ? !!src.repeat : false;
    if ($("#evRule")) {
      $("#evRule").value = src ? ruleOf(src) : "none";
      $("#evInterval").value = src && src.interval ? src.interval : 14;
      $("#evIntervalField").hidden = $("#evRule").value !== "custom";
      $("#evCategory").value = src && CAT_IDS.includes(src.category) ? src.category : "other";
      $("#evTags").value = src && Array.isArray(src.tags) ? src.tags.join(", ") : "";
    }
    $("#evCountUp").checked = src ? !!src.countUp : false;
    evIcon = src ? src.icon : ICONS[0];
    evColor = src ? src.color : COLORS[0];
    $("#evDelete").hidden = !ev;
    $("#evError").hidden = true;
    syncPickers();
    openDialog($("#eventDialog"));
    setTimeout(() => $("#evTitle").focus(), 30);
  }
  $("#evCustomColor").addEventListener("input", (e) => { evColor = e.target.value; syncPickers(); });
  $("#eventForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = $("#evTitle").value.trim();
    const date = $("#evDate").value;
    const err = $("#evError");
    if (!title) { err.textContent = "Please give your countdown a name."; err.hidden = false; return; }
    if (!validISO(date)) { err.textContent = "Please pick a date."; err.hidden = false; return; }
    const rule = $("#evRule") ? $("#evRule").value : ($("#evRepeat").checked ? "yearly" : "none");
    const iv = Math.round(Number($("#evInterval") ? $("#evInterval").value : 14));
    const data = { title: title.slice(0, 40), date, icon: evIcon, color: evColor, repeat: rule === "yearly", repeatRule: REPEAT_RULES.includes(rule) ? rule : "none",
      interval: Number.isFinite(iv) ? Math.max(1, Math.min(365, iv)) : 14, countUp: $("#evCountUp").checked,
      category: $("#evCategory") && CAT_IDS.includes($("#evCategory").value) ? $("#evCategory").value : "other",
      tags: $("#evTags") ? $("#evTags").value.split(",").map((t) => t.trim().replace(/^#/, "").slice(0, 20)).filter(Boolean).slice(0, 6) : [] };
    if (editingId) {
      const ev = state.events.find((x) => x.id === editingId);
      if (ev) Object.assign(ev, data);
      toast("Countdown updated");
    } else {
      if (!isPro() && state.events.length >= FREE_EVENTS) { closeDialog($("#eventDialog")); openPaywall("The free version holds up to " + FREE_EVENTS + " countdowns."); return; }
      const ev = Object.assign({ id: uid() }, data);
      state.events.push(ev);
      state.selectedEvent = ev.id;
      state.view = "countdown";
      toast("Countdown added");
    }
    save(); closeDialog($("#eventDialog")); renderAll();
  });
  $("#evCancel").addEventListener("click", () => closeDialog($("#eventDialog")));
  $("#evDelete").addEventListener("click", () => {
    const ev = state.events.find((x) => x.id === editingId);
    if (!ev) return;
    confirmAction("Delete countdown?", "“" + ev.title + "” will be removed.", "Delete", () => {
      state.events = state.events.filter((x) => x.id !== editingId);
      if (state.selectedEvent === editingId) state.selectedEvent = null;
      save(); closeDialog($("#eventDialog")); renderAll(); toast("Countdown deleted");
    });
  });
  $("#addEventBtn").addEventListener("click", () => openEventDialog(null));

  let confirmCb = null;
  function confirmAction(title, msg, yes, cb) {
    $("#confirmTitle").textContent = title; $("#confirmText").textContent = msg; $("#confirmYes").textContent = yes;
    confirmCb = cb; openDialog($("#confirmDialog"));
  }
  $("#confirmNo").addEventListener("click", () => { confirmCb = null; closeDialog($("#confirmDialog")); });
  $("#confirmYes").addEventListener("click", () => { const cb = confirmCb; confirmCb = null; closeDialog($("#confirmDialog")); if (cb) cb(); });
  $("#resetBtn").addEventListener("click", () => {
    confirmAction("Restore starter countdowns?", "Your current countdowns will be replaced by the starter set.", "Restore", () => {
      state.events = starters(); state.selectedEvent = null; save(); renderAll(); toast("Starter countdowns restored");
    });
  });

  /* backup */
  $("#exportJsonBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ app: "DayDot", exported: new Date().toISOString(), data: state }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "daydot-backup-" + iso(new Date()) + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("Backup exported");
  });
  $("#importJsonBtn").addEventListener("click", () => $("#importFile").click());
  $("#importFile").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(String(r.result));
        const data = parsed && parsed.data ? parsed.data : parsed;
        if (!data || typeof data !== "object" || !Array.isArray(data.events)) throw new Error("bad");
        state = sanitize(data); save(); renderAll(); toast("Backup imported");
      } catch (err) { toast("That file isn't a DayDot backup."); }
    };
    r.onerror = () => toast("Could not read that file.");
    r.readAsText(f);
  });

  /* paywall */
  let selectedPlan = "yearly";
  function openPaywall(reason) {
    const r = $("#proReason");
    r.hidden = !reason; r.textContent = reason || "";
    openDialog($("#proDialog"));
  }
  $("#proBtn").addEventListener("click", () => openPaywall(""));
  $("#upgradeBtn").addEventListener("click", () => openPaywall(""));
  $("#adUpgrade").addEventListener("click", () => openPaywall("Pro removes the ad banner."));
  $("#proClose").addEventListener("click", () => closeDialog($("#proDialog")));
  $("#planCards").addEventListener("click", (e) => {
    const b = e.target.closest(".plan"); if (!b) return;
    selectedPlan = b.dataset.plan;
    $$("#planCards .plan").forEach((p) => p.setAttribute("aria-checked", String(p === b)));
    $("#planCta").textContent = "Continue with " + b.querySelector(".p-name").textContent;
  });
  $("#planCta").addEventListener("click", () => {
    toast("Demo mode: purchases aren't available in the web preview. Use the Pro Preview switch to try Pro.");
  });
  function restore() { toast("No previous purchases found in this web demo."); }
  $("#restoreBtn").addEventListener("click", restore);
  $("#restoreBtn2").addEventListener("click", restore);
  $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.addEventListener("change", () => {
    setProPreview(c.checked);
    toast(c.checked ? "Pro Preview on: everything unlocked" : "Pro Preview off: free tier");
  }));
  $$("dialog.modal").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) closeDialog(d); }));

  /* ---------- controls ---------- */
  $("#sizeSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.size = b.dataset.size; save(); renderAll(); });
  $("#viewTabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.view = b.dataset.view; save(); renderAll(); });
  $("#shapeSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.shape = b.dataset.shape; save(); renderAll(); });
  $("#bgSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.bgStyle = b.dataset.bg; save(); renderAll(); });
  $("#fontSel").addEventListener("change", (e) => { state.font = e.target.value; save(); renderAll(); });
  $("#eventPicker").addEventListener("change", (e) => { state.selectedEvent = e.target.value; save(); renderAll(); });
  $("#mondayToggle").addEventListener("change", (e) => { state.monday = e.target.checked; save(); renderAll(); });
  $("#todayToggle").addEventListener("change", (e) => { state.highlightToday = e.target.checked; save(); renderAll(); });
  $("#iconsToggle").addEventListener("change", (e) => { state.showIcons = e.target.checked; save(); renderAll(); });
  $("#customToggle").addEventListener("change", (e) => {
    if (e.target.checked && !isPro()) { e.target.checked = false; openPaywall("Custom colors are part of DayDot Pro."); return; }
    if (e.target.checked && !state.custom.on) {
      const th = THEMES.find((t) => t.id === state.theme) || THEMES[0];
      state.custom = { on: true, bg: th.bg, bg2: th.bg2, past: th.past, today: th.today, future: th.future, fg: th.fg };
    } else state.custom.on = e.target.checked;
    save(); renderAll();
  });
  const colorMap = { ccBg: "bg", ccBg2: "bg2", ccPast: "past", ccToday: "today", ccFuture: "future", ccFg: "fg" };
  Object.keys(colorMap).forEach((id) => $("#" + id).addEventListener("input", (e) => {
    if (!isPro()) { openPaywall("Custom colors are part of DayDot Pro."); return; }
    state.custom[colorMap[id]] = e.target.value; state.custom.on = true; save(); renderPreview();
  }));
  $("#downloadBtn").addEventListener("click", () => download($("#exportFormat").value));
  window.addEventListener("resize", renderPreview);

  /* ---------- clock ---------- */
  let lastDay = iso(new Date());
  setInterval(() => {
    const now = new Date();
    if (iso(now) !== lastDay) { lastDay = iso(now); renderAll(); return; }
    renderStats();
    if (["day", "week", "dashboard"].includes(state.view)) renderPreview();
  }, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) renderAll(); });

  buildPickers();
  applyPlan();
  renderAll();

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }

  let toastTimer = 0;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2800);
  }

  // Hooks for future store billing and ad integrations (no real billing in the web preview).
  window.JonidgeMonetization = {
    app: "daydot",
    isPro,
    setProPreview,
    showPaywall: openPaywall,
    restorePurchases: restore,
    plans: [
      { id: "monthly", price: "$2.99", period: "month" },
      { id: "yearly", price: "$14.99", period: "year", bestValue: true },
      { id: "lifetime", price: "$29.99", period: "once" }
    ],
    onPurchase: null,
    showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); } },
    hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); }
  };
  window.DayDot = {
    exportCanvas, getState: () => JSON.parse(JSON.stringify(state)),
    counts: () => ({ templates: TEMPLATES.length, icons: ICONS.length, themes: THEMES.filter((t) => !t.friend).length, friendThemes: THEMES.filter((t) => t.friend).length, categories: CATEGORIES.length, views: VIEWS.length, backgrounds: BGS.length }),
    api: {
      $, $$, state: () => state, setState: (s2) => { state = s2; }, save, renderAll, renderPreview, isPro, openPaywall, toast, uid, iso, parseISO, addDays, daysBetween, startOfDay, validISO,
      cleanEvents, sanitize, defaults, CATEGORIES, CAT_IDS, TEMPLATES, THEMES, ICONS, eventInfo, countdownParts, sortedEvents, activeEvents, ruleOf, fmtDate, theme, baseTheme, yearStats,
      drawWidget, wallpaperBackground, placeWidget, text, roundRect, fontStack, SIZES, openDialog, closeDialog, confirmAction,
      friendPack: () => friendPack, setFriendPack: (on) => { friendPack = !!on; try { localStorage.setItem(FRIEND_KEY, friendPack ? "1" : "0"); } catch (e) {} },
      photo: () => photoURL, setPhoto: (url) => { photoURL = url || ""; try { if (photoURL) localStorage.setItem(PHOTO_KEY, photoURL); else localStorage.removeItem(PHOTO_KEY); } catch (e) { toast("Photo is too large to store."); } loadPhoto(() => renderPreview()); },
      FREE_EVENTS
    }
  };
})();
