/* FluidForge — cellular-automata falling-sand & chemistry engine. Jonidge. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- elements ---------------- */
const EMPTY = 0, WALL = 1, SAND = 2, WATER = 3, STONE = 4, WOOD = 5, FIRE = 6, LAVA = 7, STEAM = 8, OIL = 9, ACID = 10,
  ICE = 11, PLANT = 12, GUNPOWDER = 13, METAL = 14, SPARK = 15, CRYSTAL = 16, CLONE = 17, BASIN = 18, GATE = 19, SEED = 20, SNOW = 21;
const EL = [
  null,
  { key: "wall", name: "Wall", color: [70, 76, 92], desc: "Indestructible border block used to build level shells." },
  { key: "sand", name: "Sand", color: [222, 190, 110], desc: "Falls and piles up. Sinks through water and oil. Melts into glass near lava.", kind: "powder" },
  { key: "water", name: "Water", color: [52, 120, 230], desc: "Flows and spreads. Puts out fire, cools lava into stone, feeds plants.", kind: "liquid", disp: 4 },
  { key: "stone", name: "Stone", color: [128, 128, 136], desc: "Solid rock. Dissolved by acid, melted by lava.", kind: "solid" },
  { key: "wood", name: "Wood", color: [134, 88, 48], desc: "Solid and flammable. Burns slowly and turns to ash.", kind: "solid" },
  { key: "fire", name: "Fire", color: [255, 120, 30], desc: "Rises and flickers. Ignites wood, oil, plants, seeds and gunpowder.", kind: "gas" },
  { key: "lava", name: "Lava", color: [235, 80, 20], desc: "Slow, heavy molten rock. Ignites flammables and melts ice and stone.", kind: "liquid", disp: 2 },
  { key: "steam", name: "Steam", color: [200, 210, 220], desc: "Rises and drifts. Cools back into water over time.", kind: "gas" },
  { key: "oil", name: "Oil", color: [110, 80, 50], desc: "Light flammable liquid that floats on water and burns fiercely.", kind: "liquid", disp: 3 },
  { key: "acid", name: "Acid", color: [150, 230, 40], desc: "Corrosive liquid that dissolves stone, metal, wood, plants and sand.", kind: "liquid", disp: 4 },
  { key: "ice", name: "Ice", color: [170, 220, 245], desc: "Solid and slippery. Melts into water near fire, lava or steam.", kind: "solid" },
  { key: "plant", name: "Plant", color: [60, 170, 70], desc: "Grows into touching water. Burns easily.", kind: "solid" },
  { key: "gunpowder", name: "Gunpowder", color: [80, 80, 88], desc: "Falls like sand. Ignites into a chain of explosions.", kind: "powder" },
  { key: "metal", name: "Metal", color: [170, 180, 195], desc: "Conducts sparks. Dissolved by acid, melted by lava.", kind: "solid" },
  { key: "spark", name: "Spark", color: [255, 250, 150], desc: "Electricity that travels through metal and water, then fades. Ignites gunpowder and oil.", kind: "spark" },
  { key: "crystal", name: "Crystal", color: [190, 120, 255], desc: "Grows into neighbouring water and hardens it. Conducts sparks.", kind: "solid", pro: true },
  { key: "clone", name: "Clone", color: [255, 110, 200], desc: "Copies the first element that touches it and keeps producing it.", kind: "solid", pro: true },
  { key: "basin", name: "Basin", color: [40, 200, 190], desc: "Puzzle goal marker. Counts the water resting inside it.", kind: "marker" },
  { key: "gate", name: "Gate", color: [240, 200, 60], desc: "Puzzle goal marker. Opens when a spark reaches it.", kind: "marker" },
  { key: "seed", name: "Seed", color: [150, 200, 90], desc: "Falls like sand and sprouts into a plant when wet.", kind: "powder" },
  { key: "snow", name: "Snow", color: [235, 240, 250], desc: "Light powder.", kind: "powder" }
];
const GLASS = [190, 225, 230];
const PALETTE = [SAND, WATER, STONE, WOOD, FIRE, LAVA, STEAM, OIL, ACID, ICE, PLANT, SEED, GUNPOWDER, METAL, SPARK, CRYSTAL, CLONE];
const NAMES_SHORT = {};

/* ---------------- storage ---------------- */
const KEY = "jonidge.fluidforge.v1", PRO_KEY = "jonidge.fluidforge.proPreview";
const defaults = () => ({ stars: {}, slots: {}, settings: { sound: true, names: true }, solved: 0 });
let save = defaults();
try { const raw = localStorage.getItem(KEY); if (raw) save = Object.assign(defaults(), JSON.parse(raw)); } catch (e) {}
save.settings = Object.assign(defaults().settings, save.settings || {});
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

/* ---------------- audio ---------------- */
const Sound = (() => {
  let ctx = null, master = null, last = 0;
  function init() { if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => {}); return; } try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = save.settings.sound ? 0.35 : 0; master.connect(ctx.destination); } catch (e) {} }
  function setSound(on) { if (master) master.gain.setTargetAtTime(on ? 0.35 : 0, ctx.currentTime, 0.05); }
  function tone(f, d, type = "sine", v = 0.2, slide = 0) { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), ctx.currentTime + d); g.gain.setValueAtTime(v, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d); o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + d + 0.02); }
  function noise(d, v, f) { if (!ctx) return; const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * d), ctx.sampleRate); const a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length); const s = ctx.createBufferSource(); s.buffer = b; const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = f; const g = ctx.createGain(); g.gain.value = v; s.connect(fl); fl.connect(g); g.connect(master); s.start(); }
  return { init, setSound, tone, noise,
    place: () => { const n = performance.now(); if (n - last < 60) return; last = n; tone(300 + Math.random() * 200, 0.05, "triangle", 0.06); },
    boom: () => noise(0.5, 0.6, 300), sizzle: () => noise(0.2, 0.15, 3000), zap: () => tone(1200, 0.12, "sawtooth", 0.08, -800),
    win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.22), i * 130)),
    click: () => tone(700, 0.05, "square", 0.06) };
})();

/* ---------------- monetization ---------------- */
let proPreview = false;
try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
const isPro = () => proPreview;
let toastTimer = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400); }
function setProPreview(on) {
  proPreview = !!on;
  try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) {}
  $$("#proPreviewToggle, #proPreviewToggle2").forEach(c => { c.checked = proPreview; });
  $("#adSlot").hidden = proPreview; document.body.classList.toggle("has-ad", !proPreview);
  $("#upgradeBtn").hidden = proPreview;
  $("#menuPro").textContent = proPreview ? "✦ Pro Active" : "✦ FluidForge Pro";
  $("#menuStatus").textContent = proPreview ? "✦ Pro" : "Free";
  renderElemBar(); renderLevels(); renderSlots(); fitCanvas();
}
let selPlan = "yearly";
const PLAN_LABEL = { monthly: "Continue with Monthly", yearly: "Continue with Yearly", lifetime: "Continue with Lifetime" };
function openPaywall(reason) { const r = $("#proReason"); if (reason) { r.hidden = false; r.textContent = reason; } else r.hidden = true; $$("#proPreviewToggle, #proPreviewToggle2").forEach(c => { c.checked = proPreview; }); const d = $("#proDialog"); if (!d.open) d.showModal(); }
function closePaywall() { const d = $("#proDialog"); if (d.open) d.close(); }
function restore() { toast(proPreview ? "Pro preview is active in this web demo." : "No previous purchases found in this web demo."); }
window.JonidgeMonetization = {
  app: "fluidforge", isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
  plans: [{ id: "monthly", price: "$2.99", period: "month" }, { id: "yearly", price: "$14.99", period: "year", bestValue: true }, { id: "lifetime", price: "$29.99", period: "once" }],
  onPurchase: null,
  showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); fitCanvas(); } },
  hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); fitCanvas(); }
};

/* ---------------- simulation grid ---------------- */
const GW = 160, GH = 220;
const N = GW * GH;
const type = new Uint8Array(N), life = new Uint8Array(N), aux = new Uint8Array(N), moved = new Uint32Array(N);
let tick = 0, gravity = 1;
const basinMask = new Uint8Array(N), basinWaterFlag = new Uint8Array(N);
const idx = (x, y) => y * GW + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH;
const rnd = () => Math.random();
const isLiquid = (t) => t === WATER || t === LAVA || t === OIL || t === ACID;
const isPowder = (t) => t === SAND || t === GUNPOWDER || t === SEED || t === SNOW;
const isGas = (t) => t === FIRE || t === STEAM;
const solidBlock = (t) => t === WALL || t === STONE || t === WOOD || t === ICE || t === PLANT || t === METAL || t === CRYSTAL || t === CLONE || t === GATE;
const flammable = (t) => t === WOOD || t === OIL || t === PLANT || t === GUNPOWDER || t === SEED;
const density = (t) => t === LAVA ? 5 : t === ACID ? 2 : t === WATER ? 3 : t === OIL ? 2 : t === SAND || t === GUNPOWDER || t === SEED ? 4 : 0;

