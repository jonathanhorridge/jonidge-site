/* Puttling (original mini-putt): drag back from the ball and let go to putt. Walls bounce, the striped bar slides.
 * Five tiny holes; fewest strokes wins. Solo: beat your best total. 2 players: take turns, each plays every hole. */
(function () {
  'use strict';
  var U = MG_U;
  // course pieces in unit coords of the green: [x, y, w, h]; mover: [x, y, w, h, range, speed]
  var HOLES = [
    { par: 2, ball: [.5, .88], cup: [.5, .14], walls: [[.3, .48, .4, .05]] },
    { par: 3, ball: [.18, .88], cup: [.2, .14], walls: [[0, .5, .68, .05]] },
    { par: 3, ball: [.5, .9], cup: [.5, .1], walls: [[0, .66, .62, .045], [.38, .36, .62, .045]] },
    { par: 3, ball: [.82, .88], cup: [.2, .16], walls: [[.0, .44, .44, .05], [.56, .44, .44, .05], [.44, .2, .12, .12]] },
    { par: 3, ball: [.5, .9], cup: [.5, .12], walls: [[.0, .3, .3, .04], [.7, .3, .3, .04]], mover: [.35, .55, .3, .045, .35, 1.4] }
  ];
  var L = MG.logic.putt = {
    HOLES: HOLES,
    /** this run's course: each hole may be mirrored left-right and the sliding bar gets its own phase and speed (par unchanged) */
    course: function (R) {
      return HOLES.map(function (h) { var m = R() < .5, fx = function (p) { return m ? [1 - p[0], p[1]] : p.slice(); };
        var o = { par: h.par, mirrored: m, ball: fx(h.ball), cup: fx(h.cup), walls: h.walls.map(function (w) { return m ? [1 - w[0] - w[2], w[1], w[2], w[3]] : w.slice(); }) };
        if (h.mover) { var mv = h.mover.slice(); if (m) mv[0] = 1 - mv[0] - mv[2]; mv[5] = mv[5] * (.85 + R() * .3); mv[6] = R() * Math.PI * 2; o.mover = mv; }
        return o; });
    },
    /** circle (x,y,r,vx,vy) vs rect -> bounced state or null */
    hitRect: function (b, rc, damp) {
      var cx = U.clamp(b.x, rc[0], rc[0] + rc[2]), cy = U.clamp(b.y, rc[1], rc[1] + rc[3]), dx = b.x - cx, dy = b.y - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d >= b.r) return false;
      var nx, ny; if (d > 1e-6) { nx = dx / d; ny = dy / d; } else { nx = 0; ny = b.vy > 0 ? -1 : 1; }
      b.x = cx + nx * b.r; b.y = cy + ny * b.r; var dot = b.vx * nx + b.vy * ny; if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; b.vx *= damp; b.vy *= damp; } return true;
    }
  };
  MG.register({
    id: 'putt', batch: 3, name: 'Puttling', color: '#3E9B57', duo: 'pass', duoNote: 'Take turns on the same phone: each player putts every hole.', solo: 'score', soloNote: 'fewest strokes', countdown: false, lowerIsBetter: true,
    tagline: 'Drag, aim, putt it in.',
    rules: ['Drag back from anywhere and let go to putt – longer drag, harder putt.', 'The ball bounces off walls. Watch the sliding bar on the last hole.', 'Five holes. Each hole is capped at 7 strokes.', '2 players: take turns; you both play every hole. Fewest strokes wins.'],
    bestFmt: function (v) { return U.pl(v, 'stroke'); },
    icon: function (g, s) { g.fillStyle = '#5CC46F'; U.rr(g, s * .14, s * .14, s * .72, s * .72, s * .14); g.fill(); g.fillStyle = '#1F3A26'; U.circle(g, s * .62, s * .32, s * .06); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = s * .02; g.beginPath(); g.moveTo(s * .62, s * .32); g.lineTo(s * .62, s * .14); g.stroke(); g.fillStyle = '#FF6F61'; g.beginPath(); g.moveTo(s * .62, s * .14); g.lineTo(s * .74, s * .19); g.lineTo(s * .62, s * .24); g.fill(); g.fillStyle = '#fff'; U.circle(g, s * .38, s * .7, s * .06); g.fill(); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, HS = L.course(api.rng);   // GT P7: mirrored holes + mover timing from the run seed (the daily's is dated)
      var gx = 18, gy = api.safeTop + 128, gw = W - 36, gh = H - api.safeBottom - 80 - gy;
      var hole = 0, player = 1, strokes = [[], []], cur = 0, ball = null, aim = null, phase = 'play', t = 0, over = false, mt = 0, sunk = 0, msg = '';
      var BR = Math.max(7, Math.min(gw, gh) * .022), CR = BR * 1.75;
      function P(u, v) { return { x: gx + u * gw, y: gy + v * gh }; }
      function rects() { var Hh = HS[Math.min(hole, HS.length - 1)], out = Hh.walls.map(function (w) { return [gx + w[0] * gw, gy + w[1] * gh, w[2] * gw, w[3] * gh]; });
        if (Hh.mover) { var m = Hh.mover, off = Math.sin(mt * m[5] + (m[6] || 0)) * m[4] * .5; out.push([gx + (m[0] + off) * gw, gy + m[1] * gh, m[2] * gw, m[3] * gh, 1]); } return out; }
      function setup() { var s = P(HS[hole].ball[0], HS[hole].ball[1]); ball = { x: s.x, y: s.y, vx: 0, vy: 0, r: BR, still: true, sink: 0 }; cur = 0; aim = null; phase = 'play'; msg = ''; }
      function holeDone(n) { strokes[player - 1][hole] = n; phase = 'done'; t = 0; var par = HS[hole].par;
        msg = n === 1 ? 'Hole in one!' : n < par ? 'Under par!' : n === par ? 'Par' : n >= 7 && !sunk ? 'Picked up (7)' : '+' + (n - par) + ' over par'; api.sfx(n <= par ? 'perfect' : 'soft'); }
      function next() {
        if (duo && player === 1) { player = 2; phase = 'pass'; setup(); phase = 'pass'; return; }
        player = 1; hole++; if (hole >= HS.length) return finish(); setup(); if (duo) phase = 'pass';
      }
      function total(p) { return strokes[p - 1].reduce(function (a, b) { return a + (b || 0); }, 0); }
      function finish() { over = true; var a = total(1), b = total(2), par = HS.reduce(function (s, h) { return s + h.par; }, 0);
        if (duo) { var w = a < b ? 1 : b < a ? 2 : 0; api.end({ winner: w, detail: a + ' – ' + b + ' strokes (par ' + par + ')', delay: 700 }); }
        else api.end({ score: a, title: U.pl(a, 'stroke'), detail: 'Par ' + par + (a <= par ? ' · under or on par!' : ''), coins: U.clamp(60 - (a - par) * 4, 8, 45), delay: 700 }); }
      setup(); if (duo) phase = 'pass';
      return {
        tension: function () { return MG_JUICE.tension({ level: hole / HS.length * .7 }); },
        debug: function () { return { hole: hole, player: player, ball: ball, phase: phase, cur: cur, strokes: strokes, cup: P(HS[hole] ? HS[hole].cup[0] : 0, HS[hole] ? HS[hole].cup[1] : 0) }; },
        update: function (dt) {
          mt += dt; t += dt; if (over) return;
          if (phase === 'done' && t > 1.2) next();
          if (phase !== 'play' || ball.still) return;
          var n = 6, h = dt / n, cup = P(HS[hole].cup[0], HS[hole].cup[1]);
          for (var k = 0; k < n; k++) {
            ball.x += ball.vx * h; ball.y += ball.vy * h;
            var hit = false; rects().forEach(function (rc) { if (L.hitRect(ball, rc, rc[4] ? 1.05 : .82)) hit = true; });
            [[gx - 40, gy - 40, gw + 80, 40], [gx - 40, gy + gh, gw + 80, 40], [gx - 40, gy, 40, gh], [gx + gw, gy, 40, gh]].forEach(function (rc) { if (L.hitRect(ball, rc, .82)) hit = true; });
            if (hit) { api.sfx('bounce'); if (Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) > 600) { api.haptic('light'); api.shake(2, .1); } }
            var d = U.dist(ball.x, ball.y, cup.x, cup.y), sp = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
            if (d < CR * .9 && sp < 520) { ball.x = cup.x; ball.y = cup.y; ball.vx = ball.vy = 0; ball.still = true; sunk = 1; api.sfx('score'); api.haptic(cur <= HS[hole].par ? 'success' : 'medium'); api.hitstop(.06); api.shake(4, .2); api.popText(cur === 1 ? 'Ace!' : cur < HS[hole].par ? 'Birdie!' : 'In!', cup.x, cup.y - 30, { color: '#FFE39A', size: 30 }); api.P.burst(cup.x, cup.y, ['#fff', '#FFC94A', player === 1 ? U.P1 : U.P2], 18, 160); holeDone(cur); return; }
            if (d < CR * 1.3 && sp >= 520) { var ax = (cup.x - ball.x) / d, ay = (cup.y - ball.y) / d; ball.vx += ax * 30; ball.vy += ay * 30; }
          }
          var f = Math.pow(.42, dt); ball.vx *= f; ball.vy *= f; var s2 = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy); if (s2 > 0) { var dec = Math.min(s2, 60 * dt); ball.vx -= ball.vx / s2 * dec; ball.vy -= ball.vy / s2 * dec; }
          if (s2 < 8) { ball.vx = ball.vy = 0; ball.still = true; if (cur >= 7) { sunk = 0; holeDone(7); } }
        },
        down: function (id, x, y) {
          if (over) return;
          if (phase === 'pass') { phase = 'play'; api.sfx('tap'); return; }
          if (phase !== 'play' || !ball.still || aim) return; aim = { id: id, x0: x, y0: y, x: x, y: y };
        },
        move: function (id, x, y) { if (aim && aim.id === id) { aim.x = x; aim.y = y; } },
        up: function (id, x, y) {
          if (!aim || aim.id !== id) return; var dx = aim.x0 - aim.x, dy = aim.y0 - aim.y, d = Math.sqrt(dx * dx + dy * dy); aim = null;
          if (d < 12) return; var pw = Math.min(1, d / (Math.min(gw, gh) * .45)), sp = 120 + pw * 1100;
          ball.vx = dx / d * sp; ball.vy = dy / d * sp; ball.still = false; cur++; sunk = 0; api.sfx('hit'); api.haptic(pw > .75 ? 'medium' : 'light');
        },
        draw: function (g) {
          var t2 = api.theme, Hh = HS[Math.min(hole, HS.length - 1)], pc = player === 1 ? U.P1 : U.P2;
          U.text(g, 'Hole ' + (Math.min(hole, 4) + 1) + ' / ' + HS.length + ' · Par ' + Hh.par, W / 2, api.safeTop + 40, 20, t2.ink, 'center', 900);
          if (duo) [1, 2].forEach(function (p) { var x = p === 1 ? W * .3 : W * .7, on = p === player && !over, c = p === 1 ? U.P1 : U.P2; g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - 66, api.safeTop + 60, 132, 40, 16); g.fill(); U.text(g, 'Player ' + p + ' · ' + total(p), x, api.safeTop + 80, 15, on ? '#fff' : t2.soft, 'center', 900); });
          else U.text(g, 'Strokes: this hole ' + cur + ' · total ' + (total(1) + (phase === 'done' ? 0 : cur)), W / 2, api.safeTop + 76, 15, t2.soft, 'center', 800);
          U.text(g, phase === 'done' ? msg : ball.still ? 'Drag back anywhere, let go to putt' : '', W / 2, api.safeTop + 110, 15, phase === 'done' ? t2.gold : t2.soft, 'center', 800);
          // green
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, gx - 8, gy - 4, gw + 16, gh + 14, 18); g.fill();
          g.fillStyle = '#7A5A3A'; U.rr(g, gx - 8, gy - 8, gw + 16, gh + 16, 18); g.fill();
          g.fillStyle = '#5CC46F'; U.rr(g, gx, gy, gw, gh, 12); g.fill();
          g.fillStyle = 'rgba(255,255,255,.05)'; for (var s = 0; s < 8; s++) if (s % 2) g.fillRect(gx, gy + s * gh / 8, gw, gh / 8);
          rects().forEach(function (rc) { g.fillStyle = 'rgba(0,0,0,.2)'; U.rr(g, rc[0] + 2, rc[1] + 4, rc[2], rc[3], 6); g.fill(); g.fillStyle = rc[4] ? '#F2A93B' : '#9C7148'; U.rr(g, rc[0], rc[1], rc[2], rc[3], 6); g.fill();
            if (rc[4]) { g.save(); U.rr(g, rc[0], rc[1], rc[2], rc[3], 6); g.clip(); g.fillStyle = 'rgba(255,255,255,.45)'; for (var k = -2; k < rc[2] / 12 + 2; k++) { g.beginPath(); g.moveTo(rc[0] + k * 12, rc[1] + rc[3]); g.lineTo(rc[0] + k * 12 + 6, rc[1] + rc[3]); g.lineTo(rc[0] + k * 12 + 12 + 6, rc[1]); g.lineTo(rc[0] + k * 12 + 12, rc[1]); g.fill(); } g.restore(); } });
          var cup = P(Hh.cup[0], Hh.cup[1]); g.fillStyle = '#1F3A26'; U.circle(g, cup.x, cup.y, CR); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.stroke();
          g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(cup.x, cup.y); g.lineTo(cup.x, cup.y - 40); g.stroke(); g.fillStyle = pc; g.beginPath(); g.moveTo(cup.x, cup.y - 40); g.lineTo(cup.x + 20, cup.y - 33); g.lineTo(cup.x, cup.y - 26); g.fill();
          if (aim) { var dx = aim.x0 - aim.x, dy = aim.y0 - aim.y, d = Math.sqrt(dx * dx + dy * dy), pw = Math.min(1, d / (Math.min(gw, gh) * .45));
            if (d > 6) { g.setLineDash([6, 8]); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ball.x, ball.y); g.lineTo(ball.x + dx / d * (40 + pw * 160), ball.y + dy / d * (40 + pw * 160)); g.stroke(); g.setLineDash([]);
              g.fillStyle = 'rgba(0,0,0,.3)'; U.rr(g, W / 2 - 80, gy + gh + 22, 160, 14, 7); g.fill(); g.fillStyle = pw > .8 ? '#FF6F61' : '#FFC94A'; U.rr(g, W / 2 - 80, gy + gh + 22, 160 * pw, 14, 7); g.fill(); } }
          if (!(sunk && ball.still)) { g.fillStyle = 'rgba(0,0,0,.25)'; U.circle(g, ball.x + 2, ball.y + 3, BR); g.fill(); g.fillStyle = '#fff'; U.circle(g, ball.x, ball.y, BR); g.fill(); g.fillStyle = pc; U.circle(g, ball.x - BR * .3, ball.y - BR * .3, BR * .3); g.fill(); }
          if (phase === 'pass' && !over) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, W, H); U.text(g, 'Player ' + player + ' – hole ' + (hole + 1), W / 2, H / 2 - 20, 32, pc, 'center', 900); U.text(g, 'Your turn · tap when ready', W / 2, H / 2 + 22, 16, '#fff', 'center', 700); }
        }
      };
    }
  });
})();
