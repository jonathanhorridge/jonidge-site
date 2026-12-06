/* Tintwhisk (original): a patch of flowers where exactly one is a slightly different tint. Tap it. Every find makes the patch
 * bigger and the tints closer. Solo: 45 seconds (a wrong tap costs 3 s). Split screen: both players get the same patch on
 * their own half; first to find it scores, a wrong tap freezes you for a second. First to 7. All art drawn in code.
 * M2 depth: in-round power-ups from streaks (3 quick finds in a row = Bloom, the next patch lights up the odd flower's row;
 * 6 in a row in solo = +4 s), and a Shifting mode where the odd flower hops to a new spot every few seconds. */
(function () {
  'use strict';
  var U = MG_U;
  var L = MG.logic.tint = {
    /** level -> puzzle { n: grid side, odd: index, h/s/l: base colour, dl: lightness offset of the odd flower } */
    make: function (lvl, r) {
      var n = Math.min(7, 2 + Math.floor(lvl / 2)), h = Math.floor(r() * 360), s = 55 + Math.floor(r() * 25), l = 50 + Math.floor(r() * 12);
      var dl = Math.max(5, 24 - lvl * 1.4) * (r() < .5 ? -1 : 1);
      return { n: n, odd: Math.floor(r() * n * n), h: h, s: s, l: l, dl: dl, spin: r() * 6.283 };
    },
    /** power-up earned by a streak of finds (each found within `quick` seconds) */
    powerFor: function (streak, duo) { if (!streak) return null; if (!duo && streak % 6 === 0) return 'time'; return streak % 3 === 0 ? 'bloom' : null; },
    /** Shifting mode: seconds until the odd flower hops (gets quicker as the patch grows) */
    hopEvery: function (found) { return Math.max(1.5, 3.2 - found * .08); },
    hop: function (P, r) { var n = P.n * P.n, o = P.odd; if (n < 2) return o; var k; do { k = Math.floor(r() * n); } while (k === o); P.odd = k; return k; },
    color: function (P, odd) { return 'hsl(' + P.h + ',' + P.s + '%,' + Math.round(P.l + (odd ? P.dl : 0)) + '%)'; }
  };
  function flower(g, x, y, rad, col, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || 0);
    g.fillStyle = 'rgba(0,0,0,.16)'; U.path(g, 'flower', 0, rad * .08, rad); g.fill();
    g.fillStyle = col; U.path(g, 'flower', 0, 0, rad); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(-rad * .28, -rad * .34, rad * .22, rad * .12, -.6, 0, U.TAU); g.fill();
    g.fillStyle = '#FFE39A'; U.circle(g, 0, 0, rad * .26); g.fill(); g.fillStyle = 'rgba(170,110,20,.45)'; U.circle(g, rad * .05, rad * .06, rad * .12); g.fill();
    g.restore();
  }
  MG.register({
    id: 'tint', name: 'Tintwhisk', color: '#B4508F', duo: 'split', solo: 'score', soloNote: '45 second spot', batch: 4,
    tagline: 'Spot the flower in a different tint.',
    rules: ['A patch of flowers: exactly one is a slightly different tint.', 'Tap it! The patch grows and the tints get closer.', 'Solo: 45 seconds. A wrong tap costs 3 seconds.', '2 players: the same patch on both sides. First to find it scores; a wrong tap freezes you for a second. First to 7.', 'Quick finds in a row earn a Bloom: the next patch lights up the odd flower\'s row.'],
    modes: [{ id: 'classic', name: 'Classic', note: '3 quick finds in a row = Bloom hint. Solo: 6 in a row = +4 s (up to 3 per run).' },
      { id: 'shift', name: 'Shifting', note: 'The odd flower hops to a new spot every few seconds. Keep your eyes moving!' ,
        rules: ['Find the one flower with a slightly different tint.', 'In this mode the odd flower hops to a new spot every few seconds.', '3 quick finds in a row still earn a Bloom hint.', 'Solo: 6 in a row still add +4 s, up to 3 times.'] }],
    icon: function (g, s) { var P = { h: 330, s: 65, l: 58, dl: 18 }; [[.32, .32], [.68, .32], [.32, .68], [.68, .68]].forEach(function (q, i) { flower(g, s * q[0], s * q[1], s * .15, L.color(P, i === 2), i); }); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, r = api.rng, GOAL = 7, TIME = 45;
      var P = L.make(0, r), time = TIME, score = [0, 0], lock = [0, 0], over = false, flash = null, wrong = null, found = 0, qT = 0, tbon = 0;
      var shift = api.gmode === 'shift', streak = [0, 0], bloom = [0, 0], bloomNow = [0, 0], hopT = 0, QUICK = 2.6;
      function area(hh) {
        if (duo) { var sz = Math.min(W - 36, hh - 104); return { x: (W - sz) / 2, y: 50 + (hh - 104 - sz) / 2, s: sz }; }
        var top = api.safeTop + 128, room = H - top - api.safeBottom - 40, s2 = Math.min(W - 36, room); return { x: (W - s2) / 2, y: top + (room - s2) / 2, s: s2 };
      }
      function cellAt(A, x, y) { var cs = A.s / P.n, c = Math.floor((x - A.x) / cs), rr = Math.floor((y - A.y) / cs); return c < 0 || rr < 0 || c >= P.n || rr >= P.n ? -1 : rr * P.n + c; }
      function next() { P = L.make(Math.min(18, found), r); qT = 0; flash = null; hopT = 0; bloomNow = bloom.slice(); bloom = [0, 0]; }
      function pick(p, i) {
        if (over || i < 0 || lock[p - 1] > 0 || flash) return;
        if (i === P.odd) {
          score[p - 1]++; found++; flash = { p: p, i: i, t: 0 }; api.sfx('score'); api.haptic('light');
          streak[p - 1] = qT <= QUICK ? streak[p - 1] + 1 : 1; streak[2 - p] = 0; var pu = L.powerFor(streak[p - 1], duo);
          if (pu === 'bloom') { bloom[p - 1] = 1; api.popText('Bloom!', W / 2, duo ? (p === 1 ? H * .56 : H * .44) : api.safeTop + 116, { color: '#FFB3E0', size: 30, flip: duo && p === 2 }); api.haptic('success'); }
          else if (pu === 'time' && ++tbon <= 3) { time += 4; api.popText('+4 s', W * .72, api.safeTop + 80, { color: '#9EE6FF', size: 30 }); api.haptic('success'); }
          (function () { var A2 = area(duo ? H / 2 : H), cs2 = A2.s / P.n, px = A2.x + (i % P.n + .5) * cs2, py = A2.y + (Math.floor(i / P.n) + .5) * cs2; if (duo && p === 2) { px = W - px; py = H / 2 - py; } else if (duo) py += H / 2; api.popText('+1', px, py - 10, { color: '#FFE39A', flip: duo && p === 2 }); })();
          if (!duo) { var A = area(H), cs = A.s / P.n; api.P.burst(A.x + (i % P.n + .5) * cs, A.y + (Math.floor(i / P.n) + .5) * cs, ['#FFE39A', L.color(P, true), '#fff'], 14, 160, 'star'); }
          if (duo && score[p - 1] >= GOAL) { over = true; api.end({ winner: p, detail: score[0] + ' – ' + score[1], delay: 800 }); }
        } else {
          wrong = { p: p, i: i, t: 0 }; streak[p - 1] = 0; api.sfx('bad'); api.haptic('heavy'); api.shake(7, .25); if (!duo) api.popText('−3 s', W / 2, api.safeTop + 110, { color: '#FF8A7A' });
          if (duo) lock[p - 1] = 1; else time = Math.max(0, time - 3);
        }
      }
      return {
        tension: function () { return duo ? MG_JUICE.tension({ scores: score, goal: GOAL }) : MG_JUICE.tension({ left: time, total: TIME }); },
        debug: function () { return { P: P, score: score, lock: lock, time: time, duo: duo, A: area(duo ? H / 2 : H), flash: !!flash, over: over, streak: streak.slice(), bloom: bloom.slice(), bloomNow: bloomNow.slice(), shift: shift }; },
        update: function (dt) {
          if (wrong) { wrong.t += dt; if (wrong.t > .45) wrong = null; }
          if (over) return;
          lock[0] = Math.max(0, lock[0] - dt); lock[1] = Math.max(0, lock[1] - dt); qT += dt;
          if (flash) { flash.t += dt; if (flash.t > .55) next(); }
          else if (shift) { hopT += dt; if (hopT >= L.hopEvery(found)) { hopT = 0; L.hop(P, r); api.sfx('soft'); } }
          if (!duo) { time -= dt; if (time <= 0) { time = 0; over = true; api.end({ score: score[0], title: score[0] + ' found', detail: 'Biggest patch: ' + P.n + ' × ' + P.n, coins: U.clamp(score[0] * 2, 5, 45), delay: 600 }); } }
        },
        down: function (id, x, y) {
          if (over) return;
          if (duo) { var loc = U.half.local(x, y, W, H); pick(loc.p, cellAt(area(H / 2), loc.x, loc.y)); }
          else pick(1, cellAt(area(H), x, y));
        },
        draw: function (g) {
          var t = api.theme;
          function patch(p, A) {
            var cs = A.s / P.n, rad = cs * .4;
            g.fillStyle = 'rgba(40,90,50,.35)'; U.rr(g, A.x - 8, A.y - 8, A.s + 16, A.s + 16, 22); g.fill();
            if (bloomNow[p - 1] && !flash && qT < 2) { var row = Math.floor(P.odd / P.n); g.fillStyle = 'rgba(255,179,224,' + (.32 * (1 - qT / 2)) + ')'; U.rr(g, A.x - 4, A.y + row * cs, A.s + 8, cs, 12); g.fill(); }
            if (shift && !flash) { var hk = hopT / L.hopEvery(found); g.fillStyle = 'rgba(255,255,255,.18)'; U.rr(g, A.x, A.y + A.s + 14, A.s, 6, 3); g.fill(); g.fillStyle = hk > .75 ? '#FFB3E0' : 'rgba(255,255,255,.6)'; U.rr(g, A.x, A.y + A.s + 14, A.s * (1 - hk), 6, 3); g.fill(); }
            for (var i = 0; i < P.n * P.n; i++) {
              var cx = A.x + (i % P.n + .5) * cs, cy = A.y + (Math.floor(i / P.n) + .5) * cs, odd = i === P.odd;
              flower(g, cx, cy, rad, L.color(P, odd), P.spin + i * 1.7);
              if (flash && odd) { var k = Math.min(1, flash.t * 4); g.strokeStyle = flash.p === p ? t.gold : 'rgba(255,255,255,.7)'; g.lineWidth = 4; U.circle(g, cx, cy, rad * (1.05 + k * .2)); g.stroke(); }
              if (!duo && odd && qT > 8 && !flash) { g.strokeStyle = 'rgba(255,255,255,' + (.15 + .15 * Math.sin(Date.now() / 200)) + ')'; g.lineWidth = 3; U.circle(g, cx, cy, rad * 1.15); g.stroke(); }   // gentle hint after 8 s
              if (wrong && wrong.p === p && wrong.i === i) { g.strokeStyle = '#FF6F61'; g.lineWidth = 5; g.lineCap = 'round'; var d = rad * .55; g.beginPath(); g.moveTo(cx - d, cy - d); g.lineTo(cx + d, cy + d); g.moveTo(cx + d, cy - d); g.lineTo(cx - d, cy + d); g.stroke(); }
            }
          }
          if (duo) {
            for (var p = 1; p <= 2; p++) {
              U.half.begin(g, p, W, H); var hh = H / 2, me = p === 1 ? U.P1 : U.P2, A = area(hh);
              g.fillStyle = me; g.globalAlpha = .07; g.fillRect(0, 0, W, hh); g.globalAlpha = 1;
              patch(p, A);
              U.text(g, 'Player ' + p + '  ·  ' + score[p - 1] + ' / ' + GOAL, W / 2, hh - 24, 16, me, 'center', 900);
              if (flash) U.text(g, flash.p === p ? 'Found it!' : 'Too slow', W / 2, 26, 17, flash.p === p ? t.gold : t.soft, 'center', 900);
              else if (lock[p - 1] > 0) U.text(g, 'Oops – frozen…', W / 2, 26, 15, '#FF6F61', 'center', 800);
              else U.text(g, 'Tap the odd tint', W / 2, 26, 14, t.soft, 'center', 800);
              U.half.end(g);
            }
            U.divider(g, W, H, t);
          } else {
            U.text(g, score[0] + ' found', W * .3, api.safeTop + 54, 26, t.ink, 'center', 900);
            if (streak[0] >= 2) U.text(g, streak[0] + ' quick in a row', W * .3, api.safeTop + 78, 12, '#FFB3E0', 'center', 900);
            U.text(g, Math.ceil(time) + ' s', W * .72, api.safeTop + 54, 26, time < 10 ? t.gold : t.soft, 'center', 900);
            U.text(g, api.best != null ? 'Best ' + api.best : 'Tap the flower with the odd tint', W / 2, api.safeTop + 90, 14, t.soft, 'center', 800);
            patch(1, area(H));
          }
        }
      };
    }
  });
})();
