/* Fencefield (original presentation of the public-domain pencil game "dots and boxes"): draw fences between posts;
 * closing a square claims it and gives you another move. Most squares wins. Pass-and-play or vs computer. */
(function () {
  'use strict';
  var U = MG_U, N = 5;
  var L = MG.logic.fence = {
    N: N,
    make: function () { var s = { h: [], v: [], own: [] }; for (var r = 0; r <= N; r++) { s.h.push([]); for (var c = 0; c < N; c++) s.h[r].push(0); }
      for (var r2 = 0; r2 < N; r2++) { s.v.push([]); s.own.push([]); for (var c2 = 0; c2 <= N; c2++) s.v[r2].push(0); for (var c3 = 0; c3 < N; c3++) s.own[r2].push(0); } return s; },
    sides: function (s, r, c) { return (s.h[r][c] ? 1 : 0) + (s.h[r + 1][c] ? 1 : 0) + (s.v[r][c] ? 1 : 0) + (s.v[r][c + 1] ? 1 : 0); },
    boxesOf: function (e) { // boxes touched by an edge [kind, r, c]
      var out = []; if (e[0] === 'h') { if (e[1] > 0) out.push([e[1] - 1, e[2]]); if (e[1] < N) out.push([e[1], e[2]]); } else { if (e[2] > 0) out.push([e[1], e[2] - 1]); if (e[2] < N) out.push([e[1], e[2]]); } return out;
    },
    free: function (s) { var out = []; for (var r = 0; r <= N; r++) for (var c = 0; c < N; c++) if (!s.h[r][c]) out.push(['h', r, c]); for (var r2 = 0; r2 < N; r2++) for (var c2 = 0; c2 <= N; c2++) if (!s.v[r2][c2]) out.push(['v', r2, c2]); return out; },
    /** draw edge for player p; returns boxes completed */
    apply: function (s, e, p) { s[e[0]][e[1]][e[2]] = p; var got = 0; L.boxesOf(e).forEach(function (b) { if (L.sides(s, b[0], b[1]) === 4 && !s.own[b[0]][b[1]]) { s.own[b[0]][b[1]] = p; got++; } }); return got; },
    undo: function (s, e) { s[e[0]][e[1]][e[2]] = 0; L.boxesOf(e).forEach(function (b) { s.own[b[0]][b[1]] = 0; }); },
    clone: function (s) { return JSON.parse(JSON.stringify(s)); },
    count: function (s) { var a = [0, 0, 0]; s.own.forEach(function (row) { row.forEach(function (o) { a[o]++; }); }); return a; },
    greedy: function (s, p) { var n = 0, go = true; while (go) { go = false; var f = L.free(s); for (var i = 0; i < f.length; i++) { var b = L.boxesOf(f[i]).some(function (x) { return L.sides(s, x[0], x[1]) === 3; }); if (b) { n += L.apply(s, f[i], p); go = true; break; } } } return n; },
    ai: function (s, p, rnd, diff) {
      var f = L.free(s), r = rnd || Math.random; diff = diff || 'medium';
      var take = f.filter(function (e) { return L.boxesOf(e).some(function (b) { return L.sides(s, b[0], b[1]) === 3; }); });
      // Hard always takes a free square; Medium usually; Easy often overlooks one
      if (take.length && (diff === 'hard' || r() > (diff === 'easy' ? .55 : .2))) return take[Math.floor(r() * take.length)];
      if (diff === 'easy' && r() < .5) return f[Math.floor(r() * f.length)];
      var safe = f.filter(function (e) { return L.boxesOf(e).every(function (b) { return L.sides(s, b[0], b[1]) < 2; }); });
      if (safe.length && (diff === 'hard' || r() > .12)) return safe[Math.floor(r() * safe.length)];
      var best = null, bv = 1e9; U.shuffle(f.slice(), r).forEach(function (e) { var c = L.clone(s); L.apply(c, e, p); var give = L.greedy(c, 3 - p); if (give < bv) { bv = give; best = e; } });
      return best || f[0];
    }
  };
  MG.register({
    id: 'fence', name: 'Fencefield', color: '#3DC84B', duo: 'pass', duoNote: 'Take turns on the same screen, one move at a time.', solo: 'cpu', countdown: false, lockCost: 150,
    tagline: 'Close the square, claim the field.',
    rules: ['Take turns tapping between two posts to build a fence.', 'Close the fourth side of a square to claim it.', 'Claiming a square gives you another turn.', 'When the field is full, most squares wins.'],
    icon: function (g, s) { var o = s * .2, k = s * .2; g.fillStyle = 'rgba(255,111,97,.45)'; g.fillRect(o, o, k, k); g.fillStyle = 'rgba(53,198,192,.45)'; g.fillRect(o + k * 2, o + k, k, k); g.lineWidth = s * .035; g.lineCap = 'round'; g.strokeStyle = U.P1; g.strokeRect(o, o, k, k); g.strokeStyle = U.P2; g.strokeRect(o + k * 2, o + k, k, k); g.beginPath(); g.moveTo(o + k, o + k * 2); g.lineTo(o + k * 2, o + k * 2); g.stroke(); g.fillStyle = '#F3E1B6'; for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { U.circle(g, o + i * k, o + j * k, s * .03); g.fill(); } },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var s = L.make(), turn = 1, over = false, think = 0, lastE = null, pop = [];
      var cell = Math.min((W - 60) / N, (H - api.safeTop - api.safeBottom - 260) / N), bw = cell * N, bx = (W - bw) / 2, by = Math.max(api.safeTop + 150, (H - bw) / 2 + 10);
      function move(e) {
        if (over || s[e[0]][e[1]][e[2]]) return;
        var got = L.apply(s, e, turn); lastE = e; api.sfx(got ? 'score' : 'tap'); api.haptic(got ? 'medium' : 'light'); if (got) api.shake(3 + Math.min(5, got * 2), .18);
        if (got) L.boxesOf(e).forEach(function (b) { if (s.own[b[0]][b[1]] === turn) { pop.push({ r: b[0], c: b[1], t: 0 }); api.P.burst(bx + (b[1] + .5) * cell, by + (b[0] + .5) * cell, turn === 1 ? U.P1 : U.P2, 10, 140); } });
        var cnt = L.count(s);
        if (cnt[1] + cnt[2] === N * N) { over = true; var w = cnt[1] > cnt[2] ? 1 : cnt[2] > cnt[1] ? 2 : 0; if (w) api.celebrate(W / 2, by + bw / 2, w === 1 ? U.P1 : U.P2);
          api.end({ winner: w, detail: cnt[1] + ' – ' + cnt[2] + ' squares', delay: 1100, coins: duo ? 20 : w === 1 ? 35 : w === 0 ? 15 : 10 }); return; }
        if (!got) turn = 3 - turn;
        if (!duo && turn === 2) think = .55 + rnd() * .35;
      }
      function pick(x, y) {
        var best = null, bd = cell * .42;
        for (var r = 0; r <= N; r++) for (var c = 0; c < N; c++) { var d = U.dist(x, y, bx + (c + .5) * cell, by + r * cell); if (d < bd && !s.h[r][c]) { bd = d; best = ['h', r, c]; } }
        for (var r2 = 0; r2 < N; r2++) for (var c2 = 0; c2 <= N; c2++) { var d2 = U.dist(x, y, bx + c2 * cell, by + (r2 + .5) * cell); if (d2 < bd && !s.v[r2][c2]) { bd = d2; best = ['v', r2, c2]; } }
        return best;
      }
      return {
        update: function (dt) { pop.forEach(function (p) { p.t += dt; }); if (!duo && turn === 2 && !over) { think -= dt; if (think <= 0) move(L.ai(s, 2, rnd, api.diff || 'medium')); } },
        down: function (id, x, y) { if (!duo && turn === 2) return; var e = pick(x, y); if (e) move(e); },
        draw: function (g) {
          var t = api.theme, cnt = L.count(s);
          // score pills
          [1, 2].forEach(function (p) { var x = p === 1 ? W * .3 : W * .7, on = turn === p && !over, c = p === 1 ? U.P1 : U.P2;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - 66, api.safeTop + 30, 132, 58, 20); g.fill();
            U.text(g, cnt[p], x - 26, api.safeTop + 59, 30, on ? '#fff' : c, 'center', 900);
            U.text(g, duo ? 'Player ' + p : p === 1 ? 'You' : 'CPU', x + 22, api.safeTop + 59, 15, on ? '#fff' : t.soft, 'center', 800); });
          U.text(g, over ? '' : duo ? 'Player ' + turn + ' – tap between two posts' : turn === 1 ? 'Your turn – tap between two posts' : 'Computer thinking…', W / 2, api.safeTop + 116, 15, t.soft, 'center', 800);
          // field
          g.fillStyle = 'rgba(90,170,90,.16)'; U.rr(g, bx - 16, by - 16, bw + 32, bw + 32, 20); g.fill();
          for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { var o = s.own[r][c]; if (!o) continue; var pp = pop.filter(function (q) { return q.r === r && q.c === c; })[0], k = pp ? U.easeBack(Math.min(1, pp.t * 3)) : 1;
            g.globalAlpha = .38; g.fillStyle = o === 1 ? U.P1 : U.P2; g.fillRect(bx + c * cell + 3, by + r * cell + 3, cell - 6, cell - 6); g.globalAlpha = 1;
            U.piece(g, api.piece, bx + (c + .5) * cell, by + (r + .5) * cell, cell * .2 * k, o === 1 ? U.P1 : U.P2); }
          g.lineCap = 'round';
          function edge(x1, y1, x2, y2, p, isLast) { g.strokeStyle = p ? (p === 1 ? U.P1 : U.P2) : 'rgba(255,255,255,.10)'; g.lineWidth = p ? 7 : 3; if (!p) g.setLineDash([4, 8]); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); if (p === 2 && U.cb) { g.strokeStyle = 'rgba(25,14,50,.8)'; g.lineWidth = 2.5; g.setLineDash([3, 7]); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); } if (isLast) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); } }
          for (var r1 = 0; r1 <= N; r1++) for (var c1 = 0; c1 < N; c1++) edge(bx + c1 * cell, by + r1 * cell, bx + (c1 + 1) * cell, by + r1 * cell, s.h[r1][c1], lastE && lastE[0] === 'h' && lastE[1] === r1 && lastE[2] === c1);
          for (var r3 = 0; r3 < N; r3++) for (var c3 = 0; c3 <= N; c3++) edge(bx + c3 * cell, by + r3 * cell, bx + c3 * cell, by + (r3 + 1) * cell, s.v[r3][c3], lastE && lastE[0] === 'v' && lastE[1] === r3 && lastE[2] === c3);
          for (var i = 0; i <= N; i++) for (var j = 0; j <= N; j++) { g.fillStyle = '#7A5A3A'; U.circle(g, bx + j * cell, by + i * cell, 7); g.fill(); g.fillStyle = '#F3E1B6'; U.circle(g, bx + j * cell, by + i * cell - 1, 5); g.fill(); }
          if (!duo && turn === 2 && !over) { g.fillStyle = 'rgba(8,4,24,.38)'; U.rr(g, bx - 16, by - 16, bw + 32, bw + 32, 20); g.fill(); var dots = '.'.repeat(1 + Math.floor(Date.now() / 300) % 3); g.fillStyle = 'rgba(14,8,36,.85)'; U.rr(g, W / 2 - 100, by + bw + 26, 200, 44, 22); g.fill(); U.text(g, 'Computer thinking' + dots, W / 2 - 78, by + bw + 48, 16, U.P2, 'left', 900); }
        }
      };
    }
  });
})();