function setCell(i, t, l = 0, a = 0) { type[i] = t; life[i] = l; aux[i] = a; if (basinMask[i] && t !== BASIN && t !== WATER) { basinMask[i] = 0; } }
function basinFilled() { let c = 0; for (let i = 0; i < N; i++) if (basinMask[i] && type[i] === WATER) c++; return c; }
function swap(a, b) {
  const ta = type[a], tb = type[b];
  if (tb === EMPTY || tb === BASIN || ta === EMPTY || ta === BASIN) {
    // normalise so that "a" holds the moving particle and "b" is the empty destination (possibly a basin marker)
    if ((ta === BASIN || ta === EMPTY) && tb !== BASIN && tb !== EMPTY) { const t = a; a = b; b = t; }
    type[b] = type[a]; life[b] = life[a]; aux[b] = aux[a];
    type[a] = basinMask[a] ? BASIN : EMPTY; life[a] = 0; aux[a] = 0;
  } else {
    const l = life[a], x = aux[a];
    type[a] = type[b]; life[a] = life[b]; aux[a] = aux[b]; type[b] = ta; life[b] = l; aux[b] = x;
  }
  moved[a] = tick; moved[b] = tick;
}

function neighbours4(i, fn) { const x = i % GW, y = (i / GW) | 0; if (x > 0) fn(i - 1); if (x < GW - 1) fn(i + 1); if (y > 0) fn(i - GW); if (y < GH - 1) fn(i + GW); }
function countType(t) { let c = 0; for (let i = 0; i < N; i++) if (type[i] === t) c++; return c; }

function explode(cx, cy, r) {
  Sound.boom();
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (!inside(x, y)) continue; const d = Math.hypot(x - cx, y - cy); if (d > r) continue;
    const i = idx(x, y), t = type[i];
    if (t === WALL || t === GATE || t === BASIN || t === CLONE) continue;
    if (t === GUNPOWDER) { setCell(i, FIRE, 40); aux[i] = 200; continue; } // chain: flag delayed explosion via aux 200
    if (t === ICE) { setCell(i, WATER); continue; }
    if (t === METAL && d > r * 0.6) continue;
    if (d < r * 0.55 || rnd() < 0.7) setCell(i, rnd() < 0.6 ? FIRE : EMPTY, 20 + (rnd() * 20) | 0);
  }
}

function ignite(i) { const t = type[i]; if (t === WOOD || t === PLANT) { aux[i] = 3; return; } if (t === GUNPOWDER) { const x = i % GW, y = (i / GW) | 0; setCell(i, FIRE, 30); explode(x, y, 34); } else if (t === WOOD) setCell(i, FIRE, 90 + (rnd() * 60) | 0, 1); else if (t === PLANT || t === SEED) setCell(i, FIRE, 40 + (rnd() * 30) | 0, 1); else if (t === OIL) setCell(i, FIRE, 60 + (rnd() * 40) | 0, 2); }

/* movement helpers: dir = gravity sign for powders/liquids, -gravity for gases */
function canEnter(mover, target) {
  const m = type[mover], t = type[target];
  if (t === EMPTY) return true;
  if (t === BASIN) return m === WATER;
  if (isGas(m)) return isGas(t) ? false : false;
  return false;
}
function fallStep(i, x, y, down, gas) {
  const ny = y + down;
  if (ny < 0 || ny >= GH) { if (gas) { setCell(i, EMPTY); } return true; }
  const below = idx(x, ny);
  const m = type[i], b = type[below];
  if (b === EMPTY || (b === BASIN && !gas && m === WATER)) { swap(i, below); return true; }
  // density displacement: heavier sinks through lighter liquids
  if (!gas && isLiquid(b) && (isPowder(m) || isLiquid(m)) && density(m) > density(b) && m !== b) { swap(i, below); return true; }
  if (!gas && m === WATER && b === STEAM) { /* steam escapes */ }
  const dir = rnd() < 0.5 ? -1 : 1;
  for (const s of [dir, -dir]) {
    const nx = x + s; if (nx < 0 || nx >= GW) continue;
    const dg = idx(nx, ny);
    const t = type[dg];
    if (t === EMPTY || (t === BASIN && !gas && m === WATER)) { swap(i, dg); return true; }
    if (!gas && isLiquid(t) && (isPowder(m) || isLiquid(m)) && density(m) > density(t) && m !== t) { swap(i, dg); return true; }
    if (gas && isGas(t) === false && t === EMPTY) { swap(i, dg); return true; }
  }
  return false;
}
function spread(i, x, y, disp) {
  const dir = rnd() < 0.5 ? -1 : 1;
  const m = type[i];
  for (const s of [dir, -dir]) {
    let lastEmpty = -1;
    for (let k = 1; k <= disp; k++) {
      const nx = x + s * k; if (nx < 0 || nx >= GW) break;
      const j = idx(nx, y), t = type[j];
      if (t === EMPTY || (t === BASIN && m === WATER)) { lastEmpty = j; continue; }
      if (isGas(t)) { lastEmpty = j; break; }
      if (isLiquid(t) && t !== m && density(m) > density(t)) { lastEmpty = j; break; }
      break;
    }
    if (lastEmpty >= 0) { swap(i, lastEmpty); return true; }
  }
  return false;
}
const steamLift = () => S.mode === "puzzle" && S.level === 9;
// Steam Lift: under the hood/ceiling, steam drifts gently to the right toward the opening above the wall
const steamUnderHood = (x, y) => steamLift() && y < 85 && x < 105;
function gasDrift(i, x, y) {
  const dir = (type[i] === STEAM && steamUnderHood(x, y)) ? (rnd() < 0.75 ? 1 : -1) : (rnd() < 0.5 ? -1 : 1);
  for (const s of [dir, -dir]) { const nx = x + s; if (nx < 0 || nx >= GW) continue; const j = idx(nx, y); if (type[j] === EMPTY) { swap(i, j); return true; } }
  return false;
}

