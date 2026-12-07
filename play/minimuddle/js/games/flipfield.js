/* Flipfield (original presentation of the 1880s public-domain sandwich-and-flip board game): place a disc so it traps a
 * straight line of the other player's discs between two of yours; the trapped discs flip to your colour. No move = pass.
 * When nobody can move, most discs wins. Pass-and-play or vs CPU (Easy / Medium / Hard). Board: 8×8 meadow tiles. */
(function () {
  'use strict';
  var U = MG_U, N = 8, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  var WEIGHT = [[60, -12, 10, 6, 6, 10, -12, 60], [-12, -24, -2, -2, -2, -2, -24, -12], [10, -2, 4, 2, 2, 4, -2, 10], [6, -2, 2, 0, 0, 2, -2, 6], [6, -2, 2, 0, 0, 2, -2, 6], [10, -2, 4, 2, 2, 4, -2, 10], [-12, -24, -2, -2, -2, -2, -24, -12], [60, -12, 10, 6, 6, 10, -12, 60]];
  var L = MG.logic.flip = {
    N: N,
    make: function () { var b = []; for (var r = 0; r < N; r++) { b.push([]); for (var c = 0; c < N; c++) b[r].push(0); } b[3][3] = b[4][4] = 2; b[3][4] = b[4][3] = 1; return b; },
    flips: function (b, r, c, p) {
      if (b[r][c]) return []; var out = [];
      DIRS.forEach(function (d) { var line = [], rr = r + d[0], cc = c + d[1];
        while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr][cc] === 3 - p) { line.push([rr, cc]); rr += d[0]; cc += d[1]; }
        if (line.length && rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr][cc] === p) out = out.concat(line); });
      return out;
    },
    moves: function (b, p) { var m = []; for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { var f = L.flips(b, r, c, p); if (f.length) m.push({ r: r, c: c, f: f }); } return m; },
    apply: function (b, m, p) { var n = b.map(function (row) { return row.slice(); }); n[m.r][m.c] = p; m.f.forEach(function (q) { n[q[0]][q[1]] = p; }); return n; },
    count: function (b) { var a = [0, 0, 0]; b.forEach(function (row) { row.forEach(function (v) { a[v]++; }); }); return a; },
    score: function (b, p) { var s = 0; for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (b[r][c]) s += (b[r][c] === p ? 1 : -1) * WEIGHT[r][c]; return s + (L.moves(b, p).length - L.moves(b, 3 - p).length) * 3; },
    search: function (b, p, me, d, al, be) {
      var ms = L.moves(b, p);
      if (!ms.length) { if (!L.moves(b, 3 - p).length) { var k = L.count(b); return (k[me] - k[3 - me]) * 1000; } return d <= 0 ? L.score(b, me) : L.search(b, 3 - p, me, d - 1, al, be); }
      if (d <= 0) return L.score(b, me);
      var best = p === me ? -1e9 : 1e9;
      for (var i = 0; i < ms.length; i++) { var v = L.search(L.apply(b, ms[i], p), 3 - p, me, d - 1, al, be);
        if (p === me) { best = Math.max(best, v); al = Math.max(al, best); } else { best = Math.min(best, v); be = Math.min(be, best); } if (be <= al) break; }
      return best;
    },
    /** easy: random or most-flips; medium: positional weights; hard: alpha-beta 4 plies */
    ai: function (b, p, rnd, diff) {
      var ms = L.moves(b, p), r = rnd || Math.random; diff = diff || 'medium'; if (!ms.length) return null;
      if (diff === 'easy') { if (r() < .5) return ms[Math.floor(r() * ms.length)]; return ms.slice().sort(function (a, b2) { return b2.f.length - a.f.length; })[0]; }
      if (diff === 'medium') { if (r() < .15) return ms[Math.floor(r() * ms.length)]; var best = null, bv = -1e9; U.shuffle(ms.slice(), r).forEach(function (m) { var v = L.score(L.apply(b, m, p), p); if (v > bv) { bv = v; best = m; } }); return best; }
      var hb = null, hv = -1e9; U.shuffle(ms.slice(), r).forEach(function (m) { var v = L.search(L.apply(b, m, p), 3 - p, p, 3, -1e9, 1e9); if (v > hv) { hv = v; hb = m; } }); return hb;
    }
  };
  MG.register({
    id: 'flipf', batch: 3, name: 'Flipfield', color: '#48BE9F', duo: 'pass', duoNote: 'Take turns on the same screen, one move at a time.', solo: 'cpu', countdown: false,
    tagline: 'Trap a line, flip it your way.',
    rules: ['Place a disc so a straight line of the other colour is trapped between two of yours.', 'Every trapped disc flips to your colour. Glowing dots show where you can play.', 'No legal place? Your turn is skipped.', 'When nobody can move, most discs wins.'],
    icon: function (g, s) { g.fillStyle = '#C9B37A'; U.rr(g, s * .12, s * .12, s * .76, s * .76, s * .1); g.fill(); [[.35, .35, 1], [.65, .35, 2], [.35, .65, 2], [.65, .65, 1]].forEach(function (d) { g.fillStyle = d[2] === 1 ? U.P1 : U.P2; U.circle(g, s * d[0], s * d[1], s * .12); g.fill(); }); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var b = L.make(), turn = 1, over = false, think = 0, anim = {}, last = null, msg = '', msgT = 0, pending = null;
      var size = Math.min(W - 24, H - api.safeTop - api.safeBottom - 250), cell = size / N, bx = (W - size) / 2, by = Math.max(api.safeTop + 150, (H - size) / 2 + 20);
      function endCheck() {
        if (L.moves(b, turn).length) return false;
        if (L.moves(b, 3 - turn).length) { msg = (duo ? 'Player ' + turn : turn === 1 ? 'You have' : 'Computer has') + (duo ? ' has' : '') + ' no move – pass'; msgT = 1.6; turn = 3 - turn; api.sfx('soft'); return false; }
        over = true; var k = L.count(b), w = k[1] > k[2] ? 1 : k[2] > k[1] ? 2 : 0; if (w) api.celebrate(W / 2, by + size / 2, w === 1 ? U.P1 : U.P2);
        api.end({ winner: w, detail: duo ? k[1] + ' – ' + k[2] + ' discs' : 'You ' + k[1] + ' – ' + k[2] + ' Computer', delay: 900, coins: duo ? 20 : w === 1 ? 35 : w === 0 ? 15 : 10 }); return true;
      }
      function place(m) {
        b = L.apply(b, m, turn); anim = {}; anim[m.r + ',' + m.c] = { t: 0, place: true }; m.f.forEach(function (q, i) { anim[q[0] + ',' + q[1]] = { t: -i * .04 }; }); last = m; pending = null;
        api.sfx('flip'); api.buzz(8); api.impact('light'); api.popText('+' + m.f.length, bx + (m.c + .5) * cell, by + (m.r + .5) * cell - 10, { color: turn === 1 ? U.P1 : U.P2, size: 22 }); if (m.f.length >= 5) { api.sfx('score'); api.P.burst(bx + (m.c + .5) * cell, by + (m.r + .5) * cell, turn === 1 ? U.P1 : U.P2, 14, 160); }
        turn = 3 - turn; if (!endCheck() && !duo && turn === 2) think = .6 + rnd() * .4;
      }
      return {
        debug: function () { return { b: b, turn: turn, over: over, moves: L.moves(b, turn).length, bx: bx, by: by, cell: cell }; },
        update: function (dt) {
          msgT = Math.max(0, msgT - dt); Object.keys(anim).forEach(function (k) { anim[k].t += dt; });
          if (!duo && turn === 2 && !over) { think -= dt; if (think <= 0 && !pending) { pending = L.ai(b, 2, rnd, api.diff || 'medium'); think = .3; } else if (think <= 0 && pending) place(pending); }
        },
        down: function (id, x, y) {
          if (over || (!duo && turn === 2)) return;
          var c = Math.floor((x - bx) / cell), r = Math.floor((y - by) / cell); if (r < 0 || c < 0 || r >= N || c >= N) return;
          var f = L.flips(b, r, c, turn); if (!f.length) { api.sfx('bad'); msg = 'That spot traps nothing'; msgT = 1; return; }
          place({ r: r, c: c, f: f });
        },
        draw: function (g) {
          var t = api.theme, k = L.count(b);
          [1, 2].forEach(function (p) { var x = p === 1 ? W * .3 : W * .7, on = turn === p && !over, c = p === 1 ? U.P1 : U.P2;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - 70, api.safeTop + 30, 140, 60, 22); g.fill();
            U.text(g, k[p], x - 34, api.safeTop + 60, 28, on ? '#fff' : c, 'center', 900); U.text(g, duo ? 'Player ' + p : p === 1 ? 'You' : 'Computer', x + 22, api.safeTop + 60, 14, on ? '#fff' : t.soft, 'center', 800); });
          U.text(g, over ? '' : msgT > 0 ? msg : duo ? 'Player ' + turn + "'s turn – tap a glowing dot" : turn === 1 ? 'Your turn – tap a glowing dot' : '', W / 2, api.safeTop + 116, 15, msgT > 0 ? t.gold : t.soft, 'center', 800);
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, bx - 10, by - 6, size + 20, size + 20, 20); g.fill();
          g.fillStyle = '#B79F64'; U.rr(g, bx - 10, by - 10, size + 20, size + 20, 20); g.fill();
          for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { g.fillStyle = (r + c) % 2 ? '#D8C48C' : '#CDB77D'; U.rr(g, bx + c * cell + 1.5, by + r * cell + 1.5, cell - 3, cell - 3, 6); g.fill(); }
          var hints = !over && (duo || turn === 1) ? L.moves(b, turn) : [];
          hints.forEach(function (m) { g.fillStyle = turn === 1 ? 'rgba(255,111,97,.55)' : 'rgba(53,198,192,.55)'; U.circle(g, bx + (m.c + .5) * cell, by + (m.r + .5) * cell, cell * (.12 + Math.sin(Date.now() / 250) * .02)); g.fill(); });
          for (var r2 = 0; r2 < N; r2++) for (var c2 = 0; c2 < N; c2++) { var v = b[r2][c2]; if (!v) continue;
            var a = anim[r2 + ',' + c2], cx = bx + (c2 + .5) * cell, cy = by + (r2 + .5) * cell, sx = 1, col = v === 1 ? U.P1 : U.P2;
            if (a && !a.place) { var q = U.clamp(a.t / .28, 0, 1); sx = Math.abs(Math.cos(q * Math.PI)); if (q < .5) col = v === 1 ? U.P2 : U.P1; }
            var sc = a && a.place ? Math.max(0, U.easeBack(U.clamp(a.t * 4, 0, 1))) : 1;
            g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(cx + 1, cy + 3, cell * .38 * Math.max(.1, sx) * sc, cell * .38 * sc, 0, 0, Math.PI * 2); g.fill();
            g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, cell * .38 * Math.max(.06, sx) * sc, cell * .38 * sc, 0, 0, Math.PI * 2); g.fill();
            g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(cx - cell * .08 * sx, cy - cell * .1, cell * .14 * Math.max(.06, sx) * sc, cell * .08 * sc, 0, 0, Math.PI * 2); g.fill(); if (U.cb && sx > .6 && sc > .6) U.mark(g, col, cx, cy, cell * .38 * sc); }
          if (last) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; U.circle(g, bx + (last.c + .5) * cell, by + (last.r + .5) * cell, cell * .44); g.stroke(); }
          if (!duo && turn === 2 && !over) { U.dim(g, bx - 10, by - 10, size + 20, size + 20, 20); U.thinking(g, W / 2, by + size + 46, U.P2); }
        }
      };
    }
  });
})();
