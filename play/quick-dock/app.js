/* QuickDock — Habit & Micro-Routine Widget Board. Jonidge. */
(() => {
  "use strict";
  const KEY = "jonidge.quickdock.v1";
  const PRO_KEY = "jonidge.quickdock.proPreview";
  const FRIEND_KEY = "jonidge.quickdock.friendPack";
  let friendPack = false;
  try { friendPack = localStorage.getItem(FRIEND_KEY) === "1"; } catch (e) { /* ignore */ }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const FONT = 'ui-rounded, "Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif';

  const THEMES = [
    { id: "teal", name: "Teal", pro: false, accent: "#0f9488", bg: "#f1f7f6", card: "#ffffff", ink: "#102623", dark: false },
    { id: "indigo", name: "Indigo", pro: false, accent: "#4f5fe0", bg: "#f2f3fc", card: "#ffffff", ink: "#171a33", dark: false },
    { id: "paper", name: "Paper", pro: false, accent: "#3a3a38", bg: "#f7f6f2", card: "#ffffff", ink: "#1f1f1d", dark: false },
    { id: "coral", name: "Coral", pro: true, accent: "#f0603a", bg: "#fff4ef", card: "#ffffff", ink: "#3a2018", dark: false },
    { id: "amber", name: "Amber", pro: true, accent: "#d9900f", bg: "#fff9ea", card: "#ffffff", ink: "#3a2c08", dark: false },
    { id: "forest", name: "Forest", pro: true, accent: "#2f8f4e", bg: "#f0f8f1", card: "#ffffff", ink: "#122a19", dark: false },
    { id: "berry", name: "Berry", pro: true, accent: "#c2357a", bg: "#fdf1f7", card: "#ffffff", ink: "#3a1428", dark: false },
    { id: "sky", name: "Sky", pro: true, accent: "#1f86d6", bg: "#eff7fd", card: "#ffffff", ink: "#0f2538", dark: false },
    { id: "lavender", name: "Lavender", pro: true, accent: "#8a63e0", bg: "#f6f2fd", card: "#ffffff", ink: "#261a40", dark: false },
    { id: "midnight", name: "Midnight", pro: true, accent: "#5eead4", bg: "#0b1220", card: "#131c2e", ink: "#e6edf7", dark: true },
    { id: "graphite", name: "Graphite", pro: true, accent: "#f5b942", bg: "#161616", card: "#222222", ink: "#f1f1f1", dark: true },
    { id: "cocoa", name: "Cocoa", pro: true, accent: "#c98a5b", bg: "#f8f1ea", card: "#ffffff", ink: "#33231a", dark: false },
    { id: "mint", name: "Mint", pro: true, accent: "#10b981", bg: "#ecfdf5", card: "#ffffff", ink: "#0b2e22", dark: false },
    { id: "peach", name: "Peach", pro: true, accent: "#fb7185", bg: "#fff1f2", card: "#ffffff", ink: "#3b1219", dark: false },
    { id: "ocean", name: "Ocean", pro: true, accent: "#0ea5e9", bg: "#0c1a2b", card: "#12263d", ink: "#e0f2fe", dark: true },
    { id: "plum", name: "Plum", pro: true, accent: "#d946ef", bg: "#fdf4ff", card: "#ffffff", ink: "#3b0a45", dark: false },
    { id: "sand", name: "Sand", pro: true, accent: "#b08968", bg: "#faf6f0", card: "#ffffff", ink: "#3a2e22", dark: false },
    { id: "lime", name: "Lime", pro: true, accent: "#65a30d", bg: "#f7fee7", card: "#ffffff", ink: "#1a2e05", dark: false },
    { id: "slate", name: "Slate", pro: true, accent: "#475569", bg: "#f1f5f9", card: "#ffffff", ink: "#0f172a", dark: false },
    { id: "sunset", name: "Sunset", pro: true, accent: "#f97316", bg: "#2a1530", card: "#3a1f42", ink: "#fff1e6", dark: true },
    { id: "rose", name: "Rose", pro: true, accent: "#e11d48", bg: "#fff1f3", card: "#ffffff", ink: "#3f0d1a", dark: false },
    { id: "nordic", name: "Nordic", pro: true, accent: "#5e81ac", bg: "#eceff4", card: "#ffffff", ink: "#2e3440", dark: false },
    { id: "neon", name: "Neon", pro: true, accent: "#a3e635", bg: "#0a0a0a", card: "#171717", ink: "#f5f5f5", dark: true },
    { id: "honey", name: "Honey", pro: true, accent: "#ca8a04", bg: "#fefce8", card: "#ffffff", ink: "#3b2f05", dark: false },
    { id: "fp-lagoon", name: "Friend Lagoon", pro: false, friend: true, accent: "#06b6d4", bg: "#ecfeff", card: "#ffffff", ink: "#083344", dark: false },
    { id: "fp-orchard", name: "Friend Orchard", pro: false, friend: true, accent: "#dc2626", bg: "#fef2f2", card: "#ffffff", ink: "#3b0a0a", dark: false },
    { id: "fp-cosmos", name: "Friend Cosmos", pro: false, friend: true, accent: "#c4b5fd", bg: "#1e1b4b", card: "#2a2666", ink: "#ede9fe", dark: true }
  ];
  const EMOJIS = ["📖", "🗂️", "📥", "🗓️", "✅", "🪴", "🧹", "🛏️", "🍽️", "🧺", "✏️", "🎯", "🧠", "💡", "🎨", "🎸", "📝", "📚", "💻", "🧾", "🗃️", "📦", "🛒", "✉️", "🔤", "🧩", "🎧", "📷", "✂️", "🌱", "⭐", "🚀",
    "🔔", "🧭", "🃏", "🎓", "❓", "🖊️", "📰", "💬", "📆", "💾", "🏃", "🚴", "🏊", "🧘", "⚽", "🏀", "🎾", "🥾", "🧗", "🍎",
    "🥗", "🥤", "🍵", "🍳", "🥕", "🦷", "🚿", "🧴", "🪥", "🐶", "🐱", "🌻", "🌳", "🌍", "♻️", "🔋", "💰", "📊", "📞", "🧑‍💻",
    "🎹", "🎤", "🎬", "🧶", "🧵", "🪡", "🥄", "🧑‍🍳", "🚗", "🚌", "✈️", "🗺️", "🧳", "🎁", "🎉", "❤️", "🙏", "👨‍👩‍👧", "🤝", "📅",
    "⏰", "⌛", "🔑", "🔒", "📌", "📎"];
  const COLORS = ["#0f9488", "#4f5fe0", "#f0603a", "#d9900f", "#2f8f4e", "#c2357a", "#1f86d6", "#8a63e0", "#c98a5b", "#64748b"];
  const GROUPS = ["morning", "afternoon", "evening", "anytime"];
  const GROUP_LABEL = { morning: "🌅 Morning", afternoon: "☀️ Afternoon", evening: "🌙 Evening", anytime: "✨ Anytime" };
  const TEMPLATES = {
    Productivity: [
      { name: "Plan Day", emoji: "🗓️", target: 1, group: "morning", timer: 5 },
      { name: "Inbox Zero", emoji: "📥", target: 1, group: "afternoon", timer: 15 },
      { name: "Deep Work", emoji: "🎯", target: 2, unit: "blocks", group: "morning", timer: 45 },
      { name: "Review Tasks", emoji: "✅", target: 1, group: "evening", timer: 5 },
      { name: "Clear Notifications", emoji: "🔔", target: 1, group: "evening", timer: 5 },
      { name: "Weekly Review", emoji: "🧭", target: 1, group: "anytime", timer: 25, freq: "weekends" }
    ],
    Study: [
      { name: "Practice Skill", emoji: "🧠", target: 1, group: "afternoon", timer: 25 },
      { name: "Flashcards", emoji: "🃏", target: 20, unit: "cards", group: "anytime", timer: 10 },
      { name: "Study Notes", emoji: "📝", target: 1, group: "afternoon", timer: 30 },
      { name: "Language Practice", emoji: "🔤", target: 1, group: "evening", timer: 15 },
      { name: "Watch Tutorial", emoji: "🎓", target: 1, group: "anytime", timer: 20 },
      { name: "Quiz Yourself", emoji: "❓", target: 1, group: "anytime", timer: 10 }
    ],
    Creative: [
      { name: "Sketch", emoji: "✏️", target: 1, group: "evening", timer: 20 },
      { name: "Write 200 Words", emoji: "🖊️", target: 1, group: "morning", timer: 15 },
      { name: "Practice Music", emoji: "🎸", target: 1, group: "evening", timer: 20 },
      { name: "Photo Edit", emoji: "📷", target: 1, group: "anytime", timer: 20 },
      { name: "Brainstorm Ideas", emoji: "💡", target: 3, unit: "ideas", group: "anytime", timer: 10 },
      { name: "Craft Project", emoji: "✂️", target: 1, group: "anytime", timer: 30 }
    ],
    Home: [
      { name: "Tidy Desk", emoji: "🗂️", target: 1, group: "evening", timer: 10 },
      { name: "Water Plants", emoji: "🪴", target: 1, group: "morning", timer: 5 },
      { name: "Make Bed", emoji: "🛏️", target: 1, group: "morning", timer: 5 },
      { name: "Wash Dishes", emoji: "🍽️", target: 1, group: "evening", timer: 10 },
      { name: "Laundry", emoji: "🧺", target: 1, group: "anytime", timer: 5 },
      { name: "Declutter a Shelf", emoji: "📦", target: 1, group: "anytime", timer: 15 }
    ],
    Reading: [
      { name: "Read 15m", emoji: "📖", target: 1, group: "evening", timer: 15 },
      { name: "Read a Chapter", emoji: "📚", target: 1, group: "evening", timer: 25 },
      { name: "Read an Article", emoji: "📰", target: 1, group: "anytime", timer: 10 },
      { name: "Note a Quote", emoji: "💬", target: 1, group: "anytime", timer: 5 }
    ],
    Organization: [
      { name: "Check Calendar", emoji: "📆", target: 1, group: "morning", timer: 5 },
      { name: "File Papers", emoji: "🗃️", target: 1, group: "anytime", timer: 10 },
      { name: "Grocery List", emoji: "🛒", target: 1, group: "anytime", timer: 5 },
      { name: "Back Up Files", emoji: "💾", target: 1, group: "anytime", timer: 10, freq: "weekends" },
      { name: "Reply to Messages", emoji: "✉️", target: 1, group: "afternoon", timer: 10 }
    ]
  };
  Object.assign(TEMPLATES, {
    Morning: [
      { name: "Wake On Time", emoji: "⏰", target: 1, group: "morning", timer: 5 },
      { name: "Stretch 5m", emoji: "🧘", target: 1, group: "morning", timer: 5 },
      { name: "Breakfast", emoji: "🍳", target: 1, group: "morning", timer: 15 },
      { name: "Morning Pages", emoji: "🖊️", target: 1, group: "morning", timer: 15 },
      { name: "Check Weather", emoji: "🌤️", target: 1, group: "morning", timer: 2 }
    ],
    Evening: [
      { name: "Prep Tomorrow", emoji: "📆", target: 1, group: "evening", timer: 10 },
      { name: "Evening Walk", emoji: "🥾", target: 1, group: "evening", timer: 20 },
      { name: "Journal", emoji: "📝", target: 1, group: "evening", timer: 10 },
      { name: "Screens Off Early", emoji: "🌙", target: 1, group: "evening", timer: 5 },
      { name: "Lay Out Clothes", emoji: "👕", target: 1, group: "evening", timer: 5 }
    ],
    Fitness: [
      { name: "Walk 20m", emoji: "🏃", target: 1, group: "afternoon", timer: 20 },
      { name: "Bike Ride", emoji: "🚴", target: 1, group: "anytime", timer: 30 },
      { name: "Swim Laps", emoji: "🏊", target: 10, unit: "laps", group: "anytime", timer: 30 },
      { name: "Stretch Break", emoji: "🧘", target: 3, unit: "breaks", group: "anytime", timer: 5 },
      { name: "Steps Goal", emoji: "👟", target: 1, group: "evening", timer: 5 }
    ],
    Cooking: [
      { name: "Cook at Home", emoji: "🧑‍🍳", target: 1, group: "evening", timer: 40 },
      { name: "Meal Prep", emoji: "🥗", target: 1, group: "anytime", timer: 45, freq: "weekends" },
      { name: "Try a New Recipe", emoji: "🥕", target: 1, group: "anytime", timer: 40 },
      { name: "Pack Lunch", emoji: "🥪", target: 1, group: "morning", timer: 10 }
    ],
    Finance: [
      { name: "Log Spending", emoji: "🧾", target: 1, group: "evening", timer: 5 },
      { name: "Review Budget", emoji: "📊", target: 1, group: "anytime", timer: 20, freq: "weekends" },
      { name: "Sort Receipts", emoji: "🗃️", target: 1, group: "anytime", timer: 10 }
    ],
    Social: [
      { name: "Call Family", emoji: "📞", target: 1, group: "evening", timer: 15 },
      { name: "Message a Friend", emoji: "✉️", target: 1, group: "anytime", timer: 5 },
      { name: "Plan a Meetup", emoji: "🤝", target: 1, group: "anytime", timer: 10 },
      { name: "Thank Someone", emoji: "🙏", target: 1, group: "anytime", timer: 3 }
    ],
    Music: [
      { name: "Scales Practice", emoji: "🎹", target: 1, group: "afternoon", timer: 10 },
      { name: "Learn a Song", emoji: "🎸", target: 1, group: "evening", timer: 25 },
      { name: "Ear Training", emoji: "🎧", target: 1, group: "anytime", timer: 10 },
      { name: "Sing Practice", emoji: "🎤", target: 1, group: "anytime", timer: 15 }
    ],
    Language: [
      { name: "Vocabulary 10", emoji: "🔤", target: 10, unit: "words", group: "anytime", timer: 10 },
      { name: "Listen to Podcast", emoji: "🎧", target: 1, group: "anytime", timer: 15 },
      { name: "Speak Out Loud", emoji: "🗣️", target: 1, group: "evening", timer: 10 },
      { name: "Write 5 Sentences", emoji: "🖊️", target: 5, unit: "lines", group: "anytime", timer: 10 }
    ],
    Garden: [
      { name: "Water Garden", emoji: "🌻", target: 1, group: "morning", timer: 10 },
      { name: "Weed a Bed", emoji: "🌱", target: 1, group: "afternoon", timer: 20 },
      { name: "Check Seedlings", emoji: "🪴", target: 1, group: "morning", timer: 5 }
    ],
    Pets: [
      { name: "Walk the Dog", emoji: "🐶", target: 2, unit: "walks", group: "anytime", timer: 25 },
      { name: "Feed Pets", emoji: "🐱", target: 2, unit: "meals", group: "anytime", timer: 5 },
      { name: "Brush Pet", emoji: "🐾", target: 1, group: "evening", timer: 10 }
    ],
    Travel: [
      { name: "Pack Bag", emoji: "🧳", target: 1, group: "evening", timer: 20 },
      { name: "Plan Route", emoji: "🗺️", target: 1, group: "anytime", timer: 15 },
      { name: "Check Tickets", emoji: "✈️", target: 1, group: "anytime", timer: 5 }
    ],
    Weekend: [
      { name: "Big Clean", emoji: "🧹", target: 1, group: "morning", timer: 60, freq: "weekends" },
      { name: "Grocery Run", emoji: "🛒", target: 1, group: "afternoon", timer: 40, freq: "weekends" },
      { name: "Hobby Project", emoji: "🧶", target: 1, group: "afternoon", timer: 45, freq: "weekends" },
      { name: "Outdoor Trip", emoji: "🌳", target: 1, group: "anytime", timer: 90, freq: "weekends" }
    ],
    "Family chores": [
      { name: "Take Out Bins", emoji: "♻️", target: 1, group: "evening", timer: 5 },
      { name: "Set the Table", emoji: "🍽️", target: 1, group: "evening", timer: 5 },
      { name: "Load Dishwasher", emoji: "🍽️", target: 1, group: "evening", timer: 5 },
      { name: "Fold Laundry", emoji: "🧺", target: 1, group: "afternoon", timer: 15 },
      { name: "Vacuum", emoji: "🧹", target: 1, group: "anytime", timer: 20 }
    ],
    Focus: [
      { name: "Pomodoro ×4", emoji: "⌛", target: 4, unit: "rounds", group: "morning", timer: 25 },
      { name: "Phone in Drawer", emoji: "🔒", target: 1, group: "morning", timer: 5 },
      { name: "Single-Task Block", emoji: "🎯", target: 2, unit: "blocks", group: "afternoon", timer: 50 }
    ]
  });
  const FREE_TEMPLATES_PER_CAT = 3;
  const FREE_HABITS = 8;
  const WLAYOUTS = {
    small: { w: 340, h: 340, label: "Small · 2×2", pro: false },
    medium: { w: 720, h: 340, label: "Dock · 4×2", pro: false },
    large: { w: 720, h: 720, label: "Board · 4×4", pro: true },
    lock: { w: 720, h: 180, label: "Lock-Screen Row", pro: true },
    streak: { w: 340, h: 340, label: "Streak · 2×2", pro: true },
    heat: { w: 720, h: 340, label: "Heatmap · 4×2", pro: true },
    week: { w: 720, h: 340, label: "Week Bars · 4×2", pro: true },
    next: { w: 340, h: 340, label: "Up Next · 2×2", pro: true }
  };

  /* ---------- dates ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parseISO = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const validISO = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parseISO(s)) === s;
  const hex = (s) => typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const todayISO = () => iso(new Date());
  const fmtDate = (d, o) => d.toLocaleDateString(undefined, o);

  /* ---------- state ---------- */
  function mkHabit(name, emoji, target, color, group, timer, freq, unit) {
    return { id: uid(), name, emoji, target, unit: unit || "", color, group: group || "anytime", timer: timer || 15, freq: freq || "daily", days: [1, 2, 3, 4, 5] };
  }
  function starters() {
    return [
      mkHabit("Read 15m", "📖", 1, "#4f5fe0", "evening", 15),
      mkHabit("Tidy Desk", "🗂️", 1, "#0f9488", "evening", 10),
      mkHabit("Inbox Zero", "📥", 1, "#f0603a", "afternoon", 15),
      mkHabit("Plan Day", "🗓️", 1, "#d9900f", "morning", 5),
      mkHabit("Practice Skill", "🧠", 1, "#8a63e0", "afternoon", 25),
      mkHabit("Water Plants", "🪴", 1, "#2f8f4e", "morning", 5)
    ];
  }
  const defaults = () => ({
    v: 1, habits: starters(), log: {}, theme: "teal", accentOn: false, accent: "#0f9488",
    tile: "regular", iconStyle: "emoji", group: "all", hist: "7", wlayout: "medium", sound: true, monday: true,
    skips: {}, notes: {}, routines: []
  });
  const FREQS = ["daily", "weekdays", "weekends", "custom", "weekly", "interval"];
  function sanitize(raw) {
    const d = defaults();
    if (!raw || typeof raw !== "object") return d;
    const s = Object.assign({}, d);
    if (Array.isArray(raw.habits)) {
      s.habits = raw.habits.filter((h) => h && typeof h.name === "string").map((h) => ({
        id: typeof h.id === "string" ? h.id : uid(),
        name: h.name.slice(0, 30),
        emoji: typeof h.emoji === "string" && h.emoji ? h.emoji.slice(0, 4) : "⭐",
        target: Math.max(1, Math.min(99, parseInt(h.target, 10) || 1)),
        unit: typeof h.unit === "string" ? h.unit.slice(0, 12) : "",
        color: hex(h.color) ? h.color : COLORS[0],
        group: GROUPS.includes(h.group) ? h.group : "anytime",
        timer: Math.max(1, Math.min(180, parseInt(h.timer, 10) || 15)),
        freq: FREQS.includes(h.freq) ? h.freq : "daily",
        days: Array.isArray(h.days) ? h.days.filter((x) => Number.isInteger(x) && x >= 0 && x <= 6) : [1, 2, 3, 4, 5],
        weekly: Math.max(1, Math.min(7, parseInt(h.weekly, 10) || 3)),
        interval: Math.max(2, Math.min(60, parseInt(h.interval, 10) || 2)),
        start: validISO(h.start) ? h.start : "",
        note: typeof h.note === "string" ? h.note.slice(0, 140) : ""
      }));
    }
    s.log = {};
    if (raw.log && typeof raw.log === "object") {
      Object.keys(raw.log).forEach((day) => {
        if (!validISO(day) || !raw.log[day] || typeof raw.log[day] !== "object") return;
        const row = {};
        Object.keys(raw.log[day]).forEach((hid) => { const n = parseInt(raw.log[day][hid], 10); if (n > 0) row[hid] = Math.min(999, n); });
        s.log[day] = row;
      });
    }
    if (THEMES.some((t) => t.id === raw.theme)) s.theme = raw.theme;
    s.accentOn = !!raw.accentOn;
    if (hex(raw.accent)) s.accent = raw.accent;
    if (["compact", "regular", "large"].includes(raw.tile)) s.tile = raw.tile;
    if (["emoji", "letter", "ring"].includes(raw.iconStyle)) s.iconStyle = raw.iconStyle;
    if (["all"].concat(GROUPS).includes(raw.group)) s.group = raw.group;
    if (["7", "28", "month"].includes(String(raw.hist))) s.hist = String(raw.hist);
    if (WLAYOUTS[raw.wlayout]) s.wlayout = raw.wlayout;
    if (typeof raw.sound === "boolean") s.sound = raw.sound;
    if (typeof raw.monday === "boolean") s.monday = raw.monday;
    const ids = new Set(s.habits.map((h) => h.id));
    if (raw.skips && typeof raw.skips === "object") {
      Object.keys(raw.skips).forEach((day) => {
        if (!validISO(day) || !Array.isArray(raw.skips[day])) return;
        const arr = raw.skips[day].filter((x) => typeof x === "string" && ids.has(x));
        if (arr.length) s.skips[day] = Array.from(new Set(arr));
      });
    }
    if (raw.notes && typeof raw.notes === "object") {
      Object.keys(raw.notes).forEach((day) => {
        if (!validISO(day) || !raw.notes[day] || typeof raw.notes[day] !== "object") return;
        const row = {};
        Object.keys(raw.notes[day]).forEach((hid) => { if (ids.has(hid) && typeof raw.notes[day][hid] === "string" && raw.notes[day][hid].trim()) row[hid] = raw.notes[day][hid].slice(0, 140); });
        if (Object.keys(row).length) s.notes[day] = row;
      });
    }
    if (Array.isArray(raw.routines)) {
      s.routines = raw.routines.filter((r) => r && typeof r.name === "string").slice(0, 30).map((r) => ({
        id: typeof r.id === "string" ? r.id : uid(), name: r.name.slice(0, 30), emoji: typeof r.emoji === "string" && r.emoji ? r.emoji.slice(0, 4) : "🔁",
        steps: Array.isArray(r.steps) ? r.steps.filter((x) => typeof x === "string" && ids.has(x)).slice(0, 20) : []
      }));
    }
    return s;
  }
  let state = defaults();
  try { const raw = localStorage.getItem(KEY); if (raw) state = sanitize(JSON.parse(raw)); } catch (e) { state = defaults(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }

  /* ---------- monetization ---------- */
  let proPreview = false;
  try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) { /* ignore */ }
  const isPro = () => proPreview;
  function setProPreview(on) {
    proPreview = !!on;
    try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) { /* ignore */ }
    applyPlan(); renderAll();
  }
  function applyPlan() {
    $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => { c.checked = proPreview; });
    const st = $("#planStatus"); st.textContent = proPreview ? "✦ Pro" : "Free"; st.classList.toggle("pro", proPreview);
    $("#adSlot").hidden = proPreview;
    document.body.classList.toggle("has-ad", !proPreview);
    $("#upgradeBtn").hidden = proPreview;
  }
  function theme() {
    let t = THEMES.find((x) => x.id === state.theme) || THEMES[0];
    if (t.friend && !friendPack) t = THEMES[0];
    if (t.pro && !isPro()) t = THEMES[0];
    if (state.accentOn && isPro()) t = Object.assign({}, t, { accent: state.accent });
    return t;
  }
  function applyTheme() {
    const t = theme();
    const r = document.documentElement.style;
    r.setProperty("--accent", t.accent);
    r.setProperty("--bg", t.bg);
    r.setProperty("--card", t.card);
    r.setProperty("--ink", t.ink);
    if (t.dark) {
      r.setProperty("--bg-2", "color-mix(in srgb, " + t.card + " 80%, #ffffff)");
      r.setProperty("--line", "color-mix(in srgb, " + t.card + " 75%, #ffffff)");
      r.setProperty("--muted", "color-mix(in srgb, " + t.ink + " 65%, " + t.bg + ")");
      r.setProperty("--accent-soft", "color-mix(in srgb, " + t.accent + " 22%, " + t.card + ")");
    } else {
      ["--bg-2", "--line", "--muted", "--accent-soft"].forEach((k) => r.removeProperty(k));
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t.bg);
  }
  const effLayout = () => (WLAYOUTS[state.wlayout].pro && !isPro() ? "medium" : state.wlayout);

  /* ---------- habit logic ---------- */
  const daysBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  const isSkipped = (h, di) => !!(state.skips && state.skips[di] && state.skips[di].includes(h.id));
  function weekStartOf(d) { const i = state.monday ? (d.getDay() + 6) % 7 : d.getDay(); return addDays(d, -i); }
  function weekDoneDays(h, d) {
    const ws = weekStartOf(d); let n = 0;
    for (let i = 0; i < 7; i++) { const x = addDays(ws, i); if (iso(x) !== iso(d) && countOf(iso(x), h.id) >= h.target) n++; }
    return n;
  }
  function scheduled(h, d) {
    if (isSkipped(h, iso(d))) return false;
    const dow = d.getDay();
    if (h.freq === "weekly") {
      // flexible weekly target: due until the week's target is reached (always shown on the day it was completed)
      return weekDoneDays(h, d) < (h.weekly || 3) || countOf(iso(d), h.id) > 0;
    }
    if (h.freq === "interval") {
      const start = h.start && validISO(h.start) ? parseISO(h.start) : null;
      if (!start) return true;
      const diff = daysBetween(start, d);
      return diff >= 0 && diff % (h.interval || 2) === 0;
    }
    if (h.freq === "weekdays") return dow >= 1 && dow <= 5;
    if (h.freq === "weekends") return dow === 0 || dow === 6;
    if (h.freq === "custom") return h.days.includes(dow);
    return true;
  }
  const countOf = (dayIso, hid) => (state.log[dayIso] && state.log[dayIso][hid]) || 0;
  const isDone = (h, dayIso) => countOf(dayIso, h.id) >= h.target;
  function dayProgress(d) {
    const di = iso(d);
    const due = state.habits.filter((h) => scheduled(h, d));
    if (!due.length) return { due: 0, done: 0, frac: 0, perfect: false };
    let sum = 0, done = 0;
    due.forEach((h) => { const c = countOf(di, h.id); sum += Math.min(1, c / h.target); if (c >= h.target) done++; });
    return { due: due.length, done, frac: sum / due.length, perfect: done === due.length };
  }
  function streaks() {
    let cur = 0;
    let d = new Date();
    const todayP = dayProgress(d);
    if (!(todayP.due && todayP.perfect)) d = addDays(d, -1);
    for (let i = 0; i < 3650; i++) {
      const p = dayProgress(d);
      if (p.due === 0) { d = addDays(d, -1); continue; }
      if (!p.perfect) break;
      cur++; d = addDays(d, -1);
    }
    // best streak + perfect count across logged history
    const days = Object.keys(state.log).sort();
    let best = 0, run = 0, perfect = 0;
    if (days.length) {
      let x = parseISO(days[0]);
      const end = new Date();
      for (; iso(x) <= iso(end); x = addDays(x, 1)) {
        const p = dayProgress(x);
        if (p.due === 0) continue;
        if (p.perfect) { run++; perfect++; best = Math.max(best, run); } else run = 0;
      }
    }
    return { current: cur, best: Math.max(best, cur), perfect };
  }

  /* ---------- sound ---------- */
  let audioCtx = null;
  function tone(freq, start, dur, type = "sine", gain = 0.18) {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(start); o.stop(start + dur + 0.02);
  }
  function play(kind) {
    if (!state.sound) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const t = audioCtx.currentTime;
      if (kind === "pop") { tone(520, t, 0.09, "triangle", 0.16); tone(780, t + 0.03, 0.08, "sine", 0.08); }
      else if (kind === "done") { tone(660, t, 0.14, "sine", 0.18); tone(880, t + 0.1, 0.16, "sine", 0.18); tone(1320, t + 0.2, 0.26, "sine", 0.14); }
      else if (kind === "all") { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.3, "triangle", 0.15)); }
      else if (kind === "undo") { tone(400, t, 0.08, "sine", 0.1); }
      else if (kind === "timer") { [880, 880, 1175].forEach((f, i) => tone(f, t + i * 0.22, 0.18, "sine", 0.2)); }
    } catch (e) { /* audio unavailable */ }
  }

  /* ---------- confetti ---------- */
  const confettiCanvas = $("#confetti");
  let particles = [], confettiRaf = 0;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function burst(x, y, big) {
    if (reduceMotion) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = Math.round(window.innerWidth * dpr); confettiCanvas.height = Math.round(window.innerHeight * dpr);
    const colors = COLORS.concat(["#ffd166", "#ffffff"]);
    const n = big ? 120 : 26;
    for (let i = 0; i < n; i++) {
      const a = big ? -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2 : Math.random() * Math.PI * 2;
      const sp = (big ? 7 : 4) + Math.random() * (big ? 9 : 4);
      particles.push({ x: big ? window.innerWidth / 2 : x, y: big ? window.innerHeight * 0.6 : y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (big ? 6 : 2), g: 0.25, life: 1, decay: big ? 0.008 : 0.025, size: 5 + Math.random() * 6, color: colors[i % colors.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4 });
    }
    if (!confettiRaf) confettiRaf = requestAnimationFrame(confettiStep);
  }
  function confettiStep() {
    const ctx = confettiCanvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles.forEach((p) => { p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.rot += p.vr; p.life -= p.decay; });
    particles = particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 40);
    particles.forEach((p) => {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore();
    });
    if (particles.length) confettiRaf = requestAnimationFrame(confettiStep);
    else { confettiRaf = 0; ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
  }

  /* ---------- undo ---------- */
  let undoStack = [];
  function pushUndo() {
    undoStack.push(JSON.stringify(state.log));
    if (undoStack.length > 30) undoStack.shift();
    $("#undoBtn").disabled = undoStack.length === 0;
  }
  $("#undoBtn").addEventListener("click", () => {
    if (!undoStack.length) return;
    state.log = JSON.parse(undoStack.pop());
    $("#undoBtn").disabled = undoStack.length === 0;
    save(); renderAll(); play("undo"); toast("Undone");
  });
  $("#resetDayBtn").addEventListener("click", () => {
    const di = todayISO();
    if (!state.log[di] || !Object.keys(state.log[di]).length) { toast("Nothing to reset today."); return; }
    confirmAction("Reset today?", "Today's progress on every tile will be cleared. You can undo this.", "Reset", () => {
      pushUndo(); delete state.log[di]; save(); renderAll(); toast("Today reset");
    });
  });

  /* ---------- board ---------- */
  const RING_R = 42, RING_C = 2 * Math.PI * RING_R;
  function visibleHabits() {
    const d = new Date();
    return state.habits.filter((h) => (state.group === "all" || h.group === state.group));
  }
  function renderBoard() {
    const board = $("#board");
    board.className = "board " + (state.tile === "regular" ? "" : state.tile);
    board.innerHTML = "";
    const di = todayISO();
    const list = visibleHabits();
    $("#boardEmpty").hidden = list.length > 0;
    const today = new Date();
    list.forEach((h) => {
      const c = countOf(di, h.id);
      const frac = Math.min(1, c / h.target);
      const done = c >= h.target;
      const tile = document.createElement("div");
      tile.className = "tile" + (done ? " done" : "");
      tile.style.setProperty("--c", h.color);
      tile.dataset.id = h.id;
      const main = document.createElement("button");
      main.type = "button"; main.className = "tile-main";
      const off = !scheduled(h, today);
      main.setAttribute("aria-label", h.name + ": " + c + " of " + h.target + (h.unit ? " " + h.unit : "") + (done ? ", done" : "") + ". Tap to add one.");
      const ring = document.createElement("span"); ring.className = "tile-ring";
      ring.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="rb" cx="50" cy="50" r="' + RING_R + '"></circle><circle class="rf" cx="50" cy="50" r="' + RING_R + '" stroke-dasharray="' + RING_C.toFixed(2) + '" stroke-dashoffset="' + (RING_C * (1 - frac)).toFixed(2) + '"></circle></svg>';
      if (state.iconStyle !== "ring") {
        const ico = document.createElement("span");
        ico.className = "tile-ico" + (state.iconStyle === "letter" ? " letter" : "");
        ico.textContent = done && state.iconStyle === "emoji" ? "✓" : state.iconStyle === "letter" ? (h.name.trim()[0] || "?").toUpperCase() : h.emoji;
        if (done && state.iconStyle === "emoji") ico.style.color = h.color, ico.style.fontWeight = "800";
        ring.appendChild(ico);
      } else {
        const ico = document.createElement("span"); ico.className = "tile-ico"; ico.textContent = Math.round(frac * 100) + "%"; ico.style.fontSize = ".9rem"; ico.style.fontWeight = "800";
        ring.appendChild(ico);
      }
      const nm = document.createElement("span"); nm.className = "tile-name"; nm.textContent = h.name;
      const ct = document.createElement("span"); ct.className = "tile-count";
      ct.textContent = (h.target === 1 ? (done ? "Done" : "Not yet") : c + "/" + h.target + (h.unit ? " " + h.unit : "")) + (off ? " · off today" : "");
      main.append(ring, nm, ct);
      main.addEventListener("click", (ev) => increment(h, ev));
      if (done) { const b = document.createElement("span"); b.className = "check-badge"; b.textContent = "✓"; b.setAttribute("aria-hidden", "true"); tile.appendChild(b); }
      const tools = document.createElement("div"); tools.className = "tile-tools";
      const minus = document.createElement("button"); minus.type = "button"; minus.textContent = "−"; minus.setAttribute("aria-label", "Remove one from " + h.name);
      minus.addEventListener("click", () => decrement(h));
      const timer = document.createElement("button"); timer.type = "button"; timer.textContent = "⏱"; timer.setAttribute("aria-label", "Focus timer for " + h.name);
      timer.addEventListener("click", () => openTimer(h));
      const edit = document.createElement("button"); edit.type = "button"; edit.textContent = "✎"; edit.setAttribute("aria-label", "Edit " + h.name);
      edit.addEventListener("click", () => openHabit(h));
      const skip = document.createElement("button"); skip.type = "button"; skip.className = "skip-btn"; skip.textContent = off && isSkipped(h, di) ? "↩" : "⤼";
      skip.setAttribute("aria-label", (isSkipped(h, di) ? "Unskip " : "Skip today: ") + h.name);
      skip.title = isSkipped(h, di) ? "Unskip today" : "Skip today";
      skip.addEventListener("click", () => toggleSkip(h));
      const noteB = document.createElement("button"); noteB.type = "button"; noteB.className = "note-btn"; noteB.textContent = (state.notes[di] && state.notes[di][h.id]) ? "🗒️" : "🗒";
      noteB.setAttribute("aria-label", "Note for " + h.name + " today");
      noteB.addEventListener("click", () => editDayNote(h));
      const sp = document.createElement("span"); sp.className = "sp";
      tools.append(minus, sp, noteB, skip, timer, edit);
      if (isSkipped(h, di)) { tile.classList.add("skipped"); ct.textContent = "Skipped today"; }
      else if (h.freq === "weekly") ct.textContent += " · " + (weekDoneDays(h, today) + (done ? 1 : 0)) + "/" + (h.weekly || 3) + " this week";
      if (h.note) tile.title = h.note;
      tile.append(main, tools);
      board.appendChild(tile);
    });
  }
  function increment(h, ev) {
    const di = todayISO();
    // A completed tile never counts past its target (no "2/1"); use − to undo a tap.
    if (countOf(di, h.id) >= h.target) {
      play("pop");
      toast(h.name + " is already done · tap − to undo");
      return;
    }
    pushUndo();
    if (!state.log[di]) state.log[di] = {};
    const before = countOf(di, h.id);
    const wasDone = before >= h.target;
    const dayWasPerfect = dayProgress(new Date()).perfect;
    state.log[di][h.id] = Math.min(999, before + 1);
    const nowDone = state.log[di][h.id] >= h.target;
    save();
    renderAll();
    const tile = $('#board .tile[data-id="' + h.id + '"]');
    if (tile) { tile.classList.add("pop"); setTimeout(() => tile.classList.remove("pop"), 300); }
    if (nowDone && !wasDone) {
      const r = tile ? tile.getBoundingClientRect() : null;
      const x = ev && ev.clientX ? ev.clientX : r ? r.left + r.width / 2 : window.innerWidth / 2;
      const y = ev && ev.clientY ? ev.clientY : r ? r.top + r.height / 2 : window.innerHeight / 2;
      const p = dayProgress(new Date());
      if (p.perfect && !dayWasPerfect) { burst(x, y, true); play("all"); toast("🎉 All done for today!"); }
      else { burst(x, y, false); play("done"); }
    } else play("pop");
  }
  function toggleSkip(h) {
    const di = todayISO();
    if (!state.skips) state.skips = {};
    const arr = state.skips[di] || [];
    if (arr.includes(h.id)) { state.skips[di] = arr.filter((x) => x !== h.id); toast(h.name + " is back on for today"); }
    else { state.skips[di] = arr.concat([h.id]); toast(h.name + " skipped today · streaks are not broken"); }
    if (state.skips[di] && !state.skips[di].length) delete state.skips[di];
    save(); renderAll();
  }
  function editDayNote(h) {
    const di = todayISO();
    const cur = (state.notes[di] && state.notes[di][h.id]) || "";
    const v = prompt("Note for “" + h.name + "” today", cur);
    if (v === null) return;
    if (!state.notes[di]) state.notes[di] = {};
    if (v.trim()) state.notes[di][h.id] = v.trim().slice(0, 140); else delete state.notes[di][h.id];
    save(); renderAll();
  }
  function decrement(h) {
    const di = todayISO();
    const c = countOf(di, h.id);
    if (!c) return;
    pushUndo();
    state.log[di][h.id] = c - 1;
    if (!state.log[di][h.id]) delete state.log[di][h.id];
    save(); renderAll(); play("undo");
  }

  /* ---------- summary ---------- */
  function renderSummary() {
    const p = dayProgress(new Date());
    const C = 2 * Math.PI * 52;
    const ring = $("#summaryRing");
    ring.setAttribute("stroke-dasharray", C.toFixed(2));
    ring.setAttribute("stroke-dashoffset", (C * (1 - p.frac)).toFixed(2));
    $("#summaryPct").textContent = Math.round(p.frac * 100) + "%";
    $("#summaryCount").textContent = p.done + "/" + p.due;
    const s = streaks();
    $("#stCurrent").textContent = String(s.current);
    $("#stBest").textContent = String(s.best);
    $("#stDoneToday").textContent = String(p.done);
    $("#stPerfect").textContent = String(s.perfect);
    $("#todayLabel").textContent = fmtDate(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    $$("#groupTabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.group === state.group)));
  }
  $("#groupTabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.group = b.dataset.group; save(); renderBoard(); renderSummary(); });

  /* ---------- history ---------- */
  let monthCursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  function heatColor(frac) { return "color-mix(in srgb, var(--accent) " + Math.round(frac * 100) + "%, var(--bg-2))"; }
  function renderHistory() {
    $$("#histSeg button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.hist === state.hist)));
    const box = $("#history"); box.innerHTML = "";
    const today = new Date();
    if (state.hist === "month") {
      const nav = document.createElement("div"); nav.className = "month-nav";
      const prev = document.createElement("button"); prev.type = "button"; prev.textContent = "‹"; prev.setAttribute("aria-label", "Previous month");
      const next = document.createElement("button"); next.type = "button"; next.textContent = "›"; next.setAttribute("aria-label", "Next month");
      const lab = document.createElement("strong"); lab.textContent = monthCursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });
      prev.addEventListener("click", () => { monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1); renderHistory(); });
      next.addEventListener("click", () => { monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1); renderHistory(); });
      nav.append(prev, lab, next); box.appendChild(nav);
      const cal = document.createElement("div"); cal.className = "month-cal";
      (state.monday ? ["M", "T", "W", "T", "F", "S", "S"] : ["S", "M", "T", "W", "T", "F", "S"]).forEach((d) => { const s = document.createElement("div"); s.className = "dow"; s.textContent = d; cal.appendChild(s); });
      const y = monthCursor.getFullYear(), m = monthCursor.getMonth();
      const first = new Date(y, m, 1).getDay();
      const off = state.monday ? (first + 6) % 7 : first;
      for (let i = 0; i < off; i++) cal.appendChild(document.createElement("div"));
      const dim = new Date(y, m + 1, 0).getDate();
      for (let d = 1; d <= dim; d++) {
        const date = new Date(y, m, d);
        const p = dayProgress(date);
        const lvl = p.frac <= 0 ? 0 : p.frac < 0.34 ? 1 : p.frac < 0.67 ? 2 : p.frac < 1 ? 3 : 4;
        const c = document.createElement("div");
        c.className = "mc" + (lvl ? " l" + lvl : "") + (iso(date) === iso(today) ? " today" : "") + (iso(date) > iso(today) ? " future" : "");
        c.textContent = String(d);
        c.title = fmtDate(date) + ": " + p.done + "/" + p.due;
        cal.appendChild(c);
      }
      box.appendChild(cal);
      return;
    }
    const n = state.hist === "7" ? 7 : 28;
    const days = Array.from({ length: n }, (_, i) => addDays(today, -(n - 1 - i)));
    const grid = document.createElement("div"); grid.className = "hist-grid";
    const head = document.createElement("div"); head.className = "hist-head";
    head.appendChild(document.createElement("span"));
    const hc = document.createElement("div"); hc.className = "hist-cells"; hc.style.gridTemplateColumns = "repeat(" + n + ", 1fr)";
    days.forEach((d) => { const s = document.createElement("span"); s.textContent = n === 7 ? d.toLocaleDateString(undefined, { weekday: "narrow" }) : (d.getDate() % (n === 28 ? 7 : 1) === 1 || d.getDate() === 1 ? String(d.getDate()) : ""); hc.appendChild(s); });
    head.appendChild(hc); grid.appendChild(head);
    const row = (label, fn) => {
      const r = document.createElement("div"); r.className = "hist-row";
      const nm = document.createElement("div"); nm.className = "h-name"; nm.textContent = label;
      const cells = document.createElement("div"); cells.className = "hist-cells"; cells.style.gridTemplateColumns = "repeat(" + n + ", 1fr)";
      days.forEach((d) => cells.appendChild(fn(d)));
      r.append(nm, cells); grid.appendChild(r);
    };
    row("All routines", (d) => {
      const p = dayProgress(d);
      const c = document.createElement("div"); c.className = "hc" + (iso(d) === iso(today) ? " today" : "");
      if (p.frac > 0) c.style.background = heatColor(0.2 + p.frac * 0.8);
      c.title = fmtDate(d) + ": " + Math.round(p.frac * 100) + "%";
      return c;
    });
    state.habits.forEach((h) => {
      row(h.emoji + " " + h.name, (d) => {
        const c = document.createElement("div");
        const on = scheduled(h, d);
        c.className = "hc" + (iso(d) === iso(today) ? " today" : "") + (on ? "" : " off");
        const f = Math.min(1, countOf(iso(d), h.id) / h.target);
        if (f > 0) c.style.background = "color-mix(in srgb, " + h.color + " " + Math.round(25 + f * 75) + "%, var(--bg-2))";
        c.title = h.name + " · " + fmtDate(d) + ": " + countOf(iso(d), h.id) + "/" + h.target;
        return c;
      });
    });
    box.appendChild(grid);
  }
  $("#histSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.hist = b.dataset.hist; save(); renderHistory(); });

  /* ---------- badges ---------- */
  function totalCompletions() {
    let n = 0;
    Object.keys(state.log).forEach((d) => { Object.keys(state.log[d]).forEach((hid) => { const h = state.habits.find((x) => x.id === hid); if (h && state.log[d][hid] >= h.target) n++; }); });
    return n;
  }
  function renderBadges() {
    const s = streaks();
    const total = totalCompletions();
    const B = [
      { ico: "✅", name: "First check", ok: total >= 1, hint: "Complete 1 routine" },
      { ico: "🔟", name: "Getting going", ok: total >= 10, hint: "10 completions" },
      { ico: "🏅", name: "Half century", ok: total >= 50, hint: "50 completions" },
      { ico: "💯", name: "Centurion", ok: total >= 100, hint: "100 completions" },
      { ico: "🌟", name: "Perfect day", ok: s.perfect >= 1, hint: "Finish every routine" },
      { ico: "🔥", name: "3-day streak", ok: s.best >= 3, hint: "3 perfect days" },
      { ico: "📅", name: "Week streak", ok: s.best >= 7, hint: "7 perfect days" },
      { ico: "🏆", name: "Month streak", ok: s.best >= 30, hint: "30 perfect days" },
      { ico: "🧩", name: "Full dock", ok: state.habits.length >= 8, hint: "8 routines" }
    ];
    const box = $("#badges"); box.innerHTML = "";
    B.forEach((b) => {
      const d = document.createElement("div"); d.className = "badge" + (b.ok ? "" : " locked");
      const i = document.createElement("span"); i.className = "b-ico"; i.textContent = b.ico;
      const n = document.createElement("span"); n.textContent = b.name;
      const sm = document.createElement("small"); sm.textContent = b.ok ? "Unlocked" : b.hint;
      d.append(i, n, sm); box.appendChild(d);
    });
    $("#badgeCount").textContent = B.filter((b) => b.ok).length + "/" + B.length;
  }

  /* ---------- templates ---------- */
  let tplCat = "Productivity";
  function renderTemplates() {
    const cats = $("#tplCats");
    cats.innerHTML = "";
    Object.keys(TEMPLATES).forEach((c) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = c; b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(c === tplCat));
      b.addEventListener("click", () => { tplCat = c; renderTemplates(); });
      cats.appendChild(b);
    });
    const grid = $("#tplGrid"); grid.innerHTML = "";
    const total = Object.values(TEMPLATES).reduce((a, l) => a + l.length, 0);
    $("#tplCount").textContent = total + " templates";
    TEMPLATES[tplCat].forEach((t, i) => {
      const locked = !isPro() && i >= FREE_TEMPLATES_PER_CAT;
      const exists = state.habits.some((h) => h.name.toLowerCase() === t.name.toLowerCase());
      const b = document.createElement("button"); b.type = "button"; b.className = "tpl" + (exists ? " added" : "");
      const em = document.createElement("span"); em.className = "t-em"; em.textContent = t.emoji;
      const mid = document.createElement("span");
      const nm = document.createElement("span"); nm.className = "t-name"; nm.textContent = t.name;
      const sub = document.createElement("span"); sub.className = "t-sub";
      sub.textContent = GROUP_LABEL[t.group].replace(/^\S+\s/, "") + " · " + (t.target > 1 ? t.target + " " + (t.unit || "") : "once") + (t.freq && t.freq !== "daily" ? " · " + t.freq : "");
      mid.append(nm, sub);
      const add = document.createElement("span"); add.className = "t-add"; add.textContent = exists ? "✓" : locked ? "✦" : "+";
      if (locked) add.classList.add("pro-tag"), add.style.position = "static";
      b.append(em, mid, add);
      b.setAttribute("aria-label", (exists ? "Already added: " : locked ? "Pro template: " : "Add ") + t.name);
      b.addEventListener("click", () => {
        if (exists) { toast(t.name + " is already on your board."); return; }
        if (locked) { openPaywall(t.name + " is a Pro template."); return; }
        if (!canAddHabit()) return;
        const h = mkHabit(t.name, t.emoji, t.target, COLORS[(state.habits.length + i) % COLORS.length], t.group, t.timer, t.freq || "daily", t.unit);
        state.habits.push(h); save(); renderAll(); toast(t.emoji + " " + t.name + " added");
      });
      grid.appendChild(b);
    });
  }
  function canAddHabit() {
    if (!isPro() && state.habits.length >= FREE_HABITS) { openPaywall("The free version holds up to " + FREE_HABITS + " habits. Pro makes them unlimited."); return false; }
    return true;
  }

  /* ---------- look ---------- */
  function renderLook() {
    setTimeout(() => {
      $$("#themeSwatches .swatch, #themeSwatches button").forEach((b) => {
        const t = THEMES.find((x) => x.id === b.dataset.theme);
        if (t && t.friend) { b.classList.add("friend-swatch"); if (!friendPack) b.dataset.friendLocked = "1"; else delete b.dataset.friendLocked; }
      });
    }, 0);
    const sw = $("#themeSwatches"); sw.innerHTML = "";
    const cur = theme();
    THEMES.forEach((t) => {
      const locked = (t.pro && !isPro()) || (t.friend && !friendPack);
      const b = document.createElement("button"); b.type = "button"; b.className = "swatch" + (t.friend ? " friend-swatch" : ""); b.dataset.theme = t.id;
      b.style.background = t.bg;
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(cur.id === t.id || (theme().id === t.id)));
      b.setAttribute("aria-checked", String(t.id === (THEMES.find((x) => x.id === state.theme) && !(THEMES.find((x) => x.id === state.theme).pro && !isPro()) ? state.theme : "teal")));
      b.setAttribute("aria-label", t.name + (t.friend && !friendPack ? " (Friend Pack)" : locked ? " (Pro)" : "")); b.title = t.name;
      const i = document.createElement("i"); i.style.background = t.card; i.style.borderColor = t.accent; b.appendChild(i);
      if (locked) b.insertAdjacentHTML("beforeend", '<span class="pro-tag" aria-hidden="true">' + (t.friend ? "🎁" : "✦") + '</span>');
      b.addEventListener("click", () => { if (t.friend && !friendPack) { toast("Friend Pack theme: share an invite or redeem a friend code to unlock."); return; } if (locked) { openPaywall(t.name + " is a Pro theme."); return; } state.theme = t.id; save(); renderAll(); });
      sw.appendChild(b);
    });
    $("#accentToggle").checked = state.accentOn && isPro();
    $("#accentColor").value = state.accent;
    $$("#tileSeg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.tile === state.tile)));
    $$("#iconSeg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.icon === state.iconStyle)));
    $$("#widgetSeg button").forEach((b) => {
      const l = WLAYOUTS[b.dataset.wlayout];
      b.setAttribute("aria-checked", String(b.dataset.wlayout === effLayout()));
      b.textContent = b.dataset.base || (b.dataset.base = b.textContent);
      if (l.pro && !isPro()) b.textContent += " ✦";
    });
    $("#soundToggle").checked = state.sound;
    $("#mondayToggle").checked = state.monday;
    $("#muteBtn").textContent = state.sound ? "🔔" : "🔕";
    $("#muteBtn").setAttribute("aria-pressed", String(!state.sound));
    $("#muteBtn").setAttribute("aria-label", state.sound ? "Mute sounds" : "Unmute sounds");
  }
  $("#tileSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.tile = b.dataset.tile; save(); renderAll(); });
  $("#iconSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.iconStyle = b.dataset.icon; save(); renderAll(); });
  $("#accentToggle").addEventListener("change", (e) => {
    if (e.target.checked && !isPro()) { e.target.checked = false; openPaywall("Custom accent colors are part of QuickDock Pro."); return; }
    state.accentOn = e.target.checked; save(); renderAll();
  });
  $("#accentColor").addEventListener("input", (e) => {
    if (!isPro()) { openPaywall("Custom accent colors are part of QuickDock Pro."); return; }
    state.accent = e.target.value; state.accentOn = true; save(); applyTheme(); $("#accentToggle").checked = true; renderWidget();
  });
  function toggleSound(on) { state.sound = on; save(); renderLook(); if (on) play("pop"); }
  $("#soundToggle").addEventListener("change", (e) => toggleSound(e.target.checked));
  $("#muteBtn").addEventListener("click", () => toggleSound(!state.sound));
  $("#mondayToggle").addEventListener("change", (e) => { state.monday = e.target.checked; save(); renderHistory(); });

  /* ---------- widget preview ---------- */
  function roundRect(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function txt(ctx, str, x, y, size, color, weight = 600, align = "left", baseline = "alphabetic") { ctx.fillStyle = color; ctx.font = weight + " " + size + "px " + FONT; ctx.textAlign = align; ctx.textBaseline = baseline; ctx.fillText(String(str), x, y); }
  function ellipsize(ctx, str, maxW, size, weight = 700) { ctx.font = weight + " " + size + "px " + FONT; if (ctx.measureText(str).width <= maxW) return str; let s = str; while (s.length > 1 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1); return s + "…"; }
  function ring(ctx, cx, cy, r, lw, frac, color, bg) {
    ctx.lineWidth = lw; ctx.lineCap = "round";
    ctx.strokeStyle = bg; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    if (frac > 0) { ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, frac)); ctx.stroke(); }
  }
  function hexRgb(hx) { const n = parseInt(hx.slice(1), 16); return ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255); }
  function drawWidget(ctx, layout) {
    const t = theme();
    const { w, h } = WLAYOUTS[layout];
    const di = todayISO();
    const today = new Date();
    const p = dayProgress(today);
    const s = streaks();
    const habits = state.habits.filter((x) => scheduled(x, today));
    const ink = t.ink, muted = t.dark ? "rgba(230,237,247,.65)" : "rgba(16,38,35,.6)";
    const soft = t.dark ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.08)";
    roundRect(ctx, 0, 0, w, h, Math.min(w, h) * 0.16);
    ctx.fillStyle = t.card; ctx.fill();
    if (layout === "small") {
      ring(ctx, w / 2, h * 0.42, 86, 20, p.frac, t.accent, soft);
      txt(ctx, Math.round(p.frac * 100) + "%", w / 2, h * 0.42 + 4, 46, ink, 800, "center", "middle");
      txt(ctx, p.done + "/" + p.due + " done", w / 2, h * 0.42 + 40, 18, muted, 600, "center", "middle");
      txt(ctx, "🔥 " + s.current + " day streak", w / 2, h - 36, 20, t.accent, 700, "center");
    } else if (layout === "medium") {
      ring(ctx, 130, h / 2, 92, 20, p.frac, t.accent, soft);
      txt(ctx, Math.round(p.frac * 100) + "%", 130, h / 2 - 6, 48, ink, 800, "center", "middle");
      txt(ctx, p.done + "/" + p.due, 130, h / 2 + 34, 20, muted, 600, "center", "middle");
      const list = habits.slice(0, 4);
      const x0 = 270, colW = (w - x0 - 30) / 2, rowH = 120;
      list.forEach((hb, i) => {
        const cx = x0 + (i % 2) * colW, cy = 50 + Math.floor(i / 2) * rowH;
        const f = Math.min(1, countOf(di, hb.id) / hb.target);
        roundRect(ctx, cx, cy, colW - 14, rowH - 14, 22); ctx.fillStyle = hb.color + (t.dark ? "33" : "1f"); ctx.fill();
        ring(ctx, cx + 44, cy + (rowH - 14) / 2, 26, 7, f, hb.color, soft);
        txt(ctx, f >= 1 ? "✓" : hb.emoji, cx + 44, cy + (rowH - 14) / 2 + 1, 22, ink, 700, "center", "middle");
        txt(ctx, ellipsize(ctx, hb.name, colW - 100, 20), cx + 82, cy + (rowH - 14) / 2 - 8, 20, ink, 700, "left", "middle");
        txt(ctx, countOf(di, hb.id) + "/" + hb.target, cx + 82, cy + (rowH - 14) / 2 + 16, 17, muted, 600, "left", "middle");
      });
      if (!list.length) txt(ctx, "No routines today", x0, h / 2, 22, muted, 600, "left", "middle");
    } else if (layout === "large") {
      txt(ctx, "Today", 40, 64, 34, ink, 800);
      txt(ctx, fmtDate(today, { weekday: "short", day: "numeric", month: "short" }), w - 40, 62, 22, muted, 600, "right");
      ring(ctx, 110, 160, 54, 14, p.frac, t.accent, soft);
      txt(ctx, Math.round(p.frac * 100) + "%", 110, 162, 28, ink, 800, "center", "middle");
      txt(ctx, p.done + " of " + p.due + " routines done", 190, 150, 26, ink, 700, "left", "middle");
      txt(ctx, "🔥 " + s.current + " day streak · best " + s.best, 190, 184, 21, t.accent, 700, "left", "middle");
      const list = habits.slice(0, 6);
      list.forEach((hb, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const cw = (w - 80 - 20) / 2, ch = 140;
        const x = 40 + col * (cw + 20), y = 240 + row * (ch + 16);
        const f = Math.min(1, countOf(di, hb.id) / hb.target);
        roundRect(ctx, x, y, cw, ch, 26); ctx.fillStyle = hb.color + (t.dark ? "33" : "1c"); ctx.fill();
        ring(ctx, x + 62, y + ch / 2, 38, 9, f, hb.color, soft);
        txt(ctx, f >= 1 ? "✓" : hb.emoji, x + 62, y + ch / 2 + 1, 32, ink, 700, "center", "middle");
        txt(ctx, ellipsize(ctx, hb.name, cw - 130, 24), x + 116, y + ch / 2 - 12, 24, ink, 700, "left", "middle");
        txt(ctx, countOf(di, hb.id) + "/" + hb.target + (hb.unit ? " " + hb.unit : ""), x + 116, y + ch / 2 + 18, 19, muted, 600, "left", "middle");
      });
      if (habits.length > 6) txt(ctx, "+" + (habits.length - 6) + " more", w - 40, h - 22, 18, muted, 600, "right");
    } else if (layout === "streak") {
      txt(ctx, "🔥", w / 2, h * 0.30, 70, ink, 700, "center", "middle");
      txt(ctx, String(s.current), w / 2, h * 0.56, 96, t.accent, 800, "center", "middle");
      txt(ctx, s.current === 1 ? "day streak" : "day streak", w / 2, h * 0.74, 26, ink, 700, "center", "middle");
      txt(ctx, "best " + s.best + " · " + s.perfect + " perfect days", w / 2, h * 0.86, 20, muted, 600, "center", "middle");
    } else if (layout === "heat") {
      txt(ctx, "Last 12 weeks", 36, 52, 28, ink, 800);
      txt(ctx, Math.round(p.frac * 100) + "% today", w - 36, 52, 22, t.accent, 700, "right");
      const cols = 12, rows = 7;
      const cw = (w - 72) / cols, ch = (h - 110) / rows;
      const cell = Math.min(cw, ch) - 6;
      const end = weekStartOf(today);
      for (let c = 0; c < cols; c++) {
        const ws = addDays(end, -(cols - 1 - c) * 7);
        for (let r = 0; r < rows; r++) {
          const d = addDays(ws, r);
          const x = 36 + c * cw, y = 80 + r * ch;
          let col = soft;
          if (iso(d) <= todayISO()) { const pr = dayProgress(d); col = pr.due ? "rgba(" + hexRgb(t.accent) + "," + (0.15 + 0.85 * pr.frac).toFixed(2) + ")" : soft; }
          roundRect(ctx, x, y, cell, cell, 6); ctx.fillStyle = col; ctx.fill();
          if (iso(d) === todayISO()) { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); }
        }
      }
    } else if (layout === "week") {
      txt(ctx, "This week", 36, 52, 28, ink, 800);
      txt(ctx, "🔥 " + s.current + " day streak", w - 36, 52, 22, t.accent, 700, "right");
      const ws = weekStartOf(today);
      const bw = (w - 72) / 7;
      for (let i = 0; i < 7; i++) {
        const d = addDays(ws, i);
        const pr = dayProgress(d);
        const bh = (h - 150) * (iso(d) <= todayISO() ? pr.frac : 0);
        const x = 36 + i * bw;
        roundRect(ctx, x + 10, 80, bw - 20, h - 150, 12); ctx.fillStyle = soft; ctx.fill();
        if (bh > 2) { roundRect(ctx, x + 10, 80 + (h - 150) - bh, bw - 20, bh, 12); ctx.fillStyle = iso(d) === todayISO() ? t.accent : "rgba(" + hexRgb(t.accent) + ",.6)"; ctx.fill(); }
        txt(ctx, fmtDate(d, { weekday: "short" }), x + bw / 2, h - 36, 18, iso(d) === todayISO() ? ink : muted, 700, "center");
      }
    } else if (layout === "next") {
      const todo = habits.filter((hb) => countOf(di, hb.id) < hb.target);
      txt(ctx, "Up next", 30, 50, 26, ink, 800);
      if (!todo.length) {
        txt(ctx, habits.length ? "🎉" : "➕", w / 2, h * 0.48, 70, ink, 700, "center", "middle");
        txt(ctx, habits.length ? "All done today!" : "No routines today", w / 2, h * 0.74, 24, t.accent, 700, "center", "middle");
      } else {
        const hb = todo[0];
        const f = Math.min(1, countOf(di, hb.id) / hb.target);
        ring(ctx, w / 2, h * 0.46, 78, 16, f, hb.color, soft);
        txt(ctx, hb.emoji, w / 2, h * 0.46 + 2, 60, ink, 700, "center", "middle");
        txt(ctx, ellipsize(ctx, hb.name, w - 50, 26), w / 2, h * 0.80, 26, ink, 700, "center", "middle");
        txt(ctx, todo.length - 1 > 0 ? "+" + (todo.length - 1) + " more to do" : countOf(di, hb.id) + "/" + hb.target, w / 2, h * 0.91, 19, muted, 600, "center", "middle");
      }
    } else {
      // lock-screen row
      const n = Math.min(5, habits.length);
      ring(ctx, 80, h / 2, 52, 12, p.frac, t.accent, soft);
      txt(ctx, Math.round(p.frac * 100) + "%", 80, h / 2 + 1, 26, ink, 800, "center", "middle");
      const x0 = 160, cw = (w - x0 - 20) / Math.max(1, n);
      habits.slice(0, n).forEach((hb, i) => {
        const cx = x0 + i * cw + cw / 2;
        const f = Math.min(1, countOf(di, hb.id) / hb.target);
        ring(ctx, cx, h / 2 - 12, 36, 8, f, hb.color, soft);
        txt(ctx, f >= 1 ? "✓" : hb.emoji, cx, h / 2 - 11, 28, ink, 700, "center", "middle");
        txt(ctx, ellipsize(ctx, hb.name, cw - 8, 16), cx, h - 24, 16, muted, 600, "center");
      });
      if (!n) txt(ctx, "No routines today", x0, h / 2, 22, muted, 600, "left", "middle");
    }
  }
  function renderWidget() {
    const c = $("#widgetPreview");
    const layout = effLayout();
    const { w, h } = WLAYOUTS[layout];
    const stage = c.parentElement;
    const avail = Math.max(200, stage.clientWidth - 44);
    const scale = Math.min(avail / w, 380 / h, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    c.style.width = Math.round(w * scale) + "px"; c.style.height = Math.round(h * scale) + "px";
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawWidget(ctx, layout);
  }
  $("#widgetSeg").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const l = WLAYOUTS[b.dataset.wlayout];
    if (l.pro && !isPro()) { openPaywall(l.label + " is a Pro widget layout."); return; }
    state.wlayout = b.dataset.wlayout; save(); renderLook(); renderWidget();
  });
  $("#saveWidgetBtn").addEventListener("click", () => {
    const layout = effLayout(), { w, h } = WLAYOUTS[layout];
    const c = document.createElement("canvas"); c.width = w * 3; c.height = h * 3;
    const ctx = c.getContext("2d"); ctx.scale(3, 3); drawWidget(ctx, layout);
    const name = "quickdock-widget-" + layout + "-" + todayISO() + ".png";
    const dl = (href, revoke) => { const a = document.createElement("a"); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); if (revoke) setTimeout(() => URL.revokeObjectURL(href), 4000); toast("Saved " + name); };
    if (c.toBlob) c.toBlob((b) => b ? dl(URL.createObjectURL(b), true) : toast("Could not create the image."), "image/png"); else dl(c.toDataURL("image/png"), false);
  });

  /* ---------- habit editor ---------- */
  function openDialog(dlg) { if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", ""); }
  function closeDialog(dlg) { if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); }
  let editingId = null, hEmoji = EMOJIS[0], hColor = COLORS[0], hFreq = "daily", hDays = [1, 2, 3, 4, 5];
  function buildEditorPickers() {
    const ib = $("#hEmojis");
    EMOJIS.forEach((e) => { const b = document.createElement("button"); b.type = "button"; b.className = "icon-opt"; b.textContent = e; b.dataset.emoji = e; b.setAttribute("role", "radio"); b.setAttribute("aria-label", "Icon " + e); b.addEventListener("click", () => { hEmoji = e; syncEditor(); }); ib.appendChild(b); });
    const cb = $("#hColors");
    COLORS.forEach((c) => { const b = document.createElement("button"); b.type = "button"; b.className = "color-opt"; b.style.background = c; b.dataset.color = c; b.setAttribute("role", "radio"); b.setAttribute("aria-label", "Color " + c); b.addEventListener("click", () => { hColor = c; syncEditor(); }); cb.appendChild(b); });
    const db = $("#hDays");
    const order = state.monday ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
    const names = ["S", "M", "T", "W", "T", "F", "S"];
    order.forEach((d) => { const b = document.createElement("button"); b.type = "button"; b.textContent = names[d]; b.dataset.day = String(d); b.setAttribute("aria-label", ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d]); b.addEventListener("click", () => { hDays = hDays.includes(d) ? hDays.filter((x) => x !== d) : hDays.concat(d); syncEditor(); }); db.appendChild(b); });
  }
  function syncEditor() {
    $$("#hEmojis .icon-opt").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.emoji === hEmoji)));
    $$("#hColors .color-opt").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.color === hColor)));
    $$("#hFreqSeg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.freq === hFreq)));
    $("#hDays").hidden = hFreq !== "custom";
    if ($("#hWeeklyField")) $("#hWeeklyField").hidden = hFreq !== "weekly";
    if ($("#hIntervalField")) $("#hIntervalField").hidden = hFreq !== "interval";
    $$("#hDays button").forEach((b) => b.setAttribute("aria-pressed", String(hDays.includes(Number(b.dataset.day)))));
  }
  $("#hFreqSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; hFreq = b.dataset.freq; syncEditor(); });
  function openHabit(h, preset) {
    if (!h && !canAddHabit()) return;
    editingId = h ? h.id : null;
    const src = h || preset || null;
    $("#habitDialogTitle").textContent = h ? "Edit habit" : "New habit";
    $("#hName").value = src ? src.name : "";
    $("#hTarget").value = src ? src.target : 1;
    $("#hUnit").value = src ? src.unit || "" : "";
    $("#hGroup").value = src ? src.group : "anytime";
    $("#hTimer").value = src ? src.timer : 15;
    hEmoji = src ? src.emoji : EMOJIS[0];
    hColor = src ? src.color : COLORS[state.habits.length % COLORS.length];
    hFreq = src ? src.freq : "daily";
    hDays = src && src.days ? src.days.slice() : [1, 2, 3, 4, 5];
    if ($("#hWeekly")) $("#hWeekly").value = src && src.weekly ? src.weekly : 3;
    if ($("#hInterval")) $("#hInterval").value = src && src.interval ? src.interval : 2;
    if ($("#hNote")) $("#hNote").value = src && src.note ? src.note : "";
    ["#hDelete", "#hUp", "#hDown"].forEach((s) => { $(s).hidden = !h; });
    $("#hError").hidden = true;
    syncEditor();
    openDialog($("#habitDialog"));
    setTimeout(() => $("#hName").focus(), 30);
  }
  $("#addHabitBtn").addEventListener("click", () => openHabit(null));
  $("#habitForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#hName").value.trim();
    const err = $("#hError");
    if (!name) { err.textContent = "Please give the habit a name."; err.hidden = false; return; }
    if (hFreq === "custom" && !hDays.length) { err.textContent = "Pick at least one day."; err.hidden = false; return; }
    const data = {
      name: name.slice(0, 30), emoji: hEmoji, color: hColor, target: Math.max(1, Math.min(99, parseInt($("#hTarget").value, 10) || 1)),
      unit: $("#hUnit").value.trim().slice(0, 12), group: GROUPS.includes($("#hGroup").value) ? $("#hGroup").value : "anytime",
      timer: Math.max(1, Math.min(180, parseInt($("#hTimer").value, 10) || 15)), freq: hFreq, days: hDays.slice(),
      weekly: Math.max(1, Math.min(7, parseInt($("#hWeekly") ? $("#hWeekly").value : 3, 10) || 3)),
      interval: Math.max(2, Math.min(60, parseInt($("#hInterval") ? $("#hInterval").value : 2, 10) || 2))
    };
    if ($("#hNote")) data.note = $("#hNote").value.trim().slice(0, 140);
    if (editingId && !data.start) { const prev = state.habits.find((x) => x.id === editingId); if (prev && prev.start) data.start = prev.start; }
    if (hFreq === "interval" && !data.start) data.start = todayISO();
    if (editingId) { const h = state.habits.find((x) => x.id === editingId); if (h) Object.assign(h, data); toast("Habit updated"); }
    else { if (!canAddHabit()) { closeDialog($("#habitDialog")); return; } state.habits.push(Object.assign({ id: uid(), start: todayISO() }, data)); toast("Habit added"); }
    save(); closeDialog($("#habitDialog")); renderAll();
  });
  $("#hCancel").addEventListener("click", () => closeDialog($("#habitDialog")));
  $("#hDelete").addEventListener("click", () => {
    const h = state.habits.find((x) => x.id === editingId); if (!h) return;
    confirmAction("Delete habit?", "“" + h.name + "” and its history will be removed.", "Delete", () => {
      state.habits = state.habits.filter((x) => x.id !== editingId);
      Object.keys(state.log).forEach((d) => { delete state.log[d][editingId]; });
      save(); closeDialog($("#habitDialog")); renderAll(); toast("Habit deleted");
    });
  });
  function moveHabit(dir) {
    const i = state.habits.findIndex((x) => x.id === editingId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= state.habits.length) return;
    const tmp = state.habits[i]; state.habits[i] = state.habits[j]; state.habits[j] = tmp;
    save(); renderAll();
  }
  $("#hUp").addEventListener("click", () => moveHabit(-1));
  $("#hDown").addEventListener("click", () => moveHabit(1));

  /* ---------- focus timer ---------- */
  const timer = { habit: null, total: 15 * 60, left: 15 * 60, running: false, endAt: 0, iv: 0 };
  function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
  function renderTimer() {
    $("#timerText").textContent = fmtTime(timer.left);
    const C = 2 * Math.PI * 88;
    const r = $("#timerRing");
    r.setAttribute("stroke-dasharray", C.toFixed(2));
    r.setAttribute("stroke-dashoffset", (C * (1 - (timer.total ? timer.left / timer.total : 0))).toFixed(2));
    $("#timerToggle").textContent = timer.running ? "Pause" : timer.left < timer.total && timer.left > 0 ? "Resume" : "Start";
    $$("#timerPresets .chip").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.min) * 60 === timer.total)));
  }
  function openTimer(h) {
    if (timer.habit && timer.habit.id !== h.id && timer.running) { /* keep running timer? switch resets */ }
    timer.habit = h;
    if (!timer.running || timer.habit.id !== h.id) { timer.total = h.timer * 60; timer.left = timer.total; }
    $("#timerTitle").textContent = h.emoji + " Focus timer";
    $("#timerHabit").textContent = h.name;
    renderTimer();
    openDialog($("#timerDialog"));
  }
  function tickTimer() {
    timer.left = (timer.endAt - Date.now()) / 1000;
    if (timer.left <= 0) {
      timer.left = 0; timer.running = false; clearInterval(timer.iv);
      play("timer");
      toast("⏱ Focus time finished for " + (timer.habit ? timer.habit.name : "your routine"));
      if (timer.habit) { const tile = $('#board .tile[data-id="' + timer.habit.id + '"]'); const r = tile ? tile.getBoundingClientRect() : null; burst(r ? r.left + r.width / 2 : window.innerWidth / 2, r ? r.top + r.height / 2 : window.innerHeight / 2, false); }
    }
    renderTimer();
  }
  $("#timerToggle").addEventListener("click", () => {
    if (timer.running) { timer.running = false; clearInterval(timer.iv); timer.left = Math.max(0, (timer.endAt - Date.now()) / 1000); }
    else { if (timer.left <= 0) timer.left = timer.total; timer.running = true; timer.endAt = Date.now() + timer.left * 1000; clearInterval(timer.iv); timer.iv = setInterval(tickTimer, 250); play("pop"); }
    renderTimer();
  });
  $("#timerReset").addEventListener("click", () => { timer.running = false; clearInterval(timer.iv); timer.left = timer.total; renderTimer(); });
  $("#timerPresets").addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (!b) return; timer.running = false; clearInterval(timer.iv); timer.total = Number(b.dataset.min) * 60; timer.left = timer.total; renderTimer(); });
  $("#timerClose").addEventListener("click", () => closeDialog($("#timerDialog")));

  /* ---------- data ---------- */
  $("#exportJsonBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ app: "QuickDock", exported: new Date().toISOString(), data: state }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "quickdock-backup-" + todayISO() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("Backup exported");
  });
  $("#importJsonBtn").addEventListener("click", () => $("#importFile").click());
  $("#importFile").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = "";
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const parsed = JSON.parse(String(rd.result));
        const data = parsed && parsed.data ? parsed.data : parsed;
        if (!data || !Array.isArray(data.habits)) throw new Error("bad");
        state = sanitize(data); save(); undoStack = []; $("#undoBtn").disabled = true; renderAll(); toast("Backup imported");
      } catch (err) { toast("That file isn't a QuickDock backup."); }
    };
    rd.onerror = () => toast("Could not read that file.");
    rd.readAsText(f);
  });
  $("#restoreStarterBtn").addEventListener("click", () => confirmAction("Restore starter routines?", "Your current habits will be replaced by the six starter routines. History for removed habits is kept but hidden.", "Restore", () => {
    state.habits = starters(); save(); renderAll(); toast("Starter routines restored");
  }));

  /* confirm */
  let confirmCb = null;
  function confirmAction(title, msg, yes, cb) { $("#confirmTitle").textContent = title; $("#confirmText").textContent = msg; $("#confirmYes").textContent = yes; confirmCb = cb; openDialog($("#confirmDialog")); }
  $("#confirmNo").addEventListener("click", () => { confirmCb = null; closeDialog($("#confirmDialog")); });
  $("#confirmYes").addEventListener("click", () => { const cb = confirmCb; confirmCb = null; closeDialog($("#confirmDialog")); if (cb) cb(); });

  /* paywall */
  function openPaywall(reason) { const r = $("#proReason"); r.hidden = !reason; r.textContent = reason || ""; openDialog($("#proDialog")); }
  $("#proBtn").addEventListener("click", () => openPaywall(""));
  $("#upgradeBtn").addEventListener("click", () => openPaywall(""));
  $("#adUpgrade").addEventListener("click", () => openPaywall("Pro removes the ad banner."));
  $("#proClose").addEventListener("click", () => closeDialog($("#proDialog")));
  $("#planCards").addEventListener("click", (e) => {
    const b = e.target.closest(".plan"); if (!b) return;
    $$("#planCards .plan").forEach((p) => p.setAttribute("aria-checked", String(p === b)));
    $("#planCta").textContent = "Continue with " + b.querySelector(".p-name").textContent;
  });
  $("#planCta").addEventListener("click", () => toast("Demo mode: purchases aren't available in the web preview. Use the Pro Preview switch to try Pro."));
  function restore() { toast("No previous purchases found in this web demo."); }
  $("#restoreBtn").addEventListener("click", restore);
  $("#restoreBtn2").addEventListener("click", restore);
  $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro Preview on: everything unlocked" : "Pro Preview off: free tier"); }));
  $$("dialog.modal").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) closeDialog(d); }));

  /* ---------- render ---------- */
  function renderAll() { applyTheme(); renderSummary(); renderBoard(); renderHistory(); renderBadges(); renderTemplates(); renderLook(); renderWidget(); }
  buildEditorPickers();
  applyPlan();
  renderAll();
  window.addEventListener("resize", renderWidget);
  let lastDay = todayISO();
  setInterval(() => { if (todayISO() !== lastDay) { lastDay = todayISO(); renderAll(); } }, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) renderAll(); });

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
  let toastTimer = 0;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2800); }

  window.JonidgeMonetization = {
    app: "quickdock", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
    plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
    onPurchase: null,
    showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); } },
    hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); }
  };
  window.QuickDock = {
    getState: () => JSON.parse(JSON.stringify(state)), drawWidget,
    counts: () => ({ templatePacks: Object.keys(TEMPLATES).length, themes: THEMES.filter((t) => !t.friend).length, friendThemes: THEMES.filter((t) => t.friend).length, emojis: EMOJIS.length, widgetLayouts: Object.keys(WLAYOUTS).length, templates: Object.values(TEMPLATES).reduce((a, b) => a + b.length, 0) }),
    api: {
      $, $$, state: () => state, save, renderAll, isPro, openPaywall, toast, uid, iso, parseISO, addDays, validISO, fmtDate, todayISO,
      scheduled, dayProgress, countOf, isDone, streaks, isSkipped, weekStartOf, canAddHabit, theme, confirmAction, mkHabit, EMOJIS, COLORS, TEMPLATES, THEMES, openHabit,
      friendPack: () => friendPack, setFriendPack: (on) => { friendPack = !!on; try { localStorage.setItem(FRIEND_KEY, friendPack ? "1" : "0"); } catch (e) {} },
      FREE_HABITS
    }
  };
})();