function react(i, x, y) {
  const t = type[i];
  // energised water/crystal conducts electricity onward (their own branches below would otherwise swallow it)
  if ((t === WATER || t === CRYSTAL) && aux[i] === 1) {
    const x0 = i % GW, y0 = (i / GW) | 0;
    const nn = [];
    if (x0 > 0) nn.push(i - 1); if (x0 < GW - 1) nn.push(i + 1); if (y0 > 0) nn.push(i - GW); if (y0 < GH - 1) nn.push(i + GW);
    for (const j of nn) {
      const u = type[j];
      if (u === GATE) { gatePowered = true; aux[j] = 1; }
      if ((u === METAL || u === WATER || u === CRYSTAL) && aux[j] === 0) { aux[j] = 1; life[j] = 40; }
      if ((u === GUNPOWDER || u === OIL) && rnd() < 0.8) ignite(j);
    }
  }
  // neighbour checks
  const nb = [];
  if (x > 0) nb.push(i - 1); if (x < GW - 1) nb.push(i + 1); if (y > 0) nb.push(i - GW); if (y < GH - 1) nb.push(i + GW);
  if (t === WATER) {
    for (const j of nb) {
      const u = type[j];
      if (u === LAVA) { setCell(i, STEAM, 250); if (steamLift()) setCell(j, EMPTY); else setCell(j, STONE); return true; }
      if (u === FIRE) { if (rnd() < 0.5) { setCell(j, aux[j] === 1 ? WOOD : aux[j] === 2 ? OIL : EMPTY); } if (rnd() < 0.15) { setCell(i, STEAM, 250); return true; } }
      if (u === ICE && rnd() < 0.0008) { setCell(j, WATER); }
    }
  } else if (t === LAVA) {
    for (const j of nb) {
      const u = type[j];
      if (u === WATER) { setCell(j, STEAM, 200 + (rnd() * 50) | 0); if (steamLift()) { setCell(i, EMPTY); return true; }
      setCell(i, STONE); return true; }
      if (flammable(u) && rnd() < 0.25) ignite(j);
      if (u === ICE) setCell(j, WATER);
      if (u === SNOW) setCell(j, STEAM, 100);
      /* lava no longer eats stone containers */
      if (u === METAL && rnd() < 0.006) setCell(j, LAVA);
      if (u === SAND && rnd() < 0.01) { setCell(j, STONE); aux[j] = 77; }
      if (u === WOOD && rnd() < 0.25) ignite(j);
    }
  } else if (t === FIRE) {
    let wet = false;
    for (const j of nb) {
      const u = type[j];
      if (u === WATER) { wet = true; }
      if (flammable(u) && rnd() < (u === OIL || u === GUNPOWDER ? 0.5 : 0.16)) ignite(j);
      if (u === ICE && rnd() < 0.3) setCell(j, WATER);
      if (u === SNOW) setCell(j, WATER);
    }
    if (wet && rnd() < 0.6) { setCell(i, rnd() < 0.3 ? STEAM : EMPTY, 250); return true; }
  } else if (t === ACID) {
    for (const j of nb) {
      const u = type[j];
      if ((u === STONE || u === METAL || u === WOOD || u === PLANT || u === SAND || u === ICE || u === CRYSTAL || u === GUNPOWDER || u === SEED || u === SNOW) && rnd() < 0.25) {
        setCell(j, EMPTY); if (rnd() < 0.05) { setCell(i, EMPTY); return true; }
      }
      if (u === WATER && rnd() < 0.01) { setCell(i, WATER); return true; }
    }
  } else if (t === ICE) {
    for (const j of nb) { const u = type[j]; if ((u === FIRE || u === LAVA || (u === STEAM && rnd() < 0.2)) && rnd() < 0.7) { setCell(i, WATER); return true; } }
  } else if (t === PLANT) {
    if (rnd() < 0.06) {
      const order = nb.slice().sort(() => rnd() - 0.5);
      for (const j of order) { if (type[j] === WATER && rnd() < 0.5) { setCell(j, PLANT); break; } }
    }
  } else if (t === SEED) {
    for (const j of nb) if (type[j] === WATER && rnd() < 0.2) { setCell(i, PLANT); setCell(j, PLANT); return true; }
  } else if (t === CRYSTAL) {
    if (rnd() < 0.04) for (const j of nb) if (type[j] === WATER && rnd() < 0.5) { setCell(j, CRYSTAL); break; }
  } else if (t === CLONE) {
    if (aux[i] === 0) { for (const j of nb) { const u = type[j]; if (u !== EMPTY && u !== CLONE && u !== WALL && u !== BASIN && u !== GATE) { aux[i] = u; break; } } }
    else if (rnd() < 0.3) { for (const j of nb) if (type[j] === EMPTY) { const c = aux[i]; setCell(j, c, c === FIRE ? 40 : c === STEAM ? 150 : c === SPARK ? 6 : 0); break; } }
  } else if (t === SPARK) {
    for (const j of nb) {
      const u = type[j];
      if (u === GATE) { gatePowered = true; setCell(j, GATE); aux[j] = 1; }
      if ((u === METAL || u === WATER || u === CRYSTAL) && aux[j] === 0 && rnd() < 0.9) { aux[j] = 1; life[j] = 40; if (u === WATER) { /* stays water */ } }
      if ((u === GUNPOWDER || u === OIL) && rnd() < 0.8) ignite(j);
      if (u === WOOD && rnd() < 0.1) ignite(j);
    }
  } else if ((t === METAL || t === WATER || t === CRYSTAL) && aux[i] === 1) {
    // conducting: energised cell acts like a spark for a few ticks
    for (const j of nb) {
      const u = type[j];
      if (u === GATE) { gatePowered = true; aux[j] = 1; }
      if ((u === METAL || u === WATER || u === CRYSTAL) && aux[j] === 0) { aux[j] = 1; life[j] = 40; }
      if ((u === GUNPOWDER || u === OIL) && rnd() < 0.8) ignite(j);
    }
  } else if (t === STEAM) {
    for (const j of nb) { if (type[j] === ICE) { /* nothing */ } }
  }
  if (aux[i] === 3 && (t === WOOD || t === PLANT)) {
    // burning solid: stays in place, spreads to neighbours, then turns to ash / smoke
    for (const j of nb) {
      const u = type[j];
      if (u === WATER) { if (rnd() < 0.08) { aux[i] = 0; } }
      else if ((u === WOOD || u === PLANT || u === SEED) && aux[j] !== 3 && rnd() < 0.07) ignite(j);
      else if ((u === OIL || u === GUNPOWDER) && rnd() < 0.5) ignite(j);
      else if (u === ICE && rnd() < 0.2) setCell(j, WATER);
    }
    if (rnd() < 0.05 && y > 0 && type[i - GW] === EMPTY) setCell(i - GW, FIRE, 18);
    life[i] = (life[i] || 0) + 1;
    if (life[i] > (t === WOOD ? 150 : 70) && rnd() < 0.05) { const wood = t === WOOD; setCell(i, wood && rnd() < 0.3 ? STONE : EMPTY); if (type[i] === STONE) aux[i] = 55; return true; }
  }
  return false;
}

let gatePowered = false;
function step() {
  tick++;
  const down = gravity; // +1 normal
  // alternate scan direction
  const ltr = (tick & 1) === 0;
  const yStart = down > 0 ? GH - 1 : 0, yEnd = down > 0 ? -1 : GH, yStep = down > 0 ? -1 : 1;
  for (let y = yStart; y !== yEnd; y += yStep) {
    for (let k = 0; k < GW; k++) {
      const x = ltr ? k : GW - 1 - k;
      const i = idx(x, y);
      const t = type[i];
      if (t === EMPTY || t === WALL || t === BASIN || t === GATE || moved[i] === tick) continue;
      // reactions
      if (react(i, x, y)) continue;
      if (type[i] !== t) continue;
      if (t === SPARK) { if (life[i] <= 1) { setCell(i, EMPTY); continue; } life[i]--; if (rnd() < 0.5) { const j = i + (rnd() < 0.5 ? -1 : 1); if (type[j] === EMPTY) swap(i, j); } continue; }
      if ((t === METAL || t === WATER || t === CRYSTAL) && aux[i] === 1) { if (life[i] <= 1) { aux[i] = 0; if (t === WATER && rnd() < 0.1) {} } else life[i]--; }
      if (t === FIRE) {
        if (aux[i] === 200) { const xx = x, yy = y; explode(xx, yy, 7); continue; }
        if (life[i] <= 1) { setCell(i, aux[i] === 1 && rnd() < 0.25 ? STONE : EMPTY); if (type[i] === STONE) aux[i] = 55; continue; }
        life[i]--;
        const up = y - down;
        if (up >= 0 && up < GH) { const j = idx(x, up); if (type[j] === EMPTY && rnd() < 0.6) { swap(i, j); continue; } }
        if (rnd() < 0.5) gasDrift(i, x, y);
        continue;
      }
      if (t === STEAM) {
        if (life[i] <= 1) { setCell(i, WATER); continue; }
        // Steam Lift: long-lived steam so it can ride the slanted hood over the wall before condensing
        if (steamLift() && x < 88) { /* left of the wall: steam keeps its life until it crosses over */ }
        else if (steamLift() && x >= 95) { life[i] = life[i] > 6 ? life[i] - 6 : 1; } // over the right basin: condense quickly
        else if (!(steamLift() && rnd() < 0.6)) life[i]--;
        const up = y - down;
        if (rnd() < 0.8 && up >= 0 && up < GH) { const j = idx(x, up); if (type[j] === EMPTY || type[j] === WATER) { swap(i, j); continue; } const nx = x + ((steamUnderHood(x, y) ? rnd() < 0.75 : rnd() < 0.5) ? 1 : -1); if (nx >= 0 && nx < GW && (type[idx(nx, up)] === EMPTY || type[idx(nx, up)] === WATER)) { swap(i, idx(nx, up)); continue; } if (type[j] !== EMPTY) { const sx = x + (rnd() < 0.5 ? -1 : 1); if (sx > 0 && sx < GW - 1 && type[idx(sx, y)] === WATER) { swap(i, idx(sx, y)); continue; } } }
        gasDrift(i, x, y);
        continue;
      }
      if (isPowder(t)) {
        if (!fallStep(i, x, y, down, false)) {
          // powders can slide off slopes: already handled diagonally in fallStep
        }
        continue;
      }
      if (isLiquid(t)) {
        if (!fallStep(i, x, y, down, false)) spread(i, x, y, EL[t].disp || 3);
        continue;
      }
    }
  }
}

