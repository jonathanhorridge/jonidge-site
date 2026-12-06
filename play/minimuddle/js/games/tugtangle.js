/* Tugtangle (original): mash your half of the screen to drag the rope knot over your line. 30 s; otherwise closest wins.
 * M2 depth: every tap fills a Surge meter (earned in-round, never bought) - full meter = one huge heave; the last 10 s are
 * "Heavy rope" (each tap pulls 1.5x); and a Rhythm mode where taps on the drum beat pull hard and off-beat taps barely move. */
(function () {
  'use strict';
  var U = MG_U;
  // pure rules (unit-tested): tap strength by beat timing (Rhythm) and the heavy-rope finale
  MG.logic.tug = {
    beatOffset: function (t, beat) { var ph = t % beat; return Math.min(ph, beat - ph); },
    /** off = seconds from the nearest beat (null outside Rhythm); used = that beat already had an on-beat tap from this player.
     *  Rhythm: one hard pull per beat, any other tap slips the rope back a little - mashing loses. */
    pullForce: function (off, timeLeft, win, used) { var f = off == null ? 1 : off <= win && !used ? 1.6 : -.3; if (off == null && timeLeft <= 10) f *= 1.5; return f; }
  };
  MG.register({
    id: 'tug', name: 'Tugtangle', ownFlash: true, color: '#D9873A', duo: 'split', solo: 'cpu',
    tagline: 'Mash to win the rope pull.',
    rules: ['Tap your half of the screen as fast as you can.', 'Every tap pulls the knot toward your line.', 'Fill your Surge meter for one huge heave.', 'Drag the knot over your line to win. After 30 seconds the knot side decides.'],
    modes: [{ id: 'classic', name: 'Classic', note: 'Mash! Every 18 taps fills a Surge for one huge heave. Last 10 s: heavy rope.' },
      { id: 'rhythm', name: 'Rhythm', note: 'One hard pull per drum beat. Tap off the beat and the rope slips back - no mashing!',
        rules: ['Tap once on each drum beat for a hard pull.', 'A tap off the beat slips the rope back toward the other player.', 'Mashing loses: only the on-beat tap counts.', 'Fill your Surge meter with on-beat taps for one huge heave.', 'Drag the knot over your line to win.'] }],
    icon: function (g, s, o) { g.strokeStyle = '#F3E1B6'; g.lineWidth = s * .07; g.beginPath(); g.moveTo(s * .1, s * .5); g.lineTo(s * .9, s * .5); g.stroke(); U.blob(g, s * .22, s * .55, s * .14, U.P1, 'wow', { hat: o.hat === 'none' ? null : o.hat }); U.blob(g, s * .78, s * .55, s * .14, U.P2, 'wow'); g.fillStyle = '#FFC94A'; U.circle(g, s * .5, s * .5, s * .07); g.fill(); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, R = api.rng;
      var winP = 0, winT = 0, k = 0, vel = 0, time = 30, taps = [0, 0], lean = [0, 0], cpuT = 0.4, done = false, recent = [[], []], tAll = 0;
      var D = api.diff || 'medium', rate0 = D === 'easy' ? 2.15 : D === 'hard' ? 5.8 : 4.6, ramp = D === 'easy' ? .04 : D === 'hard' ? .12 : .11, come = D === 'easy' ? .25 : D === 'hard' ? 2.0 : 1.4, jit = D === 'easy' ? 1.15 : D === 'hard' ? .28 : .6, miss = D === 'easy' ? .22 : D === 'hard' ? .02 : .08;   // GT P9: Hard tuned so ~7 taps/s wins about half the time, 8+ nearly always (tests/sim/action.js)
      var LINE = H * .32, rhythm = api.gmode === 'rhythm', BEAT = .5, WIN = .11, SURGE = rhythm ? 10 : 18, meter = [0, 0], surgeT = [0, 0], beatT = 0, onBeat = [0, 0], lastBeat = [-1, -1], slip = [0, 0];
      function L() { return MG.logic.tug; }
      function pull(p) {
        if (done) return; var dir = p === 1 ? 1 : -1, bi = Math.round(tAll / BEAT), f = L().pullForce(rhythm ? L().beatOffset(tAll, BEAT) : null, time, WIN, lastBeat[p - 1] === bi);
        if (rhythm && f > 1) lastBeat[p - 1] = bi; if (rhythm && f < 0) slip[p - 1] = .3;
        vel += dir * 0.055 * f; taps[p - 1]++; lean[p - 1] = 1; recent[p - 1].push(tAll); api.sfx('tick');
        if (rhythm && f >= 1.5) { onBeat[p - 1] = .35; meter[p - 1]++; } else if (!rhythm) meter[p - 1]++;
        if (meter[p - 1] >= SURGE) { meter[p - 1] = 0; surgeT[p - 1] = .6; vel += dir * 0.4; api.impact('heavy'); api.sfx('whoosh');
          api.popText('SURGE!', W / 2, p === 1 ? H * .7 : H * .3, { color: p === 1 ? U.P1 : U.P2, size: 40, flip: duo && p === 2 }); }
      }
      function finish(w) { done = true; winP = w; winT = 0; api.celebrate(W / 2, H / 2 + k * LINE, w === 1 ? U.P1 : U.P2); api.impact('heavy'); api.sfx('perfect');
        api.end({ winner: w, detail: duo ? 'Taps: ' + taps[0] + ' vs ' + taps[1] : 'Your taps ' + taps[0] + ' vs computer ' + taps[1], delay: 650 }); }
      return {
        tension: function () { return MG_JUICE.tension({ left: time, total: 30, level: Math.abs(k) * 1.1 }); },
        update: function (dt) {
          if (done) { winT += dt; return; } tAll += dt; var wasHeavy = time > 10; time -= dt;
          if (wasHeavy && time <= 10 && !rhythm) { api.popText('Heavy rope!', W / 2, H / 2 - 50, { color: '#FFE39A', size: 30 }); if (duo) api.popText('Heavy rope!', W / 2, H / 2 + 50, { color: '#FFE39A', size: 30, flip: true }); api.haptic('medium'); }
          surgeT[0] = Math.max(0, surgeT[0] - dt); surgeT[1] = Math.max(0, surgeT[1] - dt); onBeat[0] = Math.max(0, onBeat[0] - dt); onBeat[1] = Math.max(0, onBeat[1] - dt); slip[0] = Math.max(0, slip[0] - dt); slip[1] = Math.max(0, slip[1] - dt);
          if (rhythm) { var bb = Math.floor(tAll / BEAT); if (bb !== beatT) { beatT = bb; api.sfx('tick'); } }
          if (!duo) { cpuT -= dt; if (cpuT <= 0) { if (R() > miss) pull(2); var rate = rate0 + Math.min(3.0, (30 - time) * ramp) + (k > .45 ? come : 0); cpuT = (1 / rate) * (0.7 + R() * jit);
            if (rhythm) { var nb = (Math.floor(tAll / BEAT) + 1) * BEAT - tAll; cpuT = nb + (R() - .5) * (jit * .3) + (R() < .5 ? 0 : BEAT * (R() < .4 ? 1 : 0)); } } }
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
          // HUD per half. GT polish 10: in 1P the computer's half is drawn upright (nobody is reading it from the other side)
          for (var p = 1; p <= 2; p++) {
            var up = p === 2 && !duo, hh = H / 2, me = p === 1 ? U.P1 : U.P2;
            if (up) g.save(); else U.half.begin(g, p, W, H);
            if (p === 1 || duo) { U.text(g, rhythm ? (onBeat[p - 1] > 0 ? 'ON BEAT!' : slip[p - 1] > 0 ? 'SLIP!' : 'THE BEAT') : recent[p - 1].length >= 7 ? 'FASTER!!' : 'MASH!', W - 14, hh * .55, 24, me, 'right', 900); U.text(g, U.pl(taps[p - 1], 'tap'), W - 14, hh * .55 + 24, 14, t.soft, 'right', 800); }
            // Surge meter (earned by tapping; on-beat taps in Rhythm); upright it sits at the left of the computer's half, under its name
            var mw = 74, my = up ? hh * .45 + 14 : hh * .55 + 42, mx = up ? W * .2 - mw / 2 : W - 14 - mw, fill = surgeT[p - 1] > 0 ? 1 : meter[p - 1] / SURGE;
            if (up) U.text(g, 'Computer', W * .2, hh * .45 - 8, 20, me, 'center', 900);
            g.fillStyle = 'rgba(14,8,36,.55)'; U.rr(g, mx, my, mw, 12, 6); g.fill(); g.fillStyle = surgeT[p - 1] > 0 ? '#fff' : me; U.rr(g, mx, my, Math.max(12, mw * fill), 12, 6); g.fill();
            if (up) U.text(g, 'SURGE', W * .2, my + 24, 11, t.soft, 'center', 900); else U.text(g, 'SURGE', W - 14, my + 24, 11, t.soft, 'right', 900);
            if (rhythm) { var ph = (tAll % BEAT) / BEAT, rr = 14 + (1 - ph) * 22, rx = up ? W * .8 : W * .2, ry = up ? hh * .45 - 10 : hh * .55 + 10; g.strokeStyle = me; g.globalAlpha = .25 + (1 - ph) * .6; g.lineWidth = 4; U.circle(g, rx, ry, rr); g.stroke(); g.globalAlpha = 1; g.fillStyle = me; U.circle(g, rx, ry, 12); g.fill(); }
            if (up) g.restore(); else U.half.end(g);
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
        debug: function () { return { k: k, time: time, done: done, winP: winP, meter: meter.slice(), surge: surgeT.slice(), rhythm: rhythm, taps: taps.slice() }; }
      };
    }
  });
})();
