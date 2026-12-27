/* Spoutgarden (original pipe-turning water puzzle): a garden grid of pipe pieces. Tap a piece to turn it a quarter turn.
 * Water runs from the garden spout through pieces whose openings meet. A flower drinks only when water reaches it, and a piece
 * that no water reaches stays dry. Water every thirsty flower to finish the garden. Fewer turns, more stars.
 * Every garden is grown from a solved watering plan and then scrambled, so it can always be solved.
 * Solo: one garden after another, turns add up. 2 players: pass the phone, the same garden for each; fewer turns wins.
 * Pipes, water, spout and flowers drawn in code. */
(function () {
  'use strict';
  var U = MG_U;
  // openings bitmask: 1 = up, 2 = right, 4 = down, 8 = left
  var DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1];
  function rot(m) { return ((m << 1) | (m >> 3)) & 15; }
  var L = MG.logic.spout = {
    rot: rot,
    /** garden level k (0..): size and flower count grow */
    plan: function (k) { var n = k < 2 ? 4 : k < 5 ? 5 : 6; return { n: n, flowers: Math.min(n + 1, 3 + Math.floor(k / 2)) }; },
    /** make a garden: {n, src, pieces:[{m, flower}], solution:[turns]} */
    make: function (k, rnd) {
      var P = L.plan(k), n = P.n, N = n * n, i, tries = 0;
      while (tries++ < 60) {
        var srcRow = Math.floor(rnd() * n), src = srcRow * n;   // spout feeds the left side of this cell
        var link = []; for (i = 0; i < N; i++) link.push(0);
        var inTree = {}; inTree[src] = 1; var cells = [src], order = [src];
        // grow a random tree from the spout cell
        while (cells.length < N && rnd() < 1) {
          var from = cells[Math.floor(rnd() * cells.length)], r = Math.floor(from / n), c = from % n, opts = [];
          for (var d = 0; d < 4; d++) { var rr = r + DR[d], cc = c + DC[d]; if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue; var j = rr * n + cc; if (!inTree[j]) opts.push([j, d]); }
          if (!opts.length) { cells.splice(cells.indexOf(from), 1); continue; }
          var o = opts[Math.floor(rnd() * opts.length)];
          link[from] |= 1 << o[1]; link[o[0]] |= 1 << ((o[1] + 2) % 4);
          inTree[o[0]] = 1; cells.push(o[0]); order.push(o[0]);
          if (order.length >= N) break;
        }
        if (order.length < N) continue;
        link[src] |= 8;   // opening toward the spout
        // flowers: leaves (one link) away from the spout, spread out
        var leaves = order.filter(function (j) { var m = link[j], cnt = 0; for (var b = 0; b < 4; b++) if (m & (1 << b)) cnt++; return cnt === 1 && j !== src; });
        if (leaves.length < P.flowers) continue;
        for (i = leaves.length - 1; i > 0; i--) { var q = Math.floor(rnd() * (i + 1)), t = leaves[i]; leaves[i] = leaves[q]; leaves[q] = t; }
        var flowers = leaves.slice(0, P.flowers);
        var pieces = [], sol = [], plan = [];
        for (i = 0; i < N; i++) {
          var m = link[i], turns = Math.floor(rnd() * 4), mm = m;
          for (var u = 0; u < turns; u++) mm = rot(mm);
          var back = (4 - turns) % 4, same = false, chk = mm;
          for (u = 0; u < back; u++) chk = rot(chk);
          pieces.push({ m: mm, flower: flowers.indexOf(i) >= 0 }); plan.push(m);
          sol.push(back);
        }
        var g = { n: n, src: src, pieces: pieces, solution: sol, plan: plan };
        var need = 0; pieces.forEach(function (p, j) { var b = 0, x = p.m; for (var u2 = 0; u2 < 4; u2++) { if (x === link[j]) break; x = rot(x); b++; } need += Math.min(b, 4); });
        var cur = L.par(g);
        if (L.watered(g).done) continue;          // already solved
        if (cur < Math.max(4, n + 1)) continue;   // too easy
        return g;
      }
      return g;
    },
    /** which cells carry water, and whether every flower drinks */
    watered: function (g) {
      var n = g.n, wet = new Array(n * n).fill(false), src = g.src;
      if (!(g.pieces[src].m & 8)) return { wet: wet, done: false, flowers: 0, need: g.pieces.filter(function (p) { return p.flower; }).length };
      var st = [src]; wet[src] = true;
      while (st.length) {
        var i = st.pop(), r = Math.floor(i / n), c = i % n;
        for (var d = 0; d < 4; d++) {
          if (!(g.pieces[i].m & (1 << d))) continue;
          var rr = r + DR[d], cc = c + DC[d]; if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
          var j = rr * n + cc; if (wet[j]) continue;
          if (g.pieces[j].m & (1 << ((d + 2) % 4))) { wet[j] = true; st.push(j); }
        }
      }
      var need = 0, got = 0; g.pieces.forEach(function (p, j) { if (p.flower) { need++; if (wet[j]) got++; } });
      return { wet: wet, done: got === need, flowers: got, need: need };
    },
    /** par: taps needed to turn every piece back to the watering plan (symmetric pieces need fewer) */
    par: function (g) {
      var t = 0; g.pieces.forEach(function (p, j) { var x = p.m; for (var u = 0; u < 4; u++) { if (x === g.plan[j]) return; x = rot(x); t++; } });
      return t;
    },
    stars: function (turns, par) { return turns <= Math.ceil(par * 1.25) ? 3 : turns <= Math.ceil(par * 1.8) ? 2 : 1; }
  };

  function pipe(g, x, y, s, m, wet, flower, bloom) {
    var hw = s * .17;
    g.fillStyle = wet ? '#3E8FB8' : '#8A7A66';
    g.fillRect(x - hw, y - hw, hw * 2, hw * 2);
    if (m & 1) g.fillRect(x - hw, y - s / 2, hw * 2, s / 2);
    if (m & 4) g.fillRect(x - hw, y, hw * 2, s / 2);
    if (m & 8) g.fillRect(x - s / 2, y - hw, s / 2, hw * 2);
    if (m & 2) g.fillRect(x, y - hw, s / 2, hw * 2);
    g.fillStyle = wet ? '#8FD8F5' : '#C9B79C';
    var iw = hw * .45;
    g.fillRect(x - iw, y - iw, iw * 2, iw * 2);
    if (m & 1) g.fillRect(x - iw, y - s / 2, iw * 2, s / 2);
    if (m & 4) g.fillRect(x - iw, y, iw * 2, s / 2);
    if (m & 8) g.fillRect(x - s / 2, y - iw, s / 2, iw * 2);
    if (m & 2) g.fillRect(x, y - iw, s / 2, iw * 2);
    if (flower) flowerDraw(g, x, y, s * .3, bloom, wet);
  }
  function flowerDraw(g, x, y, r, bloom, wet) {
    var col = bloom ? '#FF7AB0' : wet ? '#F6B8D0' : '#D8CBB8';
    for (var k = 0; k < 5; k++) { var a = -Math.PI / 2 + k * Math.PI * 2 / 5; g.fillStyle = col; U.circle(g, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .46); g.fill(); }
    g.fillStyle = bloom ? '#FFE066' : '#B8A88C'; U.circle(g, x, y, r * .38); g.fill();
    g.strokeStyle = 'rgba(60,40,20,.45)'; g.lineWidth = 1.2; U.circle(g, x, y, r * 1.08); g.stroke();
  }
  MG.register({
    id: 'spout', name: 'Spoutgarden', color: '#FFE600', duo: 'pass', duoNote: 'Pass the phone: the same garden for each player, fewer turns wins.', solo: 'score', soloNote: 'fewest turns', countdown: false, lowerIsBetter: true, batch: 6,
    tagline: 'Turn the pipes to water every flower.',
    rules: ['Tap a pipe piece to turn it a quarter turn.', 'Water runs from the spout through pieces whose openings meet.', 'A flower drinks only when water reaches it.', 'Water every thirsty flower. Fewer turns earns more stars.', '2 players: pass the phone and solve the same garden; fewer turns wins.'],
    bestFmt: function (v) { return U.pl(v, 'turn'); },
    icon: function (g, s) {
      g.fillStyle = '#6B4E32'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      pipe(g, s * .3, s * .3, s * .36, 6, true); pipe(g, s * .3, s * .68, s * .36, 3, true);
      pipe(g, s * .68, s * .68, s * .36, 9, true, true, true); pipe(g, s * .68, s * .3, s * .36, 5, false);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var land = H < 520 && W > H * 1.3;
      var level = 0, gardens = [], totalTurns = 0, turns = 0, over = false, player = 1, phase = duo ? 'play' : 'play', res = [null, null];
      var seeds = []; for (var i = 0; i < 30; i++) seeds.push(Math.floor(rnd() * 1e9) + 1);
      function garden(k) { if (!gardens[k]) gardens[k] = L.make(k, U.rng(seeds[k % 30])); return gardens[k]; }
      var G = garden(0), anim = {}, flow = 0, doneT = 0, solvedNow = false, msg = '', msgT = 0;
      // layout
      var top = api.safeTop + (land ? 14 : 118), bottom = H - api.safeBottom - (land ? 62 : 84);   // room under the bed for the first-play hint
      var side = land ? 190 : 0;
      var availW = W - 60 - side, availH = bottom - top;   // 30 px each side: room for the spout on the left
      var size = Math.min(availW, availH), cell, bx, by;
      function layout() { cell = size / G.n; bx = land ? side + 30 + (availW - size) / 2 : 30 + (availW - size) / 2; by = top + (availH - size) / 2; }
      layout();
      function state() { return L.watered(G); }
      function finishGarden() {
        solvedNow = true; doneT = 0; api.sfx('perfect'); api.haptic('success'); api.celebrate(bx + size / 2, by + size / 2, ['#8FD8F5', '#FF7AB0', '#FFE066']);
      }
      function nextAfterSolve() {
        if (!duo) { totalTurns += turns; level++; if (level >= 6) { over = true; api.end({ score: totalTurns, title: U.pl(totalTurns, 'turn'), detail: '6 gardens watered', coins: U.clamp(40 - totalTurns / 6, 8, 40), delay: 700 }); return; }
          G = garden(level); turns = 0; solvedNow = false; layout(); api.sfx('tap'); return; }
        res[player - 1] = turns;
        if (player === 1) { player = 2; phase = 'pass'; G = garden(0); turns = 0; solvedNow = false; return; }
        over = true; var a = res[0], b = res[1], w = a < b ? 1 : b < a ? 2 : 0;
        api.end({ winner: w, detail: '{0} – {1} turns'.replace('{0}', a).replace('{1}', b), delay: 700 });
      }
      return {
        debug: function () { var st = state(); return { plan: G.plan.slice(), n: G.n, pieces: G.pieces.map(function (p) { return { m: p.m, flower: p.flower }; }), par: L.par(G), src: G.src, turns: turns, level: level, wet: st.wet, done: st.done, flowers: st.flowers, need: st.need, bx: bx, by: by, cell: cell, over: over, phase: phase, player: player, solvedNow: solvedNow, totalTurns: totalTurns }; },
        update: function (dt) {
          Object.keys(anim).forEach(function (k) { anim[k] = Math.max(0, anim[k] - dt * 5); if (!anim[k]) delete anim[k]; });
          flow += dt;
          if (msgT > 0) msgT -= dt;
          if (solvedNow && !over && phase !== 'pass') { doneT += dt; if (doneT > 1.3) nextAfterSolve(); }
        },
        down: function (id, x, y) {
          if (over) return;
          if (phase === 'pass') { phase = 'play'; api.sfx('tap'); return; }
          if (solvedNow) return;
          var c = Math.floor((x - bx) / cell), r = Math.floor((y - by) / cell); if (c < 0 || r < 0 || c >= G.n || r >= G.n) { return; }
          var j = r * G.n + c; G.pieces[j].m = rot(G.pieces[j].m); anim[j] = 1; turns++;
          api.sfx('clack'); api.haptic('light');
          var st = state();
          if (st.done) finishGarden();
        },
        draw: function (g) {
          var t = api.theme, st = state();
          if (land) {
            var lx = side / 2 + 8;
            U.text(g, 'Turns ' + turns, lx, api.safeTop + 96, 24, t.ink, 'center', 900);
            if (!duo) U.text(g, 'Garden ' + Math.min(level + 1, 6) + ' / 6', lx, api.safeTop + 130, 18, t.soft, 'center', 800);
            else U.text(g, 'Player ' + player, lx, api.safeTop + 130, 18, player === 1 ? U.P1 : U.P2, 'center', 800);
            U.text(g, '{0} / {1} flowers watered'.replace('{0}', st.flowers).replace('{1}', st.need), lx, api.safeTop + 162, 14, st.done ? t.gold : t.soft, 'center', 800);
          } else {
            // the score row starts right of the pause button (left 12, 42 wide)
            U.text(g, 'Turns ' + turns, Math.max(W * .32, 62 + 50), api.safeTop + 44, 24, t.ink, 'center', 900);
            if (!duo) U.text(g, 'Garden ' + Math.min(level + 1, 6) + ' / 6', W * .72, api.safeTop + 44, 18, t.soft, 'center', 800);
            else U.text(g, 'Player ' + player, W * .72, api.safeTop + 44, 18, player === 1 ? U.P1 : U.P2, 'center', 800);
            U.text(g, '{0} / {1} flowers watered'.replace('{0}', st.flowers).replace('{1}', st.need), W / 2, api.safeTop + 84, 16, st.done ? t.gold : t.soft, 'center', 800);
          }
          // soil bed
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, bx - 8, by - 4, size + 16, size + 16, 18); g.fill();
          g.fillStyle = '#6B4E32'; U.rr(g, bx - 10, by - 10, size + 20, size + 20, 18); g.fill();
          for (var j = 0; j < G.n * G.n; j++) {
            var r = Math.floor(j / G.n), c = j % G.n, x = bx + c * cell, y = by + r * cell;
            g.fillStyle = (r + c) % 2 ? '#7A5A3A' : '#74553A'; U.rr(g, x + 2, y + 2, cell - 4, cell - 4, 8); g.fill();
          }
          // spout on the left edge
          var sr = Math.floor(G.src / G.n), sy = by + sr * cell + cell / 2;
          g.fillStyle = '#9FB4C4'; U.rr(g, bx - 10 - cell * .42, sy - cell * .13, cell * .46, cell * .26, 4); g.fill();
          g.fillStyle = '#6E8596'; U.rr(g, bx - 10 - cell * .5, sy - cell * .24, cell * .14, cell * .48, 3); g.fill();
          if (G.pieces[G.src].m & 8) { g.fillStyle = '#8FD8F5'; U.rr(g, bx - 10, sy - cell * .07, 12, cell * .14, 3); g.fill(); }
          for (j = 0; j < G.n * G.n; j++) {
            var r2 = Math.floor(j / G.n), c2 = j % G.n, cx = bx + c2 * cell + cell / 2, cy = by + r2 * cell + cell / 2, p = G.pieces[j];
            g.save(); g.translate(cx, cy); var k = anim[j] || 0; g.rotate(-k * Math.PI / 2);
            pipe(g, 0, 0, cell, p.m, st.wet[j], p.flower, p.flower && st.wet[j]);
            g.restore();
          }
          if (solvedNow) U.text(g, 'Every flower watered!', W / 2, Math.min(H - api.safeBottom - 18, by + size + 32), 22, '#FFE39A', 'center', 900);
          if (phase === 'pass') { g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, 0, W, H); U.text(g, 'Player 2 · your garden', W / 2, H / 2 - 24, 30, U.P2, 'center', 900); U.text(g, 'Same garden · tap when ready', W / 2, H / 2 + 18, 16, '#fff', 'center', 700); }
        }
      };
    }
  });
})();