/* ---------------- rendering ---------------- */
const canvas = $("#sim"), cctx = canvas.getContext("2d");
const img = cctx.createImageData(GW, GH);
const pix = new Uint32Array(img.data.buffer);
const little = (() => { const b = new ArrayBuffer(4); new Uint32Array(b)[0] = 0x0a0b0c0d; return new Uint8Array(b)[0] === 0x0d; })();
function pack(r, g, b) { return little ? (255 << 24) | (b << 16) | (g << 8) | r : (r << 24) | (g << 16) | (b << 8) | 255; }
const PAL = EL.map(e => e ? pack(e.color[0], e.color[1], e.color[2]) : pack(12, 16, 22));
const PALd = EL.map(e => e ? pack(e.color[0] * 0.88 | 0, e.color[1] * 0.88 | 0, e.color[2] * 0.88 | 0) : 0);
const BG = pack(12, 16, 22), BG2 = pack(15, 20, 27);
const GLASSc = pack(GLASS[0], GLASS[1], GLASS[2]);
const SPARKmetal = pack(255, 255, 210), SPARKwater = pack(170, 230, 255);
function renderSim() {
  for (let i = 0; i < N; i++) {
    const t = type[i];
    if (t === EMPTY) { pix[i] = ((i % GW) >> 3) % 2 === ((i / GW | 0) >> 3) % 2 ? BG : BG2; continue; }
    if (t === BASIN) { pix[i] = ((tick >> 3) & 1) ? pack(30, 150, 145) : pack(36, 170, 160); continue; }
    if (t === GATE) { pix[i] = aux[i] ? pack(120, 255, 140) : (((i + tick) >> 2) & 1 ? pack(240, 200, 60) : pack(200, 160, 40)); continue; }
    if ((t === METAL || t === CRYSTAL) && aux[i] === 1) { pix[i] = SPARKmetal; continue; }
    if (t === WATER && aux[i] === 1) { pix[i] = SPARKwater; continue; }
    if (t === STONE && aux[i] === 77) { pix[i] = GLASSc; continue; }
    if (t === STONE && aux[i] === 55) { pix[i] = pack(60, 58, 58); continue; }
    if (aux[i] === 3 && (t === WOOD || t === PLANT)) { pix[i] = ((tick + i) % 5) < 2 ? pack(255, 150, 40) : pack(230, 80, 30); continue; }
    if (t === FIRE) { const l = life[i]; pix[i] = l > 50 ? pack(255, 210, 80) : l > 20 ? pack(255, 130, 30) : pack(220, 60, 30); if (aux[i] === 1 && l > 60) pix[i] = pack(255, 170, 50); continue; }
    if (t === LAVA) { pix[i] = ((i * 7 + tick) % 11) < 3 ? pack(255, 160, 40) : PAL[LAVA]; continue; }
    pix[i] = ((i * 2654435761 >>> 0) & 3) === 0 ? PALd[t] : PAL[t];
  }
  cctx.putImageData(img, 0, 0);
  if (hover) drawBrushPreview();
}
let hover = null;
function drawBrushPreview() {
  cctx.strokeStyle = "rgba(255,255,255,.6)"; cctx.lineWidth = 0.6;
  cctx.beginPath(); cctx.arc(hover.x + 0.5, hover.y + 0.5, brushR() + 0.5, 0, Math.PI * 2); cctx.stroke();
}
let scale = 2, offX = 0, offY = 0;
function fitCanvas() {
  const stage = $("#stage"); if (!stage || $("#scrPlay").hidden) return;
  const r = stage.getBoundingClientRect();
  const s = Math.max(1, Math.min((r.width - 8) / GW, (r.height - 8) / GH));
  scale = s;
  canvas.style.width = Math.floor(GW * s) + "px"; canvas.style.height = Math.floor(GH * s) + "px";
  canvas.width = GW; canvas.height = GH;
}

