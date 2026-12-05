/* Kite Sprint world: 6 regions x 8 hand-seeded courses, the endless generator, kite stats/upgrades, perks and the ring economy.
 * Pure logic (UMD: browser global KCWorld, node module). Region/endless courses reuse the deterministic sim (js/sim.js) with extra feature types;
 * the DAILY course and its ghosts never touch any of this (see docs/DESIGN.md "World, endless and fairness"). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./sim.js'));
  else root.KCWorld = factory(root.KCSim);
})(this, function (S) {
  'use strict';
  var W = S.W, clamp = S.clamp, TOP = W.CEIL, BOT = W.GROUND, SPAN = BOT - TOP;

  // ---------- generation helpers ----------
  function ctxFor(rnd, F) {
    var c = { F: F, rnd: rnd, d: 0.3, x: 0 };
    c.R = function (a, b) { return a + (b - a) * rnd(); };
    c.rings = function (x0, yc, n, amp, gap) {
      var ph = c.R(0, 6.28), g = gap || 140;
      for (var i = 0; i < n; i++) F.push({ type: 'ring', x: x0 + i * g, y: clamp(yc + Math.sin(ph + i * 0.7) * amp, TOP + 70, BOT - 70), r: 38 });
      return n * g;
    };
    c.bird = function (bx, by, o) { o = o || {}; F.push({ type: 'bird', x: bx, y: by, ax: o.ax || c.R(15, 60), ay: o.ay || c.R(60, 140 + 140 * c.d), f: o.f || c.R(1.2, 2.2 + c.d), ph: c.R(0, 6.28), r: o.r || 24, kind: o.kind || 'bird' }); };
    c.up = function (x0, w, top, power) { F.push({ type: 'updraft', x0: x0, x1: x0 + w, top: top, power: power }); };
    c.gust = function (x0, x1, y0, y1, power) { F.push({ type: 'gust', x0: x0, x1: x1, y0: y0, y1: y1, power: power }); };
    c.vwind = function (x0, x1, y0, y1, power, per) { F.push({ type: 'vwind', x0: x0, x1: x1, y0: y0, y1: y1, power: power, per: per || 0, ph: c.R(0, 6.28) }); };
    c.storm = function (x, y, r, per) { F.push({ type: 'storm', x: x, y: y, r: r, period: per || c.R(2.2, 3.4 - c.d * 0.8), phase: c.R(0, 3) }); };
    c.bolt = function (x, per, ph) { F.push({ type: 'bolt', x: x, x0: x - 60, x1: x + 60, period: per || c.R(2.4, 3.2), phase: ph == null ? c.R(0, 3) : ph }); };
    c.blast = function (x, y, r, per, ph) { F.push({ type: 'blast', x: x, y: y, r: r, x0: x - r, x1: x + r, period: per || c.R(2.6, 3.4), phase: ph == null ? c.R(0, 3) : ph }); };
    c.block = function (x0, x1, y0, y1, shape) { F.push({ type: 'block', x0: x0, x1: x1, y0: y0, y1: y1, shape: shape || 'tower' }); };
    c.devil = function (x, r, h, power, spin) { F.push({ type: 'devil', x: x, x0: x - r - 40, x1: x + r + 40, r: r, h: h, power: power, spin: spin, ph: c.R(0, 6.28) }); };
    return c;
  }
  function pickW(c, w) { var tot = 0, k; for (k in w) tot += w[k]; var r = c.rnd() * tot; for (k in w) { r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; }

  // ---------- regions: each has its own mechanics (segment generators), look, ambience and kite ----------
  var REGIONS = [
    { id: 'coast', name: 'Windward Coast', tag: 'Ride the cliff lift, dodge the gulls', pin: [0.28, 0.40], kite: 'skipper', amb: 'amb-coast', musicRate: 1.0,
      blurb: 'Cliff updrafts launch you high; fast gull flocks fill the sky. Skim the sea for rings.',
      theme: { id: 'coast', name: 'Windward Coast', sky: ['#5EB8FF', '#BFE6FF', '#FFF8E6'], hill: ['#8ED6B0', '#5CB88F', '#2F8FB5'], sun: '#FFF0A8', ground: 'sea', deco: 'gulls' },
      weights: { cliff: 1.3, gulls: 1.2, surf: 0.8, rings: 0.7 },
      seg: function (c, k) {
        var x = c.x, d = c.d;
        if (k === 'cliff') { var w = c.R(200, 280); c.up(x, w, TOP + c.R(60, 300), c.R(2200, 2650)); c.vwind(x - 200, x + w + 300, TOP + 100, BOT - 500, 380, 0); c.rings(x + w + 120, c.R(TOP + 140, TOP + 330), 4, 50); return w + 650; }
        if (k === 'gulls') { var n = 2 + Math.floor(c.rnd() * (1 + d * 3)), gapC = c.R(TOP + 260, BOT - 260); for (var i = 0; i < n; i++) { var by; do { by = c.R(TOP + 80, BOT - 120); } while (Math.abs(by - gapC) < SPAN * 0.16); c.bird(x + i * c.R(110, 210), by, { f: c.R(2.4, 3.6 + d), ax: c.R(30, 90), ay: c.R(70, 160 + 100 * d), kind: 'gull', r: 22 }); } c.rings(x + 40, gapC, 4, 20); return n * 190 + 420; }
        if (k === 'surf') { var gl = c.R(1000, 1500); c.gust(x, x + gl, BOT - 700, BOT, 340); c.rings(x + 150, BOT - c.R(180, 320), 6, 70); return gl; }
        return c.rings(x, c.R(TOP + 300, BOT - 300), 6, c.R(90, 240));
      } },
    { id: 'desert', name: 'Sunscorch Desert', tag: 'Hop thermals, dodge dust devils', pin: [0.52, 0.52], kite: 'dune', amb: 'amb-desert', musicRate: 0.92,
      blurb: 'Hot thermals lift you in broad columns. Dust devils hurl you sideways. Heat haze pushes back low down.',
      theme: { id: 'desert', name: 'Sunscorch Desert', sky: ['#FFB26B', '#FFD9A0', '#FFF3D6'], hill: ['#F2C879', '#E0A95B', '#C98A45'], sun: '#FFF6C4', ground: 'dunes', deco: 'haze' },
      weights: { thermal: 1.4, devil: 1.0, hawk: 0.7, haze: 0.8, rings: 0.6 },
      seg: function (c, k) {
        var x = c.x, d = c.d;
        if (k === 'thermal') { var w = c.R(750, 1150), y1 = BOT - c.R(80, 300); c.vwind(x, x + w, TOP + c.R(200, 520), y1, c.R(1500, 2000), 0); c.rings(x + 200, c.R(TOP + 400, BOT - 500), 5, 120); return w; }
        if (k === 'devil') { var dx = x + 260; c.devil(dx, 70, c.R(650, 900), 2300, 420 + 280 * d); c.rings(dx - 280, c.R(500, 900), 3, 60); c.rings(dx + 160, c.R(300, 700), 3, 60); return 800; }
        if (k === 'hawk') { c.bird(x + 150, c.R(TOP + 300, BOT - 400), { ax: 60, ay: c.R(200, 320), f: c.R(0.9, 1.4), r: 30, kind: 'hawk' }); c.rings(x + 300, c.R(TOP + 300, BOT - 300), 4, 100); return 800; }
        if (k === 'haze') { var hl = c.R(700, 1100); c.gust(x, x + hl, BOT - 650, BOT, -290); c.up(x + hl * 0.4, 200, TOP + 300, 2300); c.rings(x + hl * 0.4 + 260, c.R(TOP + 200, TOP + 450), 3, 40); return hl + 300; }
        return c.rings(x, c.R(TOP + 300, BOT - 300), 6, c.R(90, 240));
      } },
    { id: 'alps', name: 'Frostpeak Alps', tag: 'Thread the passes, beat the downdrafts', pin: [0.40, 0.26], kite: 'hawk', amb: 'amb-alps', musicRate: 1.05,
      blurb: 'Rock peaks and ice walls form narrow passes. Cold downdrafts shove you toward the stone.',
      theme: { id: 'alps', name: 'Frostpeak Alps', sky: ['#7BA9E6', '#C7DDF7', '#F4F9FF'], hill: ['#C9D9EC', '#9DB4D1', '#E9F1FA'], sun: '#F6FBFF', ground: 'snow', deco: 'snow' },
      weights: { pass: 1.4, down: 1.0, peaks: 0.9, squall: 0.6, rings: 0.4 },
      seg: function (c, k) {
        var x = c.x, d = c.d;
        if (k === 'pass') { var gap = Math.max(330, 520 - 150 * d), gc = c.R(TOP + 420, BOT - 420), w = c.R(240, 320); c.block(x, x + w, gc + gap / 2, BOT, 'peak'); c.block(x + 20, x + w + 20, TOP, gc - gap / 2, 'ice'); c.rings(x - 60, gc, 5, 22, 120); return w + 360; }
        if (k === 'down') { var w2 = c.R(700, 1000); c.vwind(x, x + w2, TOP, BOT - 400, -1700, 0); c.up(x + w2 + 60, 190, TOP + 160, 2500); c.rings(x + w2 + 300, TOP + c.R(160, 300), 3, 30); return w2 + 520; }
        if (k === 'peaks') { var n = 2 + Math.floor(c.rnd() * 2), p = 0; for (var i = 0; i < n; i++) { var pw = c.R(260, 380), top = c.R(780, 1150); c.block(x + p, x + p + pw, top, BOT, 'peak'); c.rings(x + p + pw * 0.3, top - 190, 3, 20, 80); p += pw + c.R(130, 220); } return p + 160; }
        if (k === 'squall') { var sl = c.R(600, 900); c.gust(x, x + sl, TOP, TOP + 800, -340); c.rings(x + 60, BOT - c.R(500, 700), 5, 80); return sl; }
        return c.rings(x, c.R(TOP + 300, BOT - 300), 6, c.R(90, 240));
      } },
    { id: 'storm', name: 'Storm Isles', tag: 'Time the lightning through the rain', pin: [0.68, 0.62], kite: 'tempest', amb: 'amb-storm', musicRate: 0.97,
      blurb: 'Tropical squalls: thunderheads, lightning columns and pouring headwinds. Read the warning flashes.',
      theme: { id: 'storm', name: 'Storm Isles', sky: ['#5B7FA8', '#9FB9D2', '#D5E4EE'], hill: ['#4F9D8A', '#2F7F78', '#1F5F6A'], sun: '#E6EEF5', ground: 'isles', deco: 'rain' },
      weights: { bolts: 1.3, heads: 1.0, cells: 1.0, isle: 0.7, rings: 0.4 },
      seg: function (c, k) {
        var x = c.x, d = c.d;
        if (k === 'bolts') { var n = 2 + Math.floor(c.rnd() * (1 + d * 1.6)), per = c.R(2.6, 3.4 - d * 0.6); for (var i = 0; i < n; i++) c.bolt(x + 180 + i * 340, per, i * 0.9 + c.R(0, 0.5)); c.rings(x + 120, c.R(500, 1000), n + 3, 150, 150); return n * 340 + 420; }
        if (k === 'heads') { var hl = c.R(800, 1200); c.gust(x, x + hl, TOP + 150, BOT - 250, -300); c.rings(x + 150, c.R(TOP + 350, BOT - 450), 6, 80); return hl; }
        if (k === 'cells') { var sr = c.R(85, 115), sy = c.R(TOP + 260, BOT - 720); c.storm(x + sr, sy, sr); c.storm(x + sr + c.R(380, 520), sy + c.R(380, 560), sr * 0.9); c.rings(x + sr + 190, sy + sr + 140, 3, 40); return sr * 2 + 900; }
        if (k === 'isle') { c.up(x, 210, BOT - c.R(900, 1100), 2350); c.rings(x + 330, c.R(TOP + 300, TOP + 500), 4, 40); if (c.rnd() < 0.5) c.bird(x + 700, c.R(TOP + 400, BOT - 400), { kind: 'petrel', f: c.R(1.8, 2.8) }); return 900; }
        return c.rings(x, c.R(TOP + 300, BOT - 300), 6, c.R(90, 240));
      } },
    { id: 'city', name: 'Lantern City', tag: 'Over the rooftops, between the fireworks', pin: [0.80, 0.38], kite: 'lantern', amb: 'amb-city', musicRate: 1.0,
      blurb: 'A night festival: rooftops to clear, fireworks that bloom on a timer, warm air rising between towers.',
      theme: { id: 'city', name: 'Lantern City', sky: ['#1B1F4A', '#3C2F7A', '#E0679A'], hill: ['#2C2A5C', '#25234F', '#14142F'], sun: '#FFE9B0', ground: 'city', deco: 'night' },
      weights: { towers: 1.3, fireworks: 1.2, warm: 0.8, lanterns: 0.6 },
      seg: function (c, k) {
        var x = c.x, d = c.d;
        if (k === 'towers') { var n = 2 + Math.floor(c.rnd() * 2), p = 0; for (var i = 0; i < n; i++) { var tw = c.R(150, 220), top = c.R(780, 1180); c.block(x + p, x + p + tw, top, BOT, 'tower'); c.rings(x + p + tw / 2 - 70, top - 180, 3, 14, 70); p += tw + c.R(240, 360); } return p + 140; }
        if (k === 'fireworks') { var m = 2 + Math.floor(c.rnd() * (1 + d * 1.5)); for (var j = 0; j < m; j++) c.blast(x + 200 + j * 330, c.R(TOP + 450, BOT - 520), c.R(150, 200), c.R(2.6, 3.2), j * 0.75 + c.R(0, 0.4)); c.rings(x + 100, c.R(TOP + 300, BOT - 300), m + 3, 200, 150); return m * 330 + 450; }
        if (k === 'warm') { var w = c.R(200, 260); c.up(x, w, TOP + c.R(100, 400), 2400); c.vwind(x + w, x + w + 600, TOP + 200, BOT - 300, 900, 0); c.rings(x + w + 150, c.R(TOP + 200, TOP + 450), 5, 50); return w + 800; }
        return c.rings(x, c.R(TOP + 300, BOT - 300), 7, c.R(120, 260));
      } },
    { id: 'arctic', name: 'Aurora Arctic', tag: 'Ride the jet stream, read the crosswinds', pin: [0.58, 0.14], kite: 'aurorawing', amb: 'amb-arctic', musicRate: 1.08,
      blurb: 'Fast jet streams and crosswinds that swing up and down on a rhythm, under hanging ice and the aurora.',
      theme: { id: 'arctic', name: 'Aurora Arctic', sky: ['#0E2A5C', '#1F6F8B', '#BDF3E3'], hill: ['#CFE9F2', '#9FD0E2', '#E8F7FB'], sun: '#D8FFF1', ground: 'ice', deco: 'aurora' },
      weights: { shear: 1.3, icicles: 1.1, jet: 0.8, bergs: 0.8, rings: 0.4 },
      seg: function (c, k) {
        var x = c.x, d = c.d;
        if (k === 'shear') { var w = c.R(900, 1300), per = c.R(2.6, 3.6 - d * 0.6); c.vwind(x, x + w, TOP, BOT - 200, c.R(1250, 1650), per); c.rings(x + 150, c.R(600, 900), 6, 260, 160); return w; }
        if (k === 'icicles') { var n = 2 + Math.floor(c.rnd() * 2), p = 0; for (var i = 0; i < n; i++) { var iw = c.R(160, 230), tip = c.R(480, 840); c.block(x + p, x + p + iw, TOP, tip, 'ice'); c.rings(x + p + iw / 2 - 40, tip + 200, 3, 30, 60); p += iw + c.R(220, 330); } return p + 120; }
        if (k === 'jet') { var jl = c.R(1100, 1600), jy = c.R(TOP + 100, BOT - 650); c.gust(x, x + jl, jy, jy + 380, 520); c.rings(x + 200, jy + 190, 6, 70); return jl; }
        if (k === 'bergs') { var bw = c.R(300, 420), bt = c.R(900, 1200); c.block(x, x + bw, bt, BOT, 'peak'); c.rings(x + bw * 0.3, bt - 200, 4, 40, 90); return bw + 420; }
        return c.rings(x, c.R(TOP + 300, BOT - 300), 6, c.R(90, 240));
      } }
  ];
  var REGION_BY = {}; REGIONS.forEach(function (r, i) { r.index = i; REGION_BY[r.id] = r; });
  var COURSES_PER_REGION = 8, UNLOCK_NEED = 5;   // clear 5 of 8 courses in a region to open the next

  function finish(F) {
    F.forEach(function (f) { if (f.x0 == null) { f.x0 = f.x - (f.r || 0) - 150; f.x1 = f.x + (f.r || 0) + 150; } });
    F.sort(function (a, b) { return a.x0 - b.x0; });
    F.forEach(function (f, i) { f.id = i; });
  }
  var cache = {};
  /** Course n (0..7) of a region: seeded + fixed, so every player gets the same hand-tuned layout. */
  function courseFor(regionId, n) {
    var key = regionId + ':' + n; if (cache[key]) return cache[key];
    var reg = REGION_BY[regionId], seed = 'kite-' + regionId + '-' + (n + 1), rnd = S.mulberry32(S.hashStr(seed)), F = [], c = ctxFor(rnd, F);
    var L = 14000 + n * 1700 + reg.index * 500, x = 1300, last = '';
    while (x < L - 1700) {
      var p = x / L; c.d = clamp(0.18 + 0.55 * (n / 7) + 0.25 * p + reg.index * 0.04, 0.15, 1.2); c.x = x;
      var kind = pickW(c, reg.weights); if (kind === last && rnd() < 0.6) kind = pickW(c, reg.weights); last = kind;
      var len = reg.seg(c, kind); x += len + c.R(220, 440) * (1.3 - c.d * 0.5);
    }
    c.rings(L - 1200, c.R(500, 1000), 6, 200);
    finish(F);
    var total = F.filter(function (f) { return f.type === 'ring'; }).length;
    var course = { seed: seed, version: S.VERSION, length: L, theme: reg.theme, features: F, region: regionId, n: n, totalRings: total,
      goal: { rings: Math.ceil(total * 0.6), maxHits: 1 } };
    cache[key] = course; return course;
  }

  // ---------- stars, unlocking ----------
  function courseId(regionId, n) { return regionId + ':' + n; }
  function starsFor(course, res) {
    var st = 1; if (res.rings >= course.goal.rings) st = 2; if (st === 2 && res.hits <= course.goal.maxHits) st = 3; return st;
  }
  /** world = { stars: { 'coast:0': 3, ... } } */
  function regionStats(world, regionId) {
    var cleared = 0, stars = 0; for (var n = 0; n < COURSES_PER_REGION; n++) { var s = world.stars[courseId(regionId, n)] || 0; if (s > 0) cleared++; stars += s; }
    return { cleared: cleared, stars: stars, maxStars: COURSES_PER_REGION * 3, complete: cleared >= COURSES_PER_REGION };
  }
  function regionUnlocked(world, regionId) {
    var i = REGION_BY[regionId].index; if (i === 0) return true;
    return regionStats(world, REGIONS[i - 1].id).cleared >= UNLOCK_NEED;
  }
  function courseUnlocked(world, regionId, n) { return regionUnlocked(world, regionId) && (n === 0 || (world.stars[courseId(regionId, n - 1)] || 0) > 0); }
  function totalStars(world) { var t = 0; REGIONS.forEach(function (r) { t += regionStats(world, r.id).stars; }); return t; }

  // ---------- kites (stats), upgrades, economy ----------
  var STATS = [['lift', 'Lift'], ['dive', 'Dive speed'], ['dur', 'Durability'], ['gust', 'Gust handling'], ['magnet', 'Ring magnet']];
  var KITES = [
    { id: 'breeze', name: 'Breeze', price: 0, region: null, base: { lift: 3, dive: 3, dur: 3, gust: 3, magnet: 2 }, look: { shape: 'diamond', a: '#FF5D73', b: '#FFD166' }, blurb: 'Balanced starter.' },
    { id: 'sprinter', name: 'Sprinter', price: 120, region: null, base: { lift: 4, dive: 4, dur: 3, gust: 3, magnet: 3 }, look: { shape: 'delta', a: '#FF7A59', b: '#FFC857' }, blurb: 'A little quicker everywhere.' },
    { id: 'skipper', name: 'Gull Skipper', price: 300, region: 'coast', base: { lift: 6, dive: 3, dur: 3, gust: 4, magnet: 2 }, look: { shape: 'delta', a: '#3A86FF', b: '#E8F6FF' }, blurb: 'Floaty. Loves cliff lift.' },
    { id: 'dune', name: 'Dune Glider', price: 400, region: 'desert', base: { lift: 4, dive: 3, dur: 4, gust: 6, magnet: 3 }, look: { shape: 'swallow', a: '#F4A261', b: '#FFE8B0' }, blurb: 'Thermals and gusts are its friends.' },
    { id: 'hawk', name: 'Summit Hawk', price: 520, region: 'alps', base: { lift: 4, dive: 6, dur: 5, gust: 3, magnet: 2 }, look: { shape: 'swallow', a: '#5D7DB3', b: '#EAF2FF' }, blurb: 'Heavy and sturdy, dives hard.' },
    { id: 'tempest', name: 'Tempest', price: 650, region: 'storm', base: { lift: 5, dive: 4, dur: 6, gust: 5, magnet: 2 }, look: { shape: 'hex', a: '#6C5CE7', b: '#FFE66D' }, blurb: 'Tough kite for rough air.' },
    { id: 'lantern', name: 'Lantern Fly', price: 800, region: 'city', base: { lift: 5, dive: 5, dur: 4, gust: 4, magnet: 6 }, look: { shape: 'leaf', a: '#FF5D8F', b: '#FFD36B' }, blurb: 'Pulls rings in from afar.' },
    { id: 'aurorawing', name: 'Aurora Wing', price: 1000, region: 'arctic', base: { lift: 6, dive: 6, dur: 6, gust: 6, magnet: 4 }, look: { shape: 'hex', a: '#00E5FF', b: '#7B2FF7' }, blurb: 'The best all-rounder.' }
  ];
  var KITE_BY = {}; KITES.forEach(function (k) { KITE_BY[k.id] = k; });
  var TIER_COST = [30, 70, 140], MAX_TIER = 3, MAX_LEVEL = 10;
  function level(kiteId, tiers, stat) { var k = KITE_BY[kiteId]; return Math.min(MAX_LEVEL, k.base[stat] + ((tiers && tiers[kiteId] && tiers[kiteId][stat]) || 0)); }
  function levels(kiteId, tiers) { var o = {}; STATS.forEach(function (s) { o[s[0]] = level(kiteId, tiers, s[0]); }); return o; }
  /** Stat levels -> sim modifiers. Level 3 on every stat (except magnet 2) is exactly neutral (1.0). */
  function modsFor(lv) {
    return { lift: 1 + 0.035 * (lv.lift - 3), grav: 1 + 0.035 * (lv.dive - 3), gust: 1 + 0.05 * (lv.gust - 3), upd: 1 + 0.03 * (lv.gust - 3),
      head: Math.max(0.6, 1 - 0.04 * (lv.gust - 3)), magnet: 5 * (lv.magnet - 2), keep: 0.6 + 0.025 * (lv.dur - 3) };
  }
  function maxHp(lv) { return 80 + 10 * lv.dur; }
  function tierCost(tiers, kiteId, stat) { var t = (tiers && tiers[kiteId] && tiers[kiteId][stat]) || 0; if (t >= MAX_TIER || level(kiteId, tiers, stat) >= MAX_LEVEL) return null; return TIER_COST[t]; }
  function kiteUnlocked(world, kiteId) { var k = KITE_BY[kiteId]; return !k.region || regionStats(world, k.region).complete; }

  // ---------- endless perks (bought before a run with rings, or picked up during it) ----------
  var PERKS = [
    { id: 'x2', name: 'Ring Doubler', price: 40, icon: '✖2', desc: 'Every ring counts double for this run.' },
    { id: 'fix', name: 'Kite Fix', price: 50, icon: '🔧', desc: 'Auto-repairs 45% once when your HP gets low.' },
    { id: 'second', name: 'Second Chance', price: 100, icon: '♥', desc: 'If the kite breaks, it comes back once at 50% HP.' },
    { id: 'shield', name: 'Shield', price: 45, icon: '🛡', desc: 'Absorbs your first 2 hits.' },
    { id: 'magnet', name: 'Magnet', price: 30, icon: '🧲', desc: 'Strong ring magnet for the first 40 seconds.' }
  ];
  var PERK_BY = {}; PERKS.forEach(function (p) { PERK_BY[p.id] = p; });
  var PICKUPS = { repair: { name: 'Repair patch', icon: '🔧' }, x2: { name: 'Ring Doubler (20 s)', icon: '✖2' }, shield: { name: 'Shield', icon: '🛡' }, magnet: { name: 'Magnet (15 s)', icon: '🧲' } };
  /** sim fx for a run, from the perks the player armed (each costs one from the stock). */
  function fxFromPerks(ids) {
    var fx = { x2T: 0, magnetT: 0, shield: 0, second: 0, fix: 0 };
    (ids || []).forEach(function (id) { if (id === 'x2') fx.x2T = 1e9; else if (id === 'fix') fx.fix = 1; else if (id === 'second') fx.second = 1; else if (id === 'shield') fx.shield = 2; else if (id === 'magnet') fx.magnetT = 40; });
    return fx;
  }

  // ---------- endless ----------
  var BIOME_LEN = 8000;
  function biomeAt(x) { return REGIONS[Math.floor(Math.max(0, x) / BIOME_LEN) % REGIONS.length]; }
  function endlessCourse(seed) {
    var rnd = S.mulberry32(S.hashStr('endless-' + seed)), F = [], c = ctxFor(rnd, F), course;
    var st = { x: 1500, last: '', nextPerk: 2600, nextRepair: 4200 };
    course = { seed: 'endless-' + seed, version: S.VERSION, length: Infinity, theme: REGIONS[0].theme, features: F, region: 'endless', endless: true, genTo: 0, regionAt: biomeAt };
    course.extend = function (upto) {
      while (st.x < upto) {
        var reg = biomeAt(st.x), local = (st.x % BIOME_LEN) / BIOME_LEN;
        c.d = clamp(0.25 + st.x / 45000, 0.25, 2.3); c.x = st.x;
        var kind = pickW(c, reg.weights); if (kind === st.last && rnd() < 0.6) kind = pickW(c, reg.weights); st.last = kind;
        var len = reg.seg(c, kind); st.x += len + c.R(200, 420) * (1.3 - Math.min(1, c.d) * 0.5);
        if (st.x > st.nextPerk) { var k = pickW(c, { x2: 1, shield: 1, magnet: 1 }); F.push({ type: 'perk', kind: k, x: st.x - 200, y: c.R(TOP + 300, BOT - 300), r: 34 }); st.nextPerk = st.x + c.R(2400, 3600); }
        if (st.x > st.nextRepair) { F.push({ type: 'perk', kind: 'repair', x: st.x - 100, y: c.R(TOP + 300, BOT - 300), r: 34 }); st.nextRepair = st.x + c.R(3600, 5200); }
      }
      // keep features sorted by x0 for the sim's cursor scan; only the freshly generated tail is unsorted
      for (var i = 0; i < F.length; i++) if (F[i].x0 == null) { var f = F[i]; f.x0 = f.x - (f.r || 0) - 150; f.x1 = f.x + (f.r || 0) + 150; }
      var from = course._sortedTo || 0, tail = F.slice(from).sort(function (a, b) { return a.x0 - b.x0; });
      for (var j = 0; j < tail.length; j++) { F[from + j] = tail[j]; tail[j].id = from + j; }
      course._sortedTo = F.length; course.genTo = upto;
    };
    course.extend(4500);
    return course;
  }
  function metres(x) { return Math.max(0, Math.floor(x / 10)); }
  function endlessBank(rings, x) { return rings * ECON.ring + Math.floor(metres(x) / ECON.metresPerRing); }
  /** Ring payouts (v3 economy). Every collected ring is worth 2 wallet rings in every mode. */
  var ECON = { ring: 2, finish: 10, star: 25, metresPerRing: 40 };
  /** Wallet rings for one finished region course: collected x2, +10 for finishing, +25 per NEW star. */
  function courseBank(rings, newStars) { return rings * ECON.ring + ECON.finish + newStars * ECON.star; }

  // ---------- lookahead bot (tests, autopilot demos): rolls the sim forward for a few candidate inputs ----------
  function cloneState(s) { var c = Object.assign({}, s); c.taken = Object.assign({}, s.taken); c.events = []; if (s.fx) c.fx = Object.assign({}, s.fx); return c; }
  var POLICIES = [[0, 0], [1, 0], [1, 10], [1, 22], [0, 10], [0, 22], [1, 36], [0, 36], [1, 5], [0, 5]];   // [startHold, switchAfterTicks]
  function planHold(s, course, H) {
    H = H || 54; var best = -1e18, bestHold = false, F = course.features;
    var nr = null; for (var i = s.cursor; i < F.length; i++) { var f = F[i]; if (f.x0 > s.x + 900) break; if (f.type === 'ring' && !s.taken[f.id] && f.x > s.x + 10) { nr = f; break; } }
    for (var p = 0; p < POLICIES.length; p++) {
      var c = cloneState(s), pol = POLICIES[p], h0 = !!pol[0], sw = pol[1], hits0 = s.hits, rings0 = s.rings, x0 = s.x, guard = 0, crossY = null;
      for (var t = 0; t < H && !c.finished && !c.dead; t++) {
        S.step(c, course, t < sw ? h0 : !h0); c.events.length = 0; if (c.y > BOT - 30) guard++;
        if (nr && crossY == null && c.x >= nr.x) crossY = c.y;
      }
      var score = (c.hits - hits0) * -900 + (c.rings - rings0) * 60 + (c.x - x0) * 0.08 - guard * 12 - (c.dead ? 5000 : 0);
      if (nr) score -= Math.abs((crossY == null ? c.y : crossY) - nr.y) * (crossY == null ? 0.05 : 0.35);
      else score -= Math.abs(c.y - 760) * 0.02;
      if (c.y < TOP + 60) score -= 20;
      if (score > best) { best = score; bestHold = sw > 0 ? h0 : !h0; }
    }
    return bestHold;
  }
  /** Fly a course with the lookahead bot. opts: { mods, hp, fx, maxTicks, extend }. Returns the final state. */
  function botFly(course, opts) {
    opts = opts || {}; var s = S.newState(opts.mods || opts.hp ? { mods: opts.mods, hp: opts.hp, fx: opts.fx } : null), hold = false, maxTicks = opts.maxTicks || 60 * 200;
    while (!s.finished && !s.dead && s.tick < maxTicks) {
      if (course.extend) course.extend(s.x + 3000);
      if (s.tick % 3 === 0) hold = planHold(s, course);
      S.step(s, course, hold); s.events.length = 0;
    }
    return s;
  }

  return { REGIONS: REGIONS, REGION_BY: REGION_BY, COURSES_PER_REGION: COURSES_PER_REGION, UNLOCK_NEED: UNLOCK_NEED, courseFor: courseFor, courseId: courseId, starsFor: starsFor,
    regionStats: regionStats, regionUnlocked: regionUnlocked, courseUnlocked: courseUnlocked, totalStars: totalStars,
    STATS: STATS, KITES: KITES, KITE_BY: KITE_BY, TIER_COST: TIER_COST, MAX_TIER: MAX_TIER, level: level, levels: levels, modsFor: modsFor, maxHp: maxHp, tierCost: tierCost, kiteUnlocked: kiteUnlocked,
    PERKS: PERKS, PERK_BY: PERK_BY, PICKUPS: PICKUPS, fxFromPerks: fxFromPerks, BIOME_LEN: BIOME_LEN, biomeAt: biomeAt, endlessCourse: endlessCourse, metres: metres, endlessBank: endlessBank, ECON: ECON, courseBank: courseBank, ECON: ECON, courseBank: courseBank,
    planHold: planHold, botFly: botFly };
});
