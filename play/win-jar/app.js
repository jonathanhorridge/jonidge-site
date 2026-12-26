/* WinJar — Daily Wins & Moment Jar. Jonidge. */
(() => {
  "use strict";
  const KEY = "jonidge.winjar.v1";
  const PRO_KEY = "jonidge.winjar.proPreview";
  const FRIEND_KEY = "jonidge.winjar.friendPack";
  let friendPack = false;
  try { friendPack = localStorage.getItem(FRIEND_KEY) === "1"; } catch (e) { /* ignore */ }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const FONT = 'ui-rounded, "Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif';

  const DEFAULT_CATS = [
    { id: "big", name: "Big Win", emoji: "🏆", color: "#f5a623" },
    { id: "creative", name: "Creative Spark", emoji: "✨", color: "#9b59f5" },
    { id: "laugh", name: "Good Laugh", emoji: "😂", color: "#ff6fae" },
    { id: "learned", name: "Learned New", emoji: "💡", color: "#3aa0ff" },
    { id: "meal", name: "Great Meal", emoji: "🍝", color: "#ff7a45" },
    { id: "outing", name: "Nice Outing", emoji: "🚲", color: "#2fc4a0" },
    { id: "progress", name: "Project Progress", emoji: "📈", color: "#4f6df5" },
    { id: "tidy", name: "Tidy Space", emoji: "🧹", color: "#8bc34a" },
    { id: "kind", name: "Kind Gesture", emoji: "🤝", color: "#f06292" },
    { id: "nature", name: "Nature Moment", emoji: "🌿", color: "#26a69a" },
    { id: "family", name: "Family Time", emoji: "🏡", color: "#ff9f43" },
    { id: "friends", name: "Friends", emoji: "🧑‍🤝‍🧑", color: "#00b8d9" },
    { id: "music", name: "Music Moment", emoji: "🎵", color: "#a55eea" },
    { id: "reading", name: "Good Read", emoji: "📚", color: "#5f6caf" },
    { id: "travel", name: "Travel Day", emoji: "✈️", color: "#1e90ff" },
    { id: "hobby", name: "Hobby Time", emoji: "🎨", color: "#ff6b81" },
    { id: "goal", name: "Goal Reached", emoji: "🎯", color: "#e84393" },
    { id: "grateful", name: "Grateful For", emoji: "🙏", color: "#f7b731" },
    { id: "pet", name: "Pet Joy", emoji: "🐾", color: "#b08463" },
    { id: "garden", name: "Garden Day", emoji: "🌻", color: "#7cb342" },
    { id: "game", name: "Game Night", emoji: "🎲", color: "#6c5ce7" },
    { id: "celebration", name: "Celebration", emoji: "🎉", color: "#fd79a8" },
    { id: "sunrise", name: "Early Start", emoji: "🌅", color: "#ff9f1c" },
    { id: "gift", name: "Surprise Gift", emoji: "🎁", color: "#e17055" }
  ];
  const DEFAULT_CAT_IDS = DEFAULT_CATS.map((c) => c.id);
  const JARS = [
    { id: "mason", name: "Classic Mason", pro: false },
    { id: "apothecary", name: "Round Apothecary", pro: false },
    { id: "cylinder", name: "Minimal Cylinder", pro: true },
    { id: "terrarium", name: "Star Terrarium", pro: true },
    { id: "bottle", name: "Crystal Bottle", pro: true },
    { id: "honey", name: "Honey Pot", pro: true, base: "apothecary", hw: 0.44, nh: 0.30, nb: 0.26, round: 0.34 },
    { id: "vase", name: "Slim Vase", pro: true, base: "bottle", hw: 0.27, nh: 0.12, nb: 0.26, round: 0.10 },
    { id: "cookie", name: "Cookie Jar", pro: true, base: "mason", hw: 0.40, nh: 0.32, nb: 0.20, round: 0.12 },
    { id: "lantern", name: "Lantern Jar", pro: true, base: "cylinder", hw: 0.30, nh: 0.30, nb: 0.12, round: 0.03 },
    { id: "gumball", name: "Gumball Globe", pro: true, base: "apothecary", hw: 0.42, nh: 0.18, nb: 0.22, round: 0.40 },
    { id: "milk", name: "Milk Bottle", pro: true, base: "bottle", hw: 0.32, nh: 0.11, nb: 0.36, round: 0.06 },
    { id: "cloche", name: "Glass Cloche", pro: true, base: "terrarium", hw: 0.38, nh: 0.10, nb: 0.22, round: 0.06, taper: 0.7 },
    { id: "tin", name: "Tea Tin", pro: true, base: "cylinder", hw: 0.38, nh: 0.38, nb: 0.12, round: 0.04 },
    { id: "urn", name: "Garden Urn", pro: true, base: "terrarium", hw: 0.36, nh: 0.22, nb: 0.24, round: 0.22, taper: 0.6 },
    { id: "flask", name: "Pocket Flask", pro: true, base: "bottle", hw: 0.34, nh: 0.09, nb: 0.28, round: 0.14 }
  ];
  const MARBLES = [
    { id: "glossy", name: "Glossy glass", pro: false },
    { id: "matte", name: "Matte pastel", pro: false },
    { id: "gold", name: "Metallic gold", pro: true },
    { id: "speckled", name: "Speckled", pro: true },
    { id: "neon", name: "Neon glow", pro: true },
    { id: "pearl", name: "Pearl", pro: true },
    { id: "crystal", name: "Crystal", pro: true },
    { id: "striped", name: "Striped candy", pro: true },
    { id: "polka", name: "Polka dots", pro: true },
    { id: "swirl", name: "Swirl", pro: true },
    { id: "star", name: "Star core", pro: true },
    { id: "heart", name: "Heart core", pro: true },
    { id: "galaxy", name: "Galaxy", pro: true },
    { id: "frosted", name: "Frosted glass", pro: true },
    { id: "checker", name: "Checker", pro: true },
    { id: "rings", name: "Concentric rings", pro: true },
    { id: "confetti", name: "Confetti", pro: true },
    { id: "sunset", name: "Sunset fade", pro: true },
    { id: "duotone", name: "Duotone", pro: true },
    { id: "gem", name: "Gem facets", pro: true },
    { id: "bubble", name: "Bubble", pro: true },
    { id: "wood", name: "Wooden bead", pro: true },
    { id: "moon", name: "Moonstone", pro: true },
    { id: "opal", name: "Opal shimmer", pro: true }
  ];
  const BGS = [
    { id: "lilac", name: "Lilac", pro: false, a: "#efeaff", b: "#fdf1f8", tint: "rgba(150,130,230,.10)" },
    { id: "mint", name: "Mint", pro: false, a: "#e3f8f0", b: "#f3fbf7", tint: "rgba(60,180,150,.10)" },
    { id: "sand", name: "Sand", pro: false, a: "#fbf1e1", b: "#fff9f0", tint: "rgba(210,160,90,.10)" },
    { id: "sky", name: "Sky", pro: true, a: "#e1f0ff", b: "#f2f8ff", tint: "rgba(70,140,230,.10)" },
    { id: "peach", name: "Peach", pro: true, a: "#ffe8dc", b: "#fff5ef", tint: "rgba(240,130,90,.10)" },
    { id: "night", name: "Night", pro: true, a: "#1a1730", b: "#2a2247", tint: "rgba(180,170,255,.10)", dark: true },
    { id: "rose", name: "Rose", pro: true, a: "#ffe6ef", b: "#fff4f8", tint: "rgba(230,90,140,.10)" },
    { id: "slate", name: "Slate", pro: true, a: "#e6eaf0", b: "#f4f6f9", tint: "rgba(80,100,130,.10)" },
    { id: "aurora", name: "Aurora", pro: true, a: "#dff7f2", b: "#ece4ff", tint: "rgba(90,200,190,.10)" },
    { id: "spring", name: "Spring Blossom", pro: true, season: "spring", a: "#fdeef4", b: "#eafbe7", tint: "rgba(230,140,180,.10)" },
    { id: "summer", name: "Summer Sun", pro: true, season: "summer", a: "#fff6d6", b: "#dff4ff", tint: "rgba(250,190,60,.12)" },
    { id: "autumn", name: "Autumn Leaves", pro: true, season: "autumn", a: "#fbe6cf", b: "#f6d3b8", tint: "rgba(200,110,50,.12)" },
    { id: "winter", name: "Winter Frost", pro: true, season: "winter", a: "#e8f1fb", b: "#f7fbff", tint: "rgba(120,160,220,.12)" },
    { id: "meadow", name: "Meadow", pro: true, a: "#eef7dc", b: "#fbfdf0", tint: "rgba(130,180,70,.10)" },
    { id: "ocean", name: "Ocean", pro: true, a: "#d9f1f7", b: "#eef9fc", tint: "rgba(40,150,190,.10)" },
    { id: "cocoa", name: "Cocoa", pro: true, a: "#efe3da", b: "#faf4ef", tint: "rgba(120,80,60,.10)" },
    { id: "berry", name: "Berry Night", pro: true, a: "#2a1230", b: "#431c45", tint: "rgba(240,150,230,.10)", dark: true },
    { id: "midnight", name: "Midnight", pro: true, a: "#0f1220", b: "#1b2036", tint: "rgba(160,180,255,.10)", dark: true },
    { id: "lemon", name: "Lemon", pro: true, a: "#fffbd9", b: "#fffef0", tint: "rgba(220,200,40,.10)" },
    { id: "coral", name: "Coral", pro: true, a: "#ffe3dc", b: "#fff3ef", tint: "rgba(240,110,90,.10)" },
    { id: "fp-firefly", name: "Friend Firefly", pro: false, friend: true, a: "#14261c", b: "#233d2a", tint: "rgba(220,255,140,.12)", dark: true },
    { id: "fp-paper", name: "Friend Paper Lantern", pro: false, friend: true, a: "#fff1e0", b: "#ffe0cc", tint: "rgba(250,140,80,.12)" },
    { id: "fp-stardust", name: "Friend Stardust", pro: false, friend: true, a: "#1a1440", b: "#2d2166", tint: "rgba(200,170,255,.12)", dark: true }
  ];
  const FREE_CUSTOM_CATS = 2;

  /* ---------- dates ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parseISO = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const daysBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  const validISO = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parseISO(s)) === s;
  const hex = (s) => typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const fmtDate = (d, o = { weekday: "short", day: "numeric", month: "short", year: "numeric" }) => d.toLocaleDateString(undefined, o);
  const todayISO = () => iso(new Date());

  /* ---------- state ---------- */
  const defaults = () => ({
    v: 1, entries: [], categories: DEFAULT_CATS.map((c) => Object.assign({ custom: false }, c)),
    jar: "mason", marble: "glossy", bg: "lilac", scope: "month", widgetSize: "medium", calView: "month",
    monday: true, shakeOnTap: true, welcomed: false,
    jars: [{ id: "main", name: "My wins", emoji: "🫙" }], activeJar: "main", engraveOn: true, catSeed: 1
  });
  function sanitize(raw) {
    const d = defaults();
    if (!raw || typeof raw !== "object") return d;
    const s = Object.assign({}, d);
    if (Array.isArray(raw.categories) && raw.categories.length) {
      const cats = raw.categories.filter((c) => c && typeof c.id === "string" && typeof c.name === "string").map((c) => ({
        id: c.id.slice(0, 40), name: c.name.slice(0, 24), emoji: typeof c.emoji === "string" && c.emoji ? c.emoji.slice(0, 4) : "⭐",
        color: hex(c.color) ? c.color : "#6a4cf5", custom: !!c.custom
      }));
      if (cats.length) s.categories = cats;
    }
    // one-time upgrade: add the new default gratitude/wins categories that are missing
    if (raw.catSeed !== 2) {
      const have = new Set(s.categories.map((c) => c.id));
      DEFAULT_CATS.forEach((c) => { if (!have.has(c.id)) s.categories.push(Object.assign({ custom: false }, c)); });
    }
    s.catSeed = 2;
    const catIds = new Set(s.categories.map((c) => c.id));
    if (Array.isArray(raw.entries)) {
      s.entries = raw.entries.filter((e) => e && validISO(e.date)).map((e) => ({
        id: typeof e.id === "string" ? e.id : uid(),
        date: e.date,
        cat: catIds.has(e.cat) ? e.cat : s.categories[0].id,
        note: typeof e.note === "string" ? e.note.slice(0, 120) : "",
        created: typeof e.created === "number" ? e.created : Date.now(),
        engrave: typeof e.engrave === "string" ? e.engrave.slice(0, 8) : "",
        jar: typeof e.jar === "string" ? e.jar.slice(0, 24) : "main"
      }));
    }
    if (JARS.some((j) => j.id === raw.jar)) s.jar = raw.jar;
    if (MARBLES.some((m) => m.id === raw.marble)) s.marble = raw.marble;
    if (BGS.some((b) => b.id === raw.bg)) s.bg = raw.bg;
    if (["month", "year", "all"].includes(raw.scope)) s.scope = raw.scope;
    if (["small", "medium", "large"].includes(raw.widgetSize)) s.widgetSize = raw.widgetSize;
    if (["month", "year"].includes(raw.calView)) s.calView = raw.calView;
    if (typeof raw.monday === "boolean") s.monday = raw.monday;
    if (typeof raw.shakeOnTap === "boolean") s.shakeOnTap = raw.shakeOnTap;
    s.welcomed = !!raw.welcomed || s.entries.length > 0;
    if (Array.isArray(raw.jars)) {
      const js = raw.jars.filter((j) => j && typeof j.id === "string" && typeof j.name === "string").slice(0, 12).map((j) => ({ id: j.id.slice(0, 24), name: j.name.slice(0, 24) || "Jar", emoji: typeof j.emoji === "string" && j.emoji ? j.emoji.slice(0, 4) : "🫙" }));
      if (js.length) s.jars = js;
    }
    if (!s.jars.some((j) => j.id === "main")) s.jars.unshift({ id: "main", name: "My wins", emoji: "🫙" });
    s.activeJar = typeof raw.activeJar === "string" && (raw.activeJar === "all" || s.jars.some((j) => j.id === raw.activeJar)) ? raw.activeJar : "main";
    const jarIds = new Set(s.jars.map((j) => j.id));
    s.entries.forEach((e) => { if (!jarIds.has(e.jar)) e.jar = "main"; });
    if (typeof raw.engraveOn === "boolean") s.engraveOn = raw.engraveOn;
    return s;
  }
  let state = defaults();
  let hadSaved = false;
  try { const raw = localStorage.getItem(KEY); if (raw) { state = sanitize(JSON.parse(raw)); hadSaved = true; } } catch (e) { state = defaults(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }

  /* ---------- monetization ---------- */
  let proPreview = false;
  try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) { /* ignore */ }
  const isPro = () => proPreview;
  function setProPreview(on) {
    proPreview = !!on;
    try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) { /* ignore */ }
    applyPlan(); renderAll(); rebuildJar(false);
  }
  function applyPlan() {
    $$("#proPreviewToggle, #proPreviewToggle2").forEach((c) => { c.checked = proPreview; });
    const st = $("#planStatus"); st.textContent = proPreview ? "✦ Pro" : "Free"; st.classList.toggle("pro", proPreview);
    $("#adSlot").hidden = proPreview;
    document.body.classList.toggle("has-ad", !proPreview);
    $("#upgradeBtn").hidden = proPreview;
  }
  const effJar = () => { const j = JARS.find((x) => x.id === state.jar) || JARS[0]; return j.pro && !isPro() ? "mason" : j.id; };
  const effMarble = () => { const m = MARBLES.find((x) => x.id === state.marble) || MARBLES[0]; return m.pro && !isPro() ? "glossy" : m.id; };
  const effBg = () => { const b = BGS.find((x) => x.id === state.bg) || BGS[0]; if (b.friend) return friendPack ? b : BGS[0]; return b.pro && !isPro() ? BGS[0] : b; };
  const jarOf = (e) => e.jar || "main";
  const inActiveJar = (e) => state.activeJar === "all" || jarOf(e) === state.activeJar;
  const activeJarName = () => state.activeJar === "all" ? "All jars" : ((state.jars.find((j) => j.id === state.activeJar) || {}).name || "My wins");

  const catById = (id) => state.categories.find((c) => c.id === id) || state.categories[0];

  /* ---------- jar geometry (normalized to canvas w/h) ---------- */
  // returns outline points for drawing and collision helpers
  function jarShape(kind, W, H) {
    const cx = W / 2;
    const top = H * 0.12, bottom = H * 0.95;
    let halfW, neckHalf, neckBottom, round = 0, taperTop = 1;
    const def = JARS.find((j) => j.id === kind);
    if (def && def.base) kind = def.base;
    if (kind === "apothecary") { halfW = W * 0.40; neckHalf = W * 0.20; neckBottom = H * 0.24; round = W * 0.30; }
    else if (kind === "cylinder") { halfW = W * 0.33; neckHalf = W * 0.33; neckBottom = top; round = W * 0.05; }
    else if (kind === "terrarium") { halfW = W * 0.42; neckHalf = W * 0.16; neckBottom = H * 0.30; round = W * 0.12; taperTop = 0.55; }
    else if (kind === "bottle") { halfW = W * 0.30; neckHalf = W * 0.10; neckBottom = H * 0.32; round = W * 0.08; }
    else { halfW = W * 0.36; neckHalf = W * 0.27; neckBottom = H * 0.22; round = W * 0.08; }
    if (def && def.base) {
      halfW = W * def.hw; neckHalf = W * def.nh; neckBottom = def.base === "cylinder" ? top : H * def.nb; round = W * def.round;
      if (def.taper) taperTop = def.taper;
    }
    const left = cx - halfW, right = cx + halfW;
    // interior bounds at height y for a marble of radius r
    function bounds(y, r) {
      let l = left, rr = right;
      if (kind === "bottle" || kind === "terrarium") {
        // tapered shoulders from neckBottom down to shoulder end
        const shoulderEnd = kind === "bottle" ? H * 0.42 : H * 0.46;
        if (y < neckBottom) { l = cx - neckHalf; rr = cx + neckHalf; }
        else if (y < shoulderEnd) {
          const t = (y - neckBottom) / (shoulderEnd - neckBottom);
          const hw = neckHalf + (halfW - neckHalf) * t;
          l = cx - hw; rr = cx + hw;
        }
      } else if (y < neckBottom) { l = cx - neckHalf; rr = cx + neckHalf; }
      // rounded bottom corners
      const cornerY = bottom - round;
      if (y > cornerY) {
        const dy = y - cornerY;
        const dx = round - Math.sqrt(Math.max(0, round * round - dy * dy));
        l = Math.max(l, left + dx); rr = Math.min(rr, right - dx);
      }
      return { l: l + r, r: rr - r, top: top + r, bottom: bottom - r };
    }
    function outline() {
      const p = [];
      const shoulderEnd = kind === "bottle" ? H * 0.42 : kind === "terrarium" ? H * 0.46 : neckBottom;
      p.push([cx - neckHalf, top]);
      if (kind === "bottle" || kind === "terrarium") {
        p.push([cx - neckHalf, neckBottom]); p.push([left, shoulderEnd]);
      } else if (neckHalf !== halfW) {
        p.push([cx - neckHalf, neckBottom - H * 0.03]); p.push([left, neckBottom + H * 0.02]);
      } else p.push([left, top]);
      p.push([left, bottom - round]);
      p.push([left + round * 0.3, bottom - round * 0.05]);
      p.push([left + round, bottom]);
      p.push([right - round, bottom]);
      p.push([right - round * 0.3, bottom - round * 0.05]);
      p.push([right, bottom - round]);
      if (kind === "bottle" || kind === "terrarium") {
        p.push([right, shoulderEnd]); p.push([cx + neckHalf, neckBottom]);
      } else if (neckHalf !== halfW) {
        p.push([right, neckBottom + H * 0.02]); p.push([cx + neckHalf, neckBottom - H * 0.03]);
      } else p.push([right, top]);
      p.push([cx + neckHalf, top]);
      return p;
    }
    return { cx, top, bottom, left, right, halfW, neckHalf, neckBottom, bounds, outline, kind, round };
  }
  function tracePath(ctx, pts, close = false) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close) ctx.closePath();
  }
  function traceSmooth(ctx, pts) {
    // straight segments with rounded joins via quadratic curves
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i], [nx, ny] = pts[i + 1];
      ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
  }

  /* ---------- physics ---------- */
  function createSim(W, H) {
    return { W, H, shape: jarShape(effJar(), W, H), balls: [], shake: 0, time: 0 };
  }
  function radiusFor(sim, n) {
    const base = Math.min(sim.W, sim.H);
    const area = sim.shape.halfW * 2 * (sim.shape.bottom - sim.shape.neckBottom);
    const r = Math.sqrt((area * 0.55) / Math.max(n, 12) / Math.PI);
    return Math.max(base * 0.022, Math.min(base * 0.052, r));
  }
  function addBall(sim, entry, drop) {
    const r = radiusFor(sim, sim.balls.length + 1);
    const b = sim.shape.bounds(sim.shape.top + r, r);
    const x = b.l + Math.random() * Math.max(1, b.r - b.l);
    sim.balls.push({ id: entry.id, entry, x, y: drop ? sim.shape.top - r * 2 - Math.random() * r * 3 : sim.shape.bottom - r - Math.random() * (sim.shape.bottom - sim.shape.neckBottom) * 0.8, vx: (Math.random() - 0.5) * 40, vy: drop ? 60 : 0, r, rot: Math.random() * Math.PI, settled: 0 });
  }
  function stepSim(sim, dt) {
    const balls = sim.balls;
    const g = sim.H * 2.6;
    sim.time += dt;
    if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - dt);
    for (const b of balls) {
      b.vy += g * dt;
      if (sim.shake > 0) { b.vx += (Math.random() - 0.5) * sim.W * 12 * dt; b.vy -= Math.random() * sim.H * 6 * dt; }
      b.vx *= 0.995; b.vy *= 0.999;
      b.x += b.vx * dt; b.y += b.vy * dt;
    }
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 0; i < balls.length; i++) {
        const a = balls[i];
        for (let j = i + 1; j < balls.length; j++) {
          const c = balls[j];
          let dx = c.x - a.x, dy = c.y - a.y;
          let d = Math.hypot(dx, dy);
          const min = a.r + c.r;
          if (d < min) {
            if (d < 0.0001) { dx = 0.01; dy = -0.01; d = 0.014; }
            const nx = dx / d, ny = dy / d;
            const overlap = (min - d) / 2;
            a.x -= nx * overlap; a.y -= ny * overlap; c.x += nx * overlap; c.y += ny * overlap;
            const rvx = c.vx - a.vx, rvy = c.vy - a.vy;
            const vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const e = 0.25;
              const imp = -(1 + e) * vn / 2;
              a.vx -= imp * nx; a.vy -= imp * ny; c.vx += imp * nx; c.vy += imp * ny;
              // friction
              const tx = -ny, ty = nx;
              const vt = rvx * tx + rvy * ty;
              a.vx += vt * 0.05 * tx; a.vy += vt * 0.05 * ty; c.vx -= vt * 0.05 * tx; c.vy -= vt * 0.05 * ty;
            }
          }
        }
      }
      for (const b of balls) {
        const bd = sim.shape.bounds(b.y, b.r);
        if (b.x < bd.l) { b.x = bd.l; if (b.vx < 0) b.vx = -b.vx * 0.3; }
        if (b.x > bd.r) { b.x = bd.r; if (b.vx > 0) b.vx = -b.vx * 0.3; }
        if (b.y > bd.bottom) { b.y = bd.bottom; if (b.vy > 0) b.vy = -b.vy * 0.28; b.vx *= 0.9; }
        if (b.y < -b.r * 6) { b.y = -b.r * 6; }
      }
    }
    // clamp speed
    for (const b of balls) { const sp = Math.hypot(b.vx, b.vy); if (sp > sim.H * 4) { b.vx *= sim.H * 4 / sp; b.vy *= sim.H * 4 / sp; } }
  }
  function settleSim(sim, steps = 420) { for (let i = 0; i < steps; i++) stepSim(sim, 1 / 60); }

  /* ---------- drawing ---------- */
  function shade(hexColor, amt) {
    const n = parseInt(hexColor.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
    else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
    return "rgb(" + Math.round(r) + "," + Math.round(g) + "," + Math.round(b) + ")";
  }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function drawMarble(ctx, b, style, color) {
    const { x, y, r } = b;
    ctx.save();
    if (style === "neon") { ctx.shadowColor = color; ctx.shadowBlur = r * 1.2; }
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    let g;
    if (style === "matte") {
      g = ctx.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r * 1.05);
      g.addColorStop(0, shade(color, .35)); g.addColorStop(1, shade(color, .05));
    } else if (style === "gold") {
      g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r * 1.1);
      g.addColorStop(0, "#fff6cc"); g.addColorStop(.3, "#f5cf5a"); g.addColorStop(.65, "#c8911c"); g.addColorStop(1, "#7a530a");
    } else if (style === "pearl") {
      g = ctx.createRadialGradient(x - r * .3, y - r * .35, r * .05, x, y, r * 1.1);
      g.addColorStop(0, "#ffffff"); g.addColorStop(.45, shade(color, .55)); g.addColorStop(.8, shade(color, .2)); g.addColorStop(1, "#d9d2ee");
    } else if (style === "neon") {
      g = ctx.createRadialGradient(x, y, r * .1, x, y, r);
      g.addColorStop(0, shade(color, .6)); g.addColorStop(.7, color); g.addColorStop(1, shade(color, -.2));
    } else {
      g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r * 1.08);
      g.addColorStop(0, shade(color, .7)); g.addColorStop(.32, color); g.addColorStop(.85, shade(color, -.25)); g.addColorStop(1, shade(color, -.45));
    }
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.save(); ctx.clip();
    if (style === "speckled") {
      let h = hashStr(b.id || "x");
      for (let i = 0; i < 9; i++) {
        h = (Math.imul(h, 1103515245) + 12345) >>> 0; const a = (h % 628) / 100;
        h = (Math.imul(h, 1103515245) + 12345) >>> 0; const d = ((h % 100) / 100) * r * .8;
        ctx.fillStyle = i % 2 ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.22)";
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.08 + (h % 7) / 60), 0, Math.PI * 2); ctx.fill();
      }
    }
    if (style === "striped") {
      ctx.rotate(0); ctx.translate(x, y); ctx.rotate(b.rot || 0);
      ctx.fillStyle = "rgba(255,255,255,.7)";
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.ellipse(k * r * .55, 0, r * .13, r * 1.2, 0.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (style === "crystal") {
      ctx.fillStyle = "rgba(255,255,255,.28)";
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * .2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.12)";
      ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x, y + r * .2); ctx.lineTo(x, y + r); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = Math.max(1, r * .06);
      ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
    }
    if (style === "gold") {
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = r * .12;
      ctx.beginPath(); ctx.arc(x, y, r * .72, Math.PI * 0.9, Math.PI * 1.35); ctx.stroke();
    }
    drawMarblePattern(ctx, b, style, color);
    ctx.restore();
    drawEngraving(ctx, b);
    // highlight
    if (style !== "matte") {
      ctx.fillStyle = "rgba(255,255,255," + (style === "neon" ? .9 : .75) + ")";
      ctx.beginPath(); ctx.ellipse(x - r * .35, y - r * .42, r * .26, r * .15, -0.6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.beginPath(); ctx.ellipse(x - r * .3, y - r * .38, r * .22, r * .12, -0.6, 0, Math.PI * 2); ctx.fill();
    }
    // rim
    ctx.strokeStyle = "rgba(0,0,0,.10)"; ctx.lineWidth = Math.max(1, r * .05);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawMarblePattern(ctx, b, style, color) {
    const { x, y, r } = b;
    let h = hashStr(b.id || "x");
    const rnd = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h % 10000) / 10000; };
    if (style === "polka") {
      ctx.fillStyle = "rgba(255,255,255,.6)";
      for (let i = 0; i < 7; i++) { const a = rnd() * Math.PI * 2, d = rnd() * r * .75; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * .13, 0, Math.PI * 2); ctx.fill(); }
    } else if (style === "swirl") {
      ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = r * .12; ctx.beginPath();
      for (let t = 0; t < 14; t += 0.25) { const rr = r * t / 14, a = t + (b.rot || 0); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.stroke();
    } else if (style === "star") {
      ctx.save(); ctx.translate(x, y + r * .08); ctx.rotate(b.rot || 0); ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .2 : r * .46; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    } else if (style === "heart") {
      ctx.save(); ctx.translate(x, y + r * .1); ctx.scale(r / 20, r / 20); ctx.fillStyle = "rgba(255,255,255,.7)";
      ctx.beginPath(); ctx.moveTo(0, 7); ctx.bezierCurveTo(-10, -1, -6, -9, 0, -4); ctx.bezierCurveTo(6, -9, 10, -1, 0, 7); ctx.fill(); ctx.restore();
    } else if (style === "galaxy") {
      ctx.fillStyle = "rgba(20,10,50,.35)"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 14; i++) { const a = rnd() * Math.PI * 2, d = rnd() * r * .9; ctx.fillStyle = i % 3 ? "rgba(255,255,255,.85)" : "rgba(255,220,255,.8)"; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.03 + rnd() * 0.05), 0, Math.PI * 2); ctx.fill(); }
    } else if (style === "frosted") {
      ctx.fillStyle = "rgba(255,255,255,.38)"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    } else if (style === "checker") {
      const c = r * .38;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if ((i + j) % 2 === 0) continue; ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.fillRect(x + i * c, y + j * c, c, c); }
    } else if (style === "rings") {
      ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = r * .08;
      [0.35, 0.65, 0.9].forEach((k) => { ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.stroke(); });
    } else if (style === "confetti") {
      for (let i = 0; i < 10; i++) { const a = rnd() * Math.PI * 2, d = rnd() * r * .8; ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); ctx.rotate(rnd() * 3); ctx.fillStyle = ["rgba(255,255,255,.75)", "rgba(255,230,120,.8)", "rgba(120,220,255,.75)"][i % 3]; ctx.fillRect(-r * .12, -r * .05, r * .24, r * .1); ctx.restore(); }
    } else if (style === "sunset") {
      const g = ctx.createLinearGradient(x, y - r, x, y + r);
      g.addColorStop(0, "rgba(255,220,120,.55)"); g.addColorStop(.5, "rgba(255,120,120,.25)"); g.addColorStop(1, "rgba(90,40,140,.45)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    } else if (style === "duotone") {
      ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.moveTo(x - r, y + r); ctx.lineTo(x + r, y - r); ctx.lineTo(x + r, y + r); ctx.closePath(); ctx.fill();
    } else if (style === "gem") {
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = Math.max(1, r * .05);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + (b.rot || 0); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(b.rot || 0) * r, y + Math.sin(b.rot || 0) * r); ctx.lineTo(x + Math.cos((b.rot || 0) + Math.PI / 3) * r, y + Math.sin((b.rot || 0) + Math.PI / 3) * r); ctx.closePath(); ctx.fill();
    } else if (style === "bubble") {
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = Math.max(1, r * .07);
      ctx.beginPath(); ctx.arc(x, y, r * .86, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(x + r * .3, y + r * .3, r * .12, 0, Math.PI * 2); ctx.fill();
    } else if (style === "wood") {
      ctx.fillStyle = "rgba(120,75,35,.35)"; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = "rgba(80,45,15,.35)"; ctx.lineWidth = Math.max(1, r * .05);
      for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(x, y + k * r * .3, r * 1.1, r * .18, 0, 0, Math.PI * 2); ctx.stroke(); }
    } else if (style === "opal") {
      const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      g.addColorStop(0, "rgba(255,160,220,.45)"); g.addColorStop(.35, "rgba(140,255,220,.4)"); g.addColorStop(.7, "rgba(150,190,255,.45)"); g.addColorStop(1, "rgba(255,240,170,.45)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    } else if (style === "moon") {
      ctx.fillStyle = "rgba(230,235,255,.35)"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.5)";
      [[-.3, .2, .18], [.25, -.1, .12], [.1, .4, .09]].forEach(([dx, dy, rr]) => { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2); ctx.fill(); });
    }
  }
  function drawEngraving(ctx, b) {
    if (!state.engraveOn) return;
    const txt = b.entry && typeof b.entry.engrave === "string" ? b.entry.engrave.trim() : "";
    if (!txt || b.r < 9) return;
    const { x, y, r } = b;
    ctx.save();
    let fs = r * 0.62;
    ctx.font = "800 " + fs + "px " + FONT;
    while (ctx.measureText(txt).width > r * 1.6 && fs > 5) { fs -= 0.5; ctx.font = "800 " + fs + "px " + FONT; }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = Math.max(1.5, fs * .22); ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineJoin = "round";
    ctx.strokeText(txt, x, y + r * .08);
    ctx.fillStyle = "rgba(30,20,50,.85)";
    ctx.fillText(txt, x, y + r * .08);
    ctx.restore();
  }

  function drawJarGlass(ctx, sim, bg, front) {
    const s = sim.shape, W = sim.W;
    const pts = s.outline();
    const lw = Math.max(2, W * 0.012);
    if (!front) {
      // back glass fill
      traceSmooth(ctx, pts); ctx.closePath();
      ctx.fillStyle = bg.tint; ctx.fill();
      // inner shadow
      ctx.save(); ctx.clip();
      const ig = ctx.createLinearGradient(s.left, 0, s.right, 0);
      ig.addColorStop(0, "rgba(255,255,255,.35)"); ig.addColorStop(.15, "rgba(255,255,255,0)"); ig.addColorStop(.85, "rgba(255,255,255,0)"); ig.addColorStop(1, "rgba(80,60,140,.10)");
      ctx.fillStyle = ig; ctx.fillRect(0, 0, W, sim.H);
      ctx.restore();
    } else {
      // outline
      traceSmooth(ctx, pts); ctx.closePath();
      ctx.strokeStyle = bg.dark ? "rgba(220,215,255,.75)" : "rgba(90,80,140,.55)";
      ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke();
      // highlight streak
      ctx.save(); traceSmooth(ctx, pts); ctx.closePath(); ctx.clip();
      ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = lw * 1.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(s.left + W * .05, s.bottom - W * .12); ctx.quadraticCurveTo(s.left + W * .035, (s.neckBottom + s.bottom) / 2, s.left + W * .06, s.neckBottom + W * .08); ctx.stroke();
      ctx.restore();
      // lid / rim
      const rimH = sim.H * 0.035;
      const rimW = s.neckHalf * 2 + W * 0.06;
      ctx.fillStyle = bg.dark ? "#cfc8ee" : "#d9d3ee";
      if (s.kind === "bottle") {
        roundRect(ctx, s.cx - s.neckHalf - W * .02, s.top - sim.H * .08, s.neckHalf * 2 + W * .04, sim.H * .085, W * .015);
        const cg = ctx.createLinearGradient(0, s.top - sim.H * .08, 0, s.top);
        cg.addColorStop(0, "#b9a36a"); cg.addColorStop(1, "#8c7640");
        ctx.fillStyle = cg; ctx.fill();
      } else if (s.kind === "terrarium") {
        ctx.strokeStyle = bg.dark ? "rgba(220,215,255,.75)" : "rgba(90,80,140,.55)"; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(s.cx - s.neckHalf - W * .01, s.top); ctx.lineTo(s.cx + s.neckHalf + W * .01, s.top); ctx.stroke();
      } else {
        roundRect(ctx, s.cx - rimW / 2, s.top - rimH * 1.6, rimW, rimH * 1.7, rimH * .5);
        const lg = ctx.createLinearGradient(0, s.top - rimH * 1.6, 0, s.top);
        lg.addColorStop(0, s.kind === "apothecary" ? "#c9a36b" : "#e4def6"); lg.addColorStop(1, s.kind === "apothecary" ? "#9a7744" : "#bdb4dd");
        ctx.fillStyle = lg; ctx.fill();
        ctx.strokeStyle = "rgba(60,50,100,.25)"; ctx.lineWidth = 1; ctx.stroke();
      }
      if (s.kind === "terrarium") {
        // little star on top
        drawStar(ctx, s.cx, s.top - sim.H * .05, sim.H * .035, "#f5c542");
      }
    }
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function drawStar(ctx, cx, cy, R, color) {
    ctx.save(); ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * .45 : R; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function renderSim(ctx, sim, opts = {}) {
    const bg = opts.bg || effBg();
    drawJarGlass(ctx, sim, bg, false);
    const style = opts.marble || effMarble();
    // draw lower balls first for depth
    const sorted = sim.balls.slice().sort((a, b) => a.y - b.y);
    for (const b of sorted) drawMarble(ctx, b, style, catById(b.entry.cat).color);
    drawJarGlass(ctx, sim, bg, true);
  }

  /* ---------- jar entries selection ---------- */
  function scopeEntries() {
    const t = new Date();
    const y = t.getFullYear(), m = t.getMonth();
    let list = state.entries.filter(inActiveJar);
    if (state.scope === "month") list = list.filter((e) => { const d = parseISO(e.date); return d.getFullYear() === y && d.getMonth() === m; });
    else if (state.scope === "year") list = list.filter((e) => parseISO(e.date).getFullYear() === y);
    list.sort((a, b) => a.date.localeCompare(b.date) || a.created - b.created);
    return list.slice(-160);
  }

  /* ---------- main jar canvas ---------- */
  const jarCanvas = $("#jar");
  let sim = null;
  let raf = 0, lastT = 0, running = false;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function sizeCanvas(c, cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    c.width = Math.round(cssW * dpr); c.height = Math.round(cssH * dpr);
    c.style.width = cssW + "px"; c.style.height = cssH + "px";
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }
  function jarCssSize() {
    const stage = $("#jarStage");
    const w = Math.min(440, Math.max(240, stage.clientWidth - 24));
    return { w, h: Math.round(w * 1.12) };
  }
  function rebuildJar(animateNew, newId) {
    const { w, h } = jarCssSize();
    sizeCanvas(jarCanvas, w, h);
    sim = createSim(w, h);
    const list = scopeEntries();
    const r = radiusFor(sim, list.length);
    list.forEach((e) => {
      addBall(sim, e, animateNew && e.id === newId);
      sim.balls[sim.balls.length - 1].r = r;
    });
    // uniform radius
    sim.balls.forEach((b) => { b.r = r; });
    if (!animateNew || reduceMotion) settleSim(sim);
    else settleSim(sim, 200);
    if (animateNew && !reduceMotion) {
      const nb = sim.balls.find((b) => b.id === newId);
      if (nb) { nb.y = sim.shape.top - nb.r * 2; nb.vy = 40; nb.x = sim.shape.cx + (Math.random() - .5) * sim.shape.neckHalf; }
    }
    startLoop();
    drawJar();
    updateJarLabels();
  }
  function drawJar() {
    if (!sim) return;
    const ctx = jarCanvas.getContext("2d");
    ctx.clearRect(0, 0, sim.W, sim.H);
    renderSim(ctx, sim);
  }
  function startLoop() {
    if (running) return;
    running = true; lastT = performance.now();
    raf = requestAnimationFrame(loop);
  }
  let idleFrames = 0;
  function loop(t) {
    const dt = Math.min(0.033, (t - lastT) / 1000 || 0.016);
    lastT = t;
    if (sim) {
      const sub = 2;
      for (let i = 0; i < sub; i++) stepSim(sim, dt / sub);
      drawJar();
      const moving = sim.shake > 0 || sim.balls.some((b) => Math.hypot(b.vx, b.vy) > sim.H * 0.01);
      idleFrames = moving ? 0 : idleFrames + 1;
    }
    if (idleFrames > 30 || document.hidden) { running = false; return; }
    raf = requestAnimationFrame(loop);
  }
  function kick() { idleFrames = 0; startLoop(); }

  jarCanvas.addEventListener("pointerdown", (ev) => {
    if (!sim) return;
    const rect = jarCanvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (sim.W / rect.width);
    const y = (ev.clientY - rect.top) * (sim.H / rect.height);
    let hit = null, best = Infinity;
    for (const b of sim.balls) { const d = Math.hypot(b.x - x, b.y - y); if (d < b.r * 1.25 && d < best) { best = d; hit = b; } }
    if (hit) openEntry(hit.entry.id);
    else if (state.shakeOnTap && sim.balls.length) { sim.shake = 0.6; kick(); }
  });
  $("#shakeBtn").addEventListener("click", () => { if (sim) { sim.shake = 0.9; kick(); } });

  function updateJarLabels() {
    const list = scopeEntries();
    $("#jarCount").textContent = list.length + (list.length === 1 ? " win" : " wins");
    const t = new Date();
    const base = state.scope === "month" ? t.toLocaleDateString(undefined, { month: "long" }) + "'s jar" : state.scope === "year" ? t.getFullYear() + " jar" : "All-time jar";
    $("#jarScopeLabel").textContent = state.jars.length > 1 || state.activeJar !== "main" ? activeJarName() + " · " + base : base;
    const showEmpty = state.entries.filter(inActiveJar).length === 0 && !state.welcomed;
    $("#jarEmpty").hidden = !showEmpty;
  }

  /* ---------- demo data ---------- */
  function demoEntries() {
    const t = new Date();
    const notes = [
      ["meal", "Homemade pasta that turned out great"],
      ["learned", "Finally understood how sourdough works"],
      ["laugh", "Laughed until we cried at game night"],
      ["creative", "Finished a sketch I've been putting off"],
      ["outing", "Sunset walk by the lake"],
      ["big", "Shipped the project ahead of schedule"],
      ["kind", "Helped a neighbor carry groceries"],
      ["progress", "Cleared the whole to-do list"],
      ["nature", "Found a quiet trail with great views"]
    ];
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(t, -i);
      const count = i === 2 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const [cat, note] = notes[(6 - i + k * 3) % notes.length];
        out.push({ id: uid(), date: iso(d), cat: state.categories.some((c) => c.id === cat) ? cat : state.categories[0].id, note, created: Date.now() - i * 1000 + k });
      }
    }
    return out;
  }
  function loadDemo() {
    state.entries = state.entries.concat(demoEntries().map((e) => Object.assign(e, { jar: state.activeJar === "all" ? "main" : state.activeJar })));
    state.welcomed = true;
    save(); renderAll(); rebuildJar(false);
    toast("7-day demo loaded");
  }

  /* ---------- check-in ---------- */
  let selectedCat = null;
  function renderCatPicker(box, current, onPick) {
    box.innerHTML = "";
    state.categories.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "cat"; b.dataset.cat = c.id;
      b.style.setProperty("--c", c.color);
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(c.id === current));
      const dot = document.createElement("span"); dot.className = "dot";
      b.append(dot, document.createTextNode(c.emoji + " " + c.name));
      b.addEventListener("click", () => onPick(c.id));
      box.appendChild(b);
    });
  }
  function renderCats() {
    if (!selectedCat || !state.categories.some((c) => c.id === selectedCat)) selectedCat = state.categories[0].id;
    renderCatPicker($("#catPicker"), selectedCat, (id) => { selectedCat = id; renderCats(); });
  }
  $("#checkinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const date = $("#dateInput").value || todayISO();
    if (!validISO(date)) { toast("Please pick a valid date."); return; }
    const entry = { id: uid(), date, cat: selectedCat, note: $("#noteInput").value.trim().slice(0, 120), created: Date.now(), jar: state.activeJar === "all" ? "main" : state.activeJar, engrave: $("#engraveInput") ? $("#engraveInput").value.trim().slice(0, 8) : "" };
    if ($("#engraveInput")) $("#engraveInput").value = "";
    state.entries.push(entry);
    state.welcomed = true;
    save();
    $("#noteInput").value = "";
    renderAll();
    const inScope = scopeEntries().some((x) => x.id === entry.id);
    rebuildJar(inScope, entry.id);
    toast(catById(entry.cat).emoji + " Added to your jar");
  });

  /* ---------- calendar ---------- */
  let calCursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let selectedDay = null;
  function entriesOn(dayIso) { return state.entries.filter((e) => e.date === dayIso && inActiveJar(e)).sort((a, b) => a.created - b.created); }
  function dayColor(list) {
    if (!list.length) return null;
    const counts = {};
    list.forEach((e) => { counts[e.cat] = (counts[e.cat] || 0) + 1; });
    const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    return catById(top).color;
  }
  function renderCalendar() {
    $$("#calSeg button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.cal === state.calView)));
    $("#monthCal").hidden = state.calView !== "month";
    $("#yearCal").hidden = state.calView !== "year";
    const today = todayISO();
    const dows = state.monday ? ["M", "T", "W", "T", "F", "S", "S"] : ["S", "M", "T", "W", "T", "F", "S"];
    if (state.calView === "month") {
      const y = calCursor.getFullYear(), m = calCursor.getMonth();
      $("#calLabel").textContent = calCursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });
      const box = $("#monthCal"); box.innerHTML = "";
      dows.forEach((d) => { const s = document.createElement("div"); s.className = "dow"; s.textContent = d; box.appendChild(s); });
      const first = new Date(y, m, 1).getDay();
      const off = state.monday ? (first + 6) % 7 : first;
      for (let i = 0; i < off; i++) { const s = document.createElement("div"); s.className = "day blank"; box.appendChild(s); }
      const dim = new Date(y, m + 1, 0).getDate();
      for (let d = 1; d <= dim; d++) {
        const di = iso(new Date(y, m, d));
        const list = entriesOn(di);
        const b = document.createElement("button");
        b.type = "button"; b.className = "day" + (di === today ? " today" : "") + (list.length ? " has" : "") + (di > today ? " future" : "") + (di === selectedDay ? " sel" : "");
        b.dataset.date = di;
        b.textContent = String(d);
        if (list.length) { b.style.background = dayColor(list); if (list.length > 1) { const n = document.createElement("span"); n.className = "n"; n.textContent = String(list.length); b.appendChild(n); } }
        b.setAttribute("aria-label", fmtDate(new Date(y, m, d)) + ", " + list.length + (list.length === 1 ? " win" : " wins"));
        b.addEventListener("click", () => { selectedDay = di; renderCalendar(); renderDayDetail(); });
        box.appendChild(b);
      }
    } else {
      const y = calCursor.getFullYear();
      $("#calLabel").textContent = String(y);
      const box = $("#yearCal"); box.innerHTML = "";
      for (let m = 0; m < 12; m++) {
        const wrap = document.createElement("div"); wrap.className = "ym";
        const h = document.createElement("h4"); h.textContent = new Date(y, m, 1).toLocaleDateString(undefined, { month: "short" });
        const g = document.createElement("div"); g.className = "g";
        const first = new Date(y, m, 1).getDay();
        const off = state.monday ? (first + 6) % 7 : first;
        for (let i = 0; i < off; i++) { const s = document.createElement("span"); s.className = "c blank"; g.appendChild(s); }
        const dim = new Date(y, m + 1, 0).getDate();
        for (let d = 1; d <= dim; d++) {
          const di = iso(new Date(y, m, d));
          const list = entriesOn(di);
          const c = document.createElement("button");
          c.type = "button"; c.className = "c" + (di === today ? " today" : "");
          c.dataset.date = di;
          if (list.length) { const col = dayColor(list); c.style.background = col; c.style.opacity = String(Math.min(1, 0.6 + list.length * 0.15)); }
          c.title = fmtDate(new Date(y, m, d)) + ": " + list.length;
          c.setAttribute("aria-label", c.title);
          c.addEventListener("click", () => { selectedDay = di; renderCalendar(); renderDayDetail(); });
          g.appendChild(c);
        }
        wrap.append(h, g); box.appendChild(wrap);
      }
    }
  }
  function renderDayDetail() {
    const box = $("#dayDetail");
    if (!selectedDay) { box.hidden = true; return; }
    box.hidden = false; box.innerHTML = "";
    const h = document.createElement("h4"); h.textContent = fmtDate(parseISO(selectedDay), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    box.appendChild(h);
    const list = entriesOn(selectedDay);
    if (!list.length) { const p = document.createElement("p"); p.className = "hint"; p.textContent = "No wins logged for this day."; box.appendChild(p); }
    list.forEach((e) => {
      const c = catById(e.cat);
      const b = document.createElement("button"); b.type = "button"; b.className = "mini-entry";
      const dot = document.createElement("span"); dot.className = "dot"; dot.style.setProperty("--c", c.color);
      const txt = document.createElement("span"); txt.textContent = c.emoji + " " + (e.note || c.name);
      const sm = document.createElement("small"); sm.textContent = "Edit";
      b.append(dot, txt, sm);
      b.addEventListener("click", () => openEntry(e.id));
      box.appendChild(b);
    });
    if (selectedDay <= todayISO()) {
      const add = document.createElement("button"); add.type = "button"; add.className = "btn ghost small"; add.textContent = "+ Add a win for this day";
      add.addEventListener("click", () => { $("#dateInput").value = selectedDay; $("#noteInput").focus(); $("#checkinForm").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" }); });
      box.appendChild(add);
    }
  }
  $("#calPrev").addEventListener("click", () => { calCursor = state.calView === "month" ? new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1) : new Date(calCursor.getFullYear() - 1, calCursor.getMonth(), 1); renderCalendar(); });
  $("#calNext").addEventListener("click", () => { calCursor = state.calView === "month" ? new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1) : new Date(calCursor.getFullYear() + 1, calCursor.getMonth(), 1); renderCalendar(); });
  $("#calSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.calView = b.dataset.cal; save(); renderCalendar(); });

  /* ---------- stats ---------- */
  function streaks() {
    const days = Array.from(new Set(state.entries.filter(inActiveJar).map((e) => e.date))).sort();
    let longest = 0, run = 0, prev = null;
    days.forEach((d) => {
      if (prev && daysBetween(parseISO(prev), parseISO(d)) === 1) run++; else run = 1;
      longest = Math.max(longest, run); prev = d;
    });
    const set = new Set(days);
    let cur = 0;
    let d = new Date();
    if (!set.has(iso(d))) d = addDays(d, -1);
    while (set.has(iso(d))) { cur++; d = addDays(d, -1); }
    return { current: cur, longest };
  }
  function renderStats() {
    $("#stTotal").textContent = String(state.entries.filter(inActiveJar).length);
    const s = streaks();
    $("#stCurrent").textContent = String(s.current);
    $("#stLongest").textContent = String(s.longest);
    const counts = {};
    state.entries.filter(inActiveJar).forEach((e) => { counts[e.cat] = (counts[e.cat] || 0) + 1; });
    const topId = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    $("#stTop").textContent = topId ? catById(topId).emoji + " " + catById(topId).name : "—";
    // weekly chart: last 8 weeks
    const wc = $("#weekChart"); wc.innerHTML = "";
    const today = new Date();
    const dow = today.getDay();
    const idx = state.monday ? (dow + 6) % 7 : dow;
    const thisWeekStart = addDays(today, -idx);
    const vals = [];
    for (let w = 7; w >= 0; w--) {
      const start = addDays(thisWeekStart, -7 * w), end = addDays(start, 6);
      const n = state.entries.filter((e) => inActiveJar(e) && e.date >= iso(start) && e.date <= iso(end)).length;
      vals.push({ n, start });
    }
    const max = Math.max(1, ...vals.map((v) => v.n));
    vals.forEach((v) => {
      const col = document.createElement("div"); col.className = "wb";
      const bar = document.createElement("i"); bar.style.height = Math.max(3, (v.n / max) * 100) + "%";
      const b = document.createElement("b"); b.textContent = String(v.n); bar.appendChild(b);
      const lab = document.createElement("small"); lab.textContent = v.start.toLocaleDateString(undefined, { day: "numeric", month: "numeric" });
      col.append(bar, lab); wc.appendChild(col);
    });
    // distribution
    const dist = $("#dist"); dist.innerHTML = "";
    const total = state.entries.length;
    const rows = state.categories.map((c) => ({ c, n: counts[c.id] || 0 })).filter((r) => r.n > 0).sort((a, b) => b.n - a.n);
    if (!rows.length) { const p = document.createElement("p"); p.className = "hint"; p.textContent = "Add wins to see your category breakdown."; dist.appendChild(p); }
    rows.forEach(({ c, n }) => {
      const row = document.createElement("div"); row.className = "d-row"; row.style.setProperty("--c", c.color);
      const name = document.createElement("span"); name.textContent = c.emoji + " " + c.name;
      const track = document.createElement("div"); track.className = "track";
      const fill = document.createElement("i"); fill.style.width = (n / total) * 100 + "%"; track.appendChild(fill);
      const b = document.createElement("b"); b.textContent = String(n);
      row.append(name, track, b); dist.appendChild(row);
    });
    // milestones
    const distinctCats = Object.keys(counts).length;
    const M = [
      { ico: "🫙", name: "First win", ok: total >= 1, hint: "Log 1 win" },
      { ico: "🔟", name: "10 wins", ok: total >= 10, hint: "Log 10 wins" },
      { ico: "💯", name: "50 wins", ok: total >= 50, hint: "Log 50 wins" },
      { ico: "🔥", name: "7-day streak", ok: s.longest >= 7, hint: "7 days in a row" },
      { ico: "🗓️", name: "30-day streak", ok: s.longest >= 30, hint: "30 days in a row" },
      { ico: "🌈", name: "Collector", ok: distinctCats >= 6, hint: "6 categories" }
    ];
    const bb = $("#badges"); bb.innerHTML = "";
    M.forEach((m) => {
      const d = document.createElement("div"); d.className = "badge" + (m.ok ? "" : " locked");
      d.innerHTML = '<span class="b-ico"></span><span></span><small></small>';
      d.children[0].textContent = m.ico; d.children[1].textContent = m.name; d.children[2].textContent = m.ok ? "Unlocked" : m.hint;
      bb.appendChild(d);
    });
  }

  /* ---------- journal ---------- */
  function renderJournal() {
    const q = $("#searchInput").value.trim().toLowerCase();
    const fc = $("#filterCat").value;
    const sel = $("#filterCat");
    const prev = fc;
    sel.innerHTML = "";
    const all = document.createElement("option"); all.value = ""; all.textContent = "All categories"; sel.appendChild(all);
    state.categories.forEach((c) => { const o = document.createElement("option"); o.value = c.id; o.textContent = c.emoji + " " + c.name; sel.appendChild(o); });
    sel.value = state.categories.some((c) => c.id === prev) ? prev : "";
    const list = state.entries.filter((e) => inActiveJar(e) && (!sel.value || e.cat === sel.value) && (!q || (e.note + " " + catById(e.cat).name).toLowerCase().includes(q)))
      .sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
    const ul = $("#journal"); ul.innerHTML = "";
    $("#journalCount").textContent = String(list.length);
    $("#journalEmpty").hidden = list.length > 0;
    $("#journalEmpty").textContent = state.entries.length ? "No moments match your search." : "No moments yet.";
    list.forEach((e) => {
      const c = catById(e.cat);
      const li = document.createElement("li");
      const b = document.createElement("button"); b.type = "button"; b.dataset.id = e.id;
      const dot = document.createElement("span"); dot.className = "dot"; dot.style.setProperty("--c", c.color);
      const main = document.createElement("span"); main.className = "j-main";
      const strong = document.createElement("strong"); strong.textContent = e.note || c.name;
      const small = document.createElement("small"); small.textContent = c.emoji + " " + c.name;
      main.append(strong, small);
      const dt = document.createElement("span"); dt.className = "j-date"; dt.textContent = fmtDate(parseISO(e.date), { day: "numeric", month: "short", year: "numeric" });
      b.append(dot, main, dt);
      b.addEventListener("click", () => openEntry(e.id));
      li.appendChild(b); ul.appendChild(li);
    });
  }
  $("#searchInput").addEventListener("input", renderJournal);
  $("#filterCat").addEventListener("change", renderJournal);

  /* ---------- entry editor ---------- */
  function openDialog(dlg) { if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", ""); }
  function closeDialog(dlg) { if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); }
  let editingId = null, editCat = null;
  function openEntry(id) {
    const e = state.entries.find((x) => x.id === id);
    if (!e) return;
    editingId = id; editCat = e.cat;
    $("#editNote").value = e.note; $("#editDate").value = e.date; $("#editError").hidden = true;
    if ($("#editEngrave")) $("#editEngrave").value = e.engrave || "";
    if ($("#editJar")) { const sel = $("#editJar"); sel.innerHTML = ""; state.jars.forEach((j) => { const o = document.createElement("option"); o.value = j.id; o.textContent = j.emoji + " " + j.name; sel.appendChild(o); }); sel.value = jarOf(e); }
    const refreshEditCats = () => renderCatPicker($("#editCats"), editCat, (cid) => { editCat = cid; refreshEditCats(); });
    refreshEditCats();
    openDialog($("#entryDialog"));
  }
  $("#entryForm").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const e = state.entries.find((x) => x.id === editingId);
    if (!e) return;
    const date = $("#editDate").value;
    if (!validISO(date)) { $("#editError").textContent = "Please pick a date."; $("#editError").hidden = false; return; }
    e.note = $("#editNote").value.trim().slice(0, 120); e.date = date; e.cat = editCat;
    if ($("#editEngrave")) e.engrave = $("#editEngrave").value.trim().slice(0, 8);
    if ($("#editJar") && state.jars.some((j) => j.id === $("#editJar").value)) e.jar = $("#editJar").value;
    save(); closeDialog($("#entryDialog")); renderAll(); rebuildJar(false); toast("Moment updated");
  });
  $("#editCancel").addEventListener("click", () => closeDialog($("#entryDialog")));
  $("#editDelete").addEventListener("click", () => {
    confirmAction("Delete this moment?", "It will be removed from your jar.", "Delete", () => {
      state.entries = state.entries.filter((x) => x.id !== editingId);
      save(); closeDialog($("#entryDialog")); renderAll(); rebuildJar(false); toast("Moment deleted");
    });
  });

  /* ---------- categories manager ---------- */
  function renderCatList() {
    const ul = $("#catList"); ul.innerHTML = "";
    state.categories.forEach((c) => {
      const li = document.createElement("li");
      const em = document.createElement("span"); em.className = "em"; em.textContent = c.emoji;
      const nm = document.createElement("span"); nm.textContent = c.name;
      const cnt = document.createElement("span"); cnt.className = "cnt";
      const n = state.entries.filter((e) => e.cat === c.id).length; cnt.textContent = n + (n === 1 ? " win" : " wins");
      const col = document.createElement("input"); col.type = "color"; col.value = c.color; col.setAttribute("aria-label", "Color for " + c.name);
      col.addEventListener("input", () => { c.color = col.value; save(); renderAll(); drawJar(); renderWidget(); });
      const del = document.createElement("button"); del.type = "button"; del.className = "del"; del.textContent = "✕"; del.setAttribute("aria-label", "Delete " + c.name);
      del.hidden = state.categories.length <= 1;
      del.addEventListener("click", () => {
        confirmAction("Delete category?", n ? n + " moment(s) will move to “" + state.categories.find((x) => x.id !== c.id).name + "”." : "“" + c.name + "” will be removed.", "Delete", () => {
          const fallback = state.categories.find((x) => x.id !== c.id);
          state.entries.forEach((e) => { if (e.cat === c.id) e.cat = fallback.id; });
          state.categories = state.categories.filter((x) => x.id !== c.id);
          save(); renderCatList(); renderAll(); rebuildJar(false);
        });
      });
      li.append(em, nm, cnt, col, del); ul.appendChild(li);
    });
    const custom = state.categories.filter((c) => c.custom).length;
    $("#catLimitNote").textContent = isPro() ? "Unlimited with Pro" : custom + "/" + FREE_CUSTOM_CATS + " custom used (Free)";
  }
  $("#manageCatsBtn").addEventListener("click", () => { renderCatList(); openDialog($("#catsDialog")); });
  $("#catsClose").addEventListener("click", () => closeDialog($("#catsDialog")));
  $("#catForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#newCatName").value.trim();
    const err = $("#catError");
    if (!name) { err.textContent = "Please enter a category name."; err.hidden = false; return; }
    const custom = state.categories.filter((c) => c.custom).length;
    if (!isPro() && custom >= FREE_CUSTOM_CATS) { closeDialog($("#catsDialog")); openPaywall("The free version includes " + FREE_CUSTOM_CATS + " custom categories. Pro makes them unlimited."); return; }
    state.categories.push({ id: "c" + uid(), name: name.slice(0, 24), emoji: $("#newCatEmoji").value.trim().slice(0, 4) || "⭐", color: $("#newCatColor").value, custom: true });
    $("#newCatName").value = ""; err.hidden = true;
    save(); renderCatList(); renderAll(); toast("Category added");
  });

  /* ---------- style studio ---------- */
  function renderStudio() {
    const js = $("#jarStyles"); js.innerHTML = "";
    JARS.forEach((j) => {
      const locked = j.pro && !isPro();
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.dataset.jar = j.id;
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(effJar() === j.id));
      b.textContent = j.name;
      if (locked) b.insertAdjacentHTML("beforeend", '<span class="pro-tag" aria-hidden="true">✦</span>');
      b.addEventListener("click", () => { if (locked) { openPaywall(j.name + " is a Pro jar shape."); return; } state.jar = j.id; save(); renderStudio(); rebuildJar(false); renderWidget(); });
      js.appendChild(b);
    });
    const ms = $("#marbleStyles"); ms.innerHTML = "";
    MARBLES.forEach((m) => {
      const locked = m.pro && !isPro();
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.dataset.marble = m.id;
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(effMarble() === m.id));
      b.textContent = m.name;
      if (locked) b.insertAdjacentHTML("beforeend", '<span class="pro-tag" aria-hidden="true">✦</span>');
      b.addEventListener("click", () => { if (locked) { openPaywall(m.name + " marbles are part of WinJar Pro."); return; } state.marble = m.id; save(); renderStudio(); drawJar(); renderWidget(); });
      ms.appendChild(b);
    });
    const bg = $("#bgThemes"); bg.innerHTML = "";
    BGS.forEach((t) => {
      const locked = (t.pro && !isPro()) || (t.friend && !friendPack);
      const b = document.createElement("button"); b.type = "button"; b.className = "swatch" + (t.friend ? " friend-swatch" : ""); b.dataset.bg = t.id;
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(effBg().id === t.id));
      b.setAttribute("aria-label", t.name + (t.friend && !friendPack ? " (Friend Pack)" : locked ? " (Pro)" : "")); b.title = t.name + (t.season ? " · seasonal" : "");
      b.style.background = "linear-gradient(135deg," + t.a + "," + t.b + ")";
      if (locked) b.insertAdjacentHTML("beforeend", '<span class="pro-tag" aria-hidden="true">' + (t.friend ? "🎁" : "✦") + '</span>');
      b.addEventListener("click", () => { if (t.friend && !friendPack) { toast("Friend Pack theme: share an invite or redeem a friend code to unlock."); return; } if (locked) { openPaywall(t.name + " is a Pro theme."); return; } state.bg = t.id; save(); renderStudio(); applyBg(); drawJar(); renderWidget(); });
      bg.appendChild(b);
    });
    $("#shakeToggle").checked = state.shakeOnTap;
    $("#mondayToggle").checked = state.monday;
    $$("#scopeSeg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.scope === state.scope)));
    $$("#widgetSeg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.wsize === state.widgetSize)));
  }
  function applyBg() {
    const t = effBg();
    const stage = $("#jarStage");
    stage.style.background = "linear-gradient(160deg," + t.a + "," + t.b + ")";
    $(".widget-stage").style.background = "linear-gradient(160deg," + t.a + "," + t.b + ")";
  }
  $("#shakeToggle").addEventListener("change", (e) => { state.shakeOnTap = e.target.checked; save(); });
  $("#mondayToggle").addEventListener("change", (e) => { state.monday = e.target.checked; save(); renderCalendar(); renderStats(); });
  $("#scopeSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.scope = b.dataset.scope; save(); renderStudio(); rebuildJar(false); });

  /* ---------- widget preview ---------- */
  const WSIZES = { small: { w: 340, h: 340, label: "Small" }, medium: { w: 720, h: 340, label: "Medium" }, large: { w: 720, h: 720, label: "Large" } };
  function widgetEntries() { return scopeEntries(); }
  function drawWidget(ctx, size) {
    const { w, h } = WSIZES[size];
    const bg = effBg();
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bg.a); g.addColorStop(1, bg.b);
    roundRect(ctx, 0, 0, w, h, Math.min(w, h) * 0.13); ctx.fillStyle = g; ctx.fill();
    const ink = bg.dark ? "#f1eefb" : "#221c3d", muted = bg.dark ? "#bdb6dc" : "#6f6890";
    const list = widgetEntries();
    const s = streaks();
    const txt = (str, x, y, fsz, color, weight = 700, align = "left") => { ctx.fillStyle = color; ctx.font = weight + " " + fsz + "px " + FONT; ctx.textAlign = align; ctx.textBaseline = "alphabetic"; ctx.fillText(str, x, y); };
    // jar sim snapshot
    const jarBox = size === "small" ? { x: 20, y: 14, w: w - 40, h: h - 70 } : size === "medium" ? { x: w * 0.52, y: 16, w: w * 0.44, h: h - 32 } : { x: w * 0.2, y: 124, w: w * 0.6, h: h - 200 };
    const js = createSim(jarBox.w, jarBox.h);
    const r = radiusFor(js, list.length);
    list.forEach((e) => { addBall(js, e, false); });
    js.balls.forEach((b) => { b.r = r; });
    settleSim(js, 500);
    ctx.save(); ctx.translate(jarBox.x, jarBox.y); renderSim(ctx, js); ctx.restore();
    const label = state.scope === "month" ? new Date().toLocaleDateString(undefined, { month: "long" }) : state.scope === "year" ? String(new Date().getFullYear()) : "All time";
    if (size === "small") {
      txt(list.length + (list.length === 1 ? " win" : " wins"), w / 2, h - 36, 26, ink, 800, "center");
      txt("🔥 " + s.current + " day streak", w / 2, h - 14, 16, muted, 600, "center");
    } else if (size === "medium") {
      txt("WinJar · " + label, 34, 62, 22, muted, 700);
      txt(String(list.length), 34, 160, 96, ink, 800);
      txt(list.length === 1 ? "win collected" : "wins collected", 34, 196, 22, muted, 600);
      txt("🔥 " + s.current + " day streak · best " + s.longest, 34, h - 40, 22, "#6a4cf5", 700);
    } else {
      txt("WinJar", w / 2, 64, 26, muted, 700, "center");
      txt(list.length + (list.length === 1 ? " win" : " wins") + " · " + label, w / 2, 108, 36, ink, 800, "center");
      txt("🔥 " + s.current + " day streak · best " + s.longest, w / 2, h - 50, 26, "#6a4cf5", 700, "center");
    }
  }
  function renderWidget() {
    const c = $("#widgetPreview");
    const size = state.widgetSize;
    const { w, h } = WSIZES[size];
    const stage = c.parentElement;
    const avail = Math.max(200, stage.clientWidth - 44);
    const scale = Math.min(avail / w, 380 / h, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    c.style.width = Math.round(w * scale) + "px"; c.style.height = Math.round(h * scale) + "px";
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawWidget(ctx, size);
  }
  $("#widgetSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; state.widgetSize = b.dataset.wsize; save(); renderStudio(); renderWidget(); });

  function saveCanvas(c, name) {
    const done = (href, revoke) => { const a = document.createElement("a"); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); if (revoke) setTimeout(() => URL.revokeObjectURL(href), 4000); toast("Saved " + name); };
    if (c.toBlob) c.toBlob((b) => b ? done(URL.createObjectURL(b), true) : toast("Could not create the image."), "image/png");
    else done(c.toDataURL("image/png"), false);
  }
  $("#snapWidgetBtn").addEventListener("click", () => {
    const size = state.widgetSize, { w, h } = WSIZES[size];
    const c = document.createElement("canvas"); c.width = w * 3; c.height = h * 3;
    const ctx = c.getContext("2d"); ctx.scale(3, 3);
    drawWidget(ctx, size);
    saveCanvas(c, "winjar-widget-" + size + "-" + todayISO() + ".png");
  });
  $("#snapJarBtn").addEventListener("click", () => {
    const hd = isPro();
    const W = hd ? 1170 : 780, H = Math.round(W * 1.25);
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    const bg = effBg();
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, bg.a); g.addColorStop(1, bg.b);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const list = scopeEntries();
    const jh = H * 0.74, jw = jh / 1.12;
    const js = createSim(jw, jh);
    list.forEach((e) => addBall(js, e, false));
    const r = radiusFor(js, list.length); js.balls.forEach((b) => { b.r = r; });
    settleSim(js, 600);
    ctx.save(); ctx.translate((W - jw) / 2, H * 0.06); renderSim(ctx, js); ctx.restore();
    ctx.fillStyle = bg.dark ? "#f1eefb" : "#221c3d"; ctx.textAlign = "center";
    ctx.font = "800 " + Math.round(W * 0.06) + "px " + FONT;
    ctx.fillText(list.length + (list.length === 1 ? " win" : " wins") + " in the jar", W / 2, H * 0.9);
    ctx.font = "600 " + Math.round(W * 0.03) + "px " + FONT;
    ctx.fillStyle = bg.dark ? "#bdb6dc" : "#6f6890";
    ctx.fillText("WinJar · Jonidge", W / 2, H * 0.955);
    saveCanvas(c, "winjar-snapshot-" + todayISO() + ".png");
    if (!hd) toast("Saved standard snapshot. HD snapshots are part of WinJar Pro.");
  });

  /* ---------- data ---------- */
  function downloadJSON() {
    const blob = new Blob([JSON.stringify({ app: "WinJar", exported: new Date().toISOString(), data: state }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "winjar-backup-" + todayISO() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("Backup exported");
  }
  $("#exportJsonBtn").addEventListener("click", downloadJSON);
  $("#importJsonBtn").addEventListener("click", () => $("#importFile").click());
  $("#importFile").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = "";
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const parsed = JSON.parse(String(rd.result));
        const data = parsed && parsed.data ? parsed.data : parsed;
        if (!data || !Array.isArray(data.entries)) throw new Error("bad");
        state = sanitize(data); state.welcomed = true; save(); renderAll(); rebuildJar(false); toast("Backup imported");
      } catch (err) { toast("That file isn't a WinJar backup."); }
    };
    rd.onerror = () => toast("Could not read that file.");
    rd.readAsText(f);
  });
  $("#demoBtn").addEventListener("click", loadDemo);
  $("#demoBtn2").addEventListener("click", loadDemo);
  $("#freshBtn").addEventListener("click", () => { state.welcomed = true; save(); updateJarLabels(); $("#noteInput").focus(); });
  $("#clearBtn").addEventListener("click", () => confirmAction("Clear all moments?", "All wins in your jar will be deleted. Export a backup first if you want to keep them.", "Clear", () => {
    state.entries = []; save(); renderAll(); rebuildJar(false); toast("All moments cleared");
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
  function renderAll() {
    $("#todayLabel").textContent = fmtDate(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    renderCats(); renderStudio(); applyBg(); renderCalendar(); renderDayDetail(); renderStats(); renderJournal(); renderWidget(); updateJarLabels();
  }
  $("#dateInput").value = todayISO();
  $("#dateInput").max = todayISO();

  applyPlan();
  renderAll();
  rebuildJar(false);

  let resizeT = 0;
  window.addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(() => { rebuildJar(false); renderWidget(); }, 120); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { renderAll(); kick(); } });

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }

  let toastTimer = 0;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2800); }

  window.JonidgeMonetization = {
    app: "winjar", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
    plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
    onPurchase: null,
    showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); } },
    hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); }
  };
  window.WinJar = {
    getState: () => JSON.parse(JSON.stringify(state)), balls: () => sim ? sim.balls.map((b) => ({ x: b.x, y: b.y, r: b.r, id: b.id })) : [],
    counts: () => ({ categories: DEFAULT_CATS.length, jars: JARS.length, marbles: MARBLES.length, backgrounds: BGS.filter((b) => !b.friend).length, friendThemes: BGS.filter((b) => b.friend).length, seasonal: BGS.filter((b) => b.season).length }),
    api: {
      $, $$, state: () => state, save, renderAll, rebuildJar, isPro, openPaywall, toast, uid, iso, parseISO, addDays, daysBetween, validISO, fmtDate, catById, streaks,
      effBg, effJar, effMarble, renderSim, createSim, radiusFor, addBall, settleSim, jarCssSize, scopeEntries, inActiveJar, jarOf, activeJarName, roundRect, openDialog, closeDialog, confirmAction,
      friendPack: () => friendPack, setFriendPack: (on) => { friendPack = !!on; try { localStorage.setItem(FRIEND_KEY, friendPack ? "1" : "0"); } catch (e) {} },
      BGS
    }
  };
})();
