/* Puckpond (original): slide your paddle on a frozen pond and knock the puck into the other goal. First to 5. */
(function () {
  'use strict';
  var U = MG_U;
  var L = MG.logic.puck = {
    /** paddle (infinite mass) vs puck collision; returns true on hit. Mutates puck. */
    collide: function (pk, pd, rk, rd, e) {
      var dx = pk.x - pd.x, dy = pk.y - pd.y, d = Math.sqrt(dx * dx + dy * dy), m = rk + rd;
      if (d >= m || d === 0) return false;
      var nx = dx / d, ny = dy / d; pk.x = pd.x + nx * m; pk.y = pd.y + ny * m;
      var rvx = pk.vx - pd.vx, rvy = pk.vy - pd.vy, vn = rvx * nx + rvy * ny;
      if (vn < 0) { pk.vx -= (1 + e) * vn * nx; pk.vy -= (1 + e) * vn * ny; }
      return true;
    }
  };
  MG.register({
    id: 'puck', pillInset: 30, name: 'Puckpond', color: '#3164CB', duo: 'split', solo: 'cpu',
    tagline: 'Pond hockey for two thumbs.',
    rules: ['Drag your paddle around your half of the pond.', 'Knock the puck into the goal on the far side.', 'Defend your own goal.', 'First to 5 goals wins.'],
    icon: function (g, s) { g.fillStyle = 'rgba(255,255,255,.25)'; U.rr(g, s * .15, s * .1, s * .7, s * .8, s * .12); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(s * .15, s * .5); g.lineTo(s * .85, s * .5); g.stroke(); paddle(g, s * .5, s * .74, s * .11, U.P1); paddle(g, s * .5, s * .26, s * .11, U.P2); g.fillStyle = '#1F2440'; U.circle(g, s * .6, s * .5, s * .06); g.fill(); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo;
      var top = api.safeTop + 14, bot = H - api.safeBottom - 14, left = 12, right = W - 12, mid = (top + bot) / 2;
      var RK = Math.min(W * .05, 20), RD = Math.min(W * .095, 38), GW = (right - left) * .4, GOAL = 5;
      var pk = { x: W / 2, y: mid, vx: 0, vy: 0 }, pad = [{ x: W / 2, y: bot - 80, vx: 0, vy: 0, tx: W / 2, ty: bot - 80 }, { x: W / 2, y: top + 80, vx: 0, vy: 0, tx: W / 2, ty: top + 80 }];
      var still = 0, nudge = 0, cpuBack = 0, anc = { x: 0, y: 0 }, owner = {}, active = [null, null], score = [0, 0], wait = 0.6, flash = 0, flashP = 0, over = false, trail = [];
      var D = api.diff || 'medium', cpuSp = D === 'easy' ? 300 : D === 'hard' ? 1150 : 620, cpuRamp = D === 'easy' ? 12 : D === 'hard' ? 0 : 40, cpuReach = D === 'easy' || D === 'hard' ? -30 : 20, cpuErr = D === 'easy' ? 70 : D === 'hard' ? 10 : 28, R = api.rng;
      var cpuLag = D === 'hard' ? 0.08 : D === 'medium' ? 0.05 : 0, cpuFollow = .5, cpuRead = .7, cpuHold = 1350, cpuBlockV = 220, cpuBlockP = .3, cpuBlockPB = .7, cpuBlockErr = 28, cpuBlockErrS = 70, cpuReads = -1, cpuSlipX = 0, cpuHist = [], cpuT = 0, cpuLead = D === 'hard' ? 0.17 : 0;   // GT M2.1: start from their numbers, then reach 20, 0.08 s lag, follow 0.5, no goal widening, 1100 px/s, lead 0.17 so Hard is actually harder than Medium
      function reset(toward) { pk.x = W / 2; pk.y = mid + (toward === 1 ? 50 : toward === 2 ? -50 : 0); pk.vx = pk.vy = 0; wait = 0.8; }
      function clampPad(p, i) {
        p.tx = U.clamp(p.tx, left + RD, right - RD);
        p.ty = i === 0 ? U.clamp(p.ty, mid + RD * .4, bot - RD) : U.clamp(p.ty, top + RD, mid - RD * .4);
      }
      function goal(p) {
        score[p - 1]++; flash = 1.2; flashP = p; api.sfx('score'); api.impact('heavy'); api.P.burst(pk.x, p === 1 ? top : bot, p === 1 ? U.P1 : U.P2, 30, 260);
        if (score[p - 1] >= GOAL) { over = true; api.celebrate(W / 2, mid, p === 1 ? U.P1 : U.P2); api.end({ winner: p, detail: duo ? score[0] + ' – ' + score[1] : 'You ' + score[0] + ' – ' + score[1] + ' Computer', delay: 700 }); }
        else reset(p === 1 ? 2 : 1);
      }
      function cpu(dt) {
        cpuT += dt; cpuHist.push({ t: cpuT, x: pk.x, y: pk.y, vx: pk.vx, vy: pk.vy });
        while (cpuHist.length > 2 && cpuHist[1].t <= cpuT - cpuLag) cpuHist.shift();
        var seen0 = cpuHist[0], lead = cpuLead * cpuLag;   // the CPU sees the puck cpuLag late but, like a player, extrapolates its last known velocity (cpuLead = how much of the delay it makes up)
        var seen = { x: U.clamp(seen0.x + seen0.vx * lead, left + RK, right - RK), y: seen0.y + seen0.vy * lead, vx: seen0.vx, vy: seen0.vy }, p = pad[1], home = { x: W / 2 + (seen.x - W / 2) * cpuFollow, y: top + RD * 2.2 };
        cpuBack = Math.max(0, cpuBack - dt);
        // GT M4: on Hard a shot heading for the goal (straight, or a bank off a side wall) is read first: the rebounds are unfolded to find where it crosses the
        // goal line, and the paddle blocks there instead of chasing the puck from behind
        var block = false;
        if (seen.vy >= -cpuBlockV) { cpuReads = -1; cpuSlipX = 0; }
        if (D === 'hard' && cpuBack <= 0 && seen.vy < -cpuBlockV && seen.y > home.y + RD * 2.2) {
          var tb = (seen.y - home.y) / -seen.vy, bx0 = seen.x + seen.vx * tb, blo = left + RK, bhi = right - RK, bsp = bhi - blo, bq = (bx0 - blo) % (2 * bsp); if (bq < 0) bq += 2 * bsp; var bx = blo + (bq > bsp ? 2 * bsp - bq : bq), banked = bx0 < blo || bx0 > bhi;
          // each new shot is read (or missed) once; a shot that bounces off a side wall is read far more often (cpuBlockPB) than a straight one (cpuBlockP): banks used to be the easy way past Hard
          if (cpuReads < 0) {
            cpuReads = R() < (banked ? cpuBlockPB : cpuBlockP) ? 1 : 0;
            // missed straight-shot reads sometimes hold a little off the post, so a 0.25 s player who does not bank still has a modest chance
            cpuSlipX = (!banked && cpuReads === 0 && R() < .32) ? ((R() < .5 ? -1 : 1) * (44 + R() * 24)) : 0;
          }
          if (cpuReads === 1 && Math.abs(bx - W / 2) < GW / 2 + RD * .9) { block = true; p.tx = bx + (R() - .5) * (banked ? cpuBlockErr : cpuBlockErrS); p.ty = home.y + RD * .4; }
        }
        if (block) { /* blocking */ }
        else if (cpuBack <= 0 && seen.y < mid + cpuReach && (seen.vy < 120 || seen.y < p.y + 30) && !(D === 'hard' && seen.vy < -cpuHold && seen.y > p.y + 60)) {
          if (seen.y < p.y) { p.tx = seen.x + (seen.x < W / 2 ? RD : -RD); p.ty = seen.y - RD * 2; }
          else { p.tx = seen.x + (seen.x - W / 2) * -.08; p.ty = seen.y - RD * .6; }
          p.tx += (R() - .5) * cpuErr;
        } else {
          if (D === 'hard' && seen.vy < -60) {   // Hard defends: it reads where the puck (and a bank off the side walls) will cross its line and covers that, instead of only shadowing it
            var tt = (seen.y - home.y) / -seen.vy, px0 = seen.x + seen.vx * tt, lo = left + RK, hi = right - RK, span = hi - lo, q = (px0 - lo) % (2 * span); if (q < 0) q += 2 * span; var px = lo + (q > span ? 2 * span - q : q), banked2 = px0 < lo || px0 > hi;
            if (cpuSlipX && !banked2) home.x = W / 2 + cpuSlipX;
            else home.x = U.lerp(home.x, px, cpuRead);
          }
          p.tx = home.x; p.ty = home.y; }
        var sp = cpuSp + score[0] * cpuRamp, dx = p.tx - p.x, dy = p.ty - p.y, d = Math.sqrt(dx * dx + dy * dy), m = Math.min(d, sp * dt);
        if (d > 0) { p.tx = p.x + dx / d * m; p.ty = p.y + dy / d * m; }
      }
      return {
        tension: function () { return MG_JUICE.tension({ scores: score, goal: GOAL }); },
        update: function (dt) {
          if (over) return; flash = Math.max(0, flash - dt);
          if (!duo) cpu(dt);
          var n = 4, h = dt / n;
          for (var s = 0; s < n; s++) {
            for (var i = 0; i < 2; i++) { var p = pad[i]; clampPad(p, i); var nx = U.lerp(p.x, p.tx, .6), ny = U.lerp(p.y, p.ty, .6); p.vx = (nx - p.x) / h; p.vy = (ny - p.y) / h; p.x = nx; p.y = ny; }
            if (wait > 0) { wait -= h; continue; }
            pk.x += pk.vx * h; pk.y += pk.vy * h;
            for (var j = 0; j < 2; j++) if (L.collide(pk, pad[j], RK, RD, .85)) { if (s === 0) { api.sfx('hit'); var hs = Math.sqrt(pk.vx * pk.vx + pk.vy * pk.vy); if (hs > H * 1.2) api.impact('medium'); else { api.haptic('light'); api.shake(2, .1); } } }
            var sp = Math.sqrt(pk.vx * pk.vx + pk.vy * pk.vy), MAX = H * 1.9; if (sp > MAX) { pk.vx *= MAX / sp; pk.vy *= MAX / sp; }
            if (pk.x < left + RK) { pk.x = left + RK; pk.vx = Math.abs(pk.vx) * .92; api.sfx('bounce'); }
            if (pk.x > right - RK) { pk.x = right - RK; pk.vx = -Math.abs(pk.vx) * .92; api.sfx('bounce'); }
            var inGoal = Math.abs(pk.x - W / 2) < GW / 2 - RK * .3;
            if (pk.y < top + RK) { if (inGoal) { if (pk.y < top - RK) { goal(1); return; } } else { pk.y = top + RK; pk.vy = Math.abs(pk.vy) * .92; api.sfx('bounce'); } }
            if (pk.y > bot - RK) { if (inGoal) { if (pk.y > bot + RK) { goal(2); return; } } else { pk.y = bot - RK; pk.vy = -Math.abs(pk.vy) * .92; api.sfx('bounce'); } }
          }
          pk.vx *= Math.pow(.72, dt); pk.vy *= Math.pow(.72, dt);
          // a puck that stays within 30 px for 2.5 s (e.g. pinned in a corner by a paddle) is freed: the computer backs off and the puck slides out
          if (wait <= 0 && Math.abs(pk.x - anc.x) + Math.abs(pk.y - anc.y) < 30) { still += dt; if (still > 2.5) { still = 0; cpuBack = .9; var nx0 = W / 2 - pk.x, ny0 = mid - pk.y, nl = Math.sqrt(nx0 * nx0 + ny0 * ny0); if (nl < 60) { nudge = -nudge || 1; nx0 = 0; ny0 = nudge; nl = 1; } pk.x += nx0 / nl * 24; pk.y += ny0 / nl * 24; pk.vx = nx0 / nl * 300; pk.vy = ny0 / nl * 300; api.sfx('bounce'); anc.x = pk.x; anc.y = pk.y; } } else { still = 0; anc.x = pk.x; anc.y = pk.y; }
          trail.push({ x: pk.x, y: pk.y }); if (trail.length > 10) trail.shift();
        },
        // each pointer is bound to the half where it STARTED; only the newest pointer in a half steers that paddle, and a
        // pointer that starts in the other player's half can never move your paddle (no stealing across the line)
        down: function (id, x, y) { var i = y > mid ? 0 : 1; if (!duo && i === 1) return; owner[id] = i; active[i] = id; pad[i].tx = x; pad[i].ty = y; },
        move: function (id, x, y) { var i = owner[id]; if (i == null || active[i] !== id) return; pad[i].tx = x; pad[i].ty = y; },
        hover: function (x, y) { if (y > mid - RD || !duo) { pad[0].tx = x; pad[0].ty = y; } },
        debug: function () { return { pad: pad.map(function (p) { return { x: p.x, y: p.y, tx: p.tx, ty: p.ty }; }), mid: mid, RD: RD, RK: RK, GW: GW, pk: { x: pk.x, y: pk.y, vx: pk.vx, vy: pk.vy }, bot: bot, top: top, wait: wait, score: score.slice(), cpuLag: cpuLag, cpuRamp: cpuRamp, cpuFollow: cpuFollow }; },
        up: function (id) { var i = owner[id]; delete owner[id]; if (i != null && active[i] === id) { active[i] = null; for (var k in owner) if (owner[k] === i) active[i] = +k; } },
        draw: function (g) {
          var t = api.theme;
          // ice
          var ice = g.createLinearGradient(0, top, 0, bot); ice.addColorStop(0, 'rgba(210,238,255,.20)'); ice.addColorStop(.5, 'rgba(240,250,255,.30)'); ice.addColorStop(1, 'rgba(210,238,255,.20)');
          g.fillStyle = ice; U.rr(g, left, top, right - left, bot - top, 26); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; U.rr(g, left, top, right - left, bot - top, 26); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(left, mid); g.lineTo(right, mid); g.stroke(); U.circle(g, W / 2, mid, 56); g.stroke();
          g.fillStyle = 'rgba(255,255,255,.08)'; for (var i = 0; i < 9; i++) { U.circle(g, left + ((i * 97) % (right - left)), top + ((i * 173) % (bot - top)), 2 + (i % 3)); g.fill(); }
          // goals
          g.fillStyle = U.P2; U.rr(g, W / 2 - GW / 2, top - 8, GW, 14, 7); g.fill(); g.fillStyle = U.P1; U.rr(g, W / 2 - GW / 2, bot - 6, GW, 14, 7); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, top, GW / 2, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(W / 2, bot, GW / 2, Math.PI, 0); g.stroke();
          // scores (each upright for its owner)
          // GT P2: the pills sit 16 px further in than Rallyrim's, fully inside the rink border (left/right = 12)
          if (duo) { U.scoreTag(g, U.SCORE_INSET + 16, mid + 48, score[0], 'P1', U.P1, false, t.soft); U.scoreTag(g, W - U.SCORE_INSET - 16, mid - 48, score[1], 'P2', U.P2, true, t.soft); }
          else { U.scoreTag(g, U.SCORE_INSET + 16, mid - 48, score[1], 'Computer', U.P2, false, t.soft); U.scoreTag(g, U.SCORE_INSET + 16, mid + 48, score[0], 'You', U.P1, false, t.soft); }
          if (flash > 0) { var txt = duo ? 'GOAL!' : flashP === 1 ? 'GOAL!' : 'Computer scores'; g.globalAlpha = Math.min(1, flash); U.text(g, txt, W / 2, mid + 90, duo || flashP === 1 ? 44 : 30, flashP === 1 ? U.P1 : U.P2, 'center', 900); if (duo) U.textFlip(g, txt, W / 2, mid - 90, 44, flashP === 1 ? U.P1 : U.P2, true, 900); g.globalAlpha = 1; }
          trail.forEach(function (p, i) { g.globalAlpha = i / trail.length * .25; g.fillStyle = '#fff'; U.circle(g, p.x, p.y, RK * (i / trail.length)); g.fill(); }); g.globalAlpha = 1;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.circle(g, pk.x + 3, pk.y + 4, RK); g.fill();
          g.fillStyle = '#2B3566'; U.circle(g, pk.x, pk.y, RK); g.fill(); g.strokeStyle = 'rgba(255,246,233,.9)'; g.lineWidth = 2.5; U.circle(g, pk.x, pk.y, RK - 1.2); g.stroke(); g.strokeStyle = t.gold; g.lineWidth = 3; U.circle(g, pk.x, pk.y, RK * .62); g.stroke();
          paddle(g, pad[0].x, pad[0].y, RD, U.P1); paddle(g, pad[1].x, pad[1].y, RD, U.P2);
          if (!duo) U.text(g, 'Computer', W / 2, top + 22, 13, t.soft, 'center', 800);
        }
      };
    }
  });
  function paddle(g, x, y, r, c) {
    g.fillStyle = 'rgba(0,0,0,.25)'; U.circle(g, x + 3, y + 5, r); g.fill();
    g.fillStyle = U.shade(c, -40); U.circle(g, x, y, r); g.fill(); g.fillStyle = c; U.circle(g, x, y, r * .86); g.fill();
    g.fillStyle = U.shade(c, -25); U.circle(g, x, y, r * .45); g.fill(); g.fillStyle = U.shade(c, 35); U.circle(g, x - r * .1, y - r * .12, r * .32); g.fill();
  }
})();