/* ---------------- levels ---------------- */
// Level maps are drawn with rectangles on a 160x220 grid.
const LEVELS = [
  { name: "First Drop", goal: { type: "basin", need: 60 }, elems: { [WATER]: 140 }, star2: 120, star3: 90, hint: "Draw water above the basin and press Pour.",
    draw: [["stone", 0, 200, 160, 6], ["basin", 60, 186, 40, 14], ["stone", 56, 186, 4, 14], ["stone", 100, 186, 4, 14]] },
  { name: "Sand Trap", goal: { type: "basin", need: 60 }, elems: { [WATER]: 200, [ACID]: 220 }, star2: 220, star3: 150, hint: "Sand buries the basin. Acid dissolves sand: dig a shaft, then pour water.",
    draw: [["wall", 0, 205, 160, 6], ["sand", 30, 150, 100, 55], ["basin", 62, 190, 36, 15], ["wall", 58, 146, 4, 44], ["wall", 98, 146, 4, 44], ["stone", 0, 120, 40, 5]] },
  { name: "Ice Door", goal: { type: "basin", need: 70 }, elems: { [FIRE]: 40, [LAVA]: 20 }, star2: 40, star3: 22, hint: "Melt the ice plug so the water above can fall.",
    draw: [["stone", 0, 205, 160, 6], ["stone", 40, 60, 5, 90], ["stone", 115, 60, 5, 90], ["water", 45, 70, 70, 70], ["ice", 45, 140, 70, 10], ["stone", 40, 150, 5, 55], ["stone", 115, 150, 5, 55], ["basin", 50, 190, 60, 15]] },
  { name: "Split Tank", goal: { type: "basin", need: 90 }, elems: { [ACID]: 60, [STONE]: 60 }, star2: 50, star3: 30, hint: "Acid dissolves stone. Open the tank floor.",
    draw: [["stone", 0, 205, 160, 6], ["stone", 20, 40, 5, 60], ["stone", 140, 40, 5, 60], ["stone", 20, 100, 125, 6], ["water", 25, 45, 115, 55], ["basin", 50, 188, 60, 17], ["stone", 60, 140, 40, 6]] },
  { name: "Oil Slick", goal: { type: "basin", need: 70 }, elems: { [FIRE]: 30 }, star2: 20, star3: 10, hint: "Burn the oil layer away, then let the water flow out to the basin.",
    draw: [["stone", 0, 205, 160, 6], ["stone", 30, 60, 5, 145], ["stone", 125, 60, 5, 125], ["water", 35, 130, 90, 60], ["oil", 35, 100, 90, 30], ["basin", 132, 190, 26, 15]] },
  { name: "Powder Keg", goal: { type: "ice" }, elems: { [FIRE]: 20, [SPARK]: 10 }, star2: 12, star3: 6, hint: "Ignite the gunpowder. The blast and flames melt the ice below.",
    draw: [["stone", 0, 205, 160, 6], ["gunpowder", 42, 150, 76, 20], ["ice", 40, 170, 80, 16], ["stone", 36, 170, 4, 16], ["stone", 120, 170, 4, 16], ["wood", 76, 140, 8, 10]] },
  { name: "Green Thumb", goal: { type: "plant", need: 150 }, elems: { [SEED]: 30, [PLANT]: 20 }, star2: 30, star3: 15, hint: "Plants grow into water. Drop seeds or plants into the pool.",
    draw: [["stone", 0, 205, 160, 6], ["stone", 20, 150, 5, 55], ["stone", 135, 150, 5, 55], ["water", 25, 160, 110, 45]] },
  { name: "Power Line", goal: { type: "gate" }, elems: { [SPARK]: 12, [METAL]: 80, [WATER]: 60 }, star2: 60, star3: 30, hint: "Sparks travel through metal and water. Bridge the gap to reach the gate.",
    draw: [["stone", 0, 205, 160, 6], ["metal", 20, 60, 6, 80], ["metal", 20, 140, 70, 6], ["metal", 110, 140, 30, 6], ["gate", 134, 124, 12, 16], ["stone", 130, 146, 30, 5]] },
  { name: "Lava Lake", goal: { type: "basin", need: 40 }, elems: { [STONE]: 80, [SAND]: 80, [WATER]: 200 }, star2: 200, star3: 130, hint: "Water turns lava into stone. Cool the lake or bridge it, then guide water to the basin.",
    draw: [["stone", 0, 205, 160, 6], ["lava", 40, 170, 80, 35], ["stone", 36, 170, 4, 35], ["stone", 120, 170, 4, 35], ["basin", 124, 188, 34, 17], ["water", 4, 20, 30, 10], ["stone", 2, 30, 34, 4]] },
  { name: "Steam Lift", goal: { type: "basin", need: 20 }, elems: { [LAVA]: 120, [FIRE]: 120 }, star2: 140, star3: 90, hint: "Steam rises. Heat the water so it floats up and over the wall, then cools back down.",
    draw: [["stone", 0, 205, 160, 6], ["stone", 0, 0, 160, 3], ["stone", 0, 124, 6, 8], ["stone", 6, 119, 6, 8], ["stone", 12, 114, 6, 8], ["stone", 18, 109, 6, 8], ["stone", 24, 104, 6, 8], ["stone", 30, 98, 6, 8], ["stone", 36, 93, 6, 8], ["stone", 42, 88, 6, 8], ["stone", 48, 83, 6, 8], ["stone", 54, 78, 6, 8], ["stone", 60, 73, 6, 8], ["stone", 66, 68, 6, 8], ["stone", 72, 63, 6, 8], ["stone", 78, 58, 6, 8], ["stone", 84, 53, 6, 8], ["stone", 90, 48, 6, 8], ["stone", 96, 42, 6, 8], ["stone", 102, 37, 6, 8], ["stone", 108, 32, 6, 8], ["stone", 114, 27, 6, 8], ["stone", 120, 22, 6, 8], ["stone", 126, 27, 6, 8], ["stone", 132, 33, 6, 8], ["stone", 138, 38, 6, 8], ["stone", 144, 44, 6, 8], ["stone", 150, 49, 6, 8], ["stone", 156, 54, 6, 8], ["stone", 80, 130, 5, 75], ["water", 20, 170, 60, 35], ["stone", 16, 170, 4, 35], ["basin", 86, 188, 72, 17]] },
  { name: "Acid Rain", goal: { type: "basin", need: 80 }, elems: { [ACID]: 60 }, star2: 40, star3: 20, hint: "Dissolve the stone floor of the tank so the water drops into the basin.",
    draw: [["stone", 0, 205, 160, 6], ["stone", 40, 40, 5, 80], ["stone", 120, 40, 5, 80], ["water", 45, 50, 75, 70], ["stone", 45, 120, 75, 8], ["basin", 50, 188, 60, 17]] },
  { name: "Chain Reaction", goal: { type: "clear", target: WOOD }, elems: { [FIRE]: 12 }, star2: 8, star3: 4, hint: "One flame can burn a whole wooden structure if it is connected.",
    draw: [["stone", 0, 205, 160, 6], ["wood", 20, 180, 120, 6], ["wood", 20, 120, 6, 60], ["wood", 60, 100, 6, 80], ["wood", 100, 130, 6, 50], ["wood", 60, 100, 80, 6], ["wood", 134, 100, 6, 86], ["oil", 40, 196, 80, 9]] },
  { name: "Frozen Falls", goal: { type: "basin", need: 80 }, elems: { [LAVA]: 40, [FIRE]: 40 }, star2: 50, star3: 24, hint: "The water is frozen. Melt the ice and open the ice plugs so it can reach the basin.",
    draw: [["stone", 0, 205, 160, 6], ["ice", 20, 40, 50, 30], ["stone", 16, 70, 60, 5], ["ice", 30, 70, 10, 5], ["stone", 0, 110, 80, 5], ["stone", 80, 110, 80, 5], ["ice", 100, 110, 12, 5], ["basin", 90, 188, 60, 17]] },
  { name: "Conductor", goal: { type: "gate" }, elems: { [WATER]: 150, [SPARK]: 8, [METAL]: 30 }, star2: 120, star3: 70, hint: "Water conducts too. Fill the gap with water and spark it.",
    draw: [["stone", 0, 205, 160, 6], ["metal", 10, 180, 50, 6], ["metal", 100, 180, 50, 6], ["stone", 56, 186, 48, 19], ["gate", 146, 160, 12, 20], ["stone", 4, 160, 6, 26]] },
  { name: "Garden Wall", goal: { type: "plant", need: 120 }, elems: { [SEED]: 40, [WATER]: 100, [PLANT]: 20 }, star2: 100, star3: 60, hint: "Plants spread through touching water. Feed the garden.",
    draw: [["stone", 0, 205, 160, 6], ["stone", 78, 120, 6, 85], ["water", 10, 180, 60, 25], ["plant", 10, 176, 8, 4]] },
  { name: "Blast Doors", goal: { type: "basin", need: 90 }, elems: { [FIRE]: 16, [SPARK]: 8 }, star2: 12, star3: 6, hint: "Blow up the gunpowder so the wooden tank holding the water gives way.",
    draw: [["stone", 0, 205, 160, 6], ["wood", 30, 90, 100, 6], ["water", 30, 40, 100, 50], ["stone", 26, 40, 4, 56], ["stone", 130, 40, 4, 56], ["gunpowder", 40, 96, 20, 10], ["gunpowder", 100, 96, 20, 10], ["wood", 40, 106, 6, 99], ["wood", 114, 106, 6, 99], ["basin", 50, 188, 60, 17]] },
  { name: "Crystal Cave", goal: { type: "gate" }, elems: { [CRYSTAL]: 60, [METAL]: 40, [SPARK]: 6 }, star2: 70, star3: 40, hint: "Crystals grow through water and conduct sparks down to the gate.",
    draw: [["stone", 0, 205, 160, 6], ["water", 30, 120, 100, 60], ["stone", 26, 120, 4, 85], ["stone", 130, 120, 4, 85], ["gate", 70, 186, 20, 14], ["metal", 10, 60, 6, 6]] },
  { name: "Copy Cat", goal: { type: "basin", need: 150 }, elems: { [WATER]: 30, [STONE]: 40 }, star2: 24, star3: 10, hint: "A clone copies the first element that touches it. Give it water.",
    draw: [["stone", 0, 205, 160, 6], ["clone", 76, 40, 8, 8], ["basin", 30, 180, 100, 25], ["stone", 26, 180, 4, 25], ["stone", 130, 180, 4, 25]] },
  { name: "Hot and Cold", goal: { type: "basin", need: 40 }, elems: { [LAVA]: 30, [WATER]: 80, [STONE]: 60, [FIRE]: 20 }, star2: 90, star3: 50, hint: "Melt the ice and cool the lava with water so the meltwater can reach the basin.",
    draw: [["stone", 0, 205, 160, 6], ["lava", 50, 176, 60, 12], ["stone", 46, 172, 4, 16], ["stone", 110, 172, 4, 16], ["stone", 46, 188, 68, 4], ["ice", 20, 40, 40, 30], ["stone", 16, 70, 18, 4], ["ice", 34, 70, 12, 4], ["stone", 46, 70, 18, 4], ["basin", 116, 188, 42, 17]] },
  { name: "Grand Alchemy", goal: { type: "multi", goals: [{ type: "gate" }, { type: "basin", need: 45 }] }, elems: { [FIRE]: 20, [SPARK]: 10, [WATER]: 80, [ACID]: 30, [METAL]: 40 }, star2: 120, star3: 70, hint: "Melt the ice to fill the basin and power the gate.",
    draw: [["stone", 0, 205, 160, 6], ["metal", 10, 100, 6, 60], ["ice", 60, 80, 40, 30], ["water", 60, 40, 40, 40], ["stone", 56, 30, 4, 85], ["stone", 100, 30, 4, 85], ["ice", 60, 110, 40, 5], ["basin", 56, 186, 50, 19], ["gate", 130, 150, 14, 55], ["metal", 10, 160, 6, 45]] }
];
const CHARMAP = { stone: STONE, sand: SAND, water: WATER, ice: ICE, wood: WOOD, oil: OIL, lava: LAVA, basin: BASIN, gate: GATE, metal: METAL, gunpowder: GUNPOWDER, plant: PLANT, clone: CLONE, wall: WALL, acid: ACID, crystal: CRYSTAL };

/* ---------------- game state ---------------- */
const S = { mode: "sandbox", level: 0, running: true, paused: false, tool: "draw", brush: 1, elem: SAND, budget: {}, used0: {}, undo: [], initial: null, won: false, screen: "menu", simSteps: 0, stableT: 0 };
const BRUSH = [1, 2, 4, 7], BRUSH_LBL = ["S", "M", "L", "XL"];
function brushR() { return BRUSH[S.brush]; }

function clearGrid() { type.fill(0); life.fill(0); aux.fill(0); moved.fill(0); basinMask.fill(0); gatePowered = false; }
function drawLevel(lv) {
  clearGrid();
  // border walls
  for (let x = 0; x < GW; x++) { setCell(idx(x, 0), WALL); setCell(idx(x, GH - 1), WALL); }
  for (let y = 0; y < GH; y++) { setCell(idx(0, y), WALL); setCell(idx(GW - 1, y), WALL); }
  for (const [k, x, y, w, h] of lv.draw) {
    if (k === "gap") { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setCell(idx(xx, yy), EMPTY); continue; }
    const t = CHARMAP[k];
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (inside(xx, yy)) { setCell(idx(xx, yy), t, t === FIRE ? 40 : 0); if (t === BASIN) basinMask[idx(xx, yy)] = 1; }
  }
}
function snapshot() { return { type: type.slice(), life: life.slice(), aux: aux.slice(), mask: basinMask.slice(), budget: Object.assign({}, S.budget) }; }
function restoreSnap(s) { type.set(s.type); life.set(s.life); aux.set(s.aux); if (s.mask) basinMask.set(s.mask); S.budget = Object.assign({}, s.budget); }
function pushUndo() { S.undo.push(snapshot()); if (S.undo.length > 25) S.undo.shift(); }

