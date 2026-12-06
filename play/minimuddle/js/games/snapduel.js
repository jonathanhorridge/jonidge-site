/* Snap Duel (original): wait for the lantern to glow green, then tap first. Early taps give the point away.
 * M2 twist: Trick lantern mode - the lantern can flash green with "NO!" on it (a tap then is early); only green + "GO!" counts.
 * Duo: split screen, first to 5. Solo: 5 reaction tests, score = average reaction time in ms (lower is better). */
(function () {
  'use strict';
  var U = MG_U;
  /** what each half reads after a duo round: msgP = who got the point (0 = nobody), msg = 'Too early!' (the OTHER player tapped early) or 'NNN ms' */
  var L = MG.logic.snap = {
    halfMsg: function (msg, msgP, p) {
      if (msgP === 0) return 'Nobody tapped · no point';
      if (msgP === p) return msg === 'Too early!' ? 'Opponent was early · point!' : 'Point! ' + msg;
      return msg === 'Too early!' ? 'You tapped too early' : 'You were too slow';
    },
    WINDOW: 1, GRACE: 0.07, SETTLE: 0.18,
    /** reaction time in ms, from the real time of the cue to the real time of the tap event (not to the next frame) */
    reactMs: function (tapAt, goAt) { return Math.max(0, Math.round(tapAt - goAt)); },
    /** the round only times out GRACE after the 1 s window, so a tap made just before the deadline but delivered after the frame is not lost */
    expired: function (t) { return t > L.WINDOW + L.GRACE; },
    /** taps in the first SETTLE s of a new wait were meant for the round that just ended: ignore them instead of calling them early */
    settling: function (t) { return t < L.SETTLE; },
    /** Trick lantern: is a fake green showing at wait-time t? */
    fakeOn: function (fake, t) { return fake > 0 && t >= fake && t < fake + L.FAKE; }, FAKE: .5
  };
  MG.register({
    id: 'snap', name: 'Snap Duel', color: '#E0565B', duo: 'split', solo: 'score', soloNote: 'test your reflexes', lowerIsBetter: true,
    tagline: 'Wait for green… then tap first!',
    modes: [{ id: 'classic', name: 'Classic', note: 'Tap the moment the lantern turns green. Beware amber flickers.' },
      { id: 'trick', name: 'Trick lantern', note: 'Read it! A green lantern that says NO! is a trap. Only green + GO! counts.' ,
        rules: ['The lantern glows amber. Do not tap yet!', 'When it turns green and says GO!, tap your side as fast as you can.', 'A green lantern that says NO! is a trap: tapping it loses the point.', 'Tap too early and the point goes to the other player.'] }],
    rules: ['The lantern glows amber. Do not tap yet!', 'When it turns green, tap your side as fast as you can.', 'Tap too early and the point goes to the other player.', 'Watch out for flickers. First to 5 wins.', 'Solo: 5 tests, early or slower than 1 s counts as 1000 ms.'],
    bestFmt: function (v) { return v >= 1000 ? 'Too slow' : v + ' ms'; },
    icon: function (g, s) { lantern(g, s / 2, s / 2, s * .3, '#5BE37D', 1); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, R = api.rng;
      var st = { wall: 0, goWall: 0, phase: 'wait', t: 0, goAt: 0, flick: -1, score: [0, 0], msg: '', msgP: 0, msgT: 0, times: [], round: 0, react: 0, wob: 0 };
      var trick = api.gmode === 'trick';
      function arm(after) { st.phase = 'wait'; st.t = 0; st.goAt = 1.4 + R() * 3; st.flick = R() < .45 ? 0.5 + R() * (st.goAt - 0.9) : -1; st.react = 0; st.settle = !!after;
        st.fake = -1; if (trick) { st.goAt += 1; if (R() < .7) st.fake = .7 + R() * Math.max(.1, st.goAt - 1.5 - L.FAKE); } }   // settle only after a finished round, never on the first wait
      function point(p, why) {
        st.score[p - 1]++; st.msg = why; st.msgP = p; st.msgT = 1.4; st.phase = 'show'; st.t = 0;
        api.sfx(why === 'Too early!' ? 'bad' : 'score'); api.haptic(why === 'Too early!' ? 'fail' : 'medium'); api.shake(why === 'Too early!' ? 7 : 4, .22);
        api.popText(why === 'Too early!' ? 'Early!' : '+1', W / 2, p === 1 ? H * .62 : H * .38, { color: why === 'Too early!' ? '#FF8A7A' : p === 1 ? U.P1 : U.P2, size: 34, flip: duo && p === 2 });
        if (st.score[p - 1] >= 5) api.end({ winner: p, detail: st.score[0] + ' – ' + st.score[1] });
      }
      return {
        tension: function () { return MG_JUICE.tension(duo || api.mode !== 'solo' || st.score[0] + st.score[1] > 0 ? { scores: st.score, goal: 5 } : { level: st.round / 5 * .7 }); },
        start: arm,
        update: function (dt) {
          st.t += dt; st.wob += dt; var w = now(); if (st.wall && w - st.wall > 250) st.goWall += w - st.wall - dt * 1000; st.wall = w;   // a pause / stall does not count as reaction time
          if (st.phase === 'wait' && st.t >= st.goAt) { st.phase = 'go'; st.goWall = w - (st.t - st.goAt) * 1000; st.t = st.t - st.goAt; api.sfx('perfect'); }
          if (st.phase === 'go' && duo && L.expired(st.t)) { st.msg = 'No point'; st.msgP = 0; st.msgT = 1.3; st.phase = 'show'; st.t = 0; api.sfx('soft'); }   // 1 s window after the cue; nobody tapped = no-score round
          if (st.phase === 'go' && !duo && L.expired(st.t)) { st.times.push(1000); st.msg = 'Too slow'; st.msgP = 1; st.msgT = 1.1; st.phase = 'show'; st.t = 0; api.sfx('bad'); next(true); }
          if (st.phase === 'show') { st.msgT -= dt; if (st.msgT <= 0) arm(true); }
        },
        down: function (id, x, y) {
          var p = duo ? (y < H / 2 ? 2 : 1) : 1;
          if (st.phase === 'wait') {
            if (st.settle && L.settling(st.t)) return;   // a late tap from the round that just ended (not the first wait)
            if (duo) point(p === 1 ? 2 : 1, 'Too early!');
            else { st.msg = 'Too early!'; st.msgP = 1; st.msgT = 1.2; st.phase = 'show'; st.times.push(1000); api.sfx('bad'); st.t = 0; st.round++; if (st.round >= 5) done(); }
          } else if (st.phase === 'go') {
            var ms = L.reactMs(api.tapAt || now(), st.goWall); st.react = ms;
            if (ms > L.WINDOW * 1000) {   // really after the 1 s window (judged on when the tap happened)
              if (duo) { st.msg = 'No point'; st.msgP = 0; st.msgT = 1.3; st.phase = 'show'; st.t = 0; api.sfx('soft'); }
              else { st.times.push(1000); st.msg = 'Too slow'; st.msgP = 1; st.msgT = 1.1; st.phase = 'show'; st.t = 0; api.sfx('bad'); next(true); }
              return;
            }
            api.P.burst(duo ? W / 2 : x, duo ? (p === 2 ? H * .25 : H * .75) : y, p === 2 ? U.P2 : U.P1, 16, 200);
            if (duo) point(p, ms + ' ms');
            else { st.times.push(ms); st.msg = ms + ' ms'; st.msgP = 1; st.msgT = 1.1; st.phase = 'show'; st.t = 0; api.sfx('score'); api.haptic(ms < 300 ? 'medium' : 'light');
              if (ms < 300) api.popText(ms < 230 ? 'Lightning!' : 'Quick!', x, y - 40, { color: '#FFE39A', size: 28 }); next(true); }
          }
        },
        draw: function (g) {
          var cx = W / 2, cy = H / 2, r = Math.min(W, H) * .16;
          var fakeNow = trick && st.phase === 'wait' && L.fakeOn(st.fake, st.t), word = !trick ? '' : st.phase === 'go' ? 'GO!' : fakeNow ? 'NO!' : st.phase === 'wait' ? '…' : '';
          var col = st.phase === 'go' || fakeNow ? '#5BE37D' : (st.phase === 'wait' && st.flick > 0 && st.t > st.flick && st.t < st.flick + .16) ? '#FFE070' : st.phase === 'show' ? '#8F86B8' : '#F2A93B';
          if (duo) {
            g.fillStyle = U.P2; g.globalAlpha = .16; g.fillRect(0, 0, W, H / 2); g.fillStyle = U.P1; g.fillRect(0, H / 2, W, H / 2); g.globalAlpha = 1;
            for (var p = 1; p <= 2; p++) {
              U.half.begin(g, p, W, H); var hh = H / 2;
              U.text(g, st.score[p - 1], W * .5, hh * .78, 64, p === 1 ? U.P1 : U.P2, 'center', 900);
              U.text(g, 'Player ' + p, W * .5, hh * .9, 16, api.theme.soft, 'center', 800);
              for (var i = 0; i < 5; i++) { U.circle(g, W * .5 + (i - 2) * 22, hh * .58, 7); g.fillStyle = i < st.score[p - 1] ? (p === 1 ? U.P1 : U.P2) : 'rgba(255,255,255,.18)'; g.fill(); }
              if (st.phase === 'show' && st.msgT > 0) U.text(g, L.halfMsg(st.msg, st.msgP, p), W * .5, hh * .36, 24, st.msgP === p ? api.theme.gold : api.theme.soft, 'center', 900);
              else U.text(g, st.phase === 'go' ? 'TAP!' : 'wait…', W * .5, hh * .36, 26, st.phase === 'go' ? '#5BE37D' : api.theme.soft, 'center', 900);
              U.half.end(g);
            }
            lantern(g, cx, cy, r, col, st.phase === 'go' || fakeNow ? 1 : .35, st.wob);
            if (word) { U.text(g, word, cx, cy + r * .45, r * .42, '#1F1638', 'center', 900); g.save(); g.translate(cx, cy - r * .45); g.rotate(Math.PI); U.text(g, word, 0, 0, r * .42, '#1F1638', 'center', 900); g.restore(); }
          } else {
            lantern(g, cx, H * .42, r * 1.2, col, st.phase === 'go' || fakeNow ? 1 : .35, st.wob);
            if (word) U.text(g, word, cx, H * .42, r * .55, '#1F1638', 'center', 900);
            U.text(g, 'Test ' + Math.min(5, st.round + 1) + ' / 5', cx, api.safeTop + 40, 18, api.theme.soft, 'center', 800);
            var txt = st.phase === 'show' ? st.msg : st.phase === 'go' ? 'TAP!' : 'Wait for green…';
            U.text(g, txt, cx, H * .7, 34, st.phase === 'go' ? '#5BE37D' : api.theme.ink, 'center', 900);
            if (st.times.length) { var avg = Math.round(st.times.reduce(function (a, b) { return a + b; }, 0) / st.times.length); U.text(g, 'Average ' + (avg >= 1000 ? 'Too slow' : avg + ' ms'), cx, H * .78, 18, api.theme.soft, 'center', 800); }
            U.text(g, 'Tap anywhere', cx, H - api.safeBottom - 30, 14, api.theme.soft, 'center', 700);
          }
        }
      };
      function now() { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }
      function next(ok) { st.round++; if (st.round >= 5) done(); else if (!ok) arm(); }
      function done() {
        var avg = Math.round(st.times.reduce(function (a, b) { return a + b; }, 0) / st.times.length);
        var valid = st.times.some(function (v) { return v < 1000; }); avg = Math.min(1000, avg);
        st.phase = 'end'; api.end({ score: valid ? avg : null, winner: null, title: valid ? avg + ' ms' : 'Too slow',  detail: !valid ? 'Tap as soon as the lantern turns green.' : avg < 260 ? 'Lightning reflexes!' : avg < 360 ? 'Quick hands!' : 'Keep practising!', coins: U.clamp(Math.round((600 - avg) / 10), 5, 40) });
      }
    }
  });
  function lantern(g, x, y, r, col, glow, wob) {
    var sw = Math.sin((wob || 0) * 2) * .04;
    g.save(); g.translate(x, y); g.rotate(sw);
    var gr = g.createRadialGradient(0, 0, r * .2, 0, 0, r * 2.2); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = glow * .55; g.fillStyle = gr; U.circle(g, 0, 0, r * 2.2); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#3B2A1E'; U.rr(g, -r * .5, -r * 1.25, r, r * .28, r * .1); g.fill(); U.rr(g, -r * .5, r * .98, r, r * .26, r * .1); g.fill();
    g.strokeStyle = '#3B2A1E'; g.lineWidth = r * .08; g.beginPath(); g.arc(0, -r * 1.3, r * .25, Math.PI, 0); g.stroke();
    var b = g.createRadialGradient(-r * .2, -r * .2, r * .1, 0, 0, r); b.addColorStop(0, U.shade(col, 60)); b.addColorStop(1, col);
    g.fillStyle = b; g.beginPath(); g.ellipse(0, 0, r * .85, r * 1.05, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(59,42,30,.45)'; g.lineWidth = r * .05; for (var i = -1; i <= 1; i++) { g.beginPath(); g.ellipse(0, 0, r * .85 * Math.abs(i * .55 + (i === 0 ? .01 : 0)) + (i === 0 ? 0 : 0), r * 1.05, 0, 0, Math.PI * 2); if (i !== 0) g.stroke(); }
    g.restore();
  }
})();
