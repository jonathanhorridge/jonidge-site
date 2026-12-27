/* Wickstop (original fuse-timing game): a spark runs along a coiled fuse, back and forth from the outer tip to the inner tip.
 * A bead is tied on the fuse. Tap anywhere just as the spark reaches the marked bead to snuff it there.
 * A perfect snuff scores 3, a good snuff 1. Snuffing away from the bead, or letting the spark run past it, costs one of three sparks.
 * After every bead the fuse burns faster and the next bead is tied somewhere else. Golden beads are worth double.
 * A round ends after 24 beads, or sooner if all three sparks are lost, so even a perfect run finishes.
 * Solo: points. 2 players: split screen, the same fuse and beads on each half; most points wins.
 * Fuse, spark, beads and candle drawn in code. */
(function () {
  'use strict';
  var U = MG_U, LIVES = 3, BEADS = 24, TURNS = 3.2;
  var L = MG.logic.wick = {
    BEADS: BEADS, LIVES: LIVES,
    /** seconds the spark needs to run the whole fuse, at bead k */
    lap: function (k) { return Math.max(1.5, 3.4 - k * .085); },
    PERFECT: .07, GOOD: .16,
    judge: function (err) { var a = Math.abs(err); return a <= L.PERFECT ? 'perfect' : a <= L.GOOD ? 'good' : 'miss'; },
    golden: function (k, seed) { return k > 1 && ((seed + k * 17) % 6 === 0); }
  };
  /** spiral geometry: u in [0,1] along the fuse */
  function spiralPt(u, cx, cy, R) {
    var a = -Math.PI / 2 + u * TURNS * U.TAU, r = R * (1 - .7 * u);
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  }
  function bead(g, x, y, r, gold, on) {
    g.fillStyle = 'rgba(0,0,0,.25)'; U.circle(g, x + 1.5, y + 2.5, r); g.fill();
    var gr = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); gr.addColorStop(0, gold ? '#FFF6C8' : '#FFFFFF'); gr.addColorStop(1, gold ? '#E0A21A' : '#5EC8E8');
    g.fillStyle = gr; U.circle(g, x, y, r); g.fill();
    g.strokeStyle = on ? '#FFE39A' : gold ? '#8A5E00' : '#1E6E8C'; g.lineWidth = on ? 3 : 1.6; g.stroke();
    if (gold) { g.fillStyle = '#8A5E00'; g.beginPath(); for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .22 : r * .5; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
  }
  function spark(g, x, y, r, t) {
    var fl = 1 + Math.sin(t * 30) * .08;
    g.fillStyle = 'rgba(255,170,60,.25)'; U.circle(g, x, y, r * 2.6 * fl); g.fill();
    g.fillStyle = 'rgba(255,210,90,.55)'; U.circle(g, x, y, r * 1.6 * fl); g.fill();
    g.fillStyle = '#FFF7D6'; U.circle(g, x, y, r * .8); g.fill();
    // little flame tongue
    g.fillStyle = '#FFB13B'; g.beginPath(); g.moveTo(x - r * .55, y - r * .3); g.quadraticCurveTo(x, y - r * 2.3 * fl, x + r * .55, y - r * .3); g.closePath(); g.fill();
  }
  function candle(g, x, y, s) {
    g.fillStyle = '#F4E6C8'; U.rr(g, x - s * .22, y - s * .5, s * .44, s, s * .08); g.fill();
    g.fillStyle = 'rgba(180,140,90,.35)'; U.rr(g, x + s * .08, y - s * .5, s * .14, s, s * .06); g.fill();
    g.strokeStyle = '#3A2A1A'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - s * .5); g.lineTo(x, y - s * .66); g.stroke();
    spark(g, x, y - s * .78, s * .16, 0);
  }
  MG.register({
    id: 'wick', name: 'Wickstop', color: '#001133', duo: 'split', solo: 'score', soloNote: '24 beads', batch: 10,
    tagline: 'Snuff the spark right on the marked bead.',
    rules: ['A spark runs along a coiled fuse, back and forth from the outer tip to the inner tip.', 'A bead is tied on the fuse. Tap anywhere just as the spark reaches the marked bead to snuff it there.', 'A perfect snuff scores 3, a good snuff scores 1. Golden beads are worth double.', 'Snuffing away from the bead, or letting the spark run past it, costs one of your three sparks.', 'After every bead the fuse burns faster and the next bead is tied somewhere else.', 'A round ends after 24 beads, or sooner if all three sparks are lost.', '2 players: split screen, the same fuse and beads; most points wins.'],
    icon: function (g, s) {
      g.fillStyle = '#1B2347'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      g.strokeStyle = '#C9A36A'; g.lineWidth = s * .035; g.lineCap = 'round'; g.beginPath();
      for (var i = 0; i <= 80; i++) { var p = spiralPt(i / 80, s * .5, s * .52, s * .36); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }
      g.stroke();
      var b = spiralPt(.42, s * .5, s * .52, s * .36); bead(g, b.x, b.y, s * .07, true, false);
      var q = spiralPt(.12, s * .5, s * .52, s * .36); spark(g, q.x, q.y, s * .06, 0);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng, seed = Math.floor(rnd() * 1000);
      // bead plan shared by both halves: positions along the fuse, each far enough from the spark's start
      var beads = [];
      for (var k = 0; k < BEADS; k++) beads.push({ u: .14 + rnd() * .72, gold: L.golden(k, seed) });
      beads.forEach(function (b) { if (b.u < .2) b.u += .25; });
      function mk(p) { return { beads: beads.map(function (b) { return { u: b.u, gold: b.gold }; }), p: p, k: 0, s: 0, dir: 1, t: 0, score: 0, lives: LIVES, hits: 0, combo: 0, best: 0, over: false, done: false, judged: false, inside: false, minErr: 9, msg: '', msgT: 0, flash: 0, flashCol: '', puff: [], wait: 0 }; }
      var F = duo ? [mk(1), mk(2)] : [mk(1)], over = false;
      // place the first beads away from the starting spark
      function field(f) {
        var hh = duo ? H / 2 : H, land = !duo && H < 520 && W > H * 1.3;
        var side = land ? Math.min(230, W * .3) : 0;
        var top = duo ? 44 : land ? api.safeTop + 8 : api.safeTop + 100;
        var bot = hh - (duo ? 30 : api.safeBottom + 56);
        var availW = land ? W - side - 20 : W - 24;
        var R = Math.min(availW / 2.15, (bot - top) / 2.15);
        var cx = land ? side + 10 + availW / 2 : W / 2, cy = top + (bot - top) / 2;
        return { hh: hh, R: R, cx: cx, cy: cy, land: land, side: side, top: top, bot: bot };
      }
      /** arc-length table so the spark moves at a steady pace along the coil */
      var TAB = (function () { var arr = [0], px = null, n = 600; for (var i = 0; i <= n; i++) { var p = spiralPt(i / n, 0, 0, 1); if (px) arr.push(arr[i - 1] + Math.hypot(p.x - px.x, p.y - px.y)); px = p; } return arr; })();
      var LEN = TAB[TAB.length - 1];
      function uOfLen(l) { var n = TAB.length - 1, lo = 0, hi = n; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (TAB[m] < l) lo = m; else hi = m; } var f = (l - TAB[lo]) / Math.max(1e-9, TAB[hi] - TAB[lo]); return (lo + f) / n; }
      function lenOfU(u) { var n = TAB.length - 1, x = U.clamp(u, 0, 1) * n, i = Math.floor(x); return TAB[i] + (TAB[Math.min(n, i + 1)] - TAB[i]) * (x - i); }
      function speed(f) { return LEN / L.lap(f.k); }   // fuse-length units per second
      function errOf(f) { var b = f.beads[Math.min(f.k, BEADS - 1)]; return Math.abs(lenOfU(f.s) - lenOfU(b.u)) / speed(f); }
      function finish() {
        if (over) return;
        if (!duo) { var s = F[0]; if (!s.over) return; over = true; api.end({ score: s.score, title: U.pl(s.score, 'point'), detail: (s.hits === 1 ? '1 bead snuffed' : '{0} beads snuffed'.replace('{0}', s.hits)) + ' · ' + (s.best === 1 ? 'best combo 1' : 'best combo {0}'.replace('{0}', s.best)), coins: U.clamp(8 + s.score / 4, 8, 45), delay: 900 }); return; }
        if (F[0].over && F[1].over) { over = true; var a = F[0].score, b = F[1].score, w = a > b ? 1 : b > a ? 2 : 0; if (w) api.celebrate(W / 2, H / 2, w === 1 ? U.P1 : U.P2); api.end({ winner: w, detail: '{0} – {1} points'.replace('{0}', a).replace('{1}', b), delay: 900 }); }
      }
      function nextBead(f) {
        f.k++;
        if (f.k >= BEADS) { f.over = true; f.done = true; api.sfx('perfect'); if (!duo) { var D = field(f); api.celebrate(D.cx, D.cy, ['#FFE39A', '#FFB13B', '#5EC8E8', '#fff']); } finish(); return; }
        // the next bead is tied away from where the spark is now
        var tries = 0; while (Math.abs(lenOfU(f.beads[f.k].u) - lenOfU(f.s)) < LEN * .22 && tries++ < 12) f.beads[f.k].u = .12 + ((f.beads[f.k].u * 7.3 + .37) % .76);
        f.judged = false; f.inside = false; f.minErr = 9;
      }
      function lose(f, why) {
        f.lives--; f.combo = 0; f.msg = why; f.msgT = .9; f.flash = .3; f.flashCol = '#FF6B6B';
        api.sfx('bad'); api.haptic('medium'); if (!duo) api.shake(5, .18);
        if (f.lives <= 0) { f.lives = 0; f.over = true; finish(); return; }
        nextBead(f);
      }
      function snuff(f, j) {
        var b = f.beads[f.k], pts = (j === 'perfect' ? 3 : 1) * (b.gold ? 2 : 1);
        f.combo++; f.best = Math.max(f.best, f.combo); f.hits++; f.score += pts;
        f.msg = j === 'perfect' ? 'Perfect' : 'Good'; f.msgT = .7; f.flash = .25; f.flashCol = j === 'perfect' ? '#FFE39A' : '#BDEBFF';
        var D = field(f), p = spiralPt(b.u, D.cx, D.cy, D.R);
        f.puff.push({ x: p.x, y: p.y, t: 0 });
        api.sfx(j === 'perfect' ? 'perfect' : 'blip', f.combo); api.haptic('light');
        if (!duo) api.popText('+' + pts, p.x, p.y - 22, { color: '#FFE39A', size: 22 });
        nextBead(f);
      }
      function step(f, dt) {
        if (f.msgT > 0) f.msgT -= dt;
        f.flash = Math.max(0, f.flash - dt);
        f.puff.forEach(function (q) { q.t += dt; }); f.puff = f.puff.filter(function (q) { return q.t < .6; });
        if (f.over) return;
        f.t += dt;
        var v = dt / L.lap(f.k);
        f.s += f.dir * v;
        if (f.s >= 1) { f.s = 1 - (f.s - 1); f.dir = -1; }
        if (f.s <= 0) { f.s = -f.s; f.dir = 1; }
        var e = errOf(f);
        if (e <= L.GOOD) { f.inside = true; f.minErr = Math.min(f.minErr, e); }
        else if (f.inside) { f.inside = false; lose(f, 'Missed'); }
      }
      function tap(f) {
        if (f.over) return;
        var e = errOf(f);
        if (e <= L.GOOD) { snuff(f, L.judge(e)); return; }
        lose(f, 'Not on the bead');
      }
      function drawField(g, f) {
        var D = field(f), th = api.theme, pc = f.p === 1 ? U.P1 : U.P2, R = D.R;
        // dark table with a round tray
        g.fillStyle = 'rgba(0,0,0,.25)'; U.circle(g, D.cx + 3, D.cy + 7, R * 1.12); g.fill();
        var tg = g.createRadialGradient(D.cx - R * .3, D.cy - R * .3, R * .2, D.cx, D.cy, R * 1.12); tg.addColorStop(0, '#3A3358'); tg.addColorStop(1, '#221D3A');
        g.fillStyle = tg; U.circle(g, D.cx, D.cy, R * 1.12); g.fill();
        g.strokeStyle = f.flash > 0 ? f.flashCol : duo ? pc : 'rgba(255,227,154,.55)'; g.lineWidth = 3; U.circle(g, D.cx, D.cy, R * 1.12); g.stroke();
        // fuse
        g.strokeStyle = '#C9A36A'; g.lineWidth = Math.max(5, R * .055); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
        for (var i = 0; i <= 160; i++) { var p = spiralPt(i / 160, D.cx, D.cy, R); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }
        g.stroke();
        g.strokeStyle = 'rgba(90,60,30,.45)'; g.lineWidth = 1.2;
        for (i = 2; i < 160; i += 3) { var a = spiralPt(i / 160, D.cx, D.cy, R), b2 = spiralPt((i + 1.2) / 160, D.cx, D.cy, R); g.beginPath(); g.moveTo(a.x - 2, a.y - 2); g.lineTo(b2.x + 2, b2.y + 2); g.stroke(); }
        // burnt part behind the spark (from the outer tip up to the spark) is darker
        g.strokeStyle = 'rgba(40,30,25,.55)'; g.lineWidth = Math.max(5, R * .055); g.beginPath();
        var upto = f.s, n = Math.max(1, Math.round(upto * 160));
        for (i = 0; i <= n; i++) { var q = spiralPt(upto * i / n, D.cx, D.cy, R); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); }
        g.stroke();
        // candle at the inner tip
        var tip = spiralPt(1, D.cx, D.cy, R); candle(g, tip.x, tip.y, Math.max(22, R * .2));
        // bead
        if (!f.over || f.done) {
          var bd = f.beads[Math.min(f.k, BEADS - 1)], bp = spiralPt(bd.u, D.cx, D.cy, R), near = errOf(f) <= L.GOOD && !f.over;
          if (near) { g.strokeStyle = 'rgba(255,227,154,.8)'; g.lineWidth = 3; U.circle(g, bp.x, bp.y, R * .11); g.stroke(); }
          bead(g, bp.x, bp.y, Math.max(9, R * .07), bd.gold, near);
        }
        f.puff.forEach(function (q) { g.strokeStyle = 'rgba(220,220,230,' + Math.max(0, .7 - q.t * 1.1) + ')'; g.lineWidth = 2; U.circle(g, q.x, q.y - q.t * 30, 8 + q.t * 30); g.stroke(); });
        var sp = spiralPt(f.s, D.cx, D.cy, R);
        spark(g, sp.x, sp.y, Math.max(7, R * .05), f.t);
        // HUD
        var hy = duo ? 22 : api.safeTop + 44;
        if (D.land) {
          var lx = D.side / 2 + 8;
          U.text(g, 'Points ' + f.score, lx, api.safeTop + 90, 24, th.ink, 'center', 900);
          U.text(g, 'Bead {0} / {1}'.replace('{0}', Math.min(f.k + 1, BEADS)).replace('{1}', BEADS), lx, api.safeTop + 124, 16, th.soft, 'center', 800);
          for (var q3 = 0; q3 < LIVES; q3++) { g.fillStyle = q3 < f.lives ? '#FFB13B' : 'rgba(255,255,255,.18)'; U.circle(g, lx + (q3 - 1) * 22, api.safeTop + 158, 7); g.fill(); }
        } else {
          if (duo) {
            U.text(g, String(f.score), W * .74, hy, 20, pc, 'center', 900);
            U.text(g, 'Bead {0} / {1}'.replace('{0}', Math.min(f.k + 1, BEADS)).replace('{1}', BEADS), W * .3, hy, 15, pc, 'center', 800);
          } else {
            U.text(g, 'Points ' + f.score, 64, hy, 24, th.ink, 'left', 900);
            var cnt = 'Bead {0} / {1}'.replace('{0}', Math.min(f.k + 1, BEADS)).replace('{1}', BEADS);
            U.text(g, cnt, W - 14, hy, 17, th.soft, 'right', 800);
          }
          for (var k2 = 0; k2 < LIVES; k2++) { var tx = W / 2 + (k2 - 1) * 20, ty = duo ? 22 : api.safeTop + 78; g.fillStyle = k2 < f.lives ? '#FFB13B' : 'rgba(255,255,255,.18)'; U.circle(g, tx, ty, 6); g.fill(); }
        }
        var line = f.over ? (f.done ? 'Last bead!' : 'Out of sparks') : f.msgT > 0 ? f.msg : '';
        if (line) U.text(g, line, D.land ? D.cx : W / 2, Math.min(D.hh - (duo ? 12 : api.safeBottom + 24), D.cy + R * 1.12 + (duo ? 16 : 28)), duo ? 14 : 18, f.over && !f.done || f.msg === 'Missed' || f.msg === 'Not on the bead' ? '#FFB3A0' : '#FFE39A', 'center', 900);
      }
      return {
        debug: function () { return { duo: duo, over: over, beads: beads.map(function (b) { return { u: b.u, gold: b.gold }; }), f: F.map(function (f) { var D = field(f); return { k: f.k, s: f.s, dir: f.dir, score: f.score, lives: f.lives, hits: f.hits, over: f.over, done: f.done, err: errOf(f), cx: D.cx, cy: D.cy, R: D.R, bead: spiralPt(f.beads[Math.min(f.k, BEADS - 1)].u, D.cx, D.cy, D.R), spark: spiralPt(f.s, D.cx, D.cy, D.R) }; }) }; },
        update: function (dt) { F.forEach(function (f) { step(f, dt); }); if (!duo && !over) api.music(Math.min(1, F[0].hits / BEADS)); },
        down: function (id, x, y) {
          if (over) return;
          var f = !duo ? F[0] : F[U.half.local(x, y, W, H).p - 1];
          tap(f);
        },
        draw: function (g) {
          if (!duo) drawField(g, F[0]);
          else { [1, 2].forEach(function (p) { U.half.begin(g, p, W, H); drawField(g, F[p - 1]); U.half.end(g); }); U.divider(g, W, H, api.theme); }
        }
      };
    }
  });
})();