function startLevel(n) {
  S.mode = "puzzle"; S.level = n; S.won = false; S.undo = [];
  const lv = LEVELS[n];
  drawLevel(lv); S.initial = snapshot();
  S.budget = Object.assign({}, lv.elems); S.used0 = Object.assign({}, lv.elems);
  S.running = false; S.paused = false; S.simSteps = 0;
  document.body.classList.add("puzzle");
  $("#playTitle").textContent = (n + 1) + ". " + lv.name;
  $("#playGoal").textContent = lv.hint;
  $("#goalMeter").hidden = false;
  $("#runBtn").textContent = "▶ Pour";
  S.elem = +Object.keys(lv.elems)[0];
  showScreen("play"); renderElemBar(); fitCanvas(); updateGoal();
}
function startSandbox() {
  S.mode = "sandbox"; S.undo = []; S.won = false;
  if (!S.sandboxState) { clearGrid(); for (let x = 0; x < GW; x++) { setCell(idx(x, 0), WALL); setCell(idx(x, GH - 1), WALL); } for (let y = 0; y < GH; y++) { setCell(idx(0, y), WALL); setCell(idx(GW - 1, y), WALL); } }
  else restoreFull(S.sandboxState);
  S.running = true; S.paused = false;
  document.body.classList.remove("puzzle");
  $("#playTitle").textContent = "Alchemy Sandbox";
  $("#playGoal").textContent = "Experiment freely";
  $("#goalMeter").hidden = true;
  $("#runBtn").textContent = "❚❚ Pause";
  showScreen("play"); renderElemBar(); fitCanvas();
}
function saveFull() { return { type: Array.from(type), life: Array.from(life), aux: Array.from(aux), gravity }; }
function restoreFull(s) { type.set(Uint8Array.from(s.type)); life.set(Uint8Array.from(s.life)); aux.set(Uint8Array.from(s.aux)); gravity = s.gravity || 1; }
function showHint(t) { const h = $("#hint"); h.textContent = t; h.hidden = false; clearTimeout(showHint.t); showHint.t = setTimeout(() => { h.hidden = true; }, 3500); }

/* goals */
function basinWater() { let c = 0; for (let i = 0; i < N; i++) if (type[i] === BASIN) c++; let total = S.basinTotal || 0; return { empty: c, total }; }
function goalStatus() {
  const lv = LEVELS[S.level];
  const evalGoal = (g) => {
    if (g.type === "basin") { const filled = basinFilled(); return { done: filled >= g.need, frac: clamp(filled / g.need, 0, 1), text: Math.max(0, filled) + "/" + g.need }; }
    if (g.type === "ice") { const c = countType(ICE); return { done: c <= (g.need || 0) && S.simSteps > 30, frac: S.ice0 ? clamp(1 - c / S.ice0, 0, 1) : 0, text: "Ice " + c }; }
    if (g.type === "plant") { const c = countType(PLANT); return { done: c >= g.need, frac: clamp(c / g.need, 0, 1), text: "Plant " + c + "/" + g.need }; }
    if (g.type === "gate") { return { done: gatePowered, frac: gatePowered ? 1 : 0, text: gatePowered ? "Gate open" : "Gate shut" }; }
    if (g.type === "clear") { const c = countType(g.target); return { done: c === 0 && S.simSteps > 30, frac: S.wood0 ? clamp(1 - c / S.wood0, 0, 1) : 0, text: "Left " + c }; }
    return { done: false, frac: 0, text: "" };
  };
  const g = lv.goal;
  if (g.type === "multi") { const rs = g.goals.map(evalGoal); return { done: rs.every(r => r.done), frac: rs.reduce((a, r) => a + r.frac, 0) / rs.length, text: rs.map(r => r.text).join(" · ") }; }
  return evalGoal(g);
}
function updateGoal() {
  if (S.mode !== "puzzle") return;
  const st = goalStatus();
  $("#goalFill").style.width = (st.frac * 100).toFixed(0) + "%";
  $("#goalText").textContent = st.text;
  if (st.done && !S.won && S.running) levelWon();
}
function usedCount() { let u = 0; for (const k in S.used0) u += S.used0[k] - (S.budget[k] || 0); return u; }
function levelWon() {
  S.won = true; S.running = false; Sound.win();
  const lv = LEVELS[S.level];
  const used = usedCount();
  const stars = used <= lv.star3 ? 3 : used <= lv.star2 ? 2 : 1;
  const prev = save.stars[S.level] || 0;
  if (stars > prev) save.stars[S.level] = stars;
  persist();
  $("#winStars").textContent = "★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars);
  $("#winText").textContent = "You used " + used + " units. 3★ needs " + lv.star3 + " or fewer, 2★ needs " + lv.star2 + " or fewer.";
  $("#winNext").hidden = S.level >= LEVELS.length - 1;
  setTimeout(() => { const d = $("#winDialog"); if (!d.open) d.showModal(); }, 700);
}

/* ---------------- drawing input ---------------- */
function paint(cx, cy) {
  const r = brushR();
  const puzzle = S.mode === "puzzle";
  if (puzzle && S.running) return;
  const erasing = S.tool === "erase";
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (x <= 0 || y <= 0 || x >= GW - 1 || y >= GH - 1) continue;
    if ((x - cx) ** 2 + (y - cy) ** 2 > r * r + 0.5) continue;
    const i = idx(x, y), t = type[i];
    if (t === WALL || t === BASIN || t === GATE) continue;
    if (erasing) {
      if (t === EMPTY) continue;
      if (puzzle) { if (!S.playerCells || !S.playerCells.has(i)) continue; S.budget[t] = (S.budget[t] || 0) + 1; S.playerCells.delete(i); }
      setCell(i, EMPTY); continue;
    }
    if (S.tool === "heat" || S.tool === "cool") { applyTemp(i, S.tool === "heat"); continue; }
    const e = S.elem;
    if (t !== EMPTY) { if (!(e === FIRE && flammable(t)) && !(e === CRYSTAL && t === WATER)) continue; }
    if (puzzle) {
      if (!(S.budget[e] > 0)) { if (!paint.warned) { toast("No " + EL[e].name + " left in your budget"); paint.warned = true; setTimeout(() => paint.warned = false, 800); } continue; }
      if (t !== EMPTY) {
        if (e === FIRE && flammable(t)) { S.budget[e]--; ignite(i); continue; }
        if (!(e === CRYSTAL && t === WATER)) continue;
        S.budget[e]--; S.playerCells = S.playerCells || new Set(); S.playerCells.add(i); setCell(i, CRYSTAL); continue;
      }
      S.budget[e]--; S.playerCells = S.playerCells || new Set(); S.playerCells.add(i);
    }
    if (e === FIRE && flammable(t)) { ignite(i); continue; }
    if (t !== EMPTY && !(e === CRYSTAL && t === WATER)) continue;
    setCell(i, e, e === FIRE ? 50 + (rnd() * 30) | 0 : e === STEAM ? 250 : e === SPARK ? 30 : 0);
    Sound.place();
  }
  if (puzzle) renderElemBar();
}
function applyTemp(i, heat) {
  const t = type[i];
  if (heat) {
    if (t === ICE || t === SNOW) setCell(i, WATER);
    else if (t === WATER) setCell(i, STEAM, 220);
    else if (t === STONE || t === SAND || t === METAL) { if (rnd() < 0.5) setCell(i, LAVA); }
    else if (flammable(t)) ignite(i);
    else if (t === EMPTY && rnd() < 0.3) setCell(i, FIRE, 30);
  } else {
    if (t === LAVA) setCell(i, STONE);
    else if (t === FIRE) setCell(i, EMPTY);
    else if (t === WATER && rnd() < 0.5) setCell(i, ICE);
    else if (t === STEAM) setCell(i, WATER);
  }
}
function canvasPos(e) { const r = canvas.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) / r.width * GW), y: Math.floor((e.clientY - r.top) / r.height * GH) }; }
let drawing = false, lastP = null, undoPushed = false;
canvas.addEventListener("pointerdown", (e) => {
  Sound.init(); e.preventDefault(); drawing = true; undoPushed = false;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  const p = canvasPos(e); lastP = p;
  if (S.mode === "puzzle" && S.running) { toast("Press ■ Stop to edit again"); return; }
  pushUndo(); undoPushed = true; paint(p.x, p.y);
});
canvas.addEventListener("pointermove", (e) => {
  const p = canvasPos(e); hover = p;
  if (!drawing) return;
  if (S.mode === "puzzle" && S.running) return;
  // interpolate
  const steps = Math.max(Math.abs(p.x - lastP.x), Math.abs(p.y - lastP.y), 1);
  for (let k = 1; k <= steps; k++) paint(Math.round(lastP.x + (p.x - lastP.x) * k / steps), Math.round(lastP.y + (p.y - lastP.y) * k / steps));
  lastP = p;
});
const endDraw = () => { drawing = false; };
canvas.addEventListener("pointerup", endDraw); canvas.addEventListener("pointercancel", endDraw);
canvas.addEventListener("pointerleave", () => { hover = null; });
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

