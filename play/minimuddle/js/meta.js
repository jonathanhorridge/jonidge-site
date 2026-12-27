/* Minimuddle meta progression (pure logic, no DOM, no network): Muddle of the Day (date seed, combined score, streak),
 * stickers, per-game stars + "next goal", earned hats, the early-unlock price ladder and short number formatting.
 * Everything uses the device's local date only. Loaded in the browser as window.MG_META and in Node tests via require(). */
(function (root, factory) { var M = factory(); if (typeof module === 'object' && module.exports) module.exports = M; else root.MG_META = M; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DAY = 86400000;

  /* ---------- dates (local calendar day; day numbers via UTC so DST never makes a day 23 or 25 h long) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function validKey(k) { return typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k); }
  function dayNum(k) { if (!validKey(k)) return NaN; var p = k.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY); }

  /* ---------- seeded picks ---------- */
  function hash(s) { var h = 2166136261 >>> 0; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- per-game stars (solo / vs computer only) ----------
   * score games: thresholds for 1, 2, 3 stars on the round's score (lower:true = fewer is better).
   * vs-computer games: a win on Easy = 1 star, Medium = 2, Hard = 3. */
  var STARS = {
    bop:   { t: [15, 30, 45], unit: 'point' },
    dial:  { t: [5, 10, 15], unit: 'hit' },
    echo:  { t: [4, 8, 12], unit: 'note' },
    pop:   { t: [15, 30, 50], unit: 'point' },
    hop:   { t: [120, 250, 600], unit: 'm', raw: true },   // GT P22: an idle run is ~70 m, random tapping ~100 (max ~165); 400 m was easy once you have the rhythm, so ★★★ is 600 m
    putt:  { t: [20, 16, 14], lower: true, unit: 'stroke' },
    sums:  { t: [10, 20, 30], unit: 'right', raw: true },
    patch: { t: [150, 90, 60], lower: true, unit: 's', raw: true },
    knot:  { t: [120, 75, 45], lower: true, unit: 's', raw: true },
    slide: { t: [999, 45, 26], lower: true, unit: 'move' },
    snap:  { t: [400, 320, 260], lower: true, unit: 'ms', raw: true },
    tint:  { t: [8, 15, 22], unit: 'found', raw: true },
    tower: { t: [10, 20, 30], unit: 'block' },
    twin:  { t: [20, 15, 12], lower: true, unit: 'turn' },
    ripple: { t: [15, 28, 40], unit: 'point' },
    vault: { t: [7, 5, 4], lower: true, unit: 'try', raw: true },
    paddle: { t: [200, 550, 1000], unit: 'point' },
    spout: { t: [330, 250, 195], lower: true, unit: 'turn' },
    quilt: { t: [8, 20, 36], unit: 'patches', raw: true },   // raw: 'patch' + s would read 'patchs'
    dew: { t: [15, 32, 50], unit: 'point' },
    fog: { t: [6, 3, 0], lower: true, unit: 'mistake' },
    lantern: { t: [95, 72, 58], lower: true, unit: 'move' },
    drum: { t: [20, 50, 90], unit: 'point' },
    jar: { t: [120, 85, 64], lower: true, unit: 'move' },
    lily: { t: [5, 3, 1], lower: true, unit: 'frog' },
    hoop: { t: [8, 16, 26], unit: 'point' },
    beam: { t: [40, 28, 19], lower: true, unit: 'turn' },
    curl: { t: [6, 12, 19], unit: 'point' },
    kite: { t: [10, 20, 30], unit: 'bow' },
    step: { t: [12, 24, 34], unit: 'point' },
    wick: { t: [20, 45, 70], unit: 'point' },
    dash: { t: [20, 45, 75], unit: 'point' },
    quill: { t: [70, 50, 36], lower: true, unit: 'stroke' }
  };
  var DIFF_STARS = { easy: 1, medium: 2, hard: 3 };
  function qty(n, unit, raw) { return raw ? n + (unit === 'm' || unit === 's' || unit === 'ms' ? ' ' : ' ') + unit : n + ' ' + unit + (n === 1 ? '' : 's'); }
  function scoreStars(id, score) {
    var c = STARS[id]; if (!c || score == null || !isFinite(score)) return 0;
    var n = 0; for (var i = 0; i < 3; i++) if (c.lower ? score <= c.t[i] : score >= c.t[i]) n = i + 1; return n;
  }
  /** stars for one finished round. def = game definition, res = what the game reported, diff = computer level (or null) */
  /*  GT P8: in games where one Hard win is mostly luck, ★★★ asks for skill: def.star3 = 'margin2' (beat Hard by 2+ rounds,
   *  e.g. Pebble Paper Snip 3–0 or 3–1) or 'streak2' (beat Hard twice in a row, e.g. Plunkpot). A plain Hard win gives ★★.
   *  ctx.hardRun = Hard wins in a row before this round. */
  function roundStars(def, res, mode, diff, ctx) {
    if (mode !== 'solo' || !def || !res) return 0;
    if (res.stars != null) return Math.max(0, Math.min(3, res.stars | 0));
    if (def.solo === 'cpu' && res.winner === 1 && diff === 'hard' && def.star3) {
      if (def.star3 === 'margin2') return (res.margin | 0) >= 2 ? 3 : 2;
      if (def.star3 === 'streak2') return ((ctx && ctx.hardRun) | 0) + 1 >= 2 ? 3 : 2;
    }
    if (def.solo === 'cpu') return res.winner === 1 ? (DIFF_STARS[diff] || 1) : 0;
    return scoreStars(def.id, res.score);
  }
  /** a short "next goal" line for the hub card */
  function nextGoal(def, have) {
    have = have | 0; if (have >= 3) return '★★★ all stars';
    var want = have + 1, mark = '★'.repeat(want);
    if (def.solo === 'cpu' && want === 3 && def.star3) return 'Next ★★★: ' + (def.star3 === 'margin2' ? 'beat Hard by 2 (3–0 or 3–1)' : 'beat Hard twice in a row');
    if (def.solo === 'cpu') return want === 1 ? 'First ★: beat Easy' : 'Next ' + mark + ': beat the computer on ' + ['Easy', 'Medium', 'Hard'][want - 1];
    var c = STARS[def.id]; if (!c) return have ? 'Next ' + mark : 'Play once for ★';
    if (def.id === 'slide' && want === 1) return 'Next ★: solve it';
    return 'Next ' + mark + ': ' + (c.lower ? 'at most ' : '') + qty(c.t[want - 1], c.unit, c.raw);
  }
  function totalStars(stars) { var n = 0; for (var k in stars) if (Object.prototype.hasOwnProperty.call(stars, k)) n += Math.max(0, Math.min(3, stars[k] | 0)); return n; }
  /** fill in stars for an older save from its bests (score games only; vs-computer wins were never recorded) */
  function starsFromBests(best) { var out = {}; for (var id in best) { var n = scoreStars(id, best[id]); if (n) out[id] = n; } return out; }

  /* ---------- earned hats (never sold; only from stars or stickers) ---------- */
  var REWARD_HATS = [
    { id: 'acorn',   name: 'Acorn cap',   stars: 6 },
    { id: 'propel',  name: 'Whirl cap',   stars: 18 },
    { id: 'wizard',  name: 'Moon hat',    stars: 36 },
    { id: 'starry',  name: 'Star crown',  stars: 60 },
    { id: 'bow',     name: 'Ribbon bow',  stickers: 1 },
    { id: 'sunhat',  name: 'Sun hat',     stickers: 3 },
    { id: 'topper',  name: 'Tall hat',    stickers: 6 }
  ];
  function hatsEarned(stars, stickers) { return REWARD_HATS.filter(function (h) { return h.stars ? stars >= h.stars : stickers >= h.stickers; }).map(function (h) { return h.id; }); }
  /** the next star hat still to earn, e.g. { hat, need: 2 } -> "2 stars from the Whirl cap" (null when all are earned) */
  function nextStarHat(stars) { for (var i = 0; i < REWARD_HATS.length; i++) { var h = REWARD_HATS[i]; if (h.stars && stars < h.stars) return { hat: h, need: h.stars - stars }; } return null; }
  function nextStickerHat(n) { for (var i = 0; i < REWARD_HATS.length; i++) { var h = REWARD_HATS[i]; if (h.stickers && n < h.stickers) return { hat: h, need: h.stickers - n }; } return null; }

  /* ---------- Muddle of the Day ---------- */
  var DAILY_POOL = ['bop', 'dial', 'echo', 'pop', 'hop', 'putt', 'sums', 'patch', 'knot', 'slide', 'snap', 'tint', 'tower', 'twin', 'ripple', 'vault', 'paddle', 'spout', 'quilt', 'dew', 'fog', 'lantern', 'drum', 'jar', 'lily', 'hoop', 'beam', 'curl', 'crate', 'kite', 'step', 'wick', 'dash', 'quill'];
  var DAILY_BONUS = 25;
  /* Twist modes in the daily: of today's three games exactly one plays its twist mode (picked from the date, so it is the same for
   * everyone on the same date). Twist rounds have their own point thresholds (a bit lower than Classic: the twists are harder). */
  var DAILY_TWISTS = { snap: 'trick', sums: 'sudden', tint: 'shift', pop: 'windy', bop: 'twins', dial: 'drift' };
  var TWIST_STARS = {
    'snap:trick':  { t: [450, 350, 280], lower: true },
    'sums:sudden': { t: [6, 12, 20] },
    'tint:shift':  { t: [6, 11, 17] },
    'pop:windy':   { t: [12, 24, 40] },
    'bop:twins':   { t: [12, 24, 36] },
    'dial:drift':  { t: [4, 8, 12] }
  };
  /** today's three games (same for everyone on the same date) and their round seeds; one of them carries the day's twist mode (pick.mode, else 'classic') */
  function dailyPick(key, available) {
    var pool = DAILY_POOL.filter(function (id) { return !available || available.indexOf(id) >= 0; }).sort();
    var r = rng(hash('minimuddle-daily-' + key)), out = [];
    while (out.length < 3 && pool.length) { var i = Math.floor(r() * pool.length); out.push({ id: pool[i], seed: hash(key + ':' + pool[i]) % 1000000000 }); pool.splice(i, 1); }
    var tr = rng(hash('minimuddle-twist-' + key)), able = out.map(function (x, i) { return DAILY_TWISTS[x.id] ? i : -1; }).filter(function (i) { return i >= 0; });
    if (!able.length && out.length === 3) {   // no twist-capable game today: swap the third game for a twist-capable one so every day has a twist
      var cand = pool.filter(function (id) { return DAILY_TWISTS[id]; });
      if (cand.length) { var id = cand[Math.floor(tr() * cand.length)]; out[2] = { id: id, seed: hash(key + ':' + id) % 1000000000 }; able = [2]; }
    }
    var tw = able.length ? able[Math.floor(tr() * able.length)] : -1;
    out.forEach(function (x, i) { x.mode = i === tw ? DAILY_TWISTS[x.id] : 'classic'; });
    return out;
  }
  /** a round's score as 0..1000 daily points: 1/2/3 star thresholds map to 300/600/900, the rest is interpolated (capped) */
  function dailyPoints(id, score, mode) {
    var c = (mode && mode !== 'classic' && TWIST_STARS[id + ':' + mode]) || STARS[id]; if (!c || score == null || !isFinite(score)) return 0;
    var t = c.t, lower = !!c.lower, v = lower ? -score : score, T = t.map(function (x) { return lower ? -x : x; });
    if (id === 'slide' && lower) T[0] = -70;   // "any solve" is 1 star in Slidebox; points still reward fewer moves
    var pts;
    if (v >= T[2]) { var step = Math.max(1e-9, Math.abs(T[2] - T[1])); pts = 900 + 100 * Math.min(1, (v - T[2]) / step); }
    else if (v >= T[1]) pts = 600 + 300 * (v - T[1]) / Math.max(1e-9, T[2] - T[1]);
    else if (v >= T[0]) pts = 300 + 300 * (v - T[0]) / Math.max(1e-9, T[1] - T[0]);
    else { var base = lower ? T[0] * 2 : 0; pts = 300 * Math.max(0, (v - base) / Math.max(1e-9, T[0] - base)); }
    return Math.max(0, Math.min(1000, Math.round(pts)));
  }

  /* ---------- streak ----------
   * st = { n, best, last: 'YYYY-MM-DD', lastAt: ms } . A completed daily on the next calendar day adds one; a missed day resets.
   * Tolerant of clocks and time zones: completing on the same or an EARLIER date (clock or zone moved back) changes nothing,
   * and a 2-day jump within 24 real hours of the last run (flew east across zones) still counts as the next day. */
  function gap(st, key, now) {
    if (!st || !validKey(st.last)) return null;
    var d = dayNum(key) - dayNum(st.last);
    if (d === 2 && st.lastAt && now != null && now - st.lastAt > 0 && now - st.lastAt < 24 * 3600000) d = 1;   // 2 calendar days in < 24 h is only possible after a zone / clock jump
    return d;
  }
  function streakComplete(st, key, now) {
    st = st || { n: 0, best: 0, last: '', lastAt: 0 }; var d = gap(st, key, now), o = { n: st.n | 0, best: st.best | 0, last: st.last, lastAt: st.lastAt || 0 };
    if (d != null && d <= 0) return { st: o, counted: false };
    o.n = d === 1 ? o.n + 1 : 1; o.best = Math.max(o.best, o.n); o.last = key; o.lastAt = now || 0;
    return { st: o, counted: true };
  }
  /** GT M1-retest P5: a daily run that was started (1-2 games done) before midnight finishes under its start date, as long as
   *  the last game ended less than 3 hours ago. Returns the day key the daily should use right now. */
  function dailyDayFor(d, key, now) {
    if (d && validKey(d.day) && d.day !== key && !d.complete && d.i > 0 && d.i < 3 && dayNum(key) - dayNum(d.day) === 1 && d.at && now - d.at >= 0 && now - d.at < 3 * 3600000) return d.day;
    return key;
  }
  /** the streak to show on the hub today: alive if done today or yesterday, otherwise 0 */
  function streakNow(st, key, now) { var d = gap(st, key, now); return d != null && d <= 1 ? (st.n | 0) : 0; }

  /* ---------- stickers (earned by the daily run; each one is shown in the collection) ---------- */
  var STICKERS = [
    { id: 'first',  name: 'First Muddle',  desc: 'Finish a Muddle of the Day', test: function (c) { return c.done >= 1; } },
    { id: 'streak3', name: 'Three in a row', desc: 'A 3-day streak', test: function (c) { return c.streak >= 3; } },
    { id: 'streak7', name: 'Week of muddles', desc: 'A 7-day streak', test: function (c) { return c.streak >= 7; } },
    { id: 'streak14', name: 'Fortnight', desc: 'A 14-day streak', test: function (c) { return c.streak >= 14; } },
    { id: 'streak30', name: 'Moon of muddles', desc: 'A 30-day streak', test: function (c) { return c.streak >= 30; } },
    { id: 'done10', name: 'Ten days', desc: 'Finish 10 Muddles of the Day', test: function (c) { return c.done >= 10; } },
    { id: 'done25', name: 'Regular', desc: 'Finish 25 Muddles of the Day', test: function (c) { return c.done >= 25; } },
    { id: 'high',   name: 'High muddle',   desc: 'Score 2,000 or more in one daily run', test: function (c) { return c.score >= 2000; } },
    { id: 'perfect', name: 'Golden day',   desc: '900+ points in all three daily games', test: function (c) { return c.pts && c.pts.length === 3 && c.pts.every(function (p) { return p >= 900; }); } }
  ];
  function newStickers(have, ctx) { have = have || {}; return STICKERS.filter(function (s) { return !have[s.id] && s.test(ctx); }).map(function (s) { return s.id; }); }

  /* ---------- early unlocks: the first few locked games are cheaper so 2-3 open in a first session ---------- */
  var UNLOCK_LADDER = [50, 80, 120];
  function unlockCost(def, nUnlocked) { if (!def || !def.lockCost) return 0; var c = UNLOCK_LADDER[nUnlocked | 0]; return c != null ? Math.min(c, def.lockCost) : def.lockCost; }

  /** 999 -> '999', 12345 -> '12.3k', 123456 -> '123k' (hub header coin pill) */
  function short(n) { n = Math.floor(+n || 0); if (n < 10000) return String(n); if (n < 100000) return (Math.floor(n / 100) / 10).toFixed(1).replace(/\.0$/, '') + 'k'; if (n < 1e6) return Math.floor(n / 1000) + 'k'; return (Math.floor(n / 1e5) / 10).toFixed(1).replace(/\.0$/, '') + 'M'; }

  /* ---------- first-play hints (one line, shown on a player's first round of each game) ---------- */
  var HINTS = {
    bop: 'Tap each critter as it pops up. Gold ones are worth 3!', dial: 'Wait for the needle to reach the gold zone, then tap.',
    echo: 'Watch the chimes, then tap them back in the same order.', fence: 'Tap between two posts to lay a fence. Close a square to claim it.',
    flipf: 'Tap a glowing dot to place a disc and flip a line.', hands: 'Pick Pebble, Paper or Snip on your half.',
    knot: 'Drag the dots until no strings glow red.', leaf: 'Tap a leaf to pick it and every leaf to its right, then tap Done.',
    plunk: 'Tap Toss to add dots. Bank before a 1 wipes your turn.', pop: 'Pop only balloons in your banner colour.',
    puck: 'Drag your paddle to knock the puck into the far goal.', hop: 'Tap anywhere to hop. Tap again in the air to hop twice.',
    putt: 'Drag back from anywhere and let go to putt.', sums: 'Tap the right answer before the bar runs out.',
    patch: 'Tap a tile. The number tells how many bees sleep around it.', rally: 'Slide your finger left and right to move your paddle.',
    ribbon: 'Tap the left or right side of the screen to turn.', rowdrop: 'Tap a column to drop your pebble. Make four in a line.',
    seed: 'Tap one of your pits to sow its seeds.', slide: 'Tap a tile next to the gap to slide it.',
    snap: 'Wait for green, then tap fast. Too early loses the point!', pebbles: 'Tap a square to place a pebble. Three in a line wins.',
    tint: 'Find the one flower with a slightly different tint.', tower: 'Tap to drop the block right on top of the tower.',
    tug: 'Tap your half as fast as you can to pull the knot.', twin: 'Tap two cards to find a matching pair.',
    ripple: 'Drag back and let go to throw. Keep it flat and fast to skip.',
    mill: 'Place pebbles, then slide them. Three in a line makes a mill.',
    vault: 'Fill the row with chimes, then tap Ring to test your guess.',
    paddle: 'Drag left and right to keep the dewdrop on your leaf paddle.',
    crown: 'Tap a pebble, then a glowing square. A jump must be taken when one is there.',
    spout: 'Tap pipe pieces to turn them until water reaches every flower.',
    quilt: 'Watch which patches glow, then tap them back.',
    dew: 'Slide the cup to catch dewdrops and dodge the burrs.',
    fog: 'Pick the Boat or Wave brush, then mark the hidden paper boats.',
    lantern: 'Tap a peg to lift its top lantern, then tap another peg.',
    drum: 'Tap anywhere just as a ripple crosses the rim ring.',
    jar: 'Tap a jar, then another, to pour petals. One colour per jar.',
    lily: 'Tap a frog, then tap a glowing empty pad to hop.',
    hoop: 'Drag back and let go to flick a hoop. Watch the wind.',
    beam: 'Tap mirror shards to turn them and light every flower.',
    curl: 'Drag back and let go to slide. Hold while it slides to sweep.',
    pip: 'Tap a tile, then tap a glowing open end of the trail.',
    crate: 'Swipe, or tap a neighbouring square, to push the crates.',
    kite: 'Hold to climb, let go to sink. Stay inside the wind band.',
    step: 'Tap when the next lantern swings close.',
    wick: 'Tap just as the spark reaches the marked bead.',
    dash: 'Swipe left or right to change lane, or tap a lane.',
    moss: 'Tap a piece, then tap a glowing spot to move there.',
    quill: 'Drag from an ink pot to the matching pot.'
  };

  return { DAY: DAY, dayKey: dayKey, dayNum: dayNum, dailyDayFor: dailyDayFor, validKey: validKey, hash: hash, rng: rng, STARS: STARS, scoreStars: scoreStars, roundStars: roundStars, nextGoal: nextGoal,
    totalStars: totalStars, starsFromBests: starsFromBests, REWARD_HATS: REWARD_HATS, hatsEarned: hatsEarned, nextStarHat: nextStarHat, nextStickerHat: nextStickerHat,
    DAILY_POOL: DAILY_POOL, DAILY_TWISTS: DAILY_TWISTS, TWIST_STARS: TWIST_STARS, DAILY_BONUS: DAILY_BONUS, dailyPick: dailyPick, dailyPoints: dailyPoints, streakComplete: streakComplete, streakNow: streakNow,
    STICKERS: STICKERS, newStickers: newStickers, UNLOCK_LADDER: UNLOCK_LADDER, unlockCost: unlockCost, short: short, HINTS: HINTS };
});
