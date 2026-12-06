/* Tugtangle (original): mash your half of the screen to drag the rope knot over your line. 30 s; otherwise closest wins. */
(function () {
  'use strict';
  var U = MG_U;
  MG.register({
    id: 'tug', name: 'Tugtangle', ownFlash: true, color: '#D9873A', duo: 'split', solo: 'cpu',
    tagline: 'Mash to win the rope pull.',
    rules: ['Tap your half of the screen as fast as you can.', 'Every tap pulls the knot toward your line.', 'Drag the knot over your line to win.', 'After 30 seconds the knot side decides.'],
    icon: function (g, s, o) { g.strokeStyle = '#F3E1B6'; g.lineWidth = s * .07; g.beginPath(); g.moveTo(s * .1, s * .5); g.lineTo(s * .9, s * .5); g.stroke(); U.blob(g, s * .22, s * .55, s * .14, U.P1, 'wow', { hat: o.hat === 'none' ? null : o.hat }); U.blob(g, s * .78, s * .55, s * .14, U.P2, 'wow'); g.fillStyle = '#FFC94A'; U.circle(g, s * .5, s * .5, s * .07); g.fill(); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, R = api.rng;
      var winP = 0, winT = 0, k = 0, vel = 0, time = 30, taps = [0, 0], lean = [0, 0], cpuT = 0.4, done = false, recent = [[], []], tAll = 0;
      var D = api.diff || 'medium', rate0 = D === 'easy' ? 2.15 : D === 'hard' ? 6.9 : 4.6, ramp = D === 'easy' ? .04 : D === 'hard' ? .16 : .11, come = D === 'easy' ? .25 : D === 'hard' ? 2.2 : 1.4, jit = D === 'easy' ? 1.15 : D === 'hard' ? .28 : .6, miss = D === 'easy' ? .22 : D === 'hard' ? .02 : .08;
      var LINE = H * .32;
      function pull(p) { if (done) return; vel += (p === 1 ? 1 : -1) * 0.055; taps[p - 1]++; lean[p - 1] = 1; recent[p - 1].push(tAll); api.sfx('tick'); }
      function finish(w) { done = true; winP = w; winT = 0; api.celebrate(W / 2, H / 2 + k * LINE, w === 1 ? U.P1 : U.P2); api.buzz(40); api.sfx('perfect');
        api.end({ winner: w, detail: duo ? 'Taps: ' + taps[0] + ' vs ' + taps[1] : 'Your taps ' + taps[0] + ' vs computer ' + taps[1], delay: 650 }); }
      return {
        update: function (dt) {
          if (done) { winT += dt; return; } tAll += dt; time -= dt;
          if (!duo) { cpuT -= dt; if (cpuT <= 0) { if (R() > miss) pull(2); var rate = rate0 + Math.min(3.0, (30 - time) * ramp) + (k > .45 ? come : 0); cpuT = (1 / rate) * (0.7 + R() * jit); } }
          k += vel * dt * 9; vel *= Math.pow(0.02, dt); k = U.clamp(k, -1.05, 1.05);
          lean[0] = Math.max(0, lean[0] - dt * 5); lean[1] = Math.max(0, lean[1] - dt * 5);
          for (var i = 0; i < 2; i++) while (recent[i].length && recent[i][0] < tAll - 1) recent[i].shift();
          if (k >= 1) finish(1); else if (k <= -1) finish(2);
          else if (time <= 0) { time = 0; if (Math.abs(k) < 0.01) { done = true; winP = 3; api.end({ winner: 0, detail: 'Dead even!', delay: 650 }); } else finish(k > 0 ? 1 : 2); }
        },
        down: function (id, x, y) { var p = y > H / 2 ? 1 : 2; if (!duo && p === 2) p = 1; pull(p); },
        draw: function (g) {
          var t = api.theme, cy = H / 2 + k * LINE;
          g.fillStyle = U.P2; g.globalAlpha = .12; g.fillRect(0, 0, W, H / 2 - LINE); g.fillStyle = U.P1; g.fillRect(0, H / 2 + LINE, W, H / 2 - LINE); g.globalAlpha = 1;
          // win lines
          g.setLineDash([10, 8]); g.lineWidth = 4; g.strokeStyle = U.P2; g.beginPath(); g.moveTo(16, H / 2 - LINE); g.lineTo(W - 16, H / 2 - LINE); g.stroke();
          g.strokeStyle = U.P1; g.beginPath(); g.moveTo(16, H / 2 + LINE); g.lineTo(W - 16, H / 2 + LINE); g.stroke(); g.setLineDash([]);
          g.strokeStyle = t.line; g.lineWidth = 2; g.beginPath(); g.moveTo(30, H / 2); g.lineTo(W - 30, H / 2); g.stroke();
          // rope (braided)
          var x = W / 2, top = H * .1 + k * LINE, bot = H * .9 + k * LINE;
          g.lineCap = 'round'; g.strokeStyle = '#C9A46A'; g.lineWidth = 14; g.beginPath(); g.moveTo(x, top); g.lineTo(x, bot); g.stroke();
          g.strokeStyle = '#E9CF97'; g.lineWidth = 3; for (var yy = top; yy < bot; yy += 14) { g.beginPath(); g.moveTo(x - 6, yy); g.lineTo(x + 6, yy + 9); g.stroke(); }
          // knot bow
          g.fillStyle = t.gold; g.beginPath(); g.moveTo(x, cy); g.lineTo(x - 30, cy - 16); g.lineTo(x - 30, cy + 16); g.closePath(); g.fill();
          g.beginPath(); g.moveTo(x, cy); g.lineTo(x + 30, cy - 16); g.lineTo(x + 30, cy + 16); g.closePath(); g.fill();
          g.fillStyle = U.shade('#FFC94A', -40); U.circle(g, x, cy, 10); g.fill();
          // pullers
          U.blob(g, x, bot + 8 + lean[0] * 10, 40, U.P1, lean[0] > .3 ? 'wow' : 'happy', { hat: api.hat });
          U.blob(g, x, top - 8 - lean[1] * 10, 40, U.P2, lean[1] > .3 ? 'wow' : 'happy', { flip: true, hat: duo ? api.hat : null });
          // HUD per half
          for (var p = 1; p <= 2; p++) {
            U.half.begin(g, p, W, H); var hh = H / 2, me = p === 1 ? U.P1 : U.P2;
            if (p === 1 || duo) { U.text(g, recent[p - 1].length >= 7 ? 'FASTER!!' : 'MASH!', W * .8, hh * .55, 26, me, 'center', 900); U.text(g, U.pl(taps[p - 1], 'tap'), W * .8, hh * .55 + 26, 14, t.soft, 'center', 800); }
            else U.text(g, 'Computer', W * .8, hh * .55, 20, me, 'center', 900);
            U.half.end(g);
          }
          // one shared timer on the centre line, readable from both sides
          g.fillStyle = 'rgba(14,8,36,.7)'; U.rr(g, 10, H / 2 - 17, 58, 34, 17); g.fill();
          U.text(g, Math.ceil(time) + 's', 39, H / 2, 18, time < 6 ? t.gold : '#fff', 'center', 900);
          if (winP) { // instant win flash
            var a = Math.max(0, 1 - winT * 1.6); g.fillStyle = winP === 1 ? U.P1 : winP === 2 ? U.P2 : '#fff'; g.globalAlpha = a * .35; g.fillRect(0, winP === 2 ? 0 : winP === 1 ? H / 2 : 0, W, winP === 3 ? H : H / 2); g.globalAlpha = 1;
            var wt = winP === 3 ? 'Dead even!' : duo ? 'Player ' + winP + ' wins!' : winP === 1 ? 'You win!' : 'Computer wins', sc = 1 + Math.max(0, .4 - winT) ;
            g.save(); g.translate(W / 2, H * .62); g.scale(sc, sc); U.text(g, wt, 0, 0, 40, '#fff', 'center', 900); g.restore();
            if (duo) { g.save(); g.translate(W / 2, H * .38); g.rotate(Math.PI); g.scale(sc, sc); U.text(g, wt, 0, 0, 40, '#fff', 'center', 900); g.restore(); }
          }
        },
        debug: function () { return { k: k, time: time, done: done, winP: winP }; }
      };
    }
  });
})();