/* ---------------- UI ---------------- */
function renderElemBar() {
  const bar = $("#elemBar"); if (!bar) return;
  bar.innerHTML = "";
  const list = S.mode === "puzzle" ? Object.keys(LEVELS[S.level].elems).map(Number) : PALETTE;
  for (const e of list) {
    const locked = S.mode !== "puzzle" && EL[e].pro && !isPro();
    const b = document.createElement("button"); b.type = "button";
    b.className = "elbtn" + (S.elem === e && S.tool === "draw" ? " sel" : "") + (locked ? " locked" : "");
    const bud = S.mode === "puzzle" ? '<span class="bud">' + (S.budget[e] || 0) + "</span>" : (save.settings.names ? EL[e].name : "");
    b.innerHTML = '<i style="background:rgb(' + EL[e].color.join(",") + ')">' + (locked ? "🔒" : "") + "</i>" + (S.mode === "puzzle" ? EL[e].name + " " + bud : bud);
    b.setAttribute("aria-label", EL[e].name);
    b.addEventListener("click", () => { if (locked) { openPaywall(EL[e].name + " is a Pro element."); return; } S.elem = e; S.tool = "draw"; Sound.click(); renderElemBar(); updateTools(); });
    bar.appendChild(b);
  }
}
function updateTools() {
  $$(".tool").forEach(t => t.classList.toggle("on", t.dataset.tool === S.tool));
  $("#brushLbl").textContent = BRUSH_LBL[S.brush];
  $$(".sb-only").forEach(el => { el.style.display = S.mode === "puzzle" ? "none" : ""; });
}
$$(".tool").forEach(t => t.addEventListener("click", () => {
  const k = t.dataset.tool; Sound.init(); Sound.click();
  if (k === "brush") { S.brush = (S.brush + 1) % BRUSH.length; }
  else if (k === "erase" || k === "heat" || k === "cool") { S.tool = S.tool === k ? "draw" : k; }
  else if (k === "gravity") { gravity = -gravity; toast(gravity > 0 ? "Gravity: down" : "Gravity: up"); }
  else if (k === "undo") { const s = S.undo.pop(); if (s) { restoreSnap(s); renderElemBar(); } else toast("Nothing to undo"); }
  else if (k === "clear") { resetCurrent(); }
  updateTools(); renderElemBar();
}));
function resetCurrent() {
  pushUndo();
  if (S.mode === "puzzle") { const keep = S.level; startLevel(keep); }
  else { clearGrid(); for (let x = 0; x < GW; x++) { setCell(idx(x, 0), WALL); setCell(idx(x, GH - 1), WALL); } for (let y = 0; y < GH; y++) { setCell(idx(0, y), WALL); setCell(idx(GW - 1, y), WALL); } gravity = 1; }
}
$("#runBtn").addEventListener("click", () => {
  Sound.init();
  if (S.mode === "puzzle") {
    if (!S.running) { S.running = true; S.simSteps = 0; S.basinTotal = countType(BASIN); S.ice0 = countType(ICE); S.wood0 = countType(WOOD); S.playerCells = S.playerCells || new Set(); $("#runBtn").textContent = "■ Stop"; }
    else { S.running = false; $("#runBtn").textContent = "▶ Pour"; }
  } else { S.paused = !S.paused; $("#runBtn").textContent = S.paused ? "▶ Play" : "❚❚ Pause"; }
});
$("#playPause").addEventListener("click", () => $("#runBtn").click());
$("#playBack").addEventListener("click", () => { leavePlay(); if (S.mode === "puzzle") { showScreen("levels"); renderLevels(); } else showScreen("menu"); });
function leavePlay() { if (S.mode === "sandbox") S.sandboxState = saveFull(); }

/* options dialog */
$("#playMenu").addEventListener("click", () => { $$("#optDialog .sb-only").forEach(el => { el.style.display = S.mode === "puzzle" ? "none" : ""; }); $("#optDialog").showModal(); });
$("#optClose").addEventListener("click", () => $("#optDialog").close());
$("#optRestart").addEventListener("click", () => { $("#optDialog").close(); resetCurrent(); });
$("#optQuit").addEventListener("click", () => { $("#optDialog").close(); leavePlay(); showScreen("menu"); renderMenu(); });
$("#optBook").addEventListener("click", () => { $("#optDialog").close(); leavePlay(); showScreen("book"); });
$("#optSettings").addEventListener("click", () => { $("#optDialog").close(); leavePlay(); showScreen("settings"); });
$("#optSave").addEventListener("click", () => { $("#optDialog").close(); renderSlots(); $("#slotDialog").showModal(); });
$("#optExport").addEventListener("click", () => {
  $("#optDialog").close();
  const c = document.createElement("canvas"); c.width = GW * 4; c.height = GH * 4; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(canvas, 0, 0, c.width, c.height);
  c.toBlob((b) => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "fluidforge-sandbox.png"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); toast("PNG exported"); });
});
function renderSlots() {
  const list = $("#slotList"); if (!list) return; list.innerHTML = "";
  for (let i = 0; i < 6; i++) {
    const locked = i >= 2 && !isPro();
    const s = save.slots[i];
    const row = document.createElement("div"); row.className = "slot";
    row.innerHTML = "<span>Slot " + (i + 1) + (locked ? " 🔒 Pro" : s ? " · saved" : " · empty") + "</span>" + (locked ? '<button type="button" class="btn small">Unlock</button>' : '<button type="button" class="btn small" data-save="' + i + '">Save</button><button type="button" class="btn small" data-load="' + i + '"' + (s ? "" : " disabled") + ">Load</button>");
    list.appendChild(row);
    if (locked) row.querySelector("button").addEventListener("click", () => { $("#slotDialog").close(); openPaywall("Slots 3–6 are part of FluidForge Pro."); });
  }
  $$("[data-save]", list).forEach(b => b.addEventListener("click", () => { save.slots[b.dataset.save] = packGrid(); persist(); renderSlots(); toast("Saved to slot " + (+b.dataset.save + 1)); }));
  $$("[data-load]", list).forEach(b => b.addEventListener("click", () => { const s = save.slots[b.dataset.load]; if (!s) return; pushUndo(); unpackGrid(s); $("#slotDialog").close(); toast("Loaded slot " + (+b.dataset.load + 1)); }));
}
$("#slotClose").addEventListener("click", () => $("#slotDialog").close());
function packGrid() { // RLE
  const out = []; let cur = type[0], n = 0;
  for (let i = 0; i < N; i++) { if (type[i] === cur && n < 65000) n++; else { out.push(cur, n); cur = type[i]; n = 1; } }
  out.push(cur, n); return { rle: out, gravity };
}
function unpackGrid(s) {
  let i = 0; for (let k = 0; k < s.rle.length; k += 2) { const t = s.rle[k], n = s.rle[k + 1]; for (let j = 0; j < n && i < N; j++) setCell(i++, t, t === FIRE ? 50 : t === STEAM ? 200 : 0); }
  gravity = s.gravity || 1;
}

/* win dialog */
$("#winNext").addEventListener("click", () => { $("#winDialog").close(); const n = S.level + 1; if (n >= 10 && !isPro() && LEVELS[n]) { showScreen("levels"); renderLevels(); openPaywall("Levels 11–20 are part of FluidForge Pro."); return; } startLevel(n); });
$("#winRetry").addEventListener("click", () => { $("#winDialog").close(); startLevel(S.level); });
$("#winLevels").addEventListener("click", () => { $("#winDialog").close(); showScreen("levels"); renderLevels(); });

