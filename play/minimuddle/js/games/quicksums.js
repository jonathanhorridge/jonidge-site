/* Quick Sums (original): a small sum appears; tap the right answer of three before the bar runs out. Sums get a little
 * harder as you go. Split screen: both players see the same sum, first right answer scores, a wrong tap freezes you
 * for a second. First to 7. Solo: 60 seconds, as many as you can. All questions generated. */
(function () {
  'use strict';
  var U = MG_U;
  var L = MG.logic.sums = {
    /** level 0..: returns { q, a, opts[3] } */
    make: function (lvl, r) {
      var kind = lvl < 3 ? 0 : lvl < 7 ? Math.floor(r() * 2) : Math.floor(r() * 3), a, b, q, ans;
      if (kind === 0) { a = 1 + Math.floor(r() * (5 + lvl * 2)); b = 1 + Math.floor(r() * (5 + lvl * 2)); q = a + ' + ' + b; ans = a + b; }
      else if (kind === 1) { a = 5 + Math.floor(r() * (8 + lvl * 2)); b = 1 + Math.floor(r() * a); q = a + ' − ' + b; ans = a - b; }
      else { a = 2 + Math.floor(r() * 8); b = 2 + Math.floor(r() * Math.min(9, 3 + lvl)); q = a + ' × ' + b; ans = a * b; }
      var opts = [ans], tries = 0; while (opts.length < 3 && tries++ < 50) { var d = ans + (r() < .5 ? -1 : 1) * (1 + Math.floor(r() * Math.max(3, ans * .25))); if (d >= 0 && opts.indexOf(d) < 0) opts.push(d); }
      while (opts.length < 3) opts.push(ans + opts.length + 1);
      return { q: q, a: ans, opts: U.shuffle(opts, r) };
    }
  };
  MG.register({
    id: 'sums', name: 'Quick Sums', color: '#4A7FD0', duo: 'split', solo: 'score', soloNote: '60 second sprint', batch: 3,
    tagline: 'Tap the right answer, fast.',
    rules: ['A sum appears. Tap the right answer out of three.', 'Solo: 60 seconds, each sum has a shrinking time bar.', '2 players: same sum on both sides – first right answer scores.', 'A wrong tap freezes your buttons for a second. First to 7.'],
    icon: function (g, s) { g.fillStyle = '#FFF6E9'; U.rr(g, s * .14, s * .2, s * .72, s * .3, s * .08); g.fill(); U.text(g, '3+4', s * .5, s * .35, s * .16, '#2B2350', 'center', 900); [0, 1, 2].forEach(function (i) { g.fillStyle = i === 1 ? '#6BCB77' : 'rgba(255,255,255,.35)'; U.rr(g, s * (.14 + i * .25), s * .6, s * .21, s * .2, s * .05); g.fill(); }); U.text(g, '7', s * .5, s * .7, s * .12, '#fff', 'center', 900); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, r = api.rng, GOAL = 7;
      var lvl = 0, Q = L.make(0, r), time = 60, qT = 0, qMax = 6, score = [0, 0], lock = [0, 0], over = false, flash = null, solved = 0;
      function next() { lvl = Math.min(14, Math.floor(solved / 2)); Q = L.make(lvl, r); qT = 0; qMax = Math.max(2.8, 6 - solved * .12); flash = flash; }
      function btns(hh) { var bw = (W - 48) / 3, bh = Math.min(84, hh * .22), y = hh - bh - (duo ? 46 : 70); return Q.opts.map(function (v, i) { return { x: 16 + i * (bw + 8), y: y, w: bw, h: bh, v: v }; }); }
      function answer(p, v) {
        if (over || lock[p - 1] > 0 || flash && flash.t < .45) return;
        if (v === Q.a) { score[p - 1]++; solved++; flash = { p: p, ok: true, t: 0, v: v }; api.sfx('score'); api.buzz(10);
          if (duo && score[p - 1] >= GOAL) { over = true; api.end({ winner: p, detail: score[0] + ' – ' + score[1], delay: 700 }); return; }
          setTimeout(function () { if (!over) next(); }, 380); }
        else { lock[p - 1] = 1; flash = { p: p, ok: false, t: 0, v: v }; api.sfx('bad'); api.buzz(30); if (!duo) { setTimeout(function () { if (!over) next(); }, 450); } }
      }
      return {
        debug: function () { return { Q: Q, score: score, lock: lock, time: time, btn: btns(duo ? H / 2 : H), duo: duo }; },
        update: function (dt) {
          if (over) return; lock[0] = Math.max(0, lock[0] - dt); lock[1] = Math.max(0, lock[1] - dt); if (flash) flash.t += dt; qT += dt;
          if (!duo) { time -= dt; if (qT > qMax && !(flash && flash.t < .45)) { flash = { p: 1, ok: false, t: 0, v: null, slow: true }; api.sfx('soft'); next(); }
            if (time <= 0) { time = 0; over = true; api.end({ score: score[0], title: score[0] + ' right', detail: 'Level reached: ' + (lvl + 1), coins: U.clamp(score[0] * 2, 5, 45), delay: 600 }); } }
        },
        down: function (id, x, y) {
          if (over) return;
          if (duo) { var loc = U.half.local(x, y, W, H), hh = H / 2; btns(hh).forEach(function (b) { if (loc.x > b.x && loc.x < b.x + b.w && loc.y > b.y && loc.y < b.y + b.h) answer(loc.p, b.v); }); }
          else btns(H).forEach(function (b) { if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) answer(1, b.v); });
        },
        draw: function (g) {
          var t = api.theme;
          function panel(p, hh, topY) {
            var me = p === 1 ? U.P1 : U.P2, fl = flash && flash.t < .45 ? flash : null, lk = lock[p - 1] > 0;
            g.fillStyle = '#FFF6E9'; U.rr(g, 24, topY, W - 48, Math.min(130, hh * .32), 26); g.fill();
            U.text(g, Q.q + ' = ?', W / 2, topY + Math.min(130, hh * .32) / 2, Math.min(54, hh * .13), '#2B2350', 'center', 900);
            btns(hh).forEach(function (b) { var isA = fl && fl.v === b.v && (fl.ok || fl.p === p), col = isA ? (fl.ok ? '#4FA35B' : '#E0565B') : lk ? 'rgba(255,255,255,.08)' : me;
              g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, b.x, b.y + 4, b.w, b.h, 20); g.fill(); g.fillStyle = col; U.rr(g, b.x, b.y, b.w, b.h, 20); g.fill();
              U.text(g, b.v, b.x + b.w / 2, b.y + b.h / 2, Math.min(36, b.h * .45), lk && !isA ? t.soft : '#fff', 'center', 900); });
            if (lk) U.text(g, 'Oops – frozen…', W / 2, btns(hh)[0].y - 18, 14, '#FF6F61', 'center', 800);
          }
          if (duo) {
            for (var p = 1; p <= 2; p++) { U.half.begin(g, p, W, H); var hh = H / 2, me = p === 1 ? U.P1 : U.P2; g.fillStyle = me; g.globalAlpha = .07; g.fillRect(0, 0, W, hh); g.globalAlpha = 1;
              panel(p, hh, hh * .14);
              U.text(g, 'Player ' + p + '  ·  ' + score[p - 1] + ' / ' + GOAL, W / 2, hh - 24, 16, me, 'center', 900);
              if (flash && flash.ok && flash.t < .45) U.text(g, flash.p === p ? 'Point!' : 'Too slow', W / 2, hh * .07, 16, flash.p === p ? t.gold : t.soft, 'center', 900);
              U.half.end(g); }
            U.divider(g, W, H, t);
          } else {
            U.text(g, score[0] + ' right', W * .3, api.safeTop + 54, 26, t.ink, 'center', 900); U.text(g, Math.ceil(time) + ' s', W * .72, api.safeTop + 54, 26, time < 10 ? t.gold : t.soft, 'center', 900);
            if (api.best != null) U.text(g, 'Best ' + api.best, W / 2, api.safeTop + 88, 14, t.soft, 'center', 800);
            var bw = W - 48, k = U.clamp(1 - qT / qMax, 0, 1); g.fillStyle = 'rgba(255,255,255,.12)'; U.rr(g, 24, api.safeTop + 110, bw, 10, 5); g.fill(); g.fillStyle = k < .3 ? '#FF6F61' : '#6BCB77'; U.rr(g, 24, api.safeTop + 110, bw * k, 10, 5); g.fill();
            panel(1, H, api.safeTop + 150);
            if (flash && flash.slow && flash.t < .6) U.text(g, 'Too slow – next one!', W / 2, api.safeTop + 140 + Math.min(130, H * .32) + 40, 16, t.soft, 'center', 800);
          }
        }
      };
    }
  });
})();
