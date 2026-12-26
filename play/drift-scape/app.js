/* DriftScape — Jonidge. Generative ambient screensaver & desk display. Self-contained and offline. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  /* ---------------- storage ---------------- */
  const KEY = 'jonidge.driftscape.v1';
  const DEFAULTS = {
    scene: 'aurora', tune: {}, slideshow: false, slideMin: 5, interact: true,
    mix: { rain: 0, fire: 0, wind: 0, drone: 0, waves: 0, chimes: 0 }, master: 80,
    clock: true, clockDate: true, h24: true, clockSec: false, clockStyle: 'minimal', clockFont: 'sans', clockSize: 100, clockBright: 90,
    clockPos: null, clockAnchor: 'mc', dimmer: 0, wake: false, autoHide: true,
    myPresets: [], proPreview: false,
  };
  function load() {
    try { const raw = localStorage.getItem(KEY); return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS }; }
    catch (e) { return { ...DEFAULTS }; }
  }
  const S = load();
  S.mix = { ...DEFAULTS.mix, ...(S.mix || {}) };
  if (!S.tune || typeof S.tune !== 'object') S.tune = {};
  if (!Array.isArray(S.myPresets)) S.myPresets = [];
  let saveT = null;
  function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 100); }
  const isPro = () => !!S.proPreview;

  /* ---------------- catalog ---------------- */
  const SCENES = [
    { id: 'aurora', name: 'Aurora Sky', free: true, density: 'Intensity', palettes: [
      { name: 'Polar Green', c: ['#3dffb0', '#3aa0ff', '#9b6bff'], bg: ['#020617', '#071a33'] },
      { name: 'Violet Night', c: ['#b06bff', '#ff6bd6', '#5a7bff'], bg: ['#07041a', '#160b33'] },
      { name: 'Crimson Arc', c: ['#ff5e7a', '#ff9f5a', '#b04bff'], bg: ['#0c0410', '#240a1e'] },
      { name: 'Ice Blue', c: ['#7fe7ff', '#4f8bff', '#c8f7ff'], bg: ['#020814', '#06182b'] } ] },
    { id: 'starfield', name: 'Starfield Drift', free: true, density: 'Star density', palettes: [
      { name: 'Deep Space', c: ['#ffffff', '#bcd4ff', '#ffe6c4'], bg: ['#01020a', '#05081a'] },
      { name: 'Nebula', c: ['#ffffff', '#ffb3f0', '#9fd0ff'], bg: ['#0a0418', '#1a0a33'] },
      { name: 'Warm Dusk', c: ['#fff4e0', '#ffd29a', '#ffb0b0'], bg: ['#0a0608', '#1c1014'] } ] },
    { id: 'rain', name: 'Rain on Glass', free: true, density: 'Rain amount', palettes: [
      { name: 'City Night', c: ['#ffb15a', '#5ad1ff', '#ff6b9a', '#fff1c4'], bg: ['#070a14', '#11182a'] },
      { name: 'Blue Hour', c: ['#6fb7ff', '#a9d8ff', '#ffffff', '#4f7bff'], bg: ['#040a18', '#0a1a36'] },
      { name: 'Warm Café', c: ['#ffc27a', '#ff9a5a', '#ffe6b8', '#ff7a59'], bg: ['#100a08', '#241812'] } ] },
    { id: 'fireplace', name: 'Cozy Fireplace', free: true, density: 'Flame intensity', palettes: [
      { name: 'Classic Fire', c: ['#ffcf5a', '#ff7a1a', '#ff3b1a'], bg: ['#0a0504', '#1a0c06'] },
      { name: 'Blue Flame', c: ['#bff6ff', '#4fb8ff', '#2a5bff'], bg: ['#03060c', '#07101e'] },
      { name: 'Emerald Fire', c: ['#d8ffb0', '#4fffa0', '#1aa06a'], bg: ['#030a06', '#07180e'] } ] },
    { id: 'koi', name: 'Koi Pond', density: 'Koi count', palettes: [
      { name: 'Jade Pond', c: ['#0f4a44', '#1d7a6a', '#0a2e30'], bg: ['#06201f', '#0d3a36'] },
      { name: 'Midnight Pond', c: ['#0a1d3a', '#15315c', '#061226'], bg: ['#030a1a', '#081830'] },
      { name: 'Sunset Pond', c: ['#5a2a3a', '#8a4048', '#3a1a2a'], bg: ['#1a0c14', '#3a1c26'] } ] },
    { id: 'lava', name: 'Lava Lamp', density: 'Blob count', palettes: [
      { name: 'Classic Red', c: ['#ff4a2a', '#ff9a2a'], bg: ['#2a0a3a', '#120420'] },
      { name: 'Ocean Blue', c: ['#2ab8ff', '#5affea'], bg: ['#04102a', '#020818'] },
      { name: 'Lime Pop', c: ['#b8ff3a', '#ffe63a'], bg: ['#1a0430', '#0c0218'] },
      { name: 'Bubblegum', c: ['#ff5ab8', '#ff9ad6'], bg: ['#2a0a2a', '#140414'] } ] },
    { id: 'ocean', name: 'Ocean Horizon', density: 'Wave height', palettes: [
      { name: 'Sunset Sea', c: ['#ff9a5a', '#ff5e7a', '#3a2a5a'], bg: ['#2a1a4a', '#ff8a5a'] },
      { name: 'Moonlit Sea', c: ['#9fb8e0', '#4a6a9a', '#1a2a4a'], bg: ['#020614', '#0c1a33'] },
      { name: 'Tropical Day', c: ['#5ad1ff', '#2a9ad6', '#1a6a9a'], bg: ['#4ab8ff', '#bfeaff'] } ] },
    { id: 'grid', name: 'Neon Grid', density: 'Glow', palettes: [
      { name: 'Magenta Drive', c: ['#ff3ad6', '#3ad6ff', '#ff9a3a'], bg: ['#0a0218', '#2a0840'] },
      { name: 'Cyan Rush', c: ['#3afff0', '#3a7bff', '#ffffff'], bg: ['#020814', '#06203a'] },
      { name: 'Solar Orange', c: ['#ff9a3a', '#ff3a6a', '#ffe63a'], bg: ['#100418', '#3a0a2a'] } ] },
    { id: 'snow', name: 'Snowfall Cabin', density: 'Snowfall', palettes: [
      { name: 'Winter Night', c: ['#ffffff', '#bcd4ff'], bg: ['#050a1c', '#14264a'] },
      { name: 'Blue Twilight', c: ['#ffffff', '#d0e4ff'], bg: ['#1a2a55', '#4a5f96'] },
      { name: 'Warm Evening', c: ['#fff8ee', '#ffe0c0'], bg: ['#1a1428', '#3a2a44'] } ] },
    { id: 'mandala', name: 'Geometric Mandala', density: 'Complexity', palettes: [
      { name: 'Saffron', c: ['#ffb347', '#ff6b6b', '#ffe08a', '#ff8ad1'], bg: ['#0c0614', '#1a0a24'] },
      { name: 'Peacock', c: ['#3ad6c6', '#3a7bff', '#9bff8a', '#c8a0ff'], bg: ['#020a10', '#061a24'] },
      { name: 'Mono Light', c: ['#ffffff', '#c8d0e0', '#9aa6c0', '#e8ecf5'], bg: ['#08090d', '#12141c'] } ] },
  ];
  const sceneById = (id) => SCENES.find((s) => s.id === id) || SCENES[0];
  const FREE_STYLES = ['minimal', 'bold', 'glass'];
  const SOUND_LAYERS = [
    { id: 'rain', name: 'Rain', ico: '☔', free: true },
    { id: 'fire', name: 'Fire Crackle', ico: '♨', free: true },
    { id: 'wind', name: 'Night Wind', ico: '〰', free: true },
    { id: 'drone', name: 'Deep Drone', ico: '◉', free: true },
    { id: 'waves', name: 'Ocean Waves', ico: '🌊', free: false },
    { id: 'chimes', name: 'Soft Chimes', ico: '🎐', free: false },
  ];
  const PRESETS = [
    { name: 'Northern Night', scene: 'aurora', mix: { wind: 35, drone: 45 }, free: true },
    { name: 'Star Cruise', scene: 'starfield', mix: { drone: 55 }, free: true },
    { name: 'Rainy Window', scene: 'rain', mix: { rain: 70 }, free: true },
    { name: 'Fireside', scene: 'fireplace', mix: { fire: 70, wind: 15 }, free: true },
    { name: 'Koi Garden', scene: 'koi', mix: { waves: 40, chimes: 30 } },
    { name: 'Lava Flow', scene: 'lava', mix: { drone: 60 } },
    { name: 'Ocean Breeze', scene: 'ocean', mix: { waves: 70, wind: 25 } },
    { name: 'Neon Drive', scene: 'grid', mix: { drone: 50, wind: 20 } },
    { name: 'Snowy Cabin', scene: 'snow', mix: { wind: 45, fire: 35 } },
    { name: 'Mandala Flow', scene: 'mandala', mix: { chimes: 45, drone: 30 } },
  ];

  function tuneOf(id) {
    if (!S.tune[id]) S.tune[id] = { speed: 100, density: 100, bright: 100, palette: 0 };
    const t = S.tune[id];
    if (t.palette >= sceneById(id).palettes.length) t.palette = 0;
    return t;
  }

  /* ---------------- toast ---------------- */
  let toastT = null;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }

  /* ---------------- canvas & engine ---------------- */
  const canvas = $('#scene');
  let ctx = canvas.getContext("2d");
  let W = 0, H = 0, DPR = 1;
  const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, down: false, active: false };
  const ripples = [];

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (current) current.resize();
  }

  function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgba(hex, a) { const [r, g, b] = hexRgb(hex); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
  function mixHex(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }

  /* ---------------- scenes ---------------- */
  const impl = {};

  // 1. AURORA
  impl.aurora = {
    init() {
      this.stars = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random() * 0.8, r: rand(0.4, 1.6), p: rand(0, TAU) }));
      this.t = 0;
    },
    resize() {},
    frame(dt, P, pal) {
      this.t += dt * P.speed;
      const t = this.t;
      const px = (pointer.x - 0.5), py = (pointer.y - 0.5);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, pal.bg[0]); g.addColorStop(1, pal.bg[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      for (const s of this.stars) {
        const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.5 + s.p));
        ctx.globalAlpha = a * 0.9;
        ctx.beginPath(); ctx.arc(s.x * W + px * 12, s.y * H + py * 8, s.r, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      const bands = Math.round(3 * P.density) + 1;
      ctx.globalCompositeOperation = 'lighter';
      for (let b = 0; b < bands; b++) {
        const col = pal.c[b % pal.c.length];
        const baseY = H * (0.22 + b * 0.1) + py * (10 + b * 6);
        const amp = H * (0.05 + 0.02 * b);
        const height = H * (0.28 + 0.05 * b) * (0.7 + 0.3 * P.density);
        const step = Math.max(6, W / 120);
        ctx.beginPath();
        for (let x = -step; x <= W + step; x += step) {
          const k = x / W;
          const y = baseY + Math.sin(k * 4 + t * 0.35 + b) * amp + Math.sin(k * 9 - t * 0.22 + b * 2) * amp * 0.4 + px * 20;
          if (x === -step) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        for (let x = W + step; x >= -step; x -= step) {
          const k = x / W;
          const y = baseY + Math.sin(k * 4 + t * 0.35 + b) * amp + Math.sin(k * 9 - t * 0.22 + b * 2) * amp * 0.4 + px * 20;
          const wave = 0.75 + 0.25 * Math.sin(k * 6 + t * 0.5 + b);
          ctx.lineTo(x, y + height * wave);
        }
        ctx.closePath();
        const top = baseY - amp * 1.5;
        const grd = ctx.createLinearGradient(0, top, 0, top + height + amp * 2);
        grd.addColorStop(0, rgba(col, 0.0));
        grd.addColorStop(0.12, rgba(col, 0.55));
        grd.addColorStop(0.45, rgba(col, 0.18));
        grd.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = grd;
        ctx.fill();
        // vertical rays
        ctx.globalAlpha = 0.12;
        for (let x = 0; x < W; x += step * 2) {
          const k = x / W;
          const y = baseY + Math.sin(k * 4 + t * 0.35 + b) * amp + px * 20;
          ctx.fillStyle = rgba(col, 0.25 + 0.2 * Math.sin(k * 30 + t + b));
          ctx.fillRect(x, y, step * 0.8, height * 0.7);
        }
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = 'source-over';
      // horizon silhouette
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * 0.9 - Math.abs(Math.sin(x * 0.004 + 1)) * H * 0.06 - Math.sin(x * 0.013) * 8);
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      drawRipples('rgba(180,255,230,');
    },
    tap(x, y) { ripples.push({ x, y, r: 4, a: 0.8 }); },
  };

  // 2. STARFIELD
  impl.starfield = {
    init() { this.stars = []; this.t = 0; this.bursts = []; },
    resize() { this.stars = []; },
    spawn(z) { return { x: rand(-1, 1), y: rand(-1, 1), z: z || rand(0.05, 1), c: Math.floor(Math.random() * 3), tw: rand(0, TAU) }; },
    frame(dt, P, pal) {
      this.t += dt;
      const count = Math.round(700 * P.density * Math.min(1.6, (W * H) / (1280 * 800) + 0.4));
      while (this.stars.length < count) this.stars.push(this.spawn());
      if (this.stars.length > count) this.stars.length = count;
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, pal.bg[1]); g.addColorStop(1, pal.bg[0]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      pointer.x += (pointer.tx - pointer.x) * 0.05; pointer.y += (pointer.ty - pointer.y) * 0.05;
      const cx = W / 2 + (pointer.x - 0.5) * W * 0.25, cy = H / 2 + (pointer.y - 0.5) * H * 0.25;
      const speed = 0.18 * P.speed * (pointer.down && S.interact ? 3 : 1);
      const scale = Math.min(W, H) * 0.9;
      for (const s of this.stars) {
        const pz = s.z;
        s.z -= dt * speed * 0.6;
        if (s.z <= 0.02) { Object.assign(s, this.spawn(1)); continue; }
        const sx = cx + (s.x / s.z) * scale * 0.5, sy = cy + (s.y / s.z) * scale * 0.5;
        if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) { Object.assign(s, this.spawn(1)); continue; }
        const px = cx + (s.x / pz) * scale * 0.5, py = cy + (s.y / pz) * scale * 0.5;
        const depth = 1 - s.z;
        const a = clamp(depth * 1.2, 0.1, 1) * (0.75 + 0.25 * Math.sin(this.t * 3 + s.tw));
        ctx.strokeStyle = rgba(pal.c[s.c], a);
        ctx.lineWidth = 0.6 + depth * 2.2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
      }
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const b = this.bursts[i]; b.life += dt;
        if (b.life > 1.2) { this.bursts.splice(i, 1); continue; }
        for (const p of b.parts) { p.x += p.vx * dt; p.y += p.vy * dt; }
        ctx.fillStyle = rgba(pal.c[1], 1 - b.life / 1.2);
        for (const p of b.parts) { ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, TAU); ctx.fill(); }
      }
    },
    tap(x, y) {
      this.bursts.push({ life: 0, parts: Array.from({ length: 26 }, () => { const a = rand(0, TAU), v = rand(40, 220); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v }; }) });
    },
  };

  // 3. RAIN ON GLASS
  impl.rain = {
    init() { this.drops = []; this.bokeh = []; this.t = 0; this.trails = []; },
    resize() {
      this.bokeh = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), r: rand(0.04, 0.16), c: Math.floor(Math.random() * 4), p: rand(0, TAU) }));
      this.drops = Array.from({ length: 160 }, () => this.mkDrop(true));
    },
    mkDrop(anywhere) { return { x: Math.random() * W, y: anywhere ? Math.random() * H : -10, r: rand(1.2, 3.2), vy: 0, cling: Math.random() < 0.55 }; },
    frame(dt, P, pal) {
      this.t += dt;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, pal.bg[0]); g.addColorStop(1, pal.bg[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const px = (pointer.x - 0.5) * 30, py = (pointer.y - 0.5) * 20;
      for (const b of this.bokeh) {
        const x = b.x * W + px * (0.5 + b.r * 3), y = b.y * H + py;
        const r = b.r * Math.min(W, H);
        const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
        const a = 0.35 + 0.15 * Math.sin(this.t * 0.7 + b.p);
        rg.addColorStop(0, rgba(pal.c[b.c], a)); rg.addColorStop(0.7, rgba(pal.c[b.c], a * 0.5)); rg.addColorStop(1, rgba(pal.c[b.c], 0));
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
      // distant streaks
      ctx.strokeStyle = 'rgba(200,220,255,.08)'; ctx.lineWidth = 1;
      const streaks = Math.round(60 * P.density);
      for (let i = 0; i < streaks; i++) {
        const x = ((i * 97.3) % W) + Math.sin(i) * 20;
        const y = ((this.t * 600 * P.speed + i * 131) % (H + 60)) - 30;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 22); ctx.stroke();
      }
      // glass tint
      ctx.fillStyle = 'rgba(160,190,230,.04)'; ctx.fillRect(0, 0, W, H);
      const target = Math.round(170 * P.density);
      while (this.drops.length < target) this.drops.push(this.mkDrop(true));
      if (this.drops.length > target) this.drops.length = target;
      for (const d of this.drops) {
        if (d.cling) {
          if (Math.random() < dt * 0.25 * P.speed) { d.cling = false; d.vy = rand(30, 80); }
        } else {
          d.vy += 120 * dt * P.speed;
          d.y += d.vy * dt * (0.6 + d.r * 0.3);
          d.x += Math.sin(d.y * 0.02) * 8 * dt;
          if (Math.random() < dt * 3) d.cling = Math.random() < 0.3;
        }
        if (d.y > H + 12) Object.assign(d, this.mkDrop(false));
        this.drawDrop(d.x, d.y, d.r * (d.cling ? 1 : 1.25));
      }
      for (let i = this.trails.length - 1; i >= 0; i--) {
        const t = this.trails[i]; t.life += dt;
        if (t.life > 1.5) { this.trails.splice(i, 1); continue; }
        this.drawDrop(t.x, t.y, 2.2 * (1 - t.life / 1.5) + 0.4);
      }
      drawRipples('rgba(220,235,255,');
    },
    drawDrop(x, y, r) {
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.85)');
      g.addColorStop(0.35, 'rgba(210,225,245,.25)');
      g.addColorStop(0.85, 'rgba(10,15,30,.35)');
      g.addColorStop(1, 'rgba(255,255,255,.45)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.2, 0, 0, TAU); ctx.fill();
    },
    tap(x, y) {
      ripples.push({ x, y, r: 3, a: 0.7 });
      // wipe: push nearby drops down
      for (const d of this.drops) { if (Math.hypot(d.x - x, d.y - y) < 70) { d.cling = false; d.vy += 160; } }
    },
    move(x, y) { if (Math.random() < 0.5) this.trails.push({ x: x + rand(-6, 6), y, life: 0 }); },
  };

  // 4. FIREPLACE
  impl.fireplace = {
    init() { this.parts = []; this.sparks = []; this.t = 0; },
    resize() {},
    frame(dt, P, pal) {
      this.t += dt;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, pal.bg[0]); g.addColorStop(1, pal.bg[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const flick = 0.85 + 0.15 * Math.sin(this.t * 9) * Math.sin(this.t * 4.3);
      const baseY = H * 0.82;
      const cx = W / 2 + (pointer.x - 0.5) * 20;
      const glow = ctx.createRadialGradient(cx, baseY, 10, cx, baseY, Math.max(W, H) * 0.7);
      glow.addColorStop(0, rgba(pal.c[1], 0.45 * flick * P.density));
      glow.addColorStop(0.4, rgba(pal.c[2], 0.14 * flick));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      // brick wall hint
      ctx.strokeStyle = 'rgba(255,200,150,.035)'; ctx.lineWidth = 1;
      const bh = 28;
      for (let y = 0, row = 0; y < H; y += bh, row++) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        for (let x = (row % 2) * 30; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + bh); ctx.stroke(); }
      }
      // flames
      const rate = 90 * P.density * P.speed;
      this.acc = (this.acc || 0) + dt * rate;
      const fw = Math.min(W * 0.42, 420);
      while (this.acc >= 1) {
        this.acc -= 1;
        const ox = rand(-fw / 2, fw / 2);
        this.parts.push({ x: cx + ox, y: baseY + rand(-6, 6), vx: -ox * 0.25 + rand(-10, 10), vy: -rand(60, 150) * (1 - Math.abs(ox) / fw) - 30, life: 0, max: rand(1.1, 2.2), r: rand(14, 34) });
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.life += dt * P.speed;
        if (p.life > p.max) { this.parts.splice(i, 1); continue; }
        p.x += (p.vx + Math.sin(p.life * 5 + p.r) * 18) * dt;
        p.y += p.vy * dt;
        const k = p.life / p.max;
        const r = p.r * (1 - k * 0.7);
        const col = k < 0.35 ? pal.c[0] : k < 0.7 ? pal.c[1] : pal.c[2];
        const a = (1 - k) * 0.22;
        const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        rg.addColorStop(0, rgba(col, a * 1.6)); rg.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i]; s.life += dt;
        if (s.life > s.max) { this.sparks.splice(i, 1); continue; }
        s.vy -= 10 * dt; s.x += (s.vx + Math.sin(s.life * 6) * 20) * dt; s.y += s.vy * dt;
        ctx.fillStyle = rgba(pal.c[0], 1 - s.life / s.max);
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
      }
      if (Math.random() < dt * 4 * P.density) this.sparks.push({ x: cx + rand(-fw / 3, fw / 3), y: baseY - 10, vx: rand(-20, 20), vy: -rand(60, 140), life: 0, max: rand(1.5, 3), r: rand(0.8, 2) });
      ctx.globalCompositeOperation = 'source-over';
      // logs
      const logW = fw * 0.95;
      const drawLog = (x, y, ang, len) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        const lg = ctx.createLinearGradient(0, -12, 0, 12);
        lg.addColorStop(0, '#3a2216'); lg.addColorStop(0.5, '#22130c'); lg.addColorStop(1, '#120a06');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.roundRect(-len / 2, -13, len, 26, 12); ctx.fill();
        ctx.fillStyle = '#4a2c1a'; ctx.beginPath(); ctx.ellipse(-len / 2 + 4, 0, 5, 12, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(pal.c[1], 0.35 * flick); ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-len / 2 + 14, -6 + i * 6); ctx.lineTo(len / 2 - 10, -5 + i * 6 + Math.sin(i) * 2); ctx.stroke(); }
        ctx.restore();
      };
      drawLog(cx, baseY + 18, -0.08, logW);
      drawLog(cx - logW * 0.05, baseY + 6, 0.12, logW * 0.9);
      drawLog(cx + logW * 0.1, baseY - 4, -0.35, logW * 0.55);
      // hearth
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, baseY + 32, W, H - baseY);
      ctx.fillStyle = 'rgba(80,60,50,.35)'; ctx.fillRect(0, baseY + 30, W, 4);
    },
    tap(x, y) { for (let i = 0; i < 24; i++) this.sparks.push({ x, y, vx: rand(-80, 80), vy: -rand(40, 200), life: 0, max: rand(1, 2.5), r: rand(0.8, 2.4) }); },
  };

  // 5. KOI POND
  impl.koi = {
    init() { this.fish = []; this.pads = []; this.t = 0; this.target = null; },
    resize() {
      this.pads = Array.from({ length: 5 }, () => ({ x: Math.random(), y: Math.random(), r: rand(28, 60), a: rand(0, TAU) }));
      this.fish = [];
    },
    mkFish() {
      const kinds = [['#ff7a3a', '#ffffff'], ['#ffffff', '#ff5a3a'], ['#ffd24a', '#ff8a3a'], ['#f4f4f4', '#222222'], ['#ff4a4a', '#ffffff']];
      const k = kinds[Math.floor(Math.random() * kinds.length)];
      return { x: rand(0, W), y: rand(0, H), a: rand(0, TAU), v: rand(28, 50), len: rand(50, 90), c1: k[0], c2: k[1], ph: rand(0, TAU), turn: rand(-0.3, 0.3) };
    },
    frame(dt, P, pal) {
      this.t += dt;
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, pal.bg[0]); g.addColorStop(1, pal.bg[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // caustics
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 1.4;
      const lines = Math.round(14 * P.density);
      for (let i = 0; i < lines; i++) {
        ctx.strokeStyle = rgba('#bfffea', 0.05 + 0.03 * Math.sin(this.t + i));
        ctx.beginPath();
        const y0 = (i / lines) * H;
        for (let x = 0; x <= W; x += 16) {
          const y = y0 + Math.sin(x * 0.012 + this.t * 0.6 * P.speed + i) * 18 + Math.sin(x * 0.03 - this.t * 0.4 + i * 2) * 8;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      const count = clamp(Math.round(5 * P.density), 1, 12);
      while (this.fish.length < count) this.fish.push(this.mkFish());
      if (this.fish.length > count) this.fish.length = count;
      for (const f of this.fish) {
        f.ph += dt * 6 * P.speed;
        f.turn += rand(-0.6, 0.6) * dt;
        f.turn = clamp(f.turn, -0.8, 0.8);
        let target = null;
        if (this.target && this.t - this.target.t < 4) target = this.target;
        else if (pointer.active && S.interact) target = { x: pointer.tx * W, y: pointer.ty * H };
        if (target) {
          const want = Math.atan2(target.y - f.y, target.x - f.x);
          let d = want - f.a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
          f.a += clamp(d, -1.5 * dt, 1.5 * dt);
        }
        // avoid edges
        const m = 60;
        if (f.x < m || f.x > W - m || f.y < m || f.y > H - m) {
          const want = Math.atan2(H / 2 - f.y, W / 2 - f.x);
          let d = want - f.a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
          f.a += clamp(d, -2 * dt, 2 * dt);
        }
        f.a += f.turn * dt;
        f.x += Math.cos(f.a) * f.v * dt * P.speed;
        f.y += Math.sin(f.a) * f.v * dt * P.speed;
        this.drawFish(f);
      }
      // lily pads
      for (const p of this.pads) {
        const x = p.x * W, y = p.y * H;
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + 4, y + 6, p.r, p.r * 0.9, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = mixHex(pal.c[1], '#6fcf6a', 0.35);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, p.r, p.a + 0.35, p.a + TAU - 0.35); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1;
        for (let k = 0; k < 5; k++) { const a = p.a + 0.8 + k * 1.1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * p.r * 0.9, y + Math.sin(a) * p.r * 0.9); ctx.stroke(); }
      }
      drawRipples('rgba(220,255,245,');
    },
    drawFish(f) {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a);
      const L = f.len, w = L * 0.3;
      // shadow
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(4, 8, L * 0.5, w * 0.55, 0, 0, TAU); ctx.fill();
      const sw = Math.sin(f.ph) * 0.5;
      // tail
      ctx.save(); ctx.translate(-L * 0.42, 0); ctx.rotate(sw * 0.6);
      ctx.fillStyle = rgba(f.c1, 0.75);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-L * 0.25, -w * 0.9, -L * 0.45, -w * 0.5 + sw * 8); ctx.quadraticCurveTo(-L * 0.3, 0, -L * 0.45, w * 0.5 + sw * 8); ctx.quadraticCurveTo(-L * 0.25, w * 0.9, 0, 0); ctx.fill();
      ctx.restore();
      // fins
      ctx.fillStyle = rgba(f.c1, 0.55);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-L * 0.05, s * w * 0.55, L * 0.16, w * 0.22, s * (0.6 + sw * 0.3), 0, TAU); ctx.fill(); }
      // body
      ctx.save(); ctx.translate(0, Math.sin(f.ph) * 1.5);
      const bg = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
      bg.addColorStop(0, f.c1); bg.addColorStop(0.5, mixHex(f.c1, '#ffffff', 0.25)); bg.addColorStop(1, f.c1);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(L * 0.5, 0); ctx.quadraticCurveTo(L * 0.2, -w * 0.62, -L * 0.2, -w * 0.4); ctx.quadraticCurveTo(-L * 0.45, -w * 0.2, -L * 0.45, 0);
      ctx.quadraticCurveTo(-L * 0.45, w * 0.2, -L * 0.2, w * 0.4); ctx.quadraticCurveTo(L * 0.2, w * 0.62, L * 0.5, 0); ctx.fill();
      // patches
      ctx.fillStyle = f.c2;
      ctx.beginPath(); ctx.ellipse(L * 0.12, -w * 0.08, L * 0.13, w * 0.22, 0.3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-L * 0.2, w * 0.06, L * 0.09, w * 0.18, -0.2, 0, TAU); ctx.fill();
      // eyes
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(L * 0.36, -w * 0.22, 2, 0, TAU); ctx.arc(L * 0.36, w * 0.22, 2, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.restore();
    },
    tap(x, y) { ripples.push({ x, y, r: 3, a: 0.8 }); ripples.push({ x, y, r: -10, a: 0.6 }); this.target = { x, y, t: this.t }; },
  };

  // 6. LAVA LAMP
  impl.lava = {
    init() { this.blobs = []; this.t = 0; this.off = document.createElement('canvas'); this.octx = this.off.getContext('2d'); this.img = null; },
    resize() { this.scale = 6; this.ow = Math.ceil(W / this.scale); this.oh = Math.ceil(H / this.scale); this.off.width = this.ow; this.off.height = this.oh; this.img = this.octx.createImageData(this.ow, this.oh); this.blobs = []; },
    mkBlob() { const r = rand(0.08, 0.17) * Math.min(W, H) * (H > W ? 1.2 : 1); return { x: rand(W * 0.2, W * 0.8), y: rand(0, H), r, vy: rand(-12, 12), vx: rand(-4, 4), heat: Math.random() }; },
    frame(dt, P, pal) {
      this.t += dt;
      const count = clamp(Math.round(7 * P.density), 3, 14);
      while (this.blobs.length < count) this.blobs.push(this.mkBlob());
      if (this.blobs.length > count) this.blobs.length = count;
      for (const b of this.blobs) {
        // buoyancy depends on heat: hot near bottom rises, cool at top sinks
        const rel = b.y / H;
        b.heat += ((1 - rel) < 0.5 ? -0.15 : 0.15) * dt * P.speed;
        if (b.y > H - b.r * 0.6) b.heat += 0.6 * dt;
        if (b.y < b.r * 0.6) b.heat -= 0.6 * dt;
        b.heat = clamp(b.heat, -1, 1);
        b.vy += -b.heat * 22 * dt * P.speed;
        b.vy *= 0.985;
        if (S.interact && pointer.active) { b.vx += ((pointer.tx * W) - b.x) * 0.02 * dt * 10; }
        b.vx *= 0.98;
        b.x += b.vx * dt * P.speed * 2; b.y += b.vy * dt * P.speed * 2;
        if (b.x < b.r * 0.5) { b.x = b.r * 0.5; b.vx = Math.abs(b.vx); }
        if (b.x > W - b.r * 0.5) { b.x = W - b.r * 0.5; b.vx = -Math.abs(b.vx); }
        if (b.y < -b.r) b.y = -b.r;
        if (b.y > H + b.r) b.y = H + b.r;
        b.rr = b.r * (1 + 0.08 * Math.sin(this.t * 0.8 + b.r));
      }
      // metaball field on low-res buffer
      const ow = this.ow, oh = this.oh, sc = this.scale, data = this.img.data;
      const bgTop = hexRgb(pal.bg[0]), bgBot = hexRgb(pal.bg[1]);
      const c1 = hexRgb(pal.c[0]), c2 = hexRgb(pal.c[1]);
      const bl = this.blobs;
      for (let y = 0; y < oh; y++) {
        const py = y * sc;
        const bt = y / oh;
        for (let x = 0; x < ow; x++) {
          const px = x * sc;
          let f = 0;
          for (let i = 0; i < bl.length; i++) {
            const dx = px - bl[i].x, dy = py - bl[i].y;
            f += (bl[i].rr * bl[i].rr) / (dx * dx + dy * dy + 1);
          }
          const idx = (y * ow + x) * 4;
          let r, g, b;
          if (f > 1) {
            const k = clamp((f - 1) * 0.8, 0, 1);
            const vt = py / H;
            r = c1[0] + (c2[0] - c1[0]) * vt; g = c1[1] + (c2[1] - c1[1]) * vt; b = c1[2] + (c2[2] - c1[2]) * vt;
            const sh = 0.75 + 0.35 * k;
            r *= sh; g *= sh; b *= sh;
          } else {
            const edge = clamp((f - 0.8) / 0.2, 0, 1);
            r = bgTop[0] + (bgBot[0] - bgTop[0]) * bt; g = bgTop[1] + (bgBot[1] - bgTop[1]) * bt; b = bgTop[2] + (bgBot[2] - bgTop[2]) * bt;
            r += (c1[0] - r) * edge * 0.5; g += (c1[1] - g) * edge * 0.5; b += (c1[2] - b) * edge * 0.5;
          }
          data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = 255;
        }
      }
      this.octx.putImageData(this.img, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.off, 0, 0, ow, oh, 0, 0, W, H);
      // glass frame shading
      const vg = ctx.createLinearGradient(0, 0, W, 0);
      vg.addColorStop(0, 'rgba(0,0,0,.45)'); vg.addColorStop(0.12, 'rgba(0,0,0,0)'); vg.addColorStop(0.88, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      const capH = Math.max(18, H * 0.05);
      const cap = ctx.createLinearGradient(0, 0, 0, capH);
      cap.addColorStop(0, '#c9ccd6'); cap.addColorStop(0.5, '#7d8190'); cap.addColorStop(1, '#3a3d48');
      ctx.fillStyle = cap; ctx.fillRect(0, 0, W, capH);
      ctx.save(); ctx.translate(0, H); ctx.scale(1, -1); ctx.fillStyle = cap; ctx.fillRect(0, 0, W, capH * 1.3); ctx.restore();
      drawRipples('rgba(255,255,255,');
    },
    tap(x, y) {
      ripples.push({ x, y, r: 3, a: 0.6 });
      for (const b of this.blobs) { const d = Math.hypot(b.x - x, b.y - y); if (d < 200) { b.vx += (b.x - x) / (d + 1) * 40; b.vy += (b.y - y) / (d + 1) * 40; } }
    },
  };

  // 7. OCEAN HORIZON
  impl.ocean = {
    init() { this.t = 0; this.stars = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random() * 0.45, r: rand(0.4, 1.4) })); this.birds = Array.from({ length: 4 }, () => ({ x: Math.random(), y: rand(0.15, 0.35), s: rand(0.6, 1.2), p: rand(0, TAU) })); },
    resize() {},
    frame(dt, P, pal) {
      this.t += dt * P.speed;
      const t = this.t;
      const horizon = H * 0.55 + (pointer.y - 0.5) * 20;
      const px = (pointer.x - 0.5) * 30;
      const night = pal.name === 'Moonlit Sea';
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, pal.bg[0]); sky.addColorStop(1, pal.bg[1]);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon + 1);
      if (night) { ctx.fillStyle = '#fff'; for (const s of this.stars) { ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
      // sun / moon
      const sx = W * 0.5 + px, sy = horizon - H * 0.06, sr = Math.min(W, H) * 0.11;
      const sg = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 3);
      sg.addColorStop(0, rgba(night ? '#dfe8ff' : '#ffe2a8', 0.6)); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, sr * 3, 0, TAU); ctx.fill();
      const disc = ctx.createLinearGradient(0, sy - sr, 0, sy + sr);
      disc.addColorStop(0, night ? '#f4f7ff' : '#fff1b8'); disc.addColorStop(1, night ? '#c8d4f0' : pal.c[0]);
      ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
      // birds by day
      if (!night) {
        ctx.strokeStyle = 'rgba(30,20,40,.6)'; ctx.lineWidth = 1.6;
        for (const b of this.birds) {
          const x = ((b.x + t * 0.01 * b.s) % 1.1) * W - W * 0.05, y = b.y * H + Math.sin(t + b.p) * 6;
          const f = Math.sin(t * 6 + b.p) * 5;
          ctx.beginPath(); ctx.moveTo(x - 10, y + f); ctx.quadraticCurveTo(x - 4, y - 4, x, y); ctx.quadraticCurveTo(x + 4, y - 4, x + 10, y + f); ctx.stroke();
        }
      }
      // sea
      const layers = 22;
      const ampBase = H * 0.012 * P.density;
      for (let i = 0; i <= layers; i++) {
        const k = i / layers;
        const y = horizon + Math.pow(k, 1.6) * (H - horizon);
        const amp = ampBase * (0.3 + k * 3);
        ctx.fillStyle = mixHex(pal.c[2], pal.c[0], (1 - k) * 0.35);
        if (i > 0) ctx.fillStyle = mixHex(ctx.fillStyle.startsWith('rgb') ? pal.c[2] : pal.c[2], pal.c[1], 0.2 + 0.3 * Math.sin(i));
        ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W + 10; x += 10) {
          const yy = y + Math.sin(x * 0.01 + t * (0.8 + k) + i * 0.7) * amp + Math.sin(x * 0.023 - t * 0.6 + i) * amp * 0.5;
          ctx.lineTo(x, yy);
        }
        ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
        // crest highlight
        ctx.strokeStyle = rgba('#ffffff', 0.05 + k * 0.08);
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= W + 10; x += 10) {
          const yy = y + Math.sin(x * 0.01 + t * (0.8 + k) + i * 0.7) * amp + Math.sin(x * 0.023 - t * 0.6 + i) * amp * 0.5;
          if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      // reflection path
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const k = i / 26;
        const y = horizon + k * (H - horizon) * 0.9;
        const w = sr * (0.6 + k * 1.6) * (0.6 + 0.4 * Math.sin(t * 2 + i));
        ctx.fillStyle = rgba(night ? '#dfe8ff' : '#ffd9a0', 0.12 * (1 - k));
        ctx.fillRect(sx - w / 2 + Math.sin(t * 1.5 + i) * 10, y, w, 3 + k * 4);
      }
      ctx.globalCompositeOperation = 'source-over';
      drawRipples('rgba(255,255,255,');
    },
    tap(x, y) { ripples.push({ x, y, r: 3, a: 0.7 }); },
  };

  // 8. NEON GRID
  impl.grid = {
    init() { this.t = 0; this.off = 0; this.stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * 0.5, r: rand(0.4, 1.3) })); },
    resize() {},
    frame(dt, P, pal) {
      this.t += dt;
      this.off = (this.off + dt * P.speed * 0.5) % 1;
      const horizon = H * 0.56 + (pointer.y - 0.5) * 24;
      const px = (pointer.x - 0.5) * 40;
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, pal.bg[0]); sky.addColorStop(1, pal.bg[1]);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      for (const s of this.stars) { ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(s.x * W + px * 0.2, s.y * horizon, s.r, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      // sun
      const sx = W / 2 + px, sy = horizon - H * 0.02, sr = Math.min(W, H) * 0.2;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, horizon); ctx.clip();
      const sg = ctx.createLinearGradient(0, sy - sr, 0, sy + sr);
      sg.addColorStop(0, pal.c[2]); sg.addColorStop(0.55, pal.c[0]); sg.addColorStop(1, pal.c[1]);
      ctx.shadowColor = pal.c[0]; ctx.shadowBlur = 40 * P.density;
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = pal.bg[1];
      for (let i = 0; i < 7; i++) { const yy = sy + sr * (0.05 + i * 0.14); ctx.fillRect(sx - sr, yy, sr * 2, 2 + i * 1.4); }
      ctx.restore();
      // mountains
      ctx.fillStyle = rgba(pal.bg[0], 0.9);
      ctx.beginPath(); ctx.moveTo(0, horizon);
      for (let x = 0; x <= W; x += 12) ctx.lineTo(x, horizon - (Math.abs(Math.sin(x * 0.006 + 2)) * 0.6 + Math.abs(Math.sin(x * 0.017)) * 0.4) * H * 0.12);
      ctx.lineTo(W, horizon); ctx.closePath(); ctx.fill();
      // ground
      const grd = ctx.createLinearGradient(0, horizon, 0, H);
      grd.addColorStop(0, pal.bg[1]); grd.addColorStop(1, pal.bg[0]);
      ctx.fillStyle = grd; ctx.fillRect(0, horizon, W, H - horizon);
      // grid
      ctx.strokeStyle = pal.c[1]; ctx.shadowColor = pal.c[1]; ctx.shadowBlur = 10 * P.density; ctx.lineWidth = 1.5;
      const vx = W / 2 + px * 1.5;
      const cols = 24;
      for (let i = -cols; i <= cols; i++) {
        const xb = vx + i * (W / 10);
        ctx.beginPath(); ctx.moveTo(vx + i * (W / 90), horizon); ctx.lineTo(xb, H); ctx.stroke();
      }
      const rows = 18;
      for (let i = 0; i < rows; i++) {
        const k = ((i + this.off) / rows);
        const y = horizon + Math.pow(k, 2.2) * (H - horizon);
        ctx.globalAlpha = 0.35 + 0.65 * k;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      // horizon glow line
      ctx.strokeStyle = pal.c[0]; ctx.shadowColor = pal.c[0]; ctx.shadowBlur = 18; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(W, horizon); ctx.stroke(); ctx.shadowBlur = 0;
      drawRipples(rgba(pal.c[0], 1).replace(/,1\)$/, ','));
    },
    tap(x, y) { ripples.push({ x, y, r: 3, a: 0.9 }); },
  };

  // 9. SNOWFALL CABIN
  impl.snow = {
    init() { this.flakes = []; this.t = 0; this.stars = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random() * 0.6, r: rand(0.4, 1.3) })); this.smoke = []; },
    resize() { this.flakes = []; },
    mk(any) { return { x: Math.random() * W, y: any ? Math.random() * H : -10, r: rand(1, 3.6), v: rand(20, 60), p: rand(0, TAU), layer: Math.random() }; },
    frame(dt, P, pal) {
      this.t += dt;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, pal.bg[0]); sky.addColorStop(1, pal.bg[1]);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      const px = (pointer.x - 0.5);
      ctx.fillStyle = '#fff';
      for (const s of this.stars) { ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(s.x * W + px * 6, s.y * H, s.r, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      // moon
      ctx.fillStyle = 'rgba(240,245,255,.9)'; ctx.beginPath(); ctx.arc(W * 0.8 + px * 10, H * 0.16, Math.min(W, H) * 0.05, 0, TAU); ctx.fill();
      const ground = H * 0.78;
      // far hills
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      ctx.beginPath(); ctx.moveTo(0, ground);
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x + px * 10, ground - 40 - Math.sin(x * 0.004) * 40 - Math.sin(x * 0.011) * 15);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
      // pines
      const pine = (x, y, h, col) => {
        ctx.fillStyle = col;
        for (let k = 0; k < 3; k++) { const yy = y - h * (k * 0.25); const w = h * (0.36 - k * 0.08); ctx.beginPath(); ctx.moveTo(x, yy - h * 0.45); ctx.lineTo(x - w, yy); ctx.lineTo(x + w, yy); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = '#2a1a12'; ctx.fillRect(x - h * 0.03, y, h * 0.06, h * 0.1);
      };
      for (let i = 0; i < 9; i++) { const x = (i / 8) * W + px * 14; pine(x, ground + 10, 90 + (i % 3) * 30, '#0d2230'); }
      // cabin
      const cw = Math.min(W * 0.42, 380), ch = cw * 0.55;
      const cx = W * 0.5 + px * 20, cy = ground + 20;
      ctx.fillStyle = '#3b2418'; ctx.fillRect(cx - cw / 2, cy - ch, cw, ch);
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2;
      for (let y = cy - ch + 12; y < cy; y += 14) { ctx.beginPath(); ctx.moveTo(cx - cw / 2, y); ctx.lineTo(cx + cw / 2, y); ctx.stroke(); }
      // roof
      ctx.fillStyle = '#1d1410';
      ctx.beginPath(); ctx.moveTo(cx - cw * 0.6, cy - ch + 4); ctx.lineTo(cx, cy - ch - cw * 0.32); ctx.lineTo(cx + cw * 0.6, cy - ch + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e9f1ff';
      ctx.beginPath(); ctx.moveTo(cx - cw * 0.62, cy - ch + 2); ctx.quadraticCurveTo(cx - cw * 0.3, cy - ch - cw * 0.2, cx, cy - ch - cw * 0.34); ctx.quadraticCurveTo(cx + cw * 0.3, cy - ch - cw * 0.2, cx + cw * 0.62, cy - ch + 2); ctx.lineTo(cx + cw * 0.56, cy - ch + 12); ctx.quadraticCurveTo(cx, cy - ch - cw * 0.24, cx - cw * 0.56, cy - ch + 12); ctx.closePath(); ctx.fill();
      // chimney + smoke
      ctx.fillStyle = '#2a1c16'; ctx.fillRect(cx + cw * 0.25, cy - ch - cw * 0.28, cw * 0.08, cw * 0.2);
      if (Math.random() < dt * 3) this.smoke.push({ x: cx + cw * 0.29, y: cy - ch - cw * 0.28, r: 6, life: 0 });
      for (let i = this.smoke.length - 1; i >= 0; i--) {
        const s = this.smoke[i]; s.life += dt; if (s.life > 6) { this.smoke.splice(i, 1); continue; }
        s.y -= 18 * dt; s.x += (10 + Math.sin(s.life) * 8) * dt + px * 10 * dt; s.r += 4 * dt;
        ctx.fillStyle = 'rgba(220,225,240,' + (0.18 * (1 - s.life / 6)) + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
      }
      // windows
      const flick = 0.85 + 0.15 * Math.sin(this.t * 7) * Math.sin(this.t * 3.1);
      const win = (x, y, w, h) => {
        const gl = ctx.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w * 2.2);
        gl.addColorStop(0, 'rgba(255,190,90,' + 0.45 * flick + ')'); gl.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = gl; ctx.fillRect(x - w * 2, y - h * 2, w * 5, h * 5);
        ctx.fillStyle = 'rgba(255,200,110,' + flick + ')'; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
        ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
      };
      win(cx - cw * 0.38, cy - ch * 0.72, cw * 0.22, ch * 0.38);
      win(cx + cw * 0.16, cy - ch * 0.72, cw * 0.22, ch * 0.38);
      // door
      ctx.fillStyle = '#22140d'; ctx.fillRect(cx - cw * 0.07, cy - ch * 0.55, cw * 0.14, ch * 0.55);
      ctx.fillStyle = '#e0b060'; ctx.beginPath(); ctx.arc(cx + cw * 0.04, cy - ch * 0.27, 2.5, 0, TAU); ctx.fill();
      // snow ground
      ctx.fillStyle = '#e6eefc';
      ctx.beginPath(); ctx.moveTo(0, ground + 30);
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, ground + 26 + Math.sin(x * 0.01) * 8);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
      // flakes
      const target = Math.round(260 * P.density * Math.min(1.5, (W * H) / 700000 + 0.5));
      while (this.flakes.length < target) this.flakes.push(this.mk(true));
      if (this.flakes.length > target) this.flakes.length = target;
      const wind = Math.sin(this.t * 0.3) * 20 + px * 60;
      for (const f of this.flakes) {
        f.y += f.v * dt * P.speed * (0.6 + f.layer);
        f.x += (wind * (0.4 + f.layer) + Math.sin(this.t + f.p) * 12) * dt;
        if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
        if (f.x > W + 5) f.x = -5; if (f.x < -5) f.x = W + 5;
        ctx.fillStyle = rgba(pal.c[0], 0.45 + f.layer * 0.5);
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.6 + f.layer * 0.6), 0, TAU); ctx.fill();
      }
      drawRipples('rgba(255,255,255,');
    },
    tap(x, y) {
      ripples.push({ x, y, r: 3, a: 0.6 });
      for (let i = 0; i < 30; i++) this.flakes.push({ x: x + rand(-30, 30), y: y + rand(-30, 30), r: rand(1.5, 4), v: rand(30, 90), p: rand(0, TAU), layer: Math.random() });
    },
  };

  // 10. MANDALA
  impl.mandala = {
    init() { this.t = 0; this.pulses = []; this.rot = 0; },
    resize() {},
    frame(dt, P, pal) {
      this.t += dt;
      const bg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
      bg.addColorStop(0, pal.bg[1]); bg.addColorStop(1, pal.bg[0]);
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      const cx = W / 2 + (pointer.x - 0.5) * 30, cy = H / 2 + (pointer.y - 0.5) * 30;
      const R = Math.min(W, H) * 0.46;
      const sym = 6 + Math.round(6 * P.density);
      this.rot += dt * 0.08 * P.speed;
      const rings = 5;
      ctx.lineWidth = 1.6;
      for (let r = rings; r >= 1; r--) {
        const rr = R * (r / rings);
        const dir = r % 2 ? 1 : -1;
        const col = pal.c[r % pal.c.length];
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(this.rot * dir * (1 + r * 0.2) + (pointer.x - 0.5) * 0.3);
        ctx.strokeStyle = rgba(col, 0.75); ctx.shadowColor = col; ctx.shadowBlur = 8;
        for (let i = 0; i < sym; i++) {
          ctx.rotate(TAU / sym);
          ctx.beginPath();
          const wob = 1 + 0.08 * Math.sin(this.t * 0.6 * P.speed + r);
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(rr * 0.35, -rr * 0.32 * wob, rr * 0.8, -rr * 0.22, rr * wob, 0);
          ctx.bezierCurveTo(rr * 0.8, rr * 0.22, rr * 0.35, rr * 0.32 * wob, 0, 0);
          ctx.stroke();
          ctx.beginPath(); ctx.arc(rr * 0.72, 0, rr * 0.07, 0, TAU); ctx.stroke();
          if (r > 2) { ctx.beginPath(); ctx.arc(rr * 1.02, 0, 2.2, 0, TAU); ctx.fillStyle = rgba(col, 0.9); ctx.fill(); }
        }
        ctx.restore();
      }
      ctx.shadowBlur = 0;
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i]; p.r += dt * 160; p.a -= dt * 0.6;
        if (p.a <= 0) { this.pulses.splice(i, 1); continue; }
        ctx.strokeStyle = rgba(pal.c[i % pal.c.length], p.a); ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k <= sym * 2; k++) { const a = (k / (sym * 2)) * TAU + this.rot; const rad = p.r * (k % 2 ? 0.9 : 1); const x = p.x + Math.cos(a) * rad, y = p.y + Math.sin(a) * rad; if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.closePath(); ctx.stroke();
      }
    },
    tap(x, y) { this.pulses.push({ x, y, r: 6, a: 0.9 }); this.rot += 0.2; },
  };

  function drawRipples(prefix) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.r += 2.4; r.a -= 0.014;
      if (r.a <= 0) { ripples.splice(i, 1); continue; }
      if (r.r <= 0) continue;
      ctx.strokeStyle = prefix + r.a.toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.6, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = prefix + (r.a * 0.5).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.7, r.r * 0.42, 0, 0, TAU); ctx.stroke();
    }
  }

  let current = null;
  let currentId = '';
  let sceneFade = 1;
  function setScene(id, instant) {
    const def = sceneById(id);
    S.scene = def.id; save();
    currentId = def.id;
    current = impl[def.id];
    current.init(); current.resize();
    ripples.length = 0;
    if (!instant) sceneFade = 0;
    $('#badgeName').textContent = def.name;
    renderSceneUI();
    renderTune();
  }

  let last = performance.now();
  let paused = false;
  let fpsAcc = 0, fpsN = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused && current) {
      fpsAcc += dt; fpsN++;
      const tune = tuneOf(currentId);
      const def = sceneById(currentId);
      let palIdx = tune.palette;
      if (!isPro() && palIdx > 0) palIdx = 0;
      const pal = def.palettes[palIdx] || def.palettes[0];
      const P = { speed: tune.speed / 100, density: tune.density / 100 };
      pointer.x += (pointer.tx - pointer.x) * 0.08; pointer.y += (pointer.ty - pointer.y) * 0.08;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.globalAlpha = 1;
      try { current.frame(dt, P, pal); } catch (e) { if (!current.failed) { current.failed = true; console.error(e); } }
      const b = tune.bright / 100;
      if (b < 1) { ctx.fillStyle = 'rgba(0,0,0,' + (1 - b) + ')'; ctx.fillRect(0, 0, W, H); }
      else if (b > 1) { ctx.fillStyle = 'rgba(255,255,255,' + (b - 1) * 0.6 + ')'; ctx.fillRect(0, 0, W, H); }
      if (sceneFade < 1) { sceneFade = Math.min(1, sceneFade + dt * 1.4); ctx.fillStyle = 'rgba(0,0,0,' + (1 - sceneFade) + ')'; ctx.fillRect(0, 0, W, H); }
      updateTimers(dt);
    }
    requestAnimationFrame(loop);
  }

  /* ---------------- pointer interaction ---------------- */
  function canvasPos(e) { return { x: e.clientX, y: e.clientY }; }
  canvas.addEventListener('pointermove', (e) => {
    const p = canvasPos(e); pointer.tx = p.x / W; pointer.ty = p.y / H; pointer.active = true;
    if (S.interact && current && current.move) current.move(p.x, p.y);
    if (!document.body.classList.contains('ui-visible')) showUI();
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = canvasPos(e); pointer.down = true; pointer.tx = p.x / W; pointer.ty = p.y / H; pointer.active = true;
    if (S.interact && current && current.tap) current.tap(p.x, p.y);
  });
  window.addEventListener('pointerup', () => { pointer.down = false; });
  canvas.addEventListener('pointerleave', () => { pointer.active = false; });
  canvas.addEventListener('click', () => {
    if (!document.body.classList.contains('ui-visible')) { showUI(); return; }
    if (S.autoHide) { clearTimeout(hideTimer); hideUI(); }
  });

  /* ---------------- audio mixer ---------------- */
  const Mix = {
    ctx: null, master: null, fade: null, layers: {}, white: null, brown: null, pink: null,
    ensure() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return true; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = S.master / 100;
        this.fade = this.ctx.createGain(); this.fade.gain.value = 1;
        this.master.connect(this.fade).connect(this.ctx.destination);
        return true;
      } catch (e) { return false; }
    },
    buf(kind) {
      if (this[kind]) return this[kind];
      const len = this.ctx.sampleRate * 4;
      const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = b.getChannelData(0);
      if (kind === 'white') { for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
      else if (kind === 'brown') { let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } }
      else { let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; } }
      this[kind] = b; return b;
    },
    src(kind) { const s = this.ctx.createBufferSource(); s.buffer = this.buf(kind); s.loop = true; s.start(); return s; },
    start(id) {
      if (!this.ensure() || this.layers[id]) return;
      const ctx = this.ctx;
      const g = ctx.createGain(); g.gain.value = 0; g.connect(this.master);
      const L = { gain: g, nodes: [], timers: [] };
      this.layers[id] = L;
      if (id === 'rain') {
        const s = this.src('pink'); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 400;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000;
        const rg = ctx.createGain(); rg.gain.value = 0.6;
        s.connect(hp).connect(lp).connect(rg).connect(g); L.nodes.push(s);
        const drop = () => { if (!this.layers[id]) return; this.blip(g, rand(2000, 5000), 0.04); L.timers.push(setTimeout(drop, rand(40, 200))); };
        drop();
      } else if (id === 'fire') {
        const s = this.src('brown'); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
        const fg = ctx.createGain(); fg.gain.value = 0.7; s.connect(lp).connect(fg).connect(g); L.nodes.push(s);
        const cr = () => { if (!this.layers[id]) return; this.crackle(g); L.timers.push(setTimeout(cr, rand(30, 350))); };
        cr();
      } else if (id === 'wind') {
        const s = this.src('brown'); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.7;
        const wg = ctx.createGain(); wg.gain.value = 1.1;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 250; lfo.connect(lg).connect(bp.frequency); lfo.start();
        const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.11; const lg2 = ctx.createGain(); lg2.gain.value = 0.45; lfo2.connect(lg2).connect(wg.gain); lfo2.start();
        s.connect(bp).connect(wg).connect(g); L.nodes.push(s, lfo, lfo2);
      } else if (id === 'drone') {
        const dg = ctx.createGain(); dg.gain.value = 0.22; dg.connect(g);
        [55, 55.6, 82.5, 110.3].forEach((f, i) => {
          const o = ctx.createOscillator(); o.type = i === 3 ? 'triangle' : 'sine'; o.frequency.value = f;
          const og = ctx.createGain(); og.gain.value = i === 3 ? 0.25 : 0.6;
          o.connect(og).connect(dg); o.start(); L.nodes.push(o);
        });
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
        dg.disconnect(); dg.connect(lp).connect(g);
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05; const lg = ctx.createGain(); lg.gain.value = 120; lfo.connect(lg).connect(lp.frequency); lfo.start(); L.nodes.push(lfo);
      } else if (id === 'waves') {
        const s = this.src('brown'); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
        const wg = ctx.createGain(); wg.gain.value = 0.5;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09; const lg = ctx.createGain(); lg.gain.value = 0.42; lfo.connect(lg).connect(wg.gain); lfo.start();
        const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.09; const lg2 = ctx.createGain(); lg2.gain.value = 500; lfo2.connect(lg2).connect(lp.frequency); lfo2.start();
        s.connect(lp).connect(wg).connect(g); L.nodes.push(s, lfo, lfo2);
      } else if (id === 'chimes') {
        const ch = () => {
          if (!this.layers[id]) return;
          const n = 1 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n; i++) L.timers.push(setTimeout(() => { if (this.layers[id]) this.chimeNote(g); }, i * rand(80, 260)));
          L.timers.push(setTimeout(ch, rand(1800, 5200)));
        };
        L.timers.push(setTimeout(ch, 400));
      }
      this.applyLevel(id);
    },
    stop(id) {
      const L = this.layers[id]; if (!L) return;
      delete this.layers[id];
      L.timers.forEach((t) => clearTimeout(t));
      try { L.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); } catch (e) {}
      setTimeout(() => { L.nodes.forEach((n) => { try { n.stop(); } catch (e) {} }); try { L.gain.disconnect(); } catch (e) {} }, 900);
    },
    applyLevel(id) { const L = this.layers[id]; if (L) L.gain.gain.setTargetAtTime((S.mix[id] || 0) / 100, this.ctx.currentTime, 0.1); },
    sync() {
      SOUND_LAYERS.forEach((l) => {
        const v = S.mix[l.id] || 0;
        const allowed = l.free || isPro();
        if (v > 0 && allowed) { if (this.ctx || this.ensure()) { this.start(l.id); this.applyLevel(l.id); } }
        else this.stop(l.id);
      });
      if (this.master) this.master.gain.setTargetAtTime(S.master / 100, this.ctx.currentTime, 0.05);
    },
    blip(dest, f, v) {
      const ctx = this.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.05);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      o.connect(g).connect(dest); o.start(t); o.stop(t + 0.08);
    },
    crackle(dest) {
      const ctx = this.ctx, t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = this.buf('white');
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rand(1200, 5000); bp.Q.value = 2;
      const g = ctx.createGain(); const d = rand(0.01, 0.05);
      g.gain.setValueAtTime(rand(0.06, 0.3), t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(bp).connect(g).connect(dest); s.start(t, Math.random() * 3, d + 0.02);
    },
    chimeNote(dest) {
      const ctx = this.ctx, t = ctx.currentTime;
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];
      const f = scale[Math.floor(Math.random() * scale.length)];
      [[1, 0.16], [2.76, 0.05], [5.4, 0.025]].forEach(([m, v]) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m;
        const g = ctx.createGain(); const dur = rand(2.5, 4.5) / Math.sqrt(m);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.1);
      });
    },
  };
  const anySound = () => SOUND_LAYERS.some((l) => (S.mix[l.id] || 0) > 0);

  /* ---------------- auto-off timer ---------------- */
  const timer = { minutes: 0, endAt: 0, ended: false };
  function startTimer(min) {
    timer.minutes = min; timer.ended = false;
    $('#fade').style.opacity = '0'; $('#ended').hidden = true; paused = false;
    if (Mix.fade) Mix.fade.gain.setTargetAtTime(1, Mix.ctx.currentTime, 0.3);
    if (min > 0) { timer.endAt = Date.now() + min * 60000; toast('Auto-off in ' + min + ' minutes'); }
    updateTimerUI();
  }
  function fmtLeft(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); const m = Math.floor(s / 60); return m + ':' + pad(s % 60); }
  function updateTimers() {
    if (timer.minutes > 0 && !timer.ended) {
      const left = timer.endAt - Date.now();
      const fadeWin = Math.min(20000, timer.minutes * 60000 * 0.25);
      if (left <= fadeWin) {
        const k = clamp(1 - left / fadeWin, 0, 1);
        $('#fade').style.opacity = String(k * 0.92);
        if (Mix.fade) Mix.fade.gain.setTargetAtTime(1 - k, Mix.ctx.currentTime, 0.2);
      }
      if (left <= 0) {
        timer.ended = true; paused = true;
        $('#fade').style.opacity = '1'; $('#ended').hidden = false;
        SOUND_LAYERS.forEach((l) => Mix.stop(l.id));
        showUI();
      }
      const txt = fmtLeft(left);
      if ($('#timerLeft').textContent !== txt) { $('#timerLeft').textContent = 'Auto-off ' + txt; $('#timerStatus').textContent = timer.ended ? 'Timer finished' : 'Turning off in ' + txt; }
    }
    // slideshow
    if (S.slideshow && !timer.ended) {
      if (!slide.next) slide.next = Date.now() + S.slideMin * 60000;
      if (Date.now() >= slide.next) {
        slide.next = Date.now() + S.slideMin * 60000;
        const pool = SCENES.filter((s) => s.free || isPro());
        const i = pool.findIndex((s) => s.id === currentId);
        setScene(pool[(i + 1) % pool.length].id);
      }
    }
  }
  const slide = { next: 0 };
  function updateTimerUI() {
    $('#timerPill').hidden = !(timer.minutes > 0 && !timer.ended);
    $$('#timerGrid button').forEach((b) => b.classList.toggle('active', +b.dataset.min === timer.minutes && !timer.ended));
    if (!(timer.minutes > 0)) $('#timerStatus').textContent = 'Timer is off';
  }

  /* ---------------- clock overlay ---------------- */
  const clockEl = $('#clockOverlay');
  function renderClock() {
    const d = new Date();
    let h = d.getHours(); let ap = '';
    if (!S.h24) { ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; }
    const t = $('#coTime');
    const hh = S.h24 ? pad(h) : String(h);
    const parts = [hh, pad(d.getMinutes())];
    if (S.clockSec) parts.push(pad(d.getSeconds()));
    if (S.clockStyle === 'flip') {
      t.innerHTML = parts.map((p) => p.split('').map((c) => '<span class="fd">' + c + '</span>').join('')).join('<span class="fc">:</span>') + (ap ? '<small>' + ap + '</small>' : '');
    } else {
      t.innerHTML = parts.join(':') + (ap ? '<small>' + ap + '</small>' : '');
    }
    const cd = $('#coDate');
    cd.hidden = !S.clockDate;
    cd.textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  }
  function applyClock() {
    clockEl.hidden = !S.clock;
    ['minimal', 'bold', 'outline', 'glass', 'flip', 'neon'].forEach((s) => clockEl.classList.toggle('clock-style-' + s, S.clockStyle === s));
    ['sans', 'serif', 'mono', 'rounded'].forEach((s) => clockEl.classList.toggle('clock-font-' + s, S.clockFont === s));
    clockEl.style.setProperty('--clock-size', String(S.clockSize / 100));
    clockEl.style.opacity = String(S.clockBright / 100);
    $('#btnClock').classList.toggle('on', !!S.clock);
    positionClock();
    renderClock();
    $$('#styleGrid button').forEach((b) => {
      b.classList.toggle('active', b.dataset.style === S.clockStyle);
      const locked = !FREE_STYLES.includes(b.dataset.style) && !isPro();
      let chip = $('.pro-chip', b); if (locked && !chip) { chip = document.createElement('span'); chip.className = 'pro-chip'; chip.textContent = 'PRO'; b.appendChild(chip); } if (!locked && chip) chip.remove();
    });
    $$('#segClockFont button').forEach((b) => b.classList.toggle('active', b.dataset.cfont === S.clockFont));
    $$('#segHour button').forEach((b) => b.classList.toggle('active', (b.dataset.h24 === 'true') === !!S.h24));
    $$('#posGrid button').forEach((b) => b.classList.toggle('active', b.dataset.pos === S.clockAnchor));
  }
  function positionClock() {
    if (clockEl.hidden) return;
    const w = clockEl.offsetWidth, h = clockEl.offsetHeight;
    let x, y;
    if (S.clockPos) { x = S.clockPos.x * (window.innerWidth - w); y = S.clockPos.y * (window.innerHeight - h); }
    else {
      const a = S.clockAnchor || 'mc';
      const col = a[1], row = a[0];
      x = col === 'l' ? window.innerWidth * 0.06 : col === 'r' ? window.innerWidth * 0.94 - w : (window.innerWidth - w) / 2;
      y = row === 't' ? window.innerHeight * 0.12 : row === 'b' ? window.innerHeight * 0.8 - h : (window.innerHeight - h) / 2;
    }
    x = clamp(x, 0, Math.max(0, window.innerWidth - w)); y = clamp(y, 0, Math.max(0, window.innerHeight - h));
    clockEl.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  }
  // dragging
  (() => {
    let drag = null;
    clockEl.addEventListener('pointerdown', (e) => {
      const r = clockEl.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      clockEl.classList.add('dragging');
      try { clockEl.setPointerCapture(e.pointerId); } catch (err) {}
      showUI();
      e.stopPropagation();
    });
    clockEl.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const w = clockEl.offsetWidth, h = clockEl.offsetHeight;
      const x = clamp(e.clientX - drag.dx, 0, Math.max(0, window.innerWidth - w));
      const y = clamp(e.clientY - drag.dy, 0, Math.max(0, window.innerHeight - h));
      S.clockPos = { x: window.innerWidth - w > 0 ? x / (window.innerWidth - w) : 0, y: window.innerHeight - h > 0 ? y / (window.innerHeight - h) : 0 };
      S.clockAnchor = '';
      clockEl.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    });
    const end = () => { if (drag) { drag = null; clockEl.classList.remove('dragging'); save(); $$('#posGrid button').forEach((b) => b.classList.remove('active')); } };
    clockEl.addEventListener('pointerup', end);
    clockEl.addEventListener('pointercancel', end);
    clockEl.addEventListener('click', (e) => e.stopPropagation());
  })();

  /* ---------------- UI rendering ---------------- */
  function thumbStyle(def, idx = 0) {
    const p = def.palettes[idx];
    const c = p.c;
    const map = {
      aurora: 'radial-gradient(120% 60% at 30% 40%, ' + c[0] + ' 0%, transparent 60%), radial-gradient(100% 50% at 70% 55%, ' + c[2] + ' 0%, transparent 60%), linear-gradient(' + p.bg[0] + ',' + p.bg[1] + ')',
      starfield: 'radial-gradient(circle at 30% 30%, #fff 0 1.5px, transparent 2px), radial-gradient(circle at 70% 60%, #fff 0 1px, transparent 2px), radial-gradient(circle at 50% 80%, #fff 0 1.5px, transparent 2px), radial-gradient(' + p.bg[1] + ',' + p.bg[0] + ')',
      rain: 'radial-gradient(circle at 30% 40%, ' + c[0] + ' 0%, transparent 30%), radial-gradient(circle at 70% 60%, ' + c[1] + ' 0%, transparent 30%), linear-gradient(' + p.bg[0] + ',' + p.bg[1] + ')',
      fireplace: 'radial-gradient(60% 60% at 50% 90%, ' + c[0] + ' 0%, ' + c[1] + ' 30%, transparent 70%), linear-gradient(' + p.bg[0] + ',' + p.bg[1] + ')',
      koi: 'radial-gradient(ellipse at 40% 50%, #ff8a3a 0 8%, transparent 9%), radial-gradient(ellipse at 65% 35%, #fff 0 6%, transparent 7%), linear-gradient(' + p.bg[0] + ',' + p.bg[1] + ')',
      lava: 'radial-gradient(circle at 50% 65%, ' + c[0] + ' 0 18%, transparent 19%), radial-gradient(circle at 45% 30%, ' + c[1] + ' 0 12%, transparent 13%), linear-gradient(' + p.bg[0] + ',' + p.bg[1] + ')',
      ocean: 'linear-gradient(' + p.bg[0] + ' 0 50%, ' + c[1] + ' 50% 100%)',
      grid: 'linear-gradient(transparent 55%, ' + c[1] + ' 56%, transparent 57%), radial-gradient(circle at 50% 50%, ' + c[0] + ' 0 18%, transparent 19%), linear-gradient(' + p.bg[0] + ',' + p.bg[1] + ')',
      snow: 'radial-gradient(circle at 20% 30%, #fff 0 2px, transparent 3px), radial-gradient(circle at 60% 20%, #fff 0 2px, transparent 3px), linear-gradient(' + p.bg[0] + ' 0 75%, #e6eefc 75%)',
      mandala: 'repeating-conic-gradient(' + c[0] + ' 0 8deg, transparent 8deg 30deg), radial-gradient(' + p.bg[1] + ',' + p.bg[0] + ')',
    };
    return map[def.id] || p.bg[0];
  }
  function buildSceneUI() {
    $('#sceneGrid').innerHTML = SCENES.map((s) => '<button class="scene-card" data-scene="' + s.id + '"><span class="scene-thumb" style="background:' + thumbStyle(s) + '"></span><span>' + s.name + '</span></button>').join('');
    $('#sceneStrip').innerHTML = SCENES.map((s) => '<button class="scene-chip" data-scene="' + s.id + '"><span class="chip-thumb" style="background:' + thumbStyle(s) + '"></span><span>' + s.name + '</span></button>').join('');
    $('#presetGrid').innerHTML = PRESETS.map((p, i) => '<button class="preset-card" data-preset="' + i + '"><b>' + p.name + '</b><small>' + sceneById(p.scene).name + '</small></button>').join('');
    const mx = $('#mixer');
    mx.innerHTML = SOUND_LAYERS.map((l) => '<div class="mix-row" data-layer="' + l.id + '"><span class="mix-ico">' + l.ico + '</span><label class="mix-main"><span>' + l.name + '</span><input type="range" min="0" max="100" step="1" aria-label="' + l.name + ' level"></label><output></output></div>').join('');
  }
  function renderSceneUI() {
    $$('[data-scene]').forEach((c) => {
      const s = sceneById(c.dataset.scene);
      c.classList.toggle('active', s.id === currentId);
      const locked = !s.free && !isPro();
      if (c.classList.contains('scene-card')) {
        let chip = $('.pro-chip', c); if (locked && !chip) { chip = document.createElement('span'); chip.className = 'pro-chip'; chip.textContent = 'PRO'; c.appendChild(chip); } if (!locked && chip) chip.remove();
      } else {
        let chip = $('.chip-pro', c); if (locked && !chip) { chip = document.createElement('span'); chip.className = 'chip-pro'; chip.textContent = 'PRO'; c.appendChild(chip); } if (!locked && chip) chip.remove();
      }
    });
    $$('.preset-card').forEach((c) => {
      const p = PRESETS[+c.dataset.preset];
      const locked = !p.free && !isPro();
      let chip = $('.pro-chip', c); if (locked && !chip) { chip = document.createElement('span'); chip.className = 'pro-chip'; chip.textContent = 'PRO'; c.appendChild(chip); } if (!locked && chip) chip.remove();
    });
  }
  function renderTune() {
    const def = sceneById(currentId);
    const t = tuneOf(currentId);
    $('#tuneTitle').textContent = def.name + ' settings';
    $('#densityLabel').textContent = def.density;
    $('#optSpeed').value = t.speed; $('#outSpeed').textContent = t.speed + '%';
    $('#optDensity').value = t.density; $('#outDensity').textContent = t.density + '%';
    $('#optSceneBright').value = t.bright; $('#outSceneBright').textContent = t.bright + '%';
    $('#paletteGrid').innerHTML = def.palettes.map((p, i) => '<button class="palette-card' + (i === t.palette ? ' active' : '') + '" data-pal="' + i + '"><span class="pal-dots">' + [p.bg[1]].concat(p.c.slice(0, 3)).map((c) => '<i style="background:' + c + '"></i>').join('') + '</span><span>' + p.name + '</span>' + (i > 0 && !isPro() ? '<span class="pro-chip">PRO</span>' : '') + '</button>').join('');
  }
  function renderMixer() {
    SOUND_LAYERS.forEach((l) => {
      const row = $('.mix-row[data-layer="' + l.id + '"]');
      const v = S.mix[l.id] || 0;
      $('input', row).value = v; $('output', row).textContent = v + '%';
      row.classList.toggle('on', v > 0);
      row.classList.toggle('locked', !l.free && !isPro());
    });
    $('#optMaster').value = S.master; $('#outMaster').textContent = S.master + '%';
    $('#btnSound').classList.toggle('on', anySound());
  }
  function renderMyPresets() {
    const ul = $('#myPresets');
    if (!S.myPresets.length) { ul.innerHTML = '<li class="muted">No saved presets yet.</li>'; return; }
    ul.innerHTML = S.myPresets.map((p, i) => '<li data-i="' + i + '"><button class="pl-load">' + escapeHtml(p.name) + '<small>' + sceneById(p.scene).name + '</small></button><button class="mini-btn pl-del" aria-label="Delete preset">✕</button></li>').join('');
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function applyAll() {
    document.body.classList.toggle('pro', isPro());
    $('#bright').style.opacity = String(S.dimmer / 100);
    $('#proStatus').textContent = isPro() ? 'Pro Preview active' : 'Free plan';
    ['#optProPreview', '#optProPreview2'].forEach((s) => { $(s).checked = isPro(); });
    $('#btnWake').classList.toggle('on', !!S.wake);
    $$('#segSlide button').forEach((b) => b.classList.toggle('active', +b.dataset.slide === S.slideMin));
    renderSceneUI(); renderTune(); renderMixer(); applyClock();
  }
  function syncInputs() {
    const set = (id, v) => { $(id).checked = !!v; };
    set('#optSlideshow', S.slideshow); set('#optInteract', S.interact); set('#optClock', S.clock); set('#optClockDate', S.clockDate);
    set('#optClockSec', S.clockSec); set('#optWake', S.wake); set('#optAutoHide', S.autoHide);
    $('#optClockSize').value = S.clockSize; $('#outClockSize').textContent = S.clockSize + '%';
    $('#optClockBright').value = S.clockBright; $('#outClockBright').textContent = S.clockBright + '%';
    $('#optDimmer').value = S.dimmer; $('#outDimmer').textContent = S.dimmer + '%';
  }

  /* ---------------- panel / chrome ---------------- */
  let hideTimer = null, hintTimer = null;
  function showUI() {
    document.body.classList.add('ui-visible'); document.body.classList.remove('show-hint');
    clearTimeout(hideTimer);
    if (S.autoHide) hideTimer = setTimeout(hideUI, 6000);
  }
  function hideUI() {
    if (!$('#panel').hidden || !$('#proModal').hidden) { hideTimer = setTimeout(hideUI, 3000); return; }
    document.body.classList.remove('ui-visible');
    document.body.classList.add('show-hint');
    clearTimeout(hintTimer); hintTimer = setTimeout(() => document.body.classList.remove('show-hint'), 3000);
  }
  function openPanel(tab) { $('#panel').hidden = false; $('#scrim').hidden = false; $('#btnPanel').setAttribute('aria-expanded', 'true'); if (tab) selectTab(tab); showUI(); }
  function closePanel() { $('#panel').hidden = true; $('#scrim').hidden = true; $('#btnPanel').setAttribute('aria-expanded', 'false'); showUI(); }
  function selectTab(tab) {
    $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tab));
    $$('.tabpane').forEach((p) => { p.hidden = p.dataset.pane !== tab; });
    if (tab === 'scenes') renderMyPresets();
  }

  /* ---------------- wake / fullscreen ---------------- */
  let wakeLock = null;
  async function applyWake() {
    const supported = 'wakeLock' in navigator;
    $('#wakeNote').textContent = supported ? 'Keeps the screen on while DriftScape is open' : 'Not supported by this browser';
    try {
      if (S.wake && supported && !wakeLock && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
      else if (!S.wake && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { wakeLock = null; }
    $('#btnWake').classList.toggle('on', !!S.wake);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { applyWake(); last = performance.now(); } });
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else toast('Fullscreen is not available in this browser');
    } catch (e) { toast('Fullscreen is not available here'); }
  }
  document.addEventListener('fullscreenchange', () => $('#btnFull').classList.toggle('on', !!document.fullscreenElement));

  /* ---------------- monetization ---------------- */
  let paywallPlan = 'yearly';
  const listeners = [];
  function openPaywall(reason) { $('#proReason').textContent = reason || 'Unlock every generative scene.'; $('#proModal').hidden = false; showUI(); }
  function closePaywall() { $('#proModal').hidden = true; }
  function setPro(on) {
    S.proPreview = !!on; save();
    if (!isPro()) {
      const def = sceneById(S.scene);
      if (!def.free) setScene('aurora');
      if (!FREE_STYLES.includes(S.clockStyle)) S.clockStyle = 'minimal';
    }
    applyAll(); Mix.sync();
    listeners.forEach((cb) => { try { cb(isPro()); } catch (e) {} });
    toast(isPro() ? 'Pro Preview on — everything unlocked' : 'Pro Preview off — Free plan');
  }
  window.JonidgeMonetization = {
    app: 'drift-scape', isPro, setProPreview: setPro, showPaywall: openPaywall, hidePaywall: closePaywall,
    getSelectedPlan: () => paywallPlan,
    purchase(plan) { paywallPlan = plan || paywallPlan; setPro(true); return Promise.resolve({ ok: true, demo: true, plan: paywallPlan }); },
    restorePurchases() { toast(isPro() ? 'Restore complete: Pro Preview is active' : 'No previous purchases found in this web demo'); return Promise.resolve({ restored: isPro(), demo: true }); },
    ads: { isVisible: () => !isPro(), show() { if (!isPro()) $('#adSlot').hidden = false; }, hide() { $('#adSlot').hidden = true; } },
    onChange(cb) { if (typeof cb === 'function') listeners.push(cb); },
  };

  function chooseScene(id) {
    const def = sceneById(id);
    setScene(id);
    if (!def.free && !isPro()) openPaywall(def.name + ' is a Pro scene. Enjoy the live preview, and unlock it with Pro.');
  }
  function applyPreset(p) {
    if (!p.free && !isPro() && p.pro !== false && PRESETS.includes(p)) { /* preview allowed */ }
    S.mix = { ...DEFAULTS.mix, ...(p.mix || {}) };
    setScene(p.scene);
    save(); renderMixer();
    if (anySound()) Mix.sync();
    const locked = PRESETS.includes(p) && !p.free && !isPro();
    if (locked) openPaywall(p.name + ' uses Pro content. Preview it freely, and unlock it with Pro.');
    else toast('Preset: ' + p.name + (anySound() && !Mix.ctx ? ' — tap to start sound' : ''));
  }

  /* ---------------- events ---------------- */
  function bind() {
    $('#btnPanel').addEventListener('click', () => ($('#panel').hidden ? openPanel() : closePanel()));
    $('#btnClosePanel').addEventListener('click', closePanel);
    $('#scrim').addEventListener('click', closePanel);
    $$('.tab').forEach((t) => t.addEventListener('click', () => selectTab(t.dataset.tab)));
    $('#btnSound').addEventListener('click', () => openPanel('sound'));
    $('#btnClock').addEventListener('click', () => { S.clock = !S.clock; $('#optClock').checked = S.clock; save(); applyClock(); });
    $('#btnFull').addEventListener('click', toggleFullscreen);
    $('#btnWake').addEventListener('click', () => { S.wake = !S.wake; $('#optWake').checked = S.wake; save(); applyWake(); toast(S.wake ? 'Keeping screen awake' : 'Screen turns off as usual'); });
    document.addEventListener('keydown', (e) => {
      if (/input|select|textarea/i.test(e.target.tagName)) return;
      if (e.key === 'Escape') { if (!$('#proModal').hidden) closePaywall(); else if (!$('#panel').hidden) closePanel(); }
      if (e.key.toLowerCase() === 'f') toggleFullscreen();
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const pool = SCENES; const i = pool.findIndex((s) => s.id === currentId);
        chooseScene(pool[(i + (e.key === 'ArrowRight' ? 1 : pool.length - 1)) % pool.length].id);
      }
      showUI();
    });

    const sceneClick = (e) => { const c = e.target.closest('[data-scene]'); if (c) chooseScene(c.dataset.scene); };
    $('#sceneGrid').addEventListener('click', sceneClick);
    $('#sceneStrip').addEventListener('click', sceneClick);
    $('#presetGrid').addEventListener('click', (e) => { const c = e.target.closest('.preset-card'); if (c) applyPreset(PRESETS[+c.dataset.preset]); });
    $('#btnSavePreset').addEventListener('click', () => {
      if (!isPro() && S.myPresets.length >= 2) { openPaywall('The free plan saves 2 presets. Pro saves unlimited presets.'); return; }
      const name = $('#presetName').value.trim() || sceneById(currentId).name + ' mix';
      S.myPresets.push({ name, scene: currentId, mix: { ...S.mix }, tune: JSON.parse(JSON.stringify(tuneOf(currentId))) });
      $('#presetName').value = ''; save(); renderMyPresets(); toast('Preset saved');
    });
    $('#myPresets').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-i]'); if (!li) return;
      const i = +li.dataset.i; const p = S.myPresets[i];
      if (e.target.classList.contains('pl-del')) { S.myPresets.splice(i, 1); save(); renderMyPresets(); return; }
      if (e.target.closest('.pl-load')) {
        if (p.tune) S.tune[p.scene] = { ...p.tune };
        applyPreset({ ...p, free: true });
      }
    });
    $('#optSlideshow').addEventListener('change', (e) => { S.slideshow = e.target.checked; slide.next = 0; save(); });
    $$('#segSlide button').forEach((b) => b.addEventListener('click', () => { S.slideMin = +b.dataset.slide; slide.next = 0; save(); applyAll(); }));

    // tune
    const tuneRange = (id, key, out) => $(id).addEventListener('input', (e) => { const t = tuneOf(currentId); t[key] = +e.target.value; $(out).textContent = t[key] + '%'; save(); });
    tuneRange('#optSpeed', 'speed', '#outSpeed');
    tuneRange('#optDensity', 'density', '#outDensity');
    tuneRange('#optSceneBright', 'bright', '#outSceneBright');
    $('#paletteGrid').addEventListener('click', (e) => {
      const c = e.target.closest('.palette-card'); if (!c) return;
      const i = +c.dataset.pal;
      tuneOf(currentId).palette = i; save(); renderTune();
      if (i > 0 && !isPro()) openPaywall('Extra color palettes are part of DriftScape Pro.');
    });
    $('#btnResetTune').addEventListener('click', () => { S.tune[currentId] = { speed: 100, density: 100, bright: 100, palette: 0 }; save(); renderTune(); });
    $('#optInteract').addEventListener('change', (e) => { S.interact = e.target.checked; save(); });

    // mixer
    $('#mixer').addEventListener('input', (e) => {
      const row = e.target.closest('.mix-row'); if (!row) return;
      const id = row.dataset.layer; const layer = SOUND_LAYERS.find((l) => l.id === id);
      S.mix[id] = +e.target.value; save();
      Mix.ensure(); Mix.sync(); renderMixer();
      if (!layer.free && !isPro() && S.mix[id] > 0 && !row.dataset.warned) { row.dataset.warned = '1'; openPaywall(layer.name + ' is a Pro sound layer.'); }
    });
    $('#optMaster').addEventListener('input', (e) => { S.master = +e.target.value; $('#outMaster').textContent = S.master + '%'; if (Mix.master) Mix.master.gain.setTargetAtTime(S.master / 100, Mix.ctx.currentTime, 0.05); save(); });
    $('#btnMuteAll').addEventListener('click', () => { SOUND_LAYERS.forEach((l) => { S.mix[l.id] = 0; }); save(); Mix.sync(); renderMixer(); });

    // clock
    const chk = (id, key, after) => $(id).addEventListener('change', (e) => { S[key] = e.target.checked; save(); if (after) after(); });
    chk('#optClock', 'clock', applyClock); chk('#optClockDate', 'clockDate', applyClock); chk('#optClockSec', 'clockSec', applyClock);
    chk('#optWake', 'wake', applyWake); chk('#optAutoHide', 'autoHide', showUI);
    $$('#segHour button').forEach((b) => b.addEventListener('click', () => { S.h24 = b.dataset.h24 === 'true'; save(); applyClock(); }));
    $$('#styleGrid button').forEach((b) => b.addEventListener('click', () => {
      const st = b.dataset.style;
      if (!FREE_STYLES.includes(st) && !isPro()) { openPaywall('This clock style is part of DriftScape Pro.'); return; }
      S.clockStyle = st; S.clock = true; $('#optClock').checked = true; save(); applyClock();
    }));
    $$('#segClockFont button').forEach((b) => b.addEventListener('click', () => { S.clockFont = b.dataset.cfont; save(); applyClock(); }));
    $$('#posGrid button').forEach((b) => b.addEventListener('click', () => { S.clockAnchor = b.dataset.pos; S.clockPos = null; S.clock = true; save(); applyClock(); }));
    $('#optClockSize').addEventListener('input', (e) => { S.clockSize = +e.target.value; $('#outClockSize').textContent = S.clockSize + '%'; save(); applyClock(); });
    $('#optClockBright').addEventListener('input', (e) => { S.clockBright = +e.target.value; $('#outClockBright').textContent = S.clockBright + '%'; save(); applyClock(); });
    $('#optDimmer').addEventListener('input', (e) => { S.dimmer = +e.target.value; $('#outDimmer').textContent = S.dimmer + '%'; $('#bright').style.opacity = String(S.dimmer / 100); save(); });

    // timer
    $$('#timerGrid button').forEach((b) => b.addEventListener('click', () => startTimer(+b.dataset.min)));
    $('#btnCancelTimer').addEventListener('click', () => startTimer(0));
    $('#btnResume').addEventListener('click', () => { startTimer(0); Mix.sync(); });

    // monetization
    ['#btnOpenPaywall', '#btnAdPro'].forEach((s) => $(s).addEventListener('click', () => openPaywall()));
    $('#btnPaywallX').addEventListener('click', closePaywall);
    $('#proModal').addEventListener('click', (e) => { if (e.target === $('#proModal')) closePaywall(); });
    $$('#plans .plan').forEach((p) => p.addEventListener('click', () => { paywallPlan = p.dataset.plan; $$('#plans .plan').forEach((x) => x.setAttribute('aria-checked', x === p ? 'true' : 'false')); }));
    $('#btnBuy').addEventListener('click', () => { window.JonidgeMonetization.purchase(paywallPlan).then(() => closePaywall()); });
    ['#btnRestore', '#btnRestore2'].forEach((s) => $(s).addEventListener('click', () => window.JonidgeMonetization.restorePurchases()));
    ['#optProPreview', '#optProPreview2'].forEach((s) => $(s).addEventListener('change', (e) => setPro(e.target.checked)));

    window.addEventListener('resize', () => { resize(); positionClock(); });
  }

  /* ---------------- init ---------------- */
  function init() {
    buildSceneUI();
    bind();
    syncInputs();
    resize();
    let start = S.scene;
    if (!sceneById(start).free && !isPro()) start = 'aurora';
    setScene(start, true);
    applyAll();
    renderMyPresets();
    applyWake();
    updateTimerUI();
    setInterval(renderClock, 500);
    showUI();
    requestAnimationFrame(loop);
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
  const resume = () => { if (anySound()) { Mix.ensure(); Mix.sync(); } };
  document.addEventListener('pointerdown', resume, { once: true });
  document.addEventListener('keydown', resume, { once: true });
  init();
  window.__DS = { S, SCENES, impl, PRESETS, SOUND_LAYERS, isPro, save, setScene, chooseScene, toast, Mix, pointer, ripples, sceneById, buildSceneUI, renderSceneUI, applyAll, get current() { return current; }, get currentId() { return currentId; }, dims: () => ({ W, H, DPR, canvas, ctx }), useCtx: (c, w, h) => { ctx = c || canvas.getContext('2d'); if (w) { W = w; H = h; } else { W = innerWidth; H = innerHeight; } } };
})();