/* screens */
function showScreen(name) {
  $$("#app > .screen").forEach(s => { s.hidden = true; });
  const el = $("#scr" + name[0].toUpperCase() + name.slice(1)); if (el) el.hidden = false;
  S.screen = name;
  if (name === "play") fitCanvas();
  if (name === "menu") renderMenu();
}
function totalStars() { return Object.values(save.stars).reduce((a, b) => a + b, 0); }
function renderMenu() {
  $("#menuStars").textContent = "★ " + totalStars();
  const solved = Object.keys(save.stars).length;
  $("#campProgress").textContent = solved + "/20 solved";
}
function renderLevels() {
  const g = $("#levelGrid"); if (!g) return; g.innerHTML = "";
  LEVELS.forEach((lv, i) => {
    const locked = i >= 10 && !isPro();
    const st = save.stars[i] || 0;
    const b = document.createElement("button"); b.type = "button"; b.className = "lvl" + (locked ? " locked" : "");
    b.innerHTML = "<b>" + (locked ? "🔒" : i + 1) + "</b><small>" + lv.name + "</small><div class=\"st\">" + (st ? "★★★".slice(0, st) + "☆☆☆".slice(0, 3 - st) : "☆☆☆") + "</div>";
    b.addEventListener("click", () => { Sound.init(); if (locked) { openPaywall("Levels 11–20 are part of FluidForge Pro."); return; } S.playerCells = new Set(); startLevel(i); });
    g.appendChild(b);
  });
  $("#lvlStars").textContent = "★ " + totalStars() + "/60";
}
function renderBook() {
  const list = $("#bookList"); list.innerHTML = "";
  PALETTE.concat([BASIN, GATE]).forEach(e => {
    const d = document.createElement("div"); d.className = "el";
    d.innerHTML = '<div class="sw" style="background:rgb(' + EL[e].color.join(",") + ')"></div><div><b>' + EL[e].name + (EL[e].pro ? " ✦ Pro" : "") + "</b><small>" + EL[e].desc + "</small></div>";
    list.appendChild(d);
  });
  $("#reactionList").innerHTML = [
    "Water + Lava → Stone + Steam", "Fire + Water → Fire goes out (sometimes Steam)", "Fire ignites Wood, Oil, Plant, Seed and Gunpowder",
    "Gunpowder explodes when ignited and sets off nearby gunpowder", "Acid dissolves Stone, Metal, Wood, Plant, Sand and Ice",
    "Spark travels through Metal, Water and Crystal and opens Gates", "Water + Plant → Plant grows; wet Seeds sprout",
    "Ice melts near Fire, Lava or warm Steam", "Steam rises and cools back into Water", "Oil floats on Water and burns fiercely",
    "Sand sinks through Water and turns to glass beside Lava", "Crystal grows into neighbouring Water", "Clone copies the first element that touches it"
  ].map(r => "<li>" + r + "</li>").join("");
}
$$("[data-go]").forEach(b => b.addEventListener("click", () => {
  Sound.init(); Sound.click(); const go = b.dataset.go;
  if (go === "sandbox") { startSandbox(); updateTools(); return; }
  showScreen(go); if (go === "levels") renderLevels(); if (go === "book") renderBook();
}));
$("#menuPro").addEventListener("click", () => openPaywall());
$("#adUpgrade").addEventListener("click", () => openPaywall("Remove ads with FluidForge Pro."));
$("#upgradeBtn").addEventListener("click", () => openPaywall());
$("#proClose").addEventListener("click", closePaywall);
$("#proDialog").addEventListener("click", (e) => { if (e.target === $("#proDialog")) closePaywall(); });
$$(".plan").forEach(p => p.addEventListener("click", () => { selPlan = p.dataset.plan; $$(".plan").forEach(q => q.setAttribute("aria-checked", q === p ? "true" : "false")); $("#planCta").textContent = PLAN_LABEL[selPlan]; }));
$("#planCta").addEventListener("click", () => { if (window.JonidgeMonetization.onPurchase) { window.JonidgeMonetization.onPurchase(selPlan); return; } toast("Purchases arrive with the store version. Use the Pro Preview switch below to try Pro."); });
[$("#restoreBtn"), $("#restoreBtn2")].forEach(b => b.addEventListener("click", restore));
$$("#proPreviewToggle, #proPreviewToggle2").forEach(c => c.addEventListener("change", () => { setProPreview(c.checked); toast(c.checked ? "Pro preview ON" : "Pro preview OFF"); }));
$("#optSound").addEventListener("change", (e) => { save.settings.sound = e.target.checked; persist(); Sound.setSound(save.settings.sound); });
$("#optNames").addEventListener("change", (e) => { save.settings.names = e.target.checked; persist(); renderElemBar(); });
$("#resetBtn").addEventListener("click", () => { if (confirm("Reset all FluidForge progress and saved slots?")) { save = defaults(); S.sandboxState = null; persist(); syncSettings(); renderMenu(); toast("Progress reset"); } });
function syncSettings() { $("#optSound").checked = save.settings.sound; $("#optNames").checked = save.settings.names; }
window.addEventListener("resize", fitCanvas);
window.addEventListener("keydown", (e) => {
  if (S.screen !== "play") return;
  if (e.code === "Space") { e.preventDefault(); $("#runBtn").click(); }
  if (e.code === "KeyE") { S.tool = S.tool === "erase" ? "draw" : "erase"; updateTools(); }
  if (e.code === "KeyB") { S.brush = (S.brush + 1) % BRUSH.length; updateTools(); }
  if (e.code === "KeyZ") { const s = S.undo.pop(); if (s) { restoreSnap(s); renderElemBar(); } }
});

/* ---------------- loop ---------------- */
let last = performance.now(), acc = 0, fpsT = 0, fpsN = 0, fps = 60;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (S.screen === "play") {
    const active = S.mode === "puzzle" ? S.running && !S.won : !S.paused;
    if (active) {
      step(); S.simSteps++;
      if (S.mode === "puzzle") updateGoal();
    }
    renderSim();
    fpsN++; fpsT += dt; if (fpsT > 1) { fps = fpsN / fpsT; fpsN = 0; fpsT = 0; }
  }
  requestAnimationFrame(frame);
}

/* boot */
syncSettings();
setProPreview(proPreview);
showScreen("menu");
updateTools();
requestAnimationFrame(frame);

window.FluidForge = {
  startLevel, startSandbox,
  paint: (x, y, e) => { const old = S.elem, t = S.tool; S.elem = e; S.tool = "draw"; paint(x, y); S.elem = old; S.tool = t; },
  run: () => $("#runBtn").click(),
  counts: () => { const c = {}; for (let i = 0; i < N; i++) { const k = type[i] === EMPTY ? "empty" : EL[type[i]].key; c[k] = (c[k] || 0) + 1; } return c; },
  goal: () => S.mode === "puzzle" ? goalStatus() : null,
  state: () => ({ mode: S.mode, level: S.level, running: S.running, won: S.won, steps: S.simSteps, fps, budget: Object.assign({}, S.budget), screen: S.screen, gravity }),
  ids: { EMPTY, WALL, SAND, WATER, STONE, WOOD, FIRE, LAVA, STEAM, OIL, ACID, ICE, PLANT, GUNPOWDER, METAL, SPARK, CRYSTAL, CLONE, BASIN, GATE, SEED },
  levels: LEVELS.length, cell: (x, y) => { const t = type[idx(x,y)]; return t === EMPTY ? "." : (aux[idx(x,y)] === 1 ? "*" : "") + (EL[t].key[0] === "w" ? "W" : String(t)); }, energized: () => { let c = 0; for (let i = 0; i < N; i++) if (aux[i] === 1) c++; return c + " gate=" + gatePowered; }, col: (x) => { const o = []; for (let y = 0; y < GH; y++) o.push(type[idx(x, y)]); return o.join(""); }, tick: () => tick
};
window.__FFX = {
  LEVELS, S, EL, PALETTE, GW, GH, N, type, life, aux, basinMask, idx, step, startLevel, startSandbox, drawLevel, snapshot, restoreSnap,
  goalStatus, levelWon, usedCount, paint, renderLevels, renderMenu, renderElemBar, showScreen, openPaywall, isPro, toast, persist, $, $$,
  get save() { return save; }, setSave(v) { save = v; }, countType, brushR, BRUSH,
  ids: { EMPTY, WALL, SAND, WATER, STONE, WOOD, FIRE, LAVA, STEAM, OIL, ACID, ICE, PLANT, GUNPOWDER, METAL, SPARK, CRYSTAL, CLONE, BASIN, GATE, SEED, SNOW }
};
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); });
}
})();
