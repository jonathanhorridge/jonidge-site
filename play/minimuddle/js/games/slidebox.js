/* Slidebox (original presentation of the 1870s public-domain sliding-tile puzzle): slide the numbered tiles into order
 * using the one empty space. Tap any tile in the gap's row or column to slide that whole run. Fewer moves = more stars.
 * Shuffled by random legal moves, so every puzzle is solvable. Solo. */
(function () {
  'use strict';
  var U = MG_U, N = 3;
  var L = MG.logic.slide = {
    solved: function (b) { for (var i = 0; i < b.length - 1; i++) if (b[i] !== i + 1) return false; return b[b.length - 1] === 0; },
    /** slide the run between tile index i and the gap (same row or column); returns moved tile count */
    tap: function (b, n, i) { var g = b.indexOf(0), gr = Math.floor(g / n), gc = g % n, r = Math.floor(i / n), c = i % n, cnt = 0;
      if (i === g || (r !== gr && c !== gc)) return 0;
      var step = r === gr ? (c < gc ? -1 : 1) : (r < gr ? -n : n);
      while (g !== i) { var nx = g + step; b[g] = b[nx]; b[nx] = 0; g = nx; cnt++; } return cnt; },
    shuffle: function (n, moves, rnd) { var b = []; for (var i = 1; i < n * n; i++) b.push(i); b.push(0); var prev = -1;
      for (var k = 0; k < moves || L.solved(b); k++) { var g = b.indexOf(0), opts = []; [-1, 1, -n, n].forEach(function (d) { var j = g + d; if (j < 0 || j >= n * n) return; if ((d === -1 || d === 1) && Math.floor(j / n) !== Math.floor(g / n)) return; if (j !== prev) opts.push(j); });
        var j2 = opts[Math.floor(rnd() * opts.length)]; prev = g; b[g] = b[j2]; b[j2] = 0; if (k > moves + 50) break; } return b; }
  };
  var TILE = ['#FF6F91', '#FFC94A', '#6BCB77', '#4FD1E8', '#B57CFF', '#F7A541', '#7FD1AE', '#FF8FA3'];
  MG.register({
    id: 'slide', name: 'Slidebox', color: '#CCC05E', duo: null, solo: 'score', soloNote: 'fewest moves', countdown: false, lowerIsBetter: true, batch: 3, lockCost: 150,
    tagline: 'Slide the tiles into order.',
    rules: ['Put the tiles in order 1–8, with the empty space last.', 'Tap a tile next to the space to slide it in.', 'Tap a tile further along the same row or column to slide the whole run.', 'Fewer moves earns more stars.'],
    bestFmt: function (v) { return U.pl(v, 'move'); },
    icon: function (g, s) { for (var i = 0; i < 9; i++) { if (i === 8) continue; var c = i % 3, r = Math.floor(i / 3); g.fillStyle = TILE[i]; U.rr(g, s * (.14 + c * .25), s * (.14 + r * .25), s * .22, s * .22, s * .05); g.fill(); U.text(g, i + 1, s * (.25 + c * .25), s * (.25 + r * .25), s * .12, '#fff', 'center', 900); } },
    create: function (api) {
      var W = api.W, H = api.H, R = api.rng, b = L.shuffle(N, 36, R), moves = 0, time = 0, over = false, anim = {}, done = 0;
      var size = Math.min(W - 48, H - api.safeTop - api.safeBottom - 260), cell = size / N, bx = (W - size) / 2, by = Math.max(api.safeTop + 160, (H - size) / 2);
      function stars(m) { return m <= 26 ? 3 : m <= 45 ? 2 : 1; }
      return {
        debug: function () { return { b: b.slice(), moves: moves, bx: bx, by: by, cell: cell, over: over }; },
        update: function (dt) { if (!over) time += dt; Object.keys(anim).forEach(function (k) { anim[k] = Math.max(0, anim[k] - dt * 7); }); if (over) done += dt; },
        down: function (id, x, y) {
          if (over) return; var c = Math.floor((x - bx) / cell), r = Math.floor((y - by) / cell); if (c < 0 || r < 0 || c >= N || r >= N) return;
          var before = b.slice(), n = L.tap(b, N, r * N + c); if (!n) { api.sfx('soft'); return; }
          b.forEach(function (v, i) { if (v && before[i] !== v) anim[v] = 1; }); moves++; api.sfx('clack'); api.buzz(6); api.impact('light');
          if (L.solved(b)) { over = true; var st = stars(moves); api.celebrate(W / 2, by + size / 2, TILE); api.end({ score: moves, title: U.pl(moves, 'move'), detail: '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st) + ' · ' + time.toFixed(1) + ' s', coins: [0, 12, 25, 40][st], delay: 900 }); }
        },
        draw: function (g) {
          var t = api.theme;
          U.text(g, 'Moves ' + moves, W * .32, api.safeTop + 56, 26, t.ink, 'center', 900); U.text(g, time.toFixed(0) + ' s', W * .72, api.safeTop + 56, 26, t.soft, 'center', 900);
          var st = stars(moves + 1); U.text(g, 'Stars if solved now: ' + '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st), W / 2, api.safeTop + 94, 14, t.gold, 'center', 800);
          if (api.best != null) U.text(g, 'Best ' + U.pl(api.best, 'move'), W / 2, api.safeTop + 118, 13, t.soft, 'center', 700);
          g.fillStyle = 'rgba(0,0,0,.28)'; U.rr(g, bx - 12, by - 8, size + 24, size + 24, 24); g.fill(); g.fillStyle = '#5B3E2A'; U.rr(g, bx - 12, by - 12, size + 24, size + 24, 24); g.fill(); g.fillStyle = '#3A2718'; U.rr(g, bx - 2, by - 2, size + 4, size + 4, 14); g.fill();
          b.forEach(function (v, i) { if (!v) return; var r = Math.floor(i / N), c = i % N, k = anim[v] || 0, x = bx + c * cell, y = by + r * cell, home = v === i + 1;
            g.save(); g.translate(x + cell / 2, y + cell / 2); g.scale(1 - k * .06, 1 - k * .06);
            g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, -cell / 2 + 5, -cell / 2 + 8, cell - 10, cell - 10, 16); g.fill();
            g.fillStyle = TILE[v - 1]; U.rr(g, -cell / 2 + 5, -cell / 2 + 4, cell - 10, cell - 10, 16); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; U.rr(g, -cell / 2 + 12, -cell / 2 + 10, cell - 24, 8, 4); g.fill();
            U.text(g, v, 0, 2, cell * .42, '#fff', 'center', 900); if (home) { g.fillStyle = 'rgba(255,255,255,.85)'; U.circle(g, cell * .3, -cell * .28, 5); g.fill(); } g.restore(); });
          U.text(g, over ? '' : 'Tap a tile in the same row or column as the space', W / 2, by + size + 46, 13, t.soft, 'center', 700);
        }
      };
    }
  });
})();
