/* Rallyrim (original): keep the bouncing ball in play with your paddle; a miss gives the other side a point.
 * Twist: a star appears during long rallies; pass the ball through it to grow your paddle for a few seconds. First to 5 (3 on Hard). */
(function () {
  'use strict';
  var U = MG_U;
  MG.register({
    id: 'rally', name: 'Rallyrim', color: '#7C5CD6', duo: 'split', solo: 'cpu',
    tagline: 'Bounce it back, rally longer.',
    rules: ['Slide your finger left and right to move your paddle.', 'Hit the ball near the paddle edge to angle it.', 'The ball speeds up with every hit – keep the rally going!', 'Hit the star to grow your paddle.', 'First to 5 points (first to 3 against a Hard computer).'],
    icon: function (g, s) { g.fillStyle = U.P2; U.rr(g, s * .3, s * .16, s * .4, s * .08, s * .04); g.fill(); g.fillStyle = U.P1; U.rr(g, s * .3, s * .76, s * .4, s * .08, s * .04); g.fill(); g.fillStyle = '#fff'; U.circle(g, s * .58, s * .45, s * .065); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; U.circle(g, s * .5, s * .55, s * .05); g.fill(); U.circle(g, s * .44, s * .64, s * .035); g.fill(); g.fillStyle = '#FFC94A'; U.path(g, 'star', s * .3, s * .45, s * .07); g.fill(); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, R = api.rng;
      var top = api.safeTop + 16, bot = H - api.safeBottom - 16, mid = (top + bot) / 2, BR = 10, PH = 16, base = Math.max(70, W * .26);
      var pads = [{ x: W / 2, y: bot - 36, w: base, grow: 0, tx: W / 2 }, { x: W / 2, y: top + 36, w: base, grow: 0, tx: W / 2 }];
      var ball = { x: W / 2, y: mid, vx: 0, vy: 0 }, speed0 = H * .55, score = [0, 0], wait = 1, owner = {}, active = [null, null], last = 0, hits = 0, star = null, over = false, trail = [], flash = 0, flashP = 0, cpuErr = 0, shake = 0, best = 0, rallyPop = 0;
      var D = api.diff || 'medium', GOAL = D === 'hard' ? 3 : 5, cpuMx = D === 'easy' ? 180 : D === 'hard' ? 580 : 340, cpuErrN = D === 'easy' ? 1.15 : D === 'hard' ? .12 : .5, cpuHome = D === 'easy' ? .7 : D === 'hard' ? 2.4 : 1.5;
      function serve(toward) { ball.x = W / 2; ball.y = mid; var a = (R() - .5) * .8; ball.vx = Math.sin(a) * speed0; ball.vy = Math.cos(a) * speed0 * (toward === 1 ? 1 : -1); wait = .9; hits = 0; star = null; last = 0; }
      function point(p) {
        score[p - 1]++; flash = 1.1; flashP = p; shake = .35; best = Math.max(best, hits); api.sfx('score'); api.impact('heavy'); api.popText('Point!', W / 2, p === 1 ? mid + 60 : mid - 60, { color: p === 1 ? U.P1 : U.P2, size: 38, flip: duo && p === 2 }); api.P.burst(ball.x, ball.y, p === 1 ? U.P1 : U.P2, 24, 220);
        if (score[p - 1] >= GOAL) { over = true; api.celebrate(W / 2, mid, p === 1 ? U.P1 : U.P2); api.end({ winner: p, detail: duo ? score[0] + ' – ' + score[1] : 'You ' + score[0] + ' – ' + score[1] + ' Computer', delay: 700 }); }
        else serve(p === 1 ? 2 : 1);
      }
      return {
        tension: function () { return MG_JUICE.tension({ scores: score, goal: GOAL, level: Math.min(.6, hits / 20) }); },
        start: function () { serve(R() < .5 ? 1 : 2); },
        update: function (dt) {
          if (over) return; flash = Math.max(0, flash - dt);
          if (!duo) { var p2 = pads[1]; if (ball.vy < 0) { var eta = D === 'hard' && ball.vy ? (p2.y - ball.y) / ball.vy : 0; p2.tx = ball.x + ball.vx * Math.max(0, eta) + cpuErr; } else p2.tx = U.lerp(p2.tx, W / 2, dt * cpuHome); var mx = (cpuMx + score[0] * (D === 'easy' ? 10 : 30)) * dt; p2.x += U.clamp(p2.tx - p2.x, -mx, mx); }
          shake = Math.max(0, shake - dt); rallyPop = Math.max(0, rallyPop - dt * 3);
          pads.forEach(function (p, i) { var ox = p.x; if (duo || i === 0) p.x = U.lerp(p.x, p.tx, Math.min(1, dt * 22)); p.vx = dt ? (p.x - ox) / dt : 0; p.hit = Math.max(0, (p.hit || 0) - dt * 5); p.grow = Math.max(0, p.grow - dt); var tw = p.grow > 0 ? base * 1.5 : base; p.w = U.lerp(p.w, tw, dt * 8); p.x = U.clamp(p.x, p.w / 2 + 6, W - p.w / 2 - 6); });
          if (wait > 0) { wait -= dt; return; }
          var n = 3, h = dt / n;
          for (var s = 0; s < n; s++) {
            ball.x += ball.vx * h; ball.y += ball.vy * h;
            if (ball.x < BR + 4) { ball.x = BR + 4; ball.vx = Math.abs(ball.vx); api.sfx('bounce'); }
            if (ball.x > W - BR - 4) { ball.x = W - BR - 4; ball.vx = -Math.abs(ball.vx); api.sfx('bounce'); }
            for (var i = 0; i < 2; i++) {
              var p = pads[i], dir = i === 0 ? 1 : -1, face = p.y - dir * PH / 2;
              var approaching = dir === 1 ? ball.vy > 0 : ball.vy < 0;
              if (approaching && Math.abs(ball.y - face) < BR + 2 + Math.abs(ball.vy) * h && Math.abs(ball.x - p.x) < p.w / 2 + BR) {
                var off = U.clamp((ball.x - p.x) / (p.w / 2), -1, 1), sp = Math.min(Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) * 1.07, H * 1.8), ang = U.clamp(off * 1.05 + U.clamp((p.vx || 0) / 2500, -.25, .25), -1.15, 1.15);
                p.hit = 1; rallyPop = 1; ball.vx = Math.sin(ang) * sp; ball.vy = -dir * Math.cos(ang) * sp; ball.y = face - dir * (BR + 1);
                last = i + 1; hits++; api.sfx('hit'); api.haptic(hits >= 8 ? 'medium' : 'light'); api.shake(1.5 + Math.min(5, hits * .4), .12); if (hits >= 5 && hits % 5 === 0) api.popText(hits + ' rally!', W / 2, mid, { color: '#FFE39A', size: 28 }); api.P.burst(ball.x, ball.y, i === 0 ? U.P1 : U.P2, 10 + Math.min(16, hits), 120 + Math.min(160, hits * 12));
                cpuErr = (R() - .5) * base * (cpuErrN + Math.min(.9, hits * (D === 'hard' ? .02 : .05)));
                if (hits % 4 === 0 && !star) star = { x: 50 + R() * (W - 100), y: mid + (R() - .5) * (bot - top) * .3, t: 0 };
              }
            }
            if (star && last && U.dist(ball.x, ball.y, star.x, star.y) < BR + 18) { pads[last - 1].grow = 6; api.sfx('perfect'); api.haptic('success'); api.popText('Wide!', star.x, star.y, { color: '#FFC94A', flip: duo && last === 2 }); api.P.burst(star.x, star.y, '#FFC94A', 20, 200, 'star'); star = null; }
            if (ball.y > bot + 30) { point(2); return; }
            if (ball.y < top - 30) { point(1); return; }
          }
          if (star) star.t += dt;
          trail.push({ x: ball.x, y: ball.y }); if (trail.length > 12) trail.shift();
        },
        // pointers bound to the half where they started; only the newest pointer in a half steers that paddle
        down: function (id, x, y) { var i = y > mid ? 0 : 1; if (!duo && i === 1) i = 0; owner[id] = i; active[i] = id; pads[i].tx = x; },
        move: function (id, x) { var i = owner[id]; if (i != null && active[i] === id) pads[i].tx = x; },
        hover: function (x, y) { if (!duo || y > mid) pads[0].tx = x; },
        debug: function () { return { pads: pads.map(function (p) { return { x: p.x, tx: p.tx }; }), ball: ball, hits: hits, score: score, goal: GOAL }; },
        up: function (id) { var i = owner[id]; delete owner[id]; if (i != null && active[i] === id) { active[i] = null; for (var k in owner) if (owner[k] === i) active[i] = +k; } },
        draw: function (g) {
          var t = api.theme;
          if (shake > 0 && !api.reduced) g.translate((Math.random() - .5) * shake * 18, (Math.random() - .5) * shake * 18);   // GT polish 9: respects reduced motion
          var spd = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) / speed0;
          g.strokeStyle = t.line; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(0, mid); g.lineTo(W, mid); g.stroke(); g.setLineDash([]);
          g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, top, 4, bot - top); g.fillRect(W - 4, top, 4, bot - top);
          // GT polish 7: the score boxes sit at the right edge and fade out while the ball is near them, so they never hide it
          var tagA = function (yy) { var d = Math.max(Math.abs(ball.x - (W - U.SCORE_INSET)) - 30, Math.abs(ball.y - yy) - 26, 0); return U.clamp(d / 90, .12, 1); };
          var ya = mid + 48, yb = mid - 48;
          if (duo) { g.globalAlpha = tagA(ya); U.scoreTag(g, W - U.SCORE_INSET, ya, score[0], 'P1', U.P1, false, t.soft); g.globalAlpha = tagA(yb); U.scoreTag(g, W - U.SCORE_INSET, yb, score[1], 'P2', U.P2, true, t.soft); g.globalAlpha = 1; }
          else { g.globalAlpha = tagA(yb); U.scoreTag(g, W - U.SCORE_INSET, yb, score[1], 'Computer', U.P2, false, t.soft); g.globalAlpha = tagA(ya); U.scoreTag(g, W - U.SCORE_INSET, ya, score[0], 'You', U.P1, false, t.soft); g.globalAlpha = 1; U.text(g, 'Computer', W / 2, top + 12, 12, t.soft, 'center', 800); }
          if (hits >= 3 && !over) { var rs = 1 + rallyPop * .35; g.save(); g.translate(W * .2, mid); g.scale(rs, rs); g.globalAlpha = .85; U.text(g, 'Rally ' + hits, 0, 0, 20, hits >= 10 ? t.gold : t.soft, 'center', 900); g.restore(); g.globalAlpha = 1; }
          if (flash > 0) { var ptxt = duo ? 'Point!' : flashP === 1 ? 'Your point!' : 'Computer point'; g.globalAlpha = Math.min(1, flash); U.text(g, ptxt, W / 2, mid + 80, 36, flashP === 1 ? U.P1 : U.P2, 'center', 900); if (duo) U.textFlip(g, 'Point!', W / 2, mid - 80, 38, flashP === 1 ? U.P1 : U.P2, true, 900); g.globalAlpha = 1; }
          if (star) { var pulse = 1 + Math.sin(star.t * 6) * .12; g.fillStyle = 'rgba(255,201,74,.25)'; U.circle(g, star.x, star.y, 26 * pulse); g.fill(); g.fillStyle = '#FFC94A'; U.path(g, 'star', star.x, star.y, 15 * pulse); g.fill(); }
          trail.forEach(function (p, i) { g.globalAlpha = i / trail.length * .3; g.fillStyle = last === 2 ? U.P2 : last === 1 ? U.P1 : '#fff'; U.circle(g, p.x, p.y, BR * i / trail.length); g.fill(); }); g.globalAlpha = 1;
          if (spd > 1.2) { g.globalAlpha = Math.min(.5, (spd - 1.2) * .5); g.fillStyle = spd > 2 ? '#FFC94A' : '#fff'; U.circle(g, ball.x, ball.y, BR * 2.2); g.fill(); g.globalAlpha = 1; }
          g.fillStyle = spd > 2 ? '#FFF1C2' : '#fff'; U.circle(g, ball.x, ball.y, BR); g.fill();
          pads.forEach(function (p, i) { var c = i === 0 ? U.P1 : U.P2, hk = p.hit || 0; g.save(); g.translate(p.x, p.y); g.scale(1 + hk * .12, 1 - hk * .3); g.translate(-p.x, -p.y); g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, p.x - p.w / 2 + 2, p.y - PH / 2 + 4, p.w, PH, PH / 2); g.fill(); g.fillStyle = c; U.rr(g, p.x - p.w / 2, p.y - PH / 2, p.w, PH, PH / 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; U.rr(g, p.x - p.w / 2 + 6, p.y - PH / 2 + 3, p.w - 12, 4, 2); g.fill(); if (p.grow > 0) { g.strokeStyle = '#FFC94A'; g.lineWidth = 2; U.rr(g, p.x - p.w / 2 - 3, p.y - PH / 2 - 3, p.w + 6, PH + 6, PH); g.stroke(); } g.restore(); });
        }
      };
    }
  });
})();
