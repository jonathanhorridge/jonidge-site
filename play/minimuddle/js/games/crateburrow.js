/* Crateburrow (original presentation of the generic crate-pushing puzzle): a little burrow keeper pushes acorn crates onto mossy nests.
 * Swipe, or tap a neighbouring square, to walk. Walk into a crate and it slides one square ahead if that square is free.
 * Crates cannot be pulled, so plan ahead. Undo is free and takes back the last step.
 * Every burrow is dug backwards from a finished burrow, so it can always be solved. Solo: 6 burrows, pushes add up, fewer is better.
 * Burrows, crates, nests and the keeper drawn in code. */
(function () {
  'use strict';
  var U = MG_U, BURROWS = 6;
  var L = MG.logic.crate = {
    BURROWS: BURROWS,
    /** parse rows into {w, h, wall, nest, crates, px, py} */
    parse: function (rows) {
      var h = rows.length, w = Math.max.apply(null, rows.map(function (r) { return r.length; })), wall = [], nest = [], crates = [], px = 0, py = 0;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var ch = rows[y][x] || '#', i = y * w + x;
        wall[i] = ch === '#' ? 1 : 0; nest[i] = (ch === '.' || ch === '*' || ch === '+') ? 1 : 0;
        if (ch === '$' || ch === '*') crates.push(i);
        if (ch === '@' || ch === '+') { px = x; py = y; }
      }
      crates.sort(function (a, b) { return a - b; });
      return { w: w, h: h, wall: wall, nest: nest, crates: crates, p: py * w + px };
    },
    D: [[0, -1], [1, 0], [0, 1], [-1, 0]],
    key: function (S) { return S.p + '|' + S.crates.join(','); },
    clone: function (S) { return { w: S.w, h: S.h, wall: S.wall, nest: S.nest, crates: S.crates.slice(), p: S.p }; },
    /** try to move in direction d. returns {S, pushed} or null */
    move: function (S, d) {
      var dx = L.D[d][0], dy = L.D[d][1], x = S.p % S.w + dx, y = Math.floor(S.p / S.w) + dy;
      if (x < 0 || y < 0 || x >= S.w || y >= S.h) return null;
      var i = y * S.w + x; if (S.wall[i]) return null;
      var ci = S.crates.indexOf(i), n = L.clone(S);
      if (ci >= 0) {
        var bx = x + dx, by = y + dy; if (bx < 0 || by < 0 || bx >= S.w || by >= S.h) return null;
        var j = by * S.w + bx; if (S.wall[j] || S.crates.indexOf(j) >= 0) return null;
        n.crates[ci] = j; n.crates.sort(function (a, b) { return a - b; });
        n.p = i; return { S: n, pushed: true };
      }
      n.p = i; return { S: n, pushed: false };
    },
    solved: function (S) { return S.crates.every(function (c) { return S.nest[c]; }); },
    onNests: function (S) { return S.crates.filter(function (c) { return S.nest[c]; }).length; },
    /** squares the keeper can reach without pushing */
    reach: function (S) {
      var seen = {}; seen[S.p] = 1; var q = [S.p];
      while (q.length) { var p = q.pop(), x = p % S.w, y = Math.floor(p / S.w);
        for (var d = 0; d < 4; d++) { var nx = x + L.D[d][0], ny = y + L.D[d][1]; if (nx < 0 || ny < 0 || nx >= S.w || ny >= S.h) continue; var j = ny * S.w + nx; if (S.wall[j] || seen[j] || S.crates.indexOf(j) >= 0) continue; seen[j] = 1; q.push(j); } }
      return seen;
    },
    /** fewest pushes to solve (BFS over pushes), or -1 */
    solve: function (S, limit) {
      if (L.solved(S)) return 0;
      var start = L.clone(S), seen = {}, q = [], pushes = 0;
      // normalise keeper position: smallest reachable index
      function norm(T) { var r = L.reach(T), m = Infinity; for (var k in r) if (+k < m) m = +k; return m + '|' + T.crates.join(','); }
      seen[norm(start)] = 1; q.push(start);
      while (q.length && pushes < (limit || 60)) {
        var next = []; pushes++;
        for (var s = 0; s < q.length; s++) {
          var T = q[s], r = L.reach(T);
          for (var c = 0; c < T.crates.length; c++) {
            var ci = T.crates[c], cx = ci % T.w, cy = Math.floor(ci / T.w);
            for (var d = 0; d < 4; d++) {
              var dx = L.D[d][0], dy = L.D[d][1];
              var bx = cx - dx, by = cy - dy, fx = cx + dx, fy = cy + dy;
              if (bx < 0 || by < 0 || bx >= T.w || by >= T.h || fx < 0 || fy < 0 || fx >= T.w || fy >= T.h) continue;
              var b = by * T.w + bx, f = fy * T.w + fx;
              if (!r[b] || T.wall[f] || T.crates.indexOf(f) >= 0) continue;
              var N = L.clone(T); N.crates[c] = f; N.crates.sort(function (a, b2) { return a - b2; }); N.p = ci;
              if (L.solved(N)) return pushes;
              // dead crate: pushed into a corner that is not a nest
              var k = norm(N); if (!seen[k]) { seen[k] = 1; next.push(N); }
            }
          }
        }
        q = next;
      }
      return -1;
    },
    plan: function (k) { return [{ w: 6, h: 6, crates: 2, pulls: 8 }, { w: 7, h: 6, crates: 2, pulls: 12 }, { w: 7, h: 7, crates: 3, pulls: 14 }, { w: 7, h: 7, crates: 3, pulls: 18 }, { w: 8, h: 7, crates: 4, pulls: 20 }, { w: 8, h: 7, crates: 4, pulls: 26 }][k]; },
    /** a burrow: carve rooms inside a rock border, put nests, put crates on nests, then pull crates backwards at random */
    make: function (k, rnd) {
      var P = L.plan(k), best = null;
      for (var tries = 0; tries < 300; tries++) {
        var w = P.w, h = P.h, wall = [], i;
        for (i = 0; i < w * h; i++) wall[i] = 1;
        // carve: random walk from the middle plus a few rooms
        var floors = [], x = 1 + Math.floor(rnd() * (w - 2)), y = 1 + Math.floor(rnd() * (h - 2));
        var steps = Math.floor(w * h * .62);
        for (var s = 0; s < steps; s++) {
          wall[y * w + x] = 0;
          var d = Math.floor(rnd() * 4), nx = x + L.D[d][0], ny = y + L.D[d][1];
          if (nx >= 1 && ny >= 1 && nx < w - 1 && ny < h - 1) { x = nx; y = ny; }
        }
        for (i = 0; i < w * h; i++) if (!wall[i]) floors.push(i);
        if (floors.length < P.crates * 4 + 4) continue;
        // nests on random floors
        var nest = [], pool = floors.slice(), nests = [];
        for (i = 0; i < w * h; i++) nest[i] = 0;
        for (i = 0; i < P.crates; i++) { var ni = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; nest[ni] = 1; nests.push(ni); }
        var free = floors.filter(function (f) { return nests.indexOf(f) < 0; });
        var pp = free[Math.floor(rnd() * free.length)];
        var S = { w: w, h: h, wall: wall, nest: nest, crates: nests.slice().sort(function (a, b) { return a - b; }), p: pp };
        // reverse play: pull a crate when the keeper stands next to it and the square behind the keeper is free
        var pulls = 0, lastC = -1;
        for (var t = 0; t < P.pulls * 3 && pulls < P.pulls; t++) {
          var opts = [], r = L.reach(S);
          S.crates.forEach(function (ci, idx) {
            var cx = ci % w, cy = Math.floor(ci / w);
            for (var dd = 0; dd < 4; dd++) {
              var kx = cx + L.D[dd][0], ky = cy + L.D[dd][1], bx = kx + L.D[dd][0], by = ky + L.D[dd][1];
              if (kx < 0 || ky < 0 || kx >= w || ky >= h || bx < 0 || by < 0 || bx >= w || by >= h) continue;
              var kp = ky * w + kx, bp = by * w + bx;
              if (!r[kp] || wall[bp] || S.crates.indexOf(bp) >= 0) continue;
              opts.push({ idx: idx, kp: kp, bp: bp });
            }
          });
          if (!opts.length) break;
          var pick = opts[Math.floor(rnd() * opts.length)];
          if (opts.length > 1 && pick.idx === lastC && rnd() < .5) pick = opts[Math.floor(rnd() * opts.length)];
          lastC = pick.idx;
          S.crates[pick.idx] = pick.kp; S.crates.sort(function (a, b) { return a - b; }); S.p = pick.bp; pulls++;
        }
        if (L.solved(S)) continue;
        var par = L.solve(S, 40);
        if (par < Math.min(3 + k, 6)) continue;
        S.par = par;
        if (!best || par > best.par) best = S;
        if (par >= 3 + k) return S;
      }
      if (best) return best;
      var F = L.parse(L.FALLBACK[k]), fp = L.solve(F, 60); F.par = fp > 0 ? fp : 6; return F;
    },
    FALLBACK: [
      ['######', '#    #', '# #$ #', '# .$@#', '#  . #', '######'],
      ['#######', '#     #', '#  $  #', '# .$. #', '# .@  #', '#######'],
      ['#######', '#  .  #', '# $#$ #', '#. @ .#', '#  $  #', '#     #', '#######'],
      ['#######', '#     #', '# .$. #', '# $.$ #', '#  @  #', '#     #', '#######'],
      ['########', '#  .   #', '# $$ # #', '# .  . #', '#  $$# #', '# .  @ #', '########'],
      ['########', '#      #', '# .##. #', '# $  $ #', '#  $@$ #', '# .  . #', '########']
    ],
    stars: function (pushes, par) { return pushes <= Math.ceil(par * 1.15) ? 3 : pushes <= Math.ceil(par * 1.8) ? 2 : 1; }
  };

  function keeper(g, x, y, s, face) {
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y + s * .36, s * .3, s * .1, 0, 0, U.TAU); g.fill();
    var gr = g.createRadialGradient(x - s * .1, y - s * .15, s * .05, x, y, s * .4); gr.addColorStop(0, '#D9A066'); gr.addColorStop(1, '#9A6438');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y + s * .04, s * .3, s * .32, 0, 0, U.TAU); g.fill();
    g.fillStyle = '#F3D9B1'; g.beginPath(); g.ellipse(x, y + s * .12, s * .17, s * .18, 0, 0, U.TAU); g.fill();
    // ears
    [-1, 1].forEach(function (k) { g.fillStyle = '#9A6438'; U.circle(g, x + k * s * .22, y - s * .24, s * .1); g.fill(); g.fillStyle = '#F0B9A0'; U.circle(g, x + k * s * .22, y - s * .24, s * .05); g.fill(); });
    var fx = face === 1 ? s * .05 : face === 3 ? -s * .05 : 0;
    [-1, 1].forEach(function (k) { g.fillStyle = '#2A1A10'; U.circle(g, x + k * s * .1 + fx, y - s * .06, s * .04); g.fill(); });
    g.fillStyle = '#5A3420'; g.beginPath(); g.ellipse(x + fx, y + s * .04, s * .045, s * .03, 0, 0, U.TAU); g.fill();
  }
  function crate(g, x, y, s, on) {
    g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, x - s * .36 + 2, y - s * .34 + 3, s * .72, s * .7, s * .08); g.fill();
    var gr = g.createLinearGradient(0, y - s * .36, 0, y + s * .36); gr.addColorStop(0, on ? '#C8E08A' : '#D8A35A'); gr.addColorStop(1, on ? '#8FB85A' : '#A8743A');
    g.fillStyle = gr; U.rr(g, x - s * .36, y - s * .36, s * .72, s * .72, s * .08); g.fill();
    g.strokeStyle = on ? '#4F7A2E' : '#6E4720'; g.lineWidth = Math.max(1.5, s * .05); g.stroke();
    g.beginPath(); g.moveTo(x - s * .36, y - s * .36); g.lineTo(x + s * .36, y + s * .36); g.moveTo(x + s * .36, y - s * .36); g.lineTo(x - s * .36, y + s * .36); g.stroke();
    // acorn badge
    g.fillStyle = on ? '#FFF4C2' : '#F6E2B8'; U.circle(g, x, y + s * .03, s * .13); g.fill();
    g.fillStyle = '#7A4E24'; g.beginPath(); g.ellipse(x, y - s * .08, s * .15, s * .07, 0, Math.PI, 0); g.fill();
  }
  function nest(g, x, y, s) {
    g.fillStyle = '#6FAF5A'; g.beginPath(); g.ellipse(x, y, s * .32, s * .24, 0, 0, U.TAU); g.fill();
    g.fillStyle = '#4E8A40'; g.beginPath(); g.ellipse(x, y + s * .03, s * .2, s * .13, 0, 0, U.TAU); g.fill();
    g.strokeStyle = 'rgba(255,244,194,.7)'; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.ellipse(x, y, s * .32, s * .24, 0, 0, U.TAU); g.stroke(); g.setLineDash([]);
  }
  MG.register({
    id: 'crate', name: 'Crateburrow', color: '#334400', duo: null, solo: 'score', soloNote: 'fewest pushes', countdown: false, lowerIsBetter: true, batch: 9,
    tagline: 'Push the acorn crates onto the nests.',
    rules: ['A little keeper lives in a burrow with acorn crates and mossy nests.', 'Swipe, or tap a neighbouring square, to walk. Walk into a crate to push it one square ahead.', 'A crate only moves if the square beyond it is free. Crates cannot be pulled, so plan ahead.', 'Push every crate onto a nest.', 'Undo is free and takes back the last step.', 'Six burrows. Fewer pushes earns more stars.'],
    bestFmt: function (v) { return U.pl(v, 'push', 'pushes'); },
    icon: function (g, s) {
      g.fillStyle = '#5A3E2B'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      nest(g, s * .7, s * .68, s * .5);
      crate(g, s * .5, s * .5, s * .46, false);
      keeper(g, s * .28, s * .36, s * .46, 1);
    },
    create: function (api) {
      var W = api.W, H = api.H, rnd = api.rng;
      var land = H < 520 && W > H * 1.3, side = land ? Math.min(220, W * .28) : 0;
      var seeds = []; for (var i = 0; i < BURROWS; i++) seeds.push(Math.floor(rnd() * 1e9) + 1);
      var cache = [];
      function burrow(k) { if (!cache[k]) cache[k] = L.make(k, U.rng(seeds[k])); return cache[k]; }
      var level = 0, S = burrow(0), startS = L.clone(S), hist = [], pushes = 0, moves = 0, totalPush = 0, parTotal = 0, over = false, solvedNow = false, doneT = 0, face = 2, anim = null, bump = 0;
      function geo() {
        var short = !land && H < 640;
        // short phones: full width and a thin rock frame; landscape: use more height above the first-play hint, so later burrows get bigger squares
        var fp = short || land ? 3 : 6;
        var top = land ? api.safeTop + 2 : api.safeTop + (short ? 92 : 104);
        var bottom = land ? H - api.safeBottom - 56 : H - api.safeBottom - (short ? 144 : (H < 640 ? 104 : 72) + 56);
        var edge = short ? (S.w >= 8 ? 0 : fp) : fp;   // 8-wide burrows on short phones: edge to edge (320 / 8 = 40 px, the most a 320 px screen allows)
        var left = land ? side + 8 : short ? edge : 8, wid = W - left - (land ? 8 : short ? edge : 8);
        var tight = short || land;   // other sizes keep the earlier layout
        var cell = Math.min(wid / S.w, (bottom - top - (tight ? 2 * fp : 0)) / S.h, 92);
        return { cell: cell, x0: left + (wid - cell * S.w) / 2, y0: top + (tight ? fp : 0) + (bottom - top - (tight ? 2 * fp : 0) - cell * S.h) / 2, top: top, bottom: bottom, fp: fp };
      }
      function undoBtn() {
        if (land) { var w = Math.min(side - 28, 160); return { x: side / 2 + 8 - w / 2, y: api.safeTop + 214, w: w, h: 46 }; }
        var w2 = Math.min(170, W * .44); return { x: W / 2 - w2 / 2, y: H - api.safeBottom - (H < 640 ? 96 : 72) - 46, w: w2, h: 46 };   // short phones: Undo sits slightly lower, still above the 3-line first-play hint
      }
      function inRect(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
      function step(d) {
        if (solvedNow || over) return;
        var r = L.move(S, d); face = d;
        if (!r) { bump = .25; api.sfx('soft'); return; }
        hist.push({ S: S, pushes: pushes, moves: moves });
        S = r.S; moves++;
        if (r.pushed) { pushes++; api.sfx('clack'); api.haptic('medium'); } else { api.sfx('tap'); api.haptic('light'); }
        if (L.solved(S)) { solvedNow = true; doneT = 0; api.sfx('perfect'); api.haptic('success'); var G = geo(); api.celebrate(G.x0 + G.cell * S.w / 2, G.y0 + G.cell * S.h / 2, ['#C8E08A', '#FFE39A', '#D8A35A', '#fff']); }
      }
      function undo() {
        if (!hist.length || over) { api.sfx('soft'); return; }
        var h = hist.pop(); S = h.S; pushes = h.pushes; moves = h.moves; solvedNow = false; api.sfx('whoosh'); api.haptic('light');
      }
      function nextLevel() {
        totalPush += pushes; parTotal += S.par || pushes;
        if (level + 1 >= BURROWS) {
          over = true; var st = L.stars(totalPush, parTotal);
          api.end({ score: totalPush, stars: st, title: U.pl(totalPush, 'push', 'pushes'), detail: '{0} burrows · best possible {1}'.replace('{0}', BURROWS).replace('{1}', parTotal), coins: [8, 16, 28, 42][st], delay: 600 });
          return;
        }
        level++; S = burrow(level); startS = L.clone(S); hist = []; pushes = 0; moves = 0; solvedNow = false;
      }
      var drag = null;
      return {
        debug: function () { var G = geo(); return { level: level, S: { w: S.w, h: S.h, wall: S.wall, nest: S.nest, crates: S.crates.slice(), p: S.p, par: S.par }, pushes: pushes, moves: moves, hist: hist.length, solved: solvedNow, over: over, cell: G.cell, x0: G.x0, y0: G.y0, undo: undoBtn(), land: land, totalPush: totalPush }; },
        update: function (dt) {
          bump = Math.max(0, bump - dt);
          if (solvedNow && !over) { doneT += dt; if (doneT > 1.3) nextLevel(); }
        },
        down: function (id, x, y) {
          if (over) return;
          if (inRect(undoBtn(), x, y)) { undo(); drag = null; return; }
          drag = { x: x, y: y, id: id, moved: false };
        },
        move: function (id, x, y) {
          if (!drag || drag.id !== id || drag.moved) return;
          var dx = x - drag.x, dy = y - drag.y;
          if (Math.hypot(dx, dy) < 24) return;
          drag.moved = true;
          step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
        },
        up: function (id, x, y) {
          if (!drag || drag.id !== id) return;
          var d0 = drag; drag = null;
          if (d0.moved || solvedNow) return;
          var G = geo(), cx = Math.floor((x - G.x0) / G.cell), cy = Math.floor((y - G.y0) / G.cell);
          var px = S.p % S.w, py = Math.floor(S.p / S.w), dx = cx - px, dy = cy - py;
          if (Math.abs(dx) + Math.abs(dy) === 1) step(dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : 0);
        },
        draw: function (g) {
          var th = api.theme, G = geo(), c = G.cell;
          var shown = Math.min(level + 1, BURROWS);
          if (land) {
            var lx = side / 2 + 8;
            U.text(g, 'Burrow {0} / {1}'.replace('{0}', shown).replace('{1}', BURROWS), lx, api.safeTop + 84, 22, th.ink, 'center', 900);
            U.text(g, U.pl(pushes, 'push', 'pushes'), lx, api.safeTop + 118, 17, th.soft, 'center', 800);
            U.text(g, 'Nests {0} / {1}'.replace('{0}', L.onNests(S)).replace('{1}', S.crates.length), lx, api.safeTop + 146, 15, th.soft, 'center', 800);
          } else {
            U.text(g, 'Burrow {0} / {1}'.replace('{0}', shown).replace('{1}', BURROWS), Math.max(W * .36, 124), api.safeTop + 44, 22, th.ink, 'center', 900);
            U.text(g, U.pl(pushes, 'push', 'pushes'), W * .76, api.safeTop + 44, 17, th.soft, 'center', 800);
            U.text(g, 'Nests {0} / {1}'.replace('{0}', L.onNests(S)).replace('{1}', S.crates.length), W / 2, api.safeTop + 80, 15, th.soft, 'center', 800);
          }
          // rock
          var fp = G.fp;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, G.x0 - fp + 2, G.y0 - fp + 5, c * S.w + 2 * fp, c * S.h + 2 * fp, 16); g.fill();
          g.fillStyle = '#4A3326'; U.rr(g, G.x0 - fp, G.y0 - fp, c * S.w + 2 * fp, c * S.h + 2 * fp, 16); g.fill();
          for (var y = 0; y < S.h; y++) for (var x = 0; x < S.w; x++) {
            var i = y * S.w + x, X = G.x0 + x * c, Y = G.y0 + y * c;
            if (S.wall[i]) {
              var edge = false;
              for (var d = 0; d < 4 && !edge; d++) { var nx = x + L.D[d][0], ny = y + L.D[d][1]; if (nx < 0 || ny < 0 || nx >= S.w || ny >= S.h || !S.wall[ny * S.w + nx]) edge = true; }
              if (!edge && (x === 0 || y === 0)) edge = false;
              g.fillStyle = edge ? '#6B4A35' : '#3E2A1F'; U.rr(g, X + 1, Y + 1, c - 2, c - 2, c * .12); g.fill();
              if (edge) { g.fillStyle = 'rgba(255,220,170,.08)'; U.rr(g, X + 3, Y + 3, c - 6, c * .3, c * .1); g.fill(); }
            } else {
              g.fillStyle = (x + y) % 2 ? '#C9A77A' : '#D2B184'; g.fillRect(X, Y, c + .5, c + .5);
              if (S.nest[i]) nest(g, X + c / 2, Y + c / 2, c);
            }
          }
          S.crates.forEach(function (ci) { crate(g, G.x0 + (ci % S.w) * c + c / 2, G.y0 + Math.floor(ci / S.w) * c + c / 2, c, !!S.nest[ci]); });
          var kx = G.x0 + (S.p % S.w) * c + c / 2 + (bump > 0 ? Math.sin(bump * 50) * 2 : 0), ky = G.y0 + Math.floor(S.p / S.w) * c + c / 2;
          keeper(g, kx, ky, c, face);
          var ub = undoBtn(), can = hist.length > 0 && !solvedNow;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, ub.x, ub.y + 3, ub.w, ub.h, 14); g.fill();
          g.fillStyle = can ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)'; U.rr(g, ub.x, ub.y, ub.w, ub.h, 14); g.fill();
          U.text(g, 'Undo', ub.x + ub.w / 2, ub.y + ub.h / 2, 18, can ? th.ink : th.soft, 'center', 900);
          if (solvedNow) U.text(g, 'Every crate is on a nest!', land ? side + (W - side) / 2 : W / 2, land ? Math.min(H - api.safeBottom - 20, G.y0 + G.cell * S.h + 26) : (!land && H < 640) ? ub.y + ub.h + 24 : ub.y - 18, 16, '#FFE39A', 'center', 800);
        }
      };
    }
  });
})();
