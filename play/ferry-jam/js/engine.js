/* Harbor rules engine (display name lives in js/brand.js) + BFS solver + seeded generator. Browser + Node. */
(function (root, factory) {
  var Engine = factory();
  if (typeof module === 'object' && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DIR = {
    N: { dr: -1, dc: 0, backR:  1, backC:  0 },
    E: { dr:  0, dc: 1, backR:  0, backC: -1 },
    S: { dr:  1, dc: 0, backR: -1, backC:  0 },
    W: { dr:  0, dc: -1, backR:  0, backC:  1 }
  };
  var COLOR_LIST = ['red', 'blue', 'yellow', 'green', 'orange'];

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function cellsOf(car) {
    var d = DIR[car.dir];
    var out = [{ r: car.r, c: car.c }];
    for (var i = 1; i < car.len; i++) {
      out.push({ r: car.r + d.backR * i, c: car.c + d.backC * i });
    }
    return out;
  }

  function inBounds(level, r, c) {
    return r >= 0 && c >= 0 && r < level.rows && c < level.cols;
  }

  function activeBarriers(level, state) {
    var open = (state && state.openGates) || [];
    return (level.barriers || []).filter(function (b) { return open.indexOf(b.id) === -1; });
  }

  function occupancy(level, stateOrCars) {
    var cars, barriers;
    if (stateOrCars && stateOrCars.cars) {
      cars = stateOrCars.cars;
      barriers = activeBarriers(level, stateOrCars);
    } else {
      cars = stateOrCars || [];
      barriers = level.barriers || [];
    }
    var grid = {};
    function mark(r, c, val) { grid[r + ',' + c] = val; }
    (level.obstacles || []).forEach(function (o) { mark(o.r, o.c, '#'); });
    barriers.forEach(function (b) { mark(b.r, b.c, 'gate:' + b.id); });
    cars.forEach(function (car) {
      cellsOf(car).forEach(function (p) { mark(p.r, p.c, car.id); });
    });
    return grid;
  }

  function isLocked(car, state) {
    if (!car.locked) return false;
    return ((state && state.keysCollected) || []).indexOf(car.locked) === -1;
  }

  function canExit(level, car, grid, state) {
    if (state && isLocked(car, state)) return false;
    var d = DIR[car.dir];
    var r = car.r, c = car.c;
    for (;;) {
      r += d.dr; c += d.dc;
      if (!inBounds(level, r, c)) return true;
      if (grid[r + ',' + c]) return false;
    }
  }

  /* what is in the way of a car's straight run to the edge: {kind:'car', id}, {kind:'obstacle'|'gate', r, c} or null */
  function blockerOf(level, car, grid) {
    var d = DIR[car.dir], r = car.r, c = car.c;
    for (;;) {
      r += d.dr; c += d.dc;
      if (!inBounds(level, r, c)) return null;
      var v = grid[r + ',' + c];
      if (v) {
        if (v === '#') return { kind: 'obstacle', r: r, c: c };
        if (String(v).indexOf('gate:') === 0) return { kind: 'gate', r: r, c: c };
        return { kind: 'car', id: v, r: r, c: c };
      }
    }
  }

  function exitEdge(car) {
    var d = DIR[car.dir];
    if (d.dr < 0) return 'N';
    if (d.dr > 0) return 'S';
    if (d.dc < 0) return 'W';
    return 'E';
  }

  function validateLevel(level) {
    var seen = {}, grid = {}, issues = [];
    (level.obstacles || []).forEach(function (o) {
      if (!inBounds(level, o.r, o.c)) issues.push('obstacle out of bounds');
      grid[o.r + ',' + o.c] = '#';
    });
    (level.barriers || []).forEach(function (b) {
      if (!inBounds(level, b.r, b.c)) issues.push('barrier out of bounds');
      var k = b.r + ',' + b.c;
      if (grid[k]) issues.push('barrier overlaps ' + grid[k]);
      grid[k] = 'gate:' + b.id;
    });
    (level.cars || []).forEach(function (car) {
      if (seen[car.id]) issues.push('duplicate id ' + car.id);
      seen[car.id] = true;
      if (!DIR[car.dir]) issues.push(car.id + ' bad dir');
      cellsOf(car).forEach(function (p) {
        if (!inBounds(level, p.r, p.c)) issues.push(car.id + ' out of bounds');
        var k = p.r + ',' + p.c;
        if (grid[k]) issues.push(car.id + ' overlaps ' + grid[k] + ' at ' + k);
        grid[k] = car.id;
      });
    });
    if (!level.ferries || !level.ferries.length) issues.push('no ferries');
    return issues;
  }

  function mkFerry(f, i) {
    var t = f.timeLimit || 0;
    return {
      color: f.color, capacity: f.capacity, loaded: 0, id: 'f' + i, cargo: [],
      maxLen: f.maxLen || 0, timeLimit: t, timeLeft: t || null,
      special: f.special || (f.maxLen ? 'small' : (t ? 'timed' : null))
    };
  }

  function init(level) {
    var ferries = (level.ferries || []).map(mkFerry);
    var berths = level.berths || 1;
    return {
      levelId: level.id, rows: level.rows, cols: level.cols, berths: berths,
      loopSlots: level.loopSlots || 0, extraLanes: 0,
      cars: clone(level.cars),
      docked: ferries.slice(0, berths),
      queue: ferries.slice(berths),
      loop: [], sailed: [],
      keysCollected: [], openGates: [],
      status: 'playing', moves: 0,
      usedHint: false, usedLane: false, usedUndo: false,
      ferriesFilled: 0, combo: 0, maxCombo: 0, last: null, joins: 0
    };
  }

  function loopCap(state) { return state.loopSlots + (state.extraLanes || 0); }

  function ferryAccepts(f, car) {
    if (f.color !== car.color) return false;
    if (f.loaded >= f.capacity) return false;
    if (f.maxLen && (car.len || 1) > f.maxLen) return false;
    return true;
  }

  function findFerry(state, carOrColor) {
    var car = typeof carOrColor === 'string' ? { color: carOrColor, len: 1 } : carOrColor;
    for (var i = 0; i < state.docked.length; i++) {
      if (ferryAccepts(state.docked[i], car)) return i;
    }
    return -1;
  }

  function willAcceptLater(state, car) {
    var list = state.docked.concat(state.queue);
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      var used = f.loaded || 0;
      if (f.color === car.color && used < f.capacity && (!f.maxLen || (car.len || 1) <= f.maxLen)) return true;
    }
    return false;
  }

  function sail(state, index) {
    var f = state.docked[index];
    if (f.loaded >= f.capacity) state.ferriesFilled = (state.ferriesFilled || 0) + 1;
    state.docked.splice(index, 1);
    state.sailed.push({
      color: f.color, capacity: f.capacity, id: f.id, cargo: f.cargo || [],
      maxLen: f.maxLen, timeLimit: f.timeLimit, special: f.special
    });
    if (state.queue.length) {
      var nxt = state.queue.shift();
      if (nxt.timeLimit) nxt.timeLeft = nxt.timeLimit;
      state.docked.push(nxt);
    }
  }

  /* The harbor loop is one lane: cars circle it in the order they joined, and only the
     lead car can peel off down to the pier. Nobody overtakes on the loop. */
  function drainLoop(state) {
    while (state.status === 'playing' && state.loop.length) {
      var idx = findFerry(state, state.loop[0]);
      if (idx === -1) return;
      var car = state.loop.shift();
      var f = state.docked[idx];
      f.cargo = f.cargo || [];
      f.cargo.push({ id: car.id, color: car.color, len: car.len });
      f.loaded += 1;
      state.last = { type: 'loop-board', car: car, ferryId: f.id };
      if (f.loaded >= f.capacity) sail(state, idx);
    }
  }

  function tickTimers(state) {
    for (var i = state.docked.length - 1; i >= 0; i--) {
      var f = state.docked[i];
      if (!f.timeLimit) continue;
      if (f.timeLeft == null) f.timeLeft = f.timeLimit;
      f.timeLeft -= 1;
      if (f.timeLeft <= 0) sail(state, i);
    }
  }

  function board(state, car) {
    var idx = findFerry(state, car);
    if (idx !== -1) {
      var f = state.docked[idx];
      f.cargo = f.cargo || [];
      f.cargo.push({ id: car.id, color: car.color, len: car.len });
      f.loaded += 1;
      state.combo = (state.combo || 0) + 1;
      if (state.combo > (state.maxCombo || 0)) state.maxCombo = state.combo;
      var sailed = f.loaded >= f.capacity;
      var fid = f.id;
      if (sailed) sail(state, idx);
      drainLoop(state);
      return { ok: true, how: 'ferry', sailed: sailed, ferryColor: car.color, ferryId: fid, combo: state.combo };
    }
    state.combo = 0;
    if (state.loop.length < loopCap(state)) {
      state.loop.push({ id: car.id, color: car.color, len: car.len, locked: car.locked, opens: car.opens, isKey: car.isKey, unlocks: car.unlocks });
      state.joins = (state.joins || 0) + 1;
      return { ok: true, how: 'loop' };
    }
    state.status = 'lost';
    return { ok: false, how: 'jammed' };
  }

  function collectOnExit(state, car) {
    if (car.isKey && car.unlocks && state.keysCollected.indexOf(car.unlocks) === -1) {
      state.keysCollected.push(car.unlocks);
    }
    if (car.opens) {
      var ids = Array.isArray(car.opens) ? car.opens : [car.opens];
      ids.forEach(function (id) {
        if (state.openGates.indexOf(id) === -1) state.openGates.push(id);
      });
    }
  }

  function checkEnd(state, level) {
    if (state.status !== 'playing') return;
    if (state.cars.length === 0 && state.loop.length === 0) { state.status = 'won'; return; }
    if (state.cars.length === 0 && state.loop.length > 0) {
      drainLoop(state);
      /* nothing left in the lot to move, so a stuck loop can never clear */
      state.status = state.loop.length === 0 ? 'won' : 'lost';
      return;
    }
    var grid = occupancy(level, state);
    if (!state.cars.some(function (c) { return canExit(level, c, grid, state); })) state.status = 'lost';
  }

  function legalMoves(level, state) {
    if (state.status !== 'playing') return [];
    var grid = occupancy(level, state);
    return state.cars.filter(function (c) { return canExit(level, c, grid, state); }).map(function (c) { return c.id; });
  }

  function apply(level, state, carId) {
    var next = clone(state);
    if (next.status !== 'playing') return { state: next, result: { ok: false, how: 'ended' } };
    var idx = -1, i;
    for (i = 0; i < next.cars.length; i++) if (next.cars[i].id === carId) { idx = i; break; }
    if (idx === -1) return { state: next, result: { ok: false, how: 'missing' } };
    var car = next.cars[idx];
    var grid = occupancy(level, next);
    if (isLocked(car, next)) return { state: next, result: { ok: false, how: 'locked' } };
    if (!canExit(level, car, grid, next)) return { state: next, result: { ok: false, how: 'blocked' } };
    next.cars.splice(idx, 1);
    next.moves += 1;
    collectOnExit(next, car);
    var result = board(next, car);
    result.car = { id: car.id, color: car.color, len: car.len, r: car.r, c: car.c, dir: car.dir, isKey: !!car.isKey, unlocks: car.unlocks, opens: car.opens, locked: car.locked };
    result.edge = exitEdge(car);
    tickTimers(next);
    drainLoop(next);
    if (next.status === 'playing') checkEnd(next, level);
    return { state: next, result: result };
  }

  function addLane(state) {
    var next = clone(state);
    next.extraLanes = (next.extraLanes || 0) + 1;
    next.usedLane = true;
    return next;
  }

  function hash(state) {
    var cars = state.cars.map(function (c) { return c.id; }).sort().join(',');
    var dock = state.docked.map(function (f) { return f.id + ':' + f.loaded + ':' + (f.timeLeft == null ? '' : f.timeLeft); }).join(',');
    var q = state.queue.map(function (f) { return f.id; }).join(',');
    var h = state.loop.map(function (c) { return c.id; }).join('>');
    var k = (state.keysCollected || []).slice().sort().join(',');
    var g = (state.openGates || []).slice().sort().join(',');
    return cars + '|' + dock + '|' + q + '|' + h + '|' + k + '|' + g + '|' + state.status + '|' + (state.extraLanes || 0);
  }

  /* Depth-first search with a memo of dead states. Every move removes one car, so every solution has the
     same length (the number of cars); DFS finds one far faster than BFS and still proves "unsolvable"
     exhaustively unless the node cap is hit (reason 'cap'). Boarding moves are tried first. */
  function solve(level, start, opts) {
    var origin = start ? clone(start) : init(level);
    if (origin.status === 'won') return { ok: true, moves: [], length: 0 };
    if (origin.status === 'lost') return { ok: false, reason: 'already-lost' };
    var dead = {}, nodes = 0, cap = (opts && opts.cap) || 250000, capped = false;
    function rec(st, path) {
      if (++nodes > cap) { capped = true; return null; }
      var ids = legalMoves(level, st), kids = [];
      for (var i = 0; i < ids.length; i++) {
        var step = apply(level, st, ids[i]);
        var ns = step.state;
        if (ns.status === 'won') return path.concat([ids[i]]);
        if (ns.status === 'lost') continue;
        kids.push({ id: ids[i], st: ns, pri: step.result.how === 'ferry' ? 0 : 1 });
      }
      kids.sort(function (x, y) { return x.pri - y.pri; });
      for (var k = 0; k < kids.length; k++) {
        var h = hash(kids[k].st);
        if (dead[h]) continue;
        var r = rec(kids[k].st, path.concat([kids[k].id]));
        if (r) return r;
        if (capped) return null;
        dead[h] = true;
      }
      return null;
    }
    var res = rec(origin, []);
    if (res) return { ok: true, moves: res, length: res.length, nodes: nodes };
    return { ok: false, reason: capped ? 'cap' : 'unsolvable', nodes: nodes };
  }

  /* Bake-time analysis: exhaustive win/lose memo over the reachable states.
     decisions = states on the found solution path where some legal move is a dead end;
     greedyFails = the "board whenever you can" habit loses (an aha level). */
  function analyze(level, opts) {
    var memo = {}, nodes = 0, cap = (opts && opts.cap) || 400000, capped = false;
    function win(st) {
      var h = hash(st);
      if (memo[h] !== undefined) return memo[h];
      if (++nodes > cap) { capped = true; return false; }
      var ids = legalMoves(level, st), ok = false;
      for (var i = 0; i < ids.length && !capped; i++) {
        var ns = apply(level, st, ids[i]).state;
        if (ns.status === 'won' || (ns.status === 'playing' && win(ns))) { ok = true; if (!opts || !opts.full) break; }
      }
      memo[h] = ok;
      return ok;
    }
    var st = init(level);
    if (!win(st) || capped) return { ok: false, capped: capped, nodes: nodes };
    var decisions = 0, traps = 0, moves = [], peak = 0;
    while (st.status === 'playing') {
      var ids = legalMoves(level, st), good = null, bad = 0;
      for (var i = 0; i < ids.length; i++) {
        var ns = apply(level, st, ids[i]).state;
        var w = ns.status === 'won' || (ns.status === 'playing' && win(ns));
        if (w && !good) good = { id: ids[i], st: ns };
        if (!w) bad++;
      }
      if (capped || !good) return { ok: false, capped: capped, nodes: nodes };
      if (bad && ids.length > 1) { decisions++; traps += bad; }
      moves.push(good.id); st = good.st;
      if (st.loop.length > peak) peak = st.loop.length;
    }
    /* greedy player: always boards when a car can board right now, else sends the first free car to the loop */
    function greedy(seedN) {
      var g = init(level), r = mulberry32(seedN);
      while (g.status === 'playing') {
        var ids2 = legalMoves(level, g), board = [], other = [];
        ids2.forEach(function (id) {
          var car = g.cars.filter(function (c) { return c.id === id; })[0];
          (findFerry(g, car) !== -1 ? board : other).push(id);
        });
        var pool = board.length ? board : other;
        g = apply(level, g, pool[Math.floor(r() * pool.length)]).state;
      }
      return g.status === 'won';
    }
    var greedyWins = 0;
    for (var t = 0; t < 12; t++) if (greedy(1000 + t)) greedyWins++;
    return { ok: true, moves: moves, length: moves.length, decisions: decisions, traps: traps, peak: peak,
      greedyFails: greedyWins === 0, greedyWins: greedyWins, nodes: nodes };
  }

  /* most cars circling the loop at once along a solution */
  function loopPeak(level, moves) {
    var st = init(level), peak = 0;
    for (var i = 0; i < moves.length; i++) {
      st = apply(level, st, moves[i]).state;
      if (st.loop.length > peak) peak = st.loop.length;
    }
    return peak;
  }

  /* fewest cars that must circle the loop in any winning line (the "par" for loop use); null if the search is capped */
  function minLoopJoins(level, cap) {
    var memo = {}, nodes = 0, limit = cap || 300000, capped = false;
    function best(st) {
      var h = hash(st);
      if (memo[h] !== undefined) return memo[h];
      if (++nodes > limit) { capped = true; return Infinity; }
      var ids = legalMoves(level, st), b = Infinity;
      for (var i = 0; i < ids.length && !capped; i++) {
        var r = apply(level, st, ids[i]), ns = r.state;
        var add = r.result.how === 'loop' ? 1 : 0, v;
        if (ns.status === 'won') v = add;
        else if (ns.status === 'playing') v = add + best(ns);
        else v = Infinity;
        if (v < b) b = v;
        if (b === 0) break;
      }
      memo[h] = b;
      return b;
    }
    var v = best(init(level));
    return capped || v === Infinity ? null : v;
  }

  function hint(level, state) {
    var res = solve(level, state);
    if (!res.ok || !res.moves.length) return null;
    return res.moves[0];
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function generateLevel(seed, opts) {
    opts = opts || {};
    var rng = mulberry32(typeof seed === 'number' ? seed : hashSeed(String(seed)));
    var difficulty = opts.difficulty || 1;
    var rows = opts.rows || (difficulty < 2 ? 5 : difficulty < 4 ? 6 : 7);
    var cols = opts.cols || (difficulty < 2 ? 5 : 6);
    var nColors = Math.min(COLOR_LIST.length, opts.colors || (2 + Math.min(3, difficulty)));
    var loopSlots = opts.loopSlots != null ? opts.loopSlots : 1;
    var berths = opts.berths != null ? opts.berths : (difficulty >= 3 ? 2 : 1);
    var wantKey = !!opts.withKey || (difficulty >= 3 && rng() > 0.55);
    var wantSmall = !!opts.withSmall || (difficulty >= 3 && rng() > 0.6);
    var wantTimed = !!opts.withTimed || (difficulty >= 4 && rng() > 0.65);
    var wantGate = !!opts.withGate || (difficulty >= 3 && rng() > 0.7);

    function pick(arr) { return arr[Math.floor(rng() * arr.length)]; }
    function shuffle(a) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }

    var maxTries = opts.tries || 80;
    for (var attempt = 0; attempt < maxTries; attempt++) {
      var grid = {}, cars = [], obstacles = [], barriers = [];
      function free(r, c) { return inBounds({ rows: rows, cols: cols }, r, c) && !grid[r + ',' + c]; }
      function occupy(car) { cellsOf(car).forEach(function (p) { grid[p.r + ',' + p.c] = car.id; }); }

      var nCars = Array.isArray(opts.nCars) ? opts.nCars[0] + Math.floor(rng() * (opts.nCars[1] - opts.nCars[0] + 1))
        : (opts.nCars || (3 + Math.min(5, difficulty + Math.floor(rng() * 2))));
      var vanRate = opts.vanRate != null ? opts.vanRate : 0.28;
      var pal = COLOR_LIST.slice(0, nColors);
      var dirs = ['E', 'S', 'W', 'N'];
      var idn = 0, placed = 0, guard = 0;
      while (placed < nCars && guard++ < 900) {
        var dir = pick(dirs);
        var len = (rng() < vanRate && difficulty > 0) ? 2 : 1;
        var r = Math.floor(rng() * rows), c = Math.floor(rng() * cols);
        var car = { id: 'c' + (idn++), color: pick(pal), len: len, r: r, c: c, dir: dir };
        var ok = true;
        cellsOf(car).forEach(function (p) { if (!free(p.r, p.c)) ok = false; });
        if (!ok) continue;
        occupy(car); cars.push(car); placed++;
      }
      if (cars.length < Math.min(3, nCars) || (opts.nCars && cars.length < nCars)) continue;

      var nKeys = wantKey ? (opts.keys || 1) : 0, nGates = wantGate ? (opts.gates || 1) : 0;
      for (var kk = 0; kk < nKeys && cars.length >= 3 + kk * 2; kk++) {
        var kc = cars[kk * 2], lc = cars[cars.length - 1 - kk * 2];
        if (kc === lc || kc.locked || lc.isKey) continue;
        kc.isKey = true; kc.unlocks = 'L' + (kk + 1);
        lc.locked = 'L' + (kk + 1);
      }
      for (var gg = 0; gg < nGates && cars.length >= 2 + gg * 2; gg++) {
        var victim = cars[cars.length - 2 - gg * 2] || cars[cars.length - 1], d = DIR[victim.dir];
        var br = victim.r + d.dr, bc = victim.c + d.dc, opener = cars[1 + gg * 2];
        if (opener && opener !== victim && !opener.opens && free(br, bc)) {
          barriers.push({ id: 'G' + (gg + 1), r: br, c: bc });
          grid[br + ',' + bc] = 'gate:G' + (gg + 1);
          opener.opens = 'G' + (gg + 1);
        }
      }
      if (rng() > 0.4 && free(0, 0)) { obstacles.push({ r: 0, c: 0 }); grid['0,0'] = '#'; }
      if (rng() > 0.5 && free(0, cols - 1)) { obstacles.push({ r: 0, c: cols - 1 }); grid['0,' + (cols - 1)] = '#'; }

      var counts = {};
      cars.forEach(function (c) { counts[c.color] = (counts[c.color] || 0) + 1; });
      var ferries = [];
      pal.forEach(function (col) {
        var left = counts[col] || 0;
        while (left > 0) {
          var maxCap = Math.min(left, opts.maxCap || 2), cap = 1 + Math.floor(rng() * maxCap);
          if (opts.minCap && left >= opts.minCap && cap < opts.minCap) cap = opts.minCap;
          if (cap > left) cap = left;
          ferries.push({ color: col, capacity: cap });
          left -= cap;
        }
      });
      shuffle(ferries);
      if (wantSmall) {
        var bus = cars.filter(function (c) { return (c.len || 1) >= 2; })[0];
        if (bus) {
          ferries.forEach(function (f) {
            if (f.color !== bus.color && f.capacity === 1 && !f.maxLen) f.maxLen = 1;
          });
        }
      }
      if (wantTimed && ferries.length > 1) {
        for (var tt = 0; tt < (opts.timed || 1) && 1 + tt * 3 < ferries.length; tt++) {
          ferries[1 + tt * 3].timeLimit = (opts.timeBase || 4) + Math.floor(rng() * 3);
        }
      }

      var level = {
        id: opts.id || 0, name: opts.name || 'Harbor',
        rows: rows, cols: cols, berths: berths, loopSlots: loopSlots,
        cars: cars, obstacles: obstacles, barriers: barriers, ferries: ferries,
        blurb: opts.blurb || '', chapter: opts.chapter || 1, parMoves: 0,
        generated: true, seed: String(seed)
      };
      if (validateLevel(level).length) continue;
      var solved = solve(level);
      if (!solved.ok) continue;
      if (solved.length < (opts.minMoves || 3) && difficulty > 0) continue;
      if (solved.length > (opts.maxMoves || 16)) continue;
      if (opts.needLoop || opts.needConvoy) {
        var peak = loopPeak(level, solved.moves);
        if (opts.needLoop && peak < 1) continue;
        if (opts.needConvoy && peak < 2) continue;
        var z = solve(Object.assign({}, level, { loopSlots: 0 }));
        if (opts.needLoop && (z.ok || z.reason === 'cap')) continue;
        /* the loop must matter at its real size too: one lane fewer must not be enough (when cap >= 2) */
        if (opts.needFullLoop && loopSlots >= 2) {
          var z1 = solve(Object.assign({}, level, { loopSlots: loopSlots - 1 }));
          if (z1.ok || z1.reason === 'cap') continue;
        }
      }
      if (opts.accept && !opts.accept(level, solved)) continue;
      level.parMoves = solved.length;
      return level;
    }
    return null;
  }

  function dailySeed(dateStr) { return 'harbor-daily-' + dateStr; }

  /* Daily: tuned to the middle of the campaign curve (about levels 17-20): 10-12 moves, 4 colours,
     two berths, a 2-car loop that is really needed (unsolvable with loop 0 and with loop 1). */
  function generateDaily(dateStr, difficulty) {
    var seed = dailySeed(dateStr);
    var base = {
      id: 'daily', name: 'Daily Harbor', difficulty: 3, rows: 7, cols: 6, colors: 4, nCars: [10, 12], minMoves: 10, maxMoves: 14,
      berths: 2, maxCap: 3, loopSlots: 2, needLoop: true, needConvoy: true, needFullLoop: true, tries: 90,
      blurb: "Today's puzzle. Same for everyone.", chapter: 0
    };
    var easy = difficulty != null && difficulty < 2;
    if (easy) {
      /* Daily Easy: 5-7 moves, three colours, a small yard */
      base = { id: 'daily', name: 'Daily Harbor', difficulty: 1, rows: 6, cols: 5, colors: 3, nCars: [5, 7], minMoves: 5, maxMoves: 7,
        berths: 1, maxCap: 3, loopSlots: 2, needLoop: true, tries: 160, blurb: "Today's puzzle, easy. Same for everyone.", chapter: 0 };
      seed = seed + '-e';
    }
    var level = generateLevel(seed, base);
    if (!level) level = generateLevel(seed + '-b', Object.assign({}, base, { needFullLoop: false, needConvoy: false, tries: 160 }));
    if (!level) {
      level = generateLevel(seed + '-fallback', {
        id: 'daily', name: 'Daily Harbor', difficulty: 1, tries: 200, chapter: 0, loopSlots: 2, needLoop: true, nCars: easy ? [5, 7] : undefined,
        blurb: "Today's puzzle. Same for everyone."
      });
    }
    return level;
  }

  return {
    DIR: DIR, COLOR_LIST: COLOR_LIST,
    cellsOf: cellsOf, occupancy: occupancy, canExit: canExit, exitEdge: exitEdge,
    isLocked: isLocked, activeBarriers: activeBarriers, validateLevel: validateLevel, init: init, loopCap: loopCap,
    findFerry: findFerry, ferryAccepts: ferryAccepts, legalMoves: legalMoves,
    apply: apply, addLane: addLane, blockerOf: blockerOf, minLoopJoins: minLoopJoins, solve: solve, analyze: analyze, loopPeak: loopPeak, hint: hint,
    hash: hash, clone: clone, mulberry32: mulberry32, hashSeed: hashSeed,
    generateLevel: generateLevel, generateDaily: generateDaily, dailySeed: dailySeed
  };
});
