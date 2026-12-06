/* Hexglen engine: hex board, daily seed, tile bag, scoring, requests, share string.
   Pure functions, no DOM. Works in the browser (window.HH) and in Node (require). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HH = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var GAME_NAME = 'Hexglen';           // final name; formerly "Hexhaven", renamed because that name was taken (see docs/design.md section 1)
  var SEED_VERSION = 'v1';              // bump ONLY to deliberately change every future day
  var RADIUS = 2;                       // 19 cells
  var TILES_PER_DAY = 15;
  var TYPES = ['forest', 'field', 'river', 'house', 'windmill', 'market'];
  var LABEL = { forest: 'Forest', field: 'Field', river: 'River', house: 'House', windmill: 'Windmill', market: 'Market' };
  var EMOJI = { forest: '🌲', field: '🌾', river: '🌊', house: '🏠', windmill: '🌀', market: '🧺' };
  var DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

  /* ---------- board ---------- */
  function key(q, r) { return q + ',' + r; }
  function dist(a, b) {
    var dq = a[0] - b[0], dr = a[1] - b[1];
    return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
  }
  var CELLS = (function () {
    var out = [];
    for (var r = -RADIUS; r <= RADIUS; r++)
      for (var q = -RADIUS; q <= RADIUS; q++)
        if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= RADIUS) out.push([q, r]);
    return out; // row-major, top row first
  })();
  var CELL_SET = {}; CELLS.forEach(function (c) { CELL_SET[key(c[0], c[1])] = true; });
  function inBoard(q, r) { return !!CELL_SET[key(q, r)]; }
  function neighbors(q, r) {
    var out = [];
    for (var i = 0; i < 6; i++) { var nq = q + DIRS[i][0], nr = r + DIRS[i][1]; if (inBoard(nq, nr)) out.push([nq, nr]); }
    return out;
  }

  /* ---------- seeded RNG (xmur3 -> sfc32), identical in every language ---------- */
  function xmur3(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16; return h >>> 0;
    };
  }
  function sfc32(a, b, c, d) {
    return function () {
      a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
      var t = (a + b) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11); d = (d + 1) | 0; t = (t + d) | 0; c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
  }
  function makeRng(seedStr) {
    var s = xmur3(seedStr), g = sfc32(s(), s(), s(), s());
    for (var i = 0; i < 12; i++) g(); // warm-up
    return g;
  }
  function randInt(rng, n) { return Math.floor(rng() * n); }

  /* ---------- date handling ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function utcDateKey(d) { d = d || new Date(); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function validDateKey(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
    var d = new Date(s + 'T00:00:00Z');
    return !isNaN(d) && utcDateKey(d) === s;
  }
  function dayNumber(dateKey) { return Math.floor(new Date(dateKey + 'T00:00:00Z').getTime() / 86400000); }
  function puzzleNumber(dateKey) { return dayNumber(dateKey) - dayNumber('2026-11-01') + 1; } // #1 = 2026-11-01 (placeholder epoch)

  /* ---------- weather & requests ---------- */
  var WEATHER = [
    { id: 'clear', icon: '☀️', name: 'Clear Skies', text: 'Windmills score 3 per field instead of 2.' },
    { id: 'rain', icon: '🌧️', name: 'Rainy Day', text: 'Every river tile scores +1 extra.' },
    { id: 'harvest', icon: '🌕', name: 'Amber Moon', text: 'Each field cluster scores +1 per tile extra.' },
    { id: 'leaves', icon: '🍂', name: 'Golden Leaves', text: 'Each forest cluster scores +1 per tile extra.' }
  ];

  // request templates: check(stats) -> boolean. stats come from analyse().
  var REQUESTS = {
    easy: [
      { id: 'grove3', text: 'Grow a Forest grove of 3 or more connected tiles', ok: function (s) { return s.maxForest >= 3; } },
      { id: 'pasture3', text: 'Grow a Field patch of 3 or more connected tiles', ok: function (s) { return s.maxField >= 3; } },
      { id: 'river3', text: 'Run a river with its ends 3 hexes apart', ok: function (s) { return s.maxRiverSpan >= 3; } },
      { id: 'snug1', text: 'Build one Snug house (4+ different neighbours)', ok: function (s) { return s.snug >= 1; } },
      { id: 'watermill1', text: 'Build a Watermill (windmill by a river and a field)', ok: function (s) { return s.watermills >= 1; } }
    ],
    hard: [
      { id: 'grove5', text: 'Grow a Forest grove of 5 or more connected tiles', ok: function (s) { return s.maxForest >= 5; } },
      { id: 'pasture5', text: 'Grow a Field patch of 5 or more connected tiles', ok: function (s) { return s.maxField >= 5; } },
      { id: 'river5', text: 'Run a river clear across the board (ends 4 hexes apart)', ok: function (s) { return s.maxRiverSpan >= 4; } },
      { id: 'snug2', text: 'Build two Snug houses', ok: function (s) { return s.snug >= 2; } },
      { id: 'mill3', text: 'Give one windmill 3 neighbouring fields', ok: function (s) { return s.maxMillFields >= 3; } },
      { id: 'square3', text: 'Surround a market with 3 or more houses', ok: function (s) { return s.maxMarketHouses >= 3; } }
    ]
  };
  var REQUEST_POINTS = { easy: 6, hard: 12 };

  /* ---------- daily puzzle (the seed algorithm; see docs/design.md section 4) ---------- */
  var EXTRA_WEIGHTS = ['forest', 'forest', 'field', 'field', 'river', 'river', 'house', 'house', 'windmill', 'market'];
  function seedString(dateKey) { return 'hexglen|' + SEED_VERSION + '|' + dateKey; }
  function generateDaily(dateKey) {
    var rng = makeRng(seedString(dateKey));
    var bag = [];
    TYPES.forEach(function (t) { bag.push(t, t); });              // 12 = two of every type
    var counts = {}; bag.forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    while (bag.length < TILES_PER_DAY) {                           // 3 seeded extras, max 4 of a type
      var t = EXTRA_WEIGHTS[randInt(rng, EXTRA_WEIGHTS.length)];
      if (counts[t] >= 4) continue;
      counts[t]++; bag.push(t);
    }
    for (var i = bag.length - 1; i > 0; i--) {                     // Fisher-Yates
      var j = randInt(rng, i + 1), tmp = bag[i]; bag[i] = bag[j]; bag[j] = tmp;
    }
    var weather = WEATHER[randInt(rng, WEATHER.length)];
    var e = REQUESTS.easy[randInt(rng, REQUESTS.easy.length)];
    var h = REQUESTS.hard[randInt(rng, REQUESTS.hard.length)];
    return {
      date: dateKey, number: puzzleNumber(dateKey), seed: seedString(dateKey),
      tiles: bag, weather: weather.id,
      requests: [{ tier: 'easy', id: e.id }, { tier: 'hard', id: h.id }]
    };
  }
  function weatherById(id) { return WEATHER.filter(function (w) { return w.id === id; })[0]; }
  function requestDef(tier, id) { return REQUESTS[tier].filter(function (r) { return r.id === id; })[0]; }

  /* ---------- scoring: a pure function of the finished (or partial) board ---------- */
  function tri(n) { return n * (n + 1) / 2; }
  function components(board, type) { // connected clusters of one type; returns arrays of [q,r]
    var seen = {}, out = [];
    CELLS.forEach(function (c) {
      var k = key(c[0], c[1]);
      if (board[k] !== type || seen[k]) return;
      var stack = [c], comp = []; seen[k] = true;
      while (stack.length) {
        var cur = stack.pop(); comp.push(cur);
        neighbors(cur[0], cur[1]).forEach(function (n) {
          var nk = key(n[0], n[1]);
          if (board[nk] === type && !seen[nk]) { seen[nk] = true; stack.push(n); }
        });
      }
      out.push(comp);
    });
    return out;
  }
  function span(comp) {
    var m = 0;
    for (var i = 0; i < comp.length; i++) for (var j = i + 1; j < comp.length; j++) m = Math.max(m, dist(comp[i], comp[j]));
    return m;
  }
  var RIVER_SPAN_BONUS = [0, 0, 2, 5, 9];
  function neighborTypes(board, q, r) {
    return neighbors(q, r).map(function (n) { return board[key(n[0], n[1])]; }).filter(Boolean);
  }
  function analyse(board) {
    var s = { maxForest: 0, maxField: 0, maxRiverSpan: 0, snug: 0, watermills: 0, maxMillFields: 0, maxMarketHouses: 0 };
    components(board, 'forest').forEach(function (c) { s.maxForest = Math.max(s.maxForest, c.length); });
    components(board, 'field').forEach(function (c) { s.maxField = Math.max(s.maxField, c.length); });
    components(board, 'river').forEach(function (c) { s.maxRiverSpan = Math.max(s.maxRiverSpan, span(c)); });
    CELLS.forEach(function (c) {
      var t = board[key(c[0], c[1])], nt = neighborTypes(board, c[0], c[1]);
      if (t === 'house') {
        var distinct = {}; nt.forEach(function (x) { if (x !== 'house') distinct[x] = 1; });
        if (Object.keys(distinct).length >= 4) s.snug++;
      } else if (t === 'windmill') {
        var f = nt.filter(function (x) { return x === 'field'; }).length;
        s.maxMillFields = Math.max(s.maxMillFields, f);
        if (f >= 1 && nt.indexOf('river') >= 0) s.watermills++;
      } else if (t === 'market') {
        s.maxMarketHouses = Math.max(s.maxMarketHouses, nt.filter(function (x) { return x === 'house'; }).length);
      }
    });
    return s;
  }
  /* score(board, opts) -> { total, parts: {grove, pasture, river, windmill, house, market, request}, requestsDone:[bool,bool], notes:[...] }
     opts.weather = weather id, opts.requests = [{tier,id},...] */
  function score(board, opts) {
    opts = opts || {};
    var w = opts.weather, P = { grove: 0, pasture: 0, river: 0, windmill: 0, house: 0, market: 0, request: 0 };
    var notes = [];
    components(board, 'forest').forEach(function (c) {
      var n = c.length, p = tri(n) + (w === 'leaves' ? n : 0); P.grove += p; if (n >= 2) notes.push({ rule: 'grove', n: n, points: p });
    });
    components(board, 'field').forEach(function (c) {
      var n = c.length, p = tri(n) + (w === 'harvest' ? n : 0); P.pasture += p; if (n >= 2) notes.push({ rule: 'pasture', n: n, points: p });
    });
    components(board, 'river').forEach(function (c) {
      var n = c.length, sp = span(c), p = n + (w === 'rain' ? n : 0) + RIVER_SPAN_BONUS[Math.min(sp, 4)];
      P.river += p; if (n >= 2) notes.push({ rule: 'river', n: n, span: sp, points: p });
    });
    var perField = w === 'clear' ? 3 : 2;
    CELLS.forEach(function (c) {
      var t = board[key(c[0], c[1])]; if (!t) return;
      var nt = neighborTypes(board, c[0], c[1]);
      if (t === 'windmill') {
        var f = nt.filter(function (x) { return x === 'field'; }).length;
        var mult = nt.indexOf('river') >= 0 ? 2 : 1;
        var p = f * perField * mult; P.windmill += p;
        if (p) notes.push({ rule: 'windmill', fields: f, water: mult === 2, points: p });
      } else if (t === 'house') {
        var distinct = {}; nt.forEach(function (x) { if (x !== 'house') distinct[x] = 1; });
        var d = Object.keys(distinct).length, p2 = d + (d >= 4 ? 3 : 0); P.house += p2;
        if (p2) notes.push({ rule: 'house', distinct: d, snug: d >= 4, points: p2 });
      } else if (t === 'market') {
        var h = nt.filter(function (x) { return x === 'house'; }).length, p3 = 2 * h; P.market += p3;
        if (p3) notes.push({ rule: 'market', houses: h, points: p3 });
      }
    });
    var stats = analyse(board), done = [];
    (opts.requests || []).forEach(function (rq) {
      var def = requestDef(rq.tier, rq.id), ok = !!(def && def.ok(stats));
      done.push(ok); if (ok) P.request += REQUEST_POINTS[rq.tier];
    });
    var total = 0; Object.keys(P).forEach(function (k) { total += P[k]; });
    return { total: total, parts: P, requestsDone: done, notes: notes, stats: stats };
  }
  var PART_LABEL = { grove: 'Forests', pasture: 'Fields', river: 'Rivers', windmill: 'Windmills', house: 'Houses', market: 'Markets', request: 'Villager requests' };
  var PART_TILE = { grove: 'forest', pasture: 'field', river: 'river', windmill: 'windmill', house: 'house', market: 'market' };
  // how many tiles of each scoring part are on the board (shown next to the points on the results screen)
  function partCounts(board) {
    var c = { grove: 0, pasture: 0, river: 0, windmill: 0, house: 0, market: 0 };
    Object.keys(board).forEach(function (k) { Object.keys(PART_TILE).forEach(function (p) { if (board[k] === PART_TILE[p]) c[p]++; }); });
    return c;
  }
  // what each tile likes (tooltips, tutorial). weather id optional.
  function tileTip(type, weather) {
    var perField = weather === 'clear' ? 3 : 2;
    return {
      forest: 'Forest: connected Forests form a grove. 1, 3, 6, 10... points, so keep them together.' + (weather === 'leaves' ? ' Golden Leaves: +1 per tile.' : ''),
      field: 'Field: connected Fields form a patch. 1, 3, 6, 10... points, so keep them together.' + (weather === 'harvest' ? ' Amber Moon: +1 per tile.' : ''),
      river: 'River: 1 point per tile, plus +2 / +5 / +9 when the river spans 2 / 3 / 4+ hexes end to end.' + (weather === 'rain' ? ' Rainy Day: +1 per tile.' : ''),
      house: 'House: +1 for every different kind of neighbour (not Houses), +3 more at 4 or more kinds.',
      windmill: 'Windmill: +' + perField + ' for each touching Field, doubled when it also touches a River.',
      market: 'Market: +2 for each touching House.'
    }[type] || '';
  }
  function diffParts(before, after) {
    var out = [];
    Object.keys(PART_LABEL).forEach(function (k) {
      var d = after.parts[k] - before.parts[k]; if (d !== 0) out.push({ key: k, label: PART_LABEL[k], delta: d });
    });
    return out;
  }

  /* ---------- game state ---------- */
  // state: { daily, board:{k:type}, queue:[types] (remaining incl. current), stash:null|type, history:[], undosLeft, stashUsed }
  var DAILY_UNDOS = 1, PRACTICE_UNDOS = 3;
  /* Deterministic tray order, applied the same way for every player.
     generateDaily.tiles (the seeded bag, frozen in tests/seed-golden.json) is left untouched.
     If the first two tiles already allow a 2-placement score of 3 or more, the deal is left as shuffled.
     Otherwise the earliest pair that can (two Forests, two Fields, or Field+Windmill) is pulled to the front,
     keeping the relative order of everything else. First tile alone cannot score +3; the 2nd can make the total >= 3. */
  function openingDelta(a, b, weather) {
    var board = {}; board[key(0, 0)] = a; board[key(1, 0)] = b;
    return score(board, { weather: weather }).total;
  }
  function pullPairToFront(tiles, a, b) {
    var first = null, second = null, rest = [];
    tiles.forEach(function (t) {
      if (first === null && t === a) first = t;
      else if (second === null && t === b) second = t;
      else rest.push(t);
    });
    return (first && second) ? [first, second].concat(rest) : tiles.slice();
  }
  function secondIndex(tiles, type) {
    var n = 0, i;
    for (i = 0; i < tiles.length; i++) if (tiles[i] === type) { n++; if (n === 2) return i; }
    return -1;
  }
  function openingDeal(tiles, weather) {
    var bag = tiles.slice();
    if (bag.length < 2) return bag;
    if (openingDelta(bag[0], bag[1], weather) >= 3) return bag;
    var f2 = secondIndex(bag, 'forest'), d2 = secondIndex(bag, 'field'), type = null;
    if (f2 >= 0 && d2 >= 0) type = f2 <= d2 ? 'forest' : 'field';
    else if (f2 >= 0) type = 'forest';
    else if (d2 >= 0) type = 'field';
    if (type) return pullPairToFront(bag, type, type);
    if (bag.indexOf('field') >= 0 && bag.indexOf('windmill') >= 0) return pullPairToFront(bag, 'field', 'windmill');
    return bag;
  }
  function newGame(daily, opts) {
    var undos = opts && opts.undos != null ? opts.undos : DAILY_UNDOS;
    return { daily: daily, board: {}, queue: openingDeal(daily.tiles, daily.weather), stash: null, history: [], undosLeft: undos, undosMax: undos, placed: 0 };
  }
  function current(g) { return g.queue.length ? g.queue[0] : (g.stash || null); }
  function isOver(g) { return g.queue.length === 0 && g.stash === null; }
  function place(g, q, r) {
    if (!inBoard(q, r) || g.board[key(q, r)] || isOver(g)) return false;
    var snapshot = { board: Object.assign({}, g.board), queue: g.queue.slice(), stash: g.stash, placed: g.placed };
    var t;
    if (g.queue.length) t = g.queue.shift(); else { t = g.stash; g.stash = null; }
    g.board[key(q, r)] = t; g.placed++; g.history.push(snapshot);
    return t;
  }
  function stash(g) { // swap the current tile with the stash (or park it if the stash is empty)
    if (isOver(g)) return false;
    if (g.stash === null) { if (g.queue.length < 2) return false; g.stash = g.queue.shift(); return true; }
    if (!g.queue.length) return false;
    var t = g.queue[0]; g.queue[0] = g.stash; g.stash = t; return true;
  }
  function undo(g) {
    if (!g.history.length || g.undosLeft <= 0) return false;
    var s = g.history.pop(); g.board = s.board; g.queue = s.queue; g.stash = s.stash; g.placed = s.placed; g.undosLeft--; return true;
  }
  // Live progress toward one villager request, for the quest chips + hex highlight. Pure function of the board.
  // -> { cur, goal, label, cells:[[q,r]..], done }
  function questProgress(board, req) {
    var id = req.id, st = analyse(board), out = { cur: 0, goal: 1, label: '', cells: [], done: false }, i, best;
    function biggest(type) { var b = []; components(board, type).forEach(function (c) { if (c.length > b.length) b = c; }); return b; }
    function widest() { var b = [], bs = -1; components(board, 'river').forEach(function (c) { var s = span(c); if (s > bs || (s === bs && c.length > b.length)) { bs = s; b = c; } }); return b; }
    function houseKinds(q, r) { var d = {}; neighborTypes(board, q, r).forEach(function (x) { if (x !== 'house') d[x] = 1; }); return Object.keys(d).length; }
    function pickBest(type, f) { var b = null, bv = -1; CELLS.forEach(function (c) { if (board[key(c[0], c[1])] !== type) return; var v = f(c); if (v > bv) { bv = v; b = c; } }); return b ? [b].concat(neighbors(b[0], b[1]).filter(function (n) { return !!board[key(n[0], n[1])]; })) : []; }
    if (id === 'grove3' || id === 'grove5') { out.goal = id === 'grove3' ? 3 : 5; out.cur = st.maxForest; out.cells = biggest('forest'); out.label = 'Forest grove ' + Math.min(out.cur, out.goal) + '/' + out.goal; }
    else if (id === 'pasture3' || id === 'pasture5') { out.goal = id === 'pasture3' ? 3 : 5; out.cur = st.maxField; out.cells = biggest('field'); out.label = 'Field patch ' + Math.min(out.cur, out.goal) + '/' + out.goal; }
    else if (id === 'river3' || id === 'river5') { out.goal = id === 'river3' ? 3 : 4; out.cur = st.maxRiverSpan; out.cells = widest(); out.label = 'River reach ' + Math.min(out.cur, out.goal) + '/' + out.goal; }
    else if (id === 'snug1' || id === 'snug2') {
      out.goal = id === 'snug1' ? 1 : 2; out.cur = st.snug; best = 0;
      CELLS.forEach(function (c) { if (board[key(c[0], c[1])] === 'house' && houseKinds(c[0], c[1]) < 4) best = Math.max(best, houseKinds(c[0], c[1])); });
      out.cells = pickBest('house', function (c) { return houseKinds(c[0], c[1]) >= 4 ? -1 : houseKinds(c[0], c[1]); });
      out.label = 'Snug houses ' + Math.min(out.cur, out.goal) + '/' + out.goal + (out.cur < out.goal && best ? ' (best house: ' + best + '/4 kinds)' : '');
    }
    else if (id === 'watermill1') {
      out.goal = 1; out.cur = st.watermills;
      function wm(c) { var nt = neighborTypes(board, c[0], c[1]); return (nt.indexOf('field') >= 0 ? 1 : 0) + (nt.indexOf('river') >= 0 ? 1 : 0); }
      best = 0; CELLS.forEach(function (c) { if (board[key(c[0], c[1])] === 'windmill') best = Math.max(best, wm(c)); });
      out.cells = pickBest('windmill', wm);
      out.label = 'Watermill ' + out.cur + '/1' + (!out.cur ? ' (best windmill: ' + best + '/2 of Field + River)' : '');
    }
    else if (id === 'mill3') { out.goal = 3; out.cur = st.maxMillFields; out.cells = pickBest('windmill', function (c) { return neighborTypes(board, c[0], c[1]).filter(function (x) { return x === 'field'; }).length; }); out.label = 'Windmill fields ' + Math.min(out.cur, 3) + '/3'; }
    else if (id === 'square3') { out.goal = 3; out.cur = st.maxMarketHouses; out.cells = pickBest('market', function (c) { return neighborTypes(board, c[0], c[1]).filter(function (x) { return x === 'house'; }).length; }); out.label = 'Houses by a Market ' + Math.min(out.cur, 3) + '/3'; }
    out.done = out.cur >= out.goal;
    out.cells = out.cells.map(function (c) { return [c[0], c[1]]; });
    return out;
  }
  function gameScore(g) { return score(g.board, { weather: g.daily.weather, requests: g.daily.requests }); }

  /* ---------- ranks, village rewards, share string ---------- */
  var STAR_THRESHOLDS = [30, 45, 60];            // calibrated by tools/calibrate.js (see docs/calibration.txt); lowered in round 2 so a decent first game earns a star
  function stars(total) { return STAR_THRESHOLDS.filter(function (t) { return total >= t; }).length; }
  var RANKS = [[0, 'Seedling'], [25, 'Wanderer'], [35, 'Neighbour'], [45, 'Gardener'], [52, 'Villager'], [58, 'Harvester'], [64, 'Mayor'], [72, 'Glenkeeper'], [82, 'Legend of the Glen']];
  function rank(total) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (total >= x[0]) r = x[1]; }); return r; }

  // Score -> village reward: always one building; tiers add decoration; completed requests add decorations.
  var BUILDINGS = ['cottage', 'cottage', 'well', 'barn', 'bakery', 'cottage', 'chapel', 'bridge', 'mill', 'inn'];
  var DECOS = ['flowers', 'bench', 'lantern', 'scarecrow', 'fountain'];
  function villageReward(daily, total, requestsDone) {
    var rng = makeRng('hexglen|village|' + daily.date), items = [];
    items.push({ kind: 'building', type: BUILDINGS[randInt(rng, BUILDINGS.length)] });
    var st = stars(total);
    for (var i = 0; i < st; i++) items.push({ kind: 'deco', type: DECOS[randInt(rng, DECOS.length)] });
    requestsDone.forEach(function (ok) { if (ok) items.push({ kind: 'deco', type: DECOS[randInt(rng, DECOS.length)] }); });
    return items;
  }

  function shareString(daily, board, total, extras) {
    extras = extras || {};
    var rows = [], idx = 0, line, i;
    var rowLens = [3, 4, 5, 4, 3];
    for (var ri = 0; ri < CELLS.length; ) {
      var len = rowLens[rows.length], cells = CELLS.slice(ri, ri + len);
      line = cells.map(function (c) { var t = board[key(c[0], c[1])]; return t ? EMOJI[t] : '⬜'; }).join('');
      var indent = (5 - len); // en-space per half emoji
      var pre = ''; for (i = 0; i < indent; i++) pre += '\u2002';
      rows.push(pre + line); ri += len;
    }
    var w = weatherById(daily.weather);
    var head = GAME_NAME + ' #' + daily.number + ' · ' + daily.date;
    var st = stars(total), starStr = ''; for (i = 0; i < 3; i++) starStr += i < st ? '⭐' : '▫️';
    var reqs = (extras.requestsDone || []).map(function (ok) { return ok ? '✅' : '▫️'; }).join('');
    var lines = [head, starStr + ' ' + total + ' pts · ' + rank(total), w.icon + ' ' + w.name + '  ' + reqs];
    return lines.concat(rows).concat(extras.streak ? ['🔥 ' + extras.streak + '-day streak'] : []).join('\n');
  }

  /* ---------- streak with gentle freeze (pure) ---------- */
  // st: { last:'YYYY-MM-DD'|null, streak:n, freezes:n, best:n, sinceFreeze:n }
  function emptyStreak() { return { last: null, streak: 0, freezes: 1, best: 0, sinceFreeze: 0 }; }
  function streakOnComplete(st, dateKey) {
    st = Object.assign({}, st);
    if (st.last === dateKey) return st;
    var gap = st.last ? dayNumber(dateKey) - dayNumber(st.last) : null;
    if (gap === null || gap > 1 + st.freezes || gap < 1) {
      // gap<1 means a back-dated date; treat as no change. gap beyond freezes resets.
      if (gap !== null && gap < 1) return st;
      st.streak = 1;
      st.sinceFreeze = 1;
    } else {
      st.freezes -= (gap - 1); // each missed day burns one freeze
      st.streak += 1;
      st.sinceFreeze = (st.sinceFreeze || 0) + 1;
    }
    if (st.sinceFreeze >= 7 && st.freezes < 2) { st.freezes++; st.sinceFreeze = 0; } // earn one per 7 played days, max 2
    st.last = dateKey; st.best = Math.max(st.best, st.streak);
    return st;
  }
  // Streak shown on the home screen: still alive if the gap can be covered by freezes.
  function streakAlive(st, todayKey) {
    if (!st.last) return false;
    var gap = dayNumber(todayKey) - dayNumber(st.last);
    return gap <= 1 + st.freezes;
  }

  return {
    GAME_NAME: GAME_NAME, SEED_VERSION: SEED_VERSION, RADIUS: RADIUS, TILES_PER_DAY: TILES_PER_DAY,
    TYPES: TYPES, LABEL: LABEL, EMOJI: EMOJI, CELLS: CELLS, DIRS: DIRS, WEATHER: WEATHER, REQUESTS: REQUESTS, REQUEST_POINTS: REQUEST_POINTS,
    PART_LABEL: PART_LABEL, STAR_THRESHOLDS: STAR_THRESHOLDS, RIVER_SPAN_BONUS: RIVER_SPAN_BONUS,
    key: key, dist: dist, inBoard: inBoard, neighbors: neighbors, makeRng: makeRng, randInt: randInt,
    utcDateKey: utcDateKey, validDateKey: validDateKey, dayNumber: dayNumber, puzzleNumber: puzzleNumber,
    seedString: seedString, generateDaily: generateDaily, weatherById: weatherById, requestDef: requestDef,
    components: components, analyse: analyse, score: score, diffParts: diffParts, partCounts: partCounts, tileTip: tileTip, questProgress: questProgress,
    DAILY_UNDOS: DAILY_UNDOS, PRACTICE_UNDOS: PRACTICE_UNDOS,
    openingDeal: openingDeal, openingDelta: openingDelta,
    newGame: newGame, current: current, isOver: isOver, place: place, stash: stash, undo: undo, gameScore: gameScore,
    stars: stars, rank: rank, villageReward: villageReward, shareString: shareString,
    emptyStreak: emptyStreak, streakOnComplete: streakOnComplete, streakAlive: streakAlive
  };
});
