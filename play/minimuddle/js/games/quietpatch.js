/* Quiet Patch (original garden take on the public-domain hidden-hazard logic puzzle): sleepy bees hide under some garden
 * tiles. Uncover a tile to see how many bees sleep in the 8 tiles around it. Mark every bee with a flower and uncover
 * every safe tile to win. Your first tap is always safe. Solo, score = time (lower is better). */
(function () {
  'use strict';
  var U = MG_U;
  var L = MG.logic.patch = {
    /** bees placed after the first tap so (fc,fr) and its neighbours are safe */
    make: function (C, R, n, fc, fr, rnd) {
      var g = [], cells = []; for (var r = 0; r < R; r++) { g.push([]); for (var c = 0; c < C; c++) { g[r].push({ bee: false, open: false, flag: false, n: 0 }); if (Math.abs(c - fc) > 1 || Math.abs(r - fr) > 1) cells.push([c, r]); } }
      U.shuffle(cells, rnd).slice(0, n).forEach(function (q) { g[q[1]][q[0]].bee = true; });
      for (var r2 = 0; r2 < R; r2++) for (var c2 = 0; c2 < C; c2++) L.around(C, R, c2, r2).forEach(function (q) { if (g[q[1]][q[0]].bee) g[r2][c2].n++; });
      return g;
    },
    around: function (C, R, c, r) { var o = []; for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; var x = c + dc, y = r + dr; if (x >= 0 && y >= 0 && x < C && y < R) o.push([x, y]); } return o; },
    /** flood-open; returns opened cells */
    open: function (g, C, R, c, r) {
      var out = [], st = [[c, r]];
      while (st.length) { var q = st.pop(), k = g[q[1]][q[0]]; if (k.open || k.flag) continue; k.open = true; out.push(q); if (!k.bee && k.n === 0) L.around(C, R, q[0], q[1]).forEach(function (z) { if (!g[z[1]][z[0]].open) st.push(z); }); }
      return out;
    },
    won: function (g) { return g.every(function (row) { return row.every(function (k) { return k.bee || k.open; }); }); }
  };
  var NUMC = ['', '#4FA3E0', '#4FA35B', '#E0565B', '#7C5CD6', '#B5651D', '#2A9D8F', '#333', '#777'];
  MG.register({
    id: 'patch', batch: 3, name: 'Quiet Patch', color: '#6BA35A', duo: null, solo: 'score', soloNote: 'fastest clear', countdown: false, lowerIsBetter: true,
    tagline: "Find the sleeping bees. Don't wake them!",
    rules: ['Tap a tile to uncover it. A number tells how many bees sleep in the tiles around it.', 'Switch on Flower mode (or hold a tile) to mark a bee with a flower.', 'Uncover a bee and it wakes up – round over.', 'Uncover every safe tile to win. Your first tap is always safe.'],
    bestFmt: function (v) { return v + ' s'; },
    icon: function (g, s) { for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) { g.fillStyle = (r + c) % 2 ? '#8FD16A' : '#7BC45A'; if (r === 1 && c === 1) g.fillStyle = '#E8D9A8'; g.fillRect(s * (.16 + c * .23), s * (.16 + r * .23), s * .22, s * .22); } U.text(g, '2', s * .5, s * .5, s * .16, '#4FA35B', 'center', 900); g.fillStyle = '#FFC94A'; g.beginPath(); g.ellipse(s * .74, s * .27, s * .07, s * .05, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2A1E3A'; g.fillRect(s * .72, s * .22, s * .02, s * .1); },
    create: function (api) {
      var W = api.W, H = api.H, R0 = api.rng, C = 9, R = 12, BEES = 16;
      var grid = null, time = 0, over = false, flagMode = false, flags = 0, hold = null, shake = 0, wake = null;
      var cell = Math.min((W - 20) / C, (H - api.safeTop - api.safeBottom - 230) / R), gw = cell * C, gh = cell * R, gx = (W - gw) / 2, gy = api.safeTop + 140;
      var btn = { x: W / 2 - 110, y: gy + gh + 18, w: 220, h: 48 };
      function cellAt(x, y) { var c = Math.floor((x - gx) / cell), r = Math.floor((y - gy) / cell); return c >= 0 && r >= 0 && c < C && r < R ? [c, r] : null; }
      function reveal(c, r) {
        if (!grid) grid = L.make(C, R, BEES, c, r, R0);
        var k = grid[r][c]; if (k.open || k.flag) return;
        if (k.bee) { k.open = true; over = true; wake = { c: c, r: r, t: 0 }; shake = .4; api.sfx('bad'); api.haptic('fail'); api.shake(11, .4);
          grid.forEach(function (row) { row.forEach(function (q) { if (q.bee) q.open = true; }); });
          api.end({ score: null, winner: null, title: 'A bee woke up!', detail: 'Numbers count the bees in the 8 tiles around.', coins: 5, delay: 1300 }); return; }
        var got = L.open(grid, C, R, c, r); api.sfx(got.length > 3 ? 'whoosh' : 'tap'); api.buzz(5);
        if (L.won(grid)) { over = true; var s = Math.round(time); grid.forEach(function (row) { row.forEach(function (q) { if (q.bee) q.flag = true; }); }); api.celebrate(W / 2, gy + gh / 2, ['#FFC94A', '#8FD16A', '#FF8FA3']);
          api.end({ score: s, winner: null, title: s + ' s', detail: 'Every bee left sleeping!', coins: U.clamp(60 - s / 4, 10, 45), delay: 900 }); }
      }
      function toggle(c, r) { if (!grid) return; var k = grid[r][c]; if (k.open) return; k.flag = !k.flag; flags += k.flag ? 1 : -1; api.sfx('soft'); api.buzz(12); }
      return {
        debug: function () { return { grid: grid, C: C, R: R, gx: gx, gy: gy, cell: cell, over: over, flags: flags, flagMode: flagMode }; },
        update: function (dt) { if (grid && !over) time += dt; shake = Math.max(0, shake - dt); if (wake) wake.t += dt;
          if (hold && !hold.done) { hold.t += dt; if (hold.t > .42) { hold.done = true; toggle(hold.c, hold.r); } } },
        down: function (id, x, y) {
          if (over) return;
          if (x > btn.x && x < btn.x + btn.w && y > btn.y && y < btn.y + btn.h) { flagMode = !flagMode; api.sfx('tap'); return; }
          var q = cellAt(x, y); if (q) hold = { id: id, c: q[0], r: q[1], t: 0, done: false };
        },
        move: function (id, x, y) { if (hold && hold.id === id) { var q = cellAt(x, y); if (!q || q[0] !== hold.c || q[1] !== hold.r) hold = null; } },
        up: function (id) { if (!hold || hold.id !== id || over) { hold = null; return; } var h = hold; hold = null; if (h.done) return; if (flagMode && grid) toggle(h.c, h.r); else reveal(h.c, h.r); },
        draw: function (g) {
          var t = api.theme;
          U.text(g, Math.floor(time) + ' s', W * .3, api.safeTop + 56, 28, t.ink, 'center', 900);
          flower(g, W * .7 - 62, api.safeTop + 56, 11); U.text(g, flags + ' / ' + BEES + ' bees', W * .7 + 8, api.safeTop + 56, 18, t.soft, 'center', 800);
          if (api.best != null) U.text(g, 'Best ' + api.best + ' s', W / 2, api.safeTop + 92, 13, t.soft, 'center', 700);
          U.text(g, !grid ? 'Tap any tile to start – the first one is always safe' : flagMode ? 'Flower mode: tap tiles you think hide a bee' : 'Tap to uncover · hold to plant a flower', W / 2, api.safeTop + 116, 13, flagMode ? t.gold : t.soft, 'center', 800);
          g.save(); if (shake > 0 && !api.reduced) g.translate((Math.random() - .5) * shake * 20, 0);   // GT polish 9: respects reduced motion
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, gx - 6, gy - 4, gw + 12, gh + 12, 14); g.fill();
          for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
            var k = grid ? grid[r][c] : { open: false, flag: false }, x = gx + c * cell, y = gy + r * cell, held = hold && hold.c === c && hold.r === r;
            if (k.open) { g.fillStyle = (r + c) % 2 ? '#EADCB0' : '#E2D2A2'; g.fillRect(x, y, cell, cell);
              if (k.bee) { bee(g, x + cell / 2, y + cell / 2, cell * .32, wake && wake.c === c && wake.r === r ? wake.t : -1, k.flag); }
              else if (k.n) U.text(g, k.n, x + cell / 2, y + cell / 2 + 1, cell * .56, NUMC[k.n], 'center', 900); }
            else { g.fillStyle = (r + c) % 2 ? '#8FD16A' : '#7BC45A'; g.fillRect(x, y, cell, cell); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, y, cell, 3);
              g.fillStyle = 'rgba(40,90,30,.35)'; for (var b = 0; b < 3; b++) { g.fillRect(x + cell * (.22 + b * .26), y + cell * .56 - (b % 2) * 4, 2, cell * .2); }
              if (held) { g.fillStyle = 'rgba(255,255,255,' + (hold.t * 1.4) + ')'; g.fillRect(x, y, cell, cell); }
              if (k.flag) flower(g, x + cell / 2, y + cell / 2, cell * .3); }
          }
          g.restore();
          g.fillStyle = flagMode ? t.gold : 'rgba(0,0,0,.25)'; U.rr(g, btn.x, btn.y, btn.w, btn.h, 24); g.fill();
          flower(g, btn.x + 30, btn.y + btn.h / 2, 11); U.text(g, flagMode ? 'Flower mode ON' : 'Flower mode', W / 2 + 12, btn.y + btn.h / 2, 17, flagMode ? '#2A1E3A' : '#fff', 'center', 900);
        }
      };
    }
  });
  function flower(g, x, y, r) { g.fillStyle = '#fff'; for (var i = 0; i < 5; i++) { var a = i / 5 * Math.PI * 2; U.circle(g, x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .42); g.fill(); } g.fillStyle = '#FFC94A'; U.circle(g, x, y, r * .38); g.fill(); }
  function bee(g, x, y, r, wt, flagged) {
    var lift = wt >= 0 ? Math.min(1, wt * 3) * r * .5 : 0; g.save(); g.translate(x, y - lift);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-r * .3, -r * .7, r * .38, r * .26, -.5, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(r * .3, -r * .7, r * .38, r * .26, .5, 0, Math.PI * 2); g.fill();
    g.fillStyle = flagged ? '#FFC94A' : '#FFB020'; g.beginPath(); g.ellipse(0, 0, r, r * .72, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2A1E3A'; g.fillRect(-r * .25, -r * .7, r * .18, r * 1.4); g.fillRect(r * .2, -r * .66, r * .16, r * 1.32);
    if (wt < 0) U.text(g, 'z', r * .9, -r * .9, r * .7, '#fff', 'center', 900); else { g.fillStyle = '#fff'; U.circle(g, -r * .6, -r * .1, r * .16); g.fill(); }
    g.restore();
  }
})();
