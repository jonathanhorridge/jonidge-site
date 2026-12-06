/* Burrow Bop (original): critters peek out of burrows; bop them before they duck. Golden ones are worth 3,
 * never bop the sleepy hedgehog (−2). 40 s. Duo: each player gets their own burrows with the same pop-up sequence. */
(function () {
  'use strict';
  var U = MG_U, CRIT = ['#F7A541', '#C98BFF', '#7FD1AE', '#FF8FA3'];
  MG.register({
    id: 'bop', name: 'Burrow Bop', color: '#8EA93E', duo: 'split', solo: 'score', soloNote: 'beat your best',
    tagline: 'Bop the critters, spare the hedgehog.',
    modes: [{ id: 'classic', name: 'Classic', note: 'Bop critters, golden ones are worth 3, never the sleepy hedgehog.' },
      { id: 'twins', name: 'Twin critters', note: 'Pink twins pop up in pairs: bop both within half a second for +5 (two fingers help!).' ,
        rules: ['Critters pop out of their burrows. Tap them before they hide.', 'Pink twins pop up in pairs: bop both within half a second for +5.', 'Golden critters are still worth 3. Do not bop the sleepy hedgehog: −2.', '40 seconds. Highest score wins.'] }],
    rules: ['Critters pop out of their burrows. Tap them before they hide.', 'Golden critters are worth 3 points.', 'Do not bop the sleepy hedgehog: −2.', '40 seconds. Highest score wins.'],
    icon: function (g, s, o) { g.fillStyle = '#3B2A1E'; g.beginPath(); g.ellipse(s * .5, s * .72, s * .3, s * .09, 0, 0, Math.PI * 2); g.fill(); U.blob(g, s * .5, s * .56, s * .2, '#F7A541', 'wow', { hat: o.hat === 'none' ? null : o.hat }); g.fillStyle = '#6E4B32'; g.beginPath(); g.ellipse(s * .5, s * .76, s * .34, s * .07, 0, 0, Math.PI); g.fill(); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, R = api.rng, TIME = 40;
      var time = TIME, spawnT = .6, over = false, hh = H / 2;
      var layout = [];
      if (duo) { for (var r = 0; r < 2; r++) for (var c = 0; c < 3; c++) layout.push({ x: W * (.2 + c * .3), y: hh * (.42 + r * .36), r: Math.min(W * .105, hh * .14) }); }
      else { var top = api.safeTop + 150, bot = H - api.safeBottom - 60, rh = (bot - top) / 3; for (var r2 = 0; r2 < 3; r2++) for (var c2 = 0; c2 < 3; c2++) layout.push({ x: W * (.2 + c2 * .3), y: top + rh * (r2 + .62), r: Math.min(W * .105, rh * .3) }); }
      var players = duo ? [1, 2] : [1], holes = {}, score = { 1: 0, 2: 0 }, pops = [];
      players.forEach(function (p) { holes[p] = layout.map(function () { return null; }); });
      var twins = api.gmode === 'twins', pairN = 0, TWIN = .5, TWINC = '#FF8AD8';
      function spawn() {
        var free = layout.map(function (_, i) { return i; }).filter(function (i) { return players.every(function (p) { return !holes[p][i]; }); }); if (!free.length) return;
        var i = free[Math.floor(R() * free.length)], roll = R(), kind = roll < .14 ? 'gold' : roll < .32 ? 'hog' : 'crit', prog = 1 - time / TIME;
        var life = (kind === 'gold' ? .62 : kind === 'hog' ? 1.3 : 1.0) * (1 - prog * .35), col = CRIT[Math.floor(R() * CRIT.length)];
        if (twins && free.length >= 2 && R() < .4) {   // Twin critters: a linked pair that pays off only when both are bopped quickly
          var j; do { j = free[Math.floor(R() * free.length)]; } while (j === i); pairN++; var tl = 1.15 * (1 - prog * .3);
          players.forEach(function (p) { holes[p][i] = { kind: 'twin', t: 0, life: tl, hit: 0, col: TWINC, pair: j }; holes[p][j] = { kind: 'twin', t: 0, life: tl, hit: 0, col: TWINC, pair: i }; }); return; }
        players.forEach(function (p) { holes[p][i] = { kind: kind, t: 0, life: life, hit: 0, col: col }; });
      }
      function rise(h) { if (!h) return 0; if (h.hit) return Math.max(0, 1 - h.hit * 4); var a = Math.min(1, h.t / .12), b = Math.min(1, (h.life - h.t) / .12); return U.clamp(Math.min(a, b), 0, 1); }
      function bop(p, i, sx, sy) {
        var h = holes[p][i]; if (!h || h.hit || h.t > h.life - .05) return false;
        h.hit = .001; h.at = TIME - time; var mate = h.kind === 'twin' ? holes[p][h.pair] : null, pair = mate && mate.kind === 'twin' && mate.pair === i && mate.hit && h.at - mate.at <= TWIN;
        var pts = h.kind === 'gold' ? 3 : h.kind === 'hog' ? -2 : pair ? 4 : 1;
        if (pair) { api.popText('Twins! +5', layout[i].x, layout[i].y - layout[i].r * 2.2, { color: TWINC, size: 30, flip: duo && p === 2 }); api.hitstop(.05); api.haptic('success'); } score[p] = Math.max(0, score[p] + pts);
        api.sfx(h.kind === 'hog' ? 'bad' : h.kind === 'gold' ? 'perfect' : 'bop'); if (h.kind === 'hog') { api.haptic('heavy'); api.shake(8, .25); } else { api.haptic(h.kind === 'gold' ? 'medium' : 'light'); api.shake(h.kind === 'gold' ? 5 : 2.5, .12); if (h.kind === 'gold') api.hitstop(.04); }
        pops.push({ p: p, x: layout[i].x, y: layout[i].y - layout[i].r, txt: (pts > 0 ? '+' : '') + pts, t: 0, c: pts > 0 ? '#FFC94A' : '#FF6F61' });
        api.P.burst(sx, sy, h.kind === 'gold' ? '#FFC94A' : h.kind === 'hog' ? '#8A6A4A' : h.col, 12, 160, h.kind === 'gold' ? 'star' : 'dot');
        return true;
      }
      return {
        tension: function () { return MG_JUICE.tension({ left: time, total: TIME }); },
        debug: function () { return { holes: holes, score: score, time: time, layout: layout, twins: twins, pairs: pairN }; },
        update: function (dt) {
          if (over) { pops.forEach(function (q) { q.t += dt; }); return; }
          time -= dt; spawnT -= dt;
          if (spawnT <= 0) { spawn(); if (R() < .25) spawn(); spawnT = U.lerp(.62, .38, 1 - time / TIME) * (.8 + R() * .4); }
          players.forEach(function (p) { holes[p].forEach(function (h, i) { if (!h) return; h.t += dt; if (h.hit) h.hit += dt; if ((h.t > h.life && !h.hit) || h.hit > (h.kind === 'twin' ? TWIN + .05 : .3)) holes[p][i] = null; }); });
          pops.forEach(function (q) { q.t += dt; }); pops = pops.filter(function (q) { return q.t < .8; });
          if (time <= 0) { time = 0; over = true;
            if (duo) { var w = score[1] > score[2] ? 1 : score[2] > score[1] ? 2 : 0; api.end({ winner: w, detail: score[1] + ' – ' + score[2] + ' points' }); }
            else api.end({ score: score[1], title: U.pl(score[1], 'point'), detail: score[1] >= 40 ? 'Bop master!' : 'Golden critters are worth 3.', coins: U.clamp(score[1], 5, 45) }); }
        },
        down: function (id, x, y) {
          if (duo) { var loc = U.half.local(x, y, W, H); for (var i = 0; i < layout.length; i++) { var L = layout[i]; if (U.dist(loc.x, loc.y, L.x, L.y - L.r * .5) < L.r * 1.25) { bop(loc.p, i, x, y); return; } } }
          else for (var j = 0; j < layout.length; j++) { var M = layout[j]; if (U.dist(x, y, M.x, M.y - M.r * .5) < M.r * 1.25) { bop(1, j, x, y); return; } }
        },
        draw: function (g) {
          var t = api.theme;
          function field(p) {
            layout.forEach(function (L, i) {
              var h = holes[p][i], k = rise(h);
              g.fillStyle = '#5B3E2A'; g.beginPath(); g.ellipse(L.x, L.y, L.r * 1.15, L.r * .42, 0, 0, Math.PI * 2); g.fill();
              g.fillStyle = '#25170F'; g.beginPath(); g.ellipse(L.x, L.y, L.r * .95, L.r * .3, 0, 0, Math.PI * 2); g.fill();
              if (h && h.kind === 'twin' && !h.hit) { g.strokeStyle = TWINC; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.ellipse(L.x, L.y, L.r * 1.3, L.r * .5, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); }
              if (h && k > 0) {
                g.save(); g.beginPath(); g.moveTo(L.x + L.r * 1.08, L.y); g.lineTo(L.x + L.r * 1.08, L.y - L.r * 3); g.lineTo(L.x - L.r * 1.08, L.y - L.r * 3); g.lineTo(L.x - L.r * 1.08, L.y); g.ellipse(L.x, L.y, L.r * 1.08, L.r * .36, 0, Math.PI, 0, true); g.closePath(); g.clip();
                var cy = L.y + L.r * .95 - k * L.r * 1.45, sq = h.hit ? 1 - Math.min(.5, h.hit * 3) : 1;
                g.translate(L.x, cy); g.scale(1 + (1 - sq) * .6, sq);
                if (h.kind === 'hog') hog(g, 0, 0, L.r * .78); else U.blob(g, 0, 0, L.r * .78, h.kind === 'gold' ? '#FFC94A' : h.col, h.hit ? 'wow' : 'happy', { hat: api.hat });
                g.restore();
              }
              g.fillStyle = '#6E4B32'; g.beginPath(); g.ellipse(L.x, L.y + 2, L.r * 1.18, L.r * .3, 0, 0, Math.PI); g.fill();
            });
            pops.filter(function (q) { return q.p === p; }).forEach(function (q) { g.globalAlpha = 1 - q.t / .8; U.text(g, q.txt, q.x, q.y - q.t * 50, 28, q.c, 'center', 900); g.globalAlpha = 1; });
          }
          if (duo) {
            for (var p = 1; p <= 2; p++) { U.half.begin(g, p, W, H); g.fillStyle = p === 1 ? U.P1 : U.P2; g.globalAlpha = .08; g.fillRect(0, 0, W, hh); g.globalAlpha = 1; field(p);
              U.text(g, score[p], W * .5 - 34, hh - 30, 32, p === 1 ? U.P1 : U.P2, 'center', 900); U.text(g, Math.ceil(time) + 's', W * .5 + 38, hh - 30, 20, t.soft, 'center', 900); U.half.end(g); }
            U.divider(g, W, H, t);
          } else {
            field(1);
            U.text(g, score[1], W / 2, api.safeTop + 60, 52, t.ink, 'center', 900); U.text(g, Math.ceil(time) + 's', W - 44, api.safeTop + 30, 20, t.soft, 'center', 900);
            if (api.best != null) U.text(g, 'Best ' + api.best, W / 2, api.safeTop + 100, 14, t.soft, 'center', 800);
          }
        }
      };
    }
  });
  function hog(g, x, y, r) {
    g.save(); g.translate(x, y); g.fillStyle = '#6B4A33';
    for (var i = 0; i < 11; i++) { var a = Math.PI + i * Math.PI / 10; g.beginPath(); g.moveTo(Math.cos(a - .2) * r * .9, Math.sin(a - .2) * r * .9); g.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35); g.lineTo(Math.cos(a + .2) * r * .9, Math.sin(a + .2) * r * .9); g.fill(); }
    g.fillStyle = '#8A6A4A'; U.circle(g, 0, 0, r); g.fill(); g.fillStyle = '#E8C9A0'; g.beginPath(); g.ellipse(0, r * .25, r * .7, r * .6, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2A1E3A'; g.lineWidth = r * .09; g.lineCap = 'round'; g.beginPath(); g.arc(-r * .3, r * .05, r * .13, .2, Math.PI - .2); g.stroke(); g.beginPath(); g.arc(r * .3, r * .05, r * .13, .2, Math.PI - .2); g.stroke();
    g.fillStyle = '#2A1E3A'; U.circle(g, 0, r * .35, r * .12); g.fill();
    U.text(g, 'z', r * .8, -r * .9, r * .5, '#fff', 'center', 900); g.restore();
  }
})();
