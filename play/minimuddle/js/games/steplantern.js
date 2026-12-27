/* Steplantern (original lantern-hopping timing game): paper lanterns hang on strings from a beam and swing gently.
 * A little hopper rides the lantern in the middle of the screen. Tap anywhere to hop to the next lantern.
 * The hop lands if the next lantern has swung close enough; if it is too far away, the hopper falls.
 * Waiting too long on one lantern (three full swings) also makes the hopper slip off.
 * The lanterns swing wider as you go, and some lanterns are golden and worth 3.
 * A run ends after 30 lanterns, so even a perfect hopper finishes. Solo: points. Lanterns, strings and hopper drawn in code. */
(function () {
  'use strict';
  var U = MG_U, GOAL = 30;
  var L = MG.logic.step = {
    GOAL: GOAL,
    /** swing amplitude (radians) and speed for lantern k */
    amp: function (k) { return Math.min(.62, .34 + k * .011); },
    omega: function () { return 2.3; },   // every lantern swings at the same pace, so the gap between two neighbours repeats exactly
    gap: function (k) { return 190 + (k % 3) * 16; },
    reach: function (k) { return Math.max(64, 104 - k * 1.3); },
    golden: function (k, seed) { return k > 2 && ((seed + k * 31) % 7 === 0); },
    angle: function (l, t) { return l.amp * Math.sin(l.omega * t + l.phase); },
    period: function (l) { return U.TAU / l.omega; }
  };
  function lantern(g, x, y, s, gold, glow) {
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x + 2, y + s * .55, s * .36, s * .1, 0, 0, U.TAU); g.fill();
    if (glow) { g.fillStyle = 'rgba(255,227,154,.28)'; U.circle(g, x, y, s * .8); g.fill(); }
    var gr = g.createLinearGradient(x - s * .4, 0, x + s * .4, 0); gr.addColorStop(0, gold ? '#FFB300' : '#E8553E'); gr.addColorStop(.5, gold ? '#FFE082' : '#FF8A65'); gr.addColorStop(1, gold ? '#FFB300' : '#D8432F');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, s * .42, s * .5, 0, 0, U.TAU); g.fill();
    g.strokeStyle = gold ? 'rgba(140,90,0,.45)' : 'rgba(110,30,20,.4)'; g.lineWidth = 1.2;
    [-.2, 0, .2].forEach(function (k) { g.beginPath(); g.ellipse(x, y, s * .42 * Math.sqrt(Math.max(0, 1 - k * k * 4)), s * .5, 0, 0, U.TAU); g.stroke(); });
    g.fillStyle = '#5A3A1E'; U.rr(g, x - s * .16, y - s * .56, s * .32, s * .1, 2); g.fill(); U.rr(g, x - s * .16, y + s * .46, s * .32, s * .1, 2); g.fill();
    g.strokeStyle = '#FFD45A'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + s * .56); g.lineTo(x, y + s * .78); g.stroke();
  }
  function hopper(g, x, y, s, col) {
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + 2, s * .3, s * .08, 0, 0, U.TAU); g.fill();
    var gr = g.createRadialGradient(x - s * .1, y - s * .45, s * .05, x, y - s * .3, s * .4); gr.addColorStop(0, '#FFF6E0'); gr.addColorStop(1, col || '#F2D7A6');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y - s * .32, s * .28, s * .32, 0, 0, U.TAU); g.fill();
    // ears
    [-1, 1].forEach(function (k) { g.fillStyle = '#F2D7A6'; g.beginPath(); g.ellipse(x + k * s * .14, y - s * .7, s * .07, s * .18, k * .2, 0, U.TAU); g.fill(); });
    [-1, 1].forEach(function (k) { g.fillStyle = '#2A1A10'; U.circle(g, x + k * s * .1, y - s * .36, s * .035); g.fill(); });
    g.fillStyle = '#E58A8A'; U.circle(g, x, y - s * .28, s * .03); g.fill();
    // scarf
    g.fillStyle = '#6FC3DF'; U.rr(g, x - s * .2, y - s * .12, s * .4, s * .08, s * .04); g.fill();
  }
  MG.register({
    id: 'step', name: 'Steplantern', color: '#64DD17', duo: null, solo: 'score', soloNote: '30 lanterns', batch: 9,
    tagline: 'Hop to the next lantern while it is close.',
    rules: ['Paper lanterns hang on strings and swing gently. A little hopper rides the middle lantern.', 'Tap anywhere to hop to the next lantern.', 'The hop lands if the next lantern has swung close enough. If it is too far away, the hopper falls.', 'Waiting too long on one lantern, three full swings, also makes the hopper slip off.', 'The lanterns swing wider as you go. Golden lanterns are worth 3.', 'A run ends after 30 lanterns.'],
    icon: function (g, s) {
      g.fillStyle = '#1E2A4A'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      g.strokeStyle = '#8C7A5A'; g.lineWidth = s * .03; g.beginPath(); g.moveTo(s * .1, s * .18); g.lineTo(s * .9, s * .18); g.stroke();
      [[.3, .1], [.68, -.12]].forEach(function (p) { g.save(); g.translate(s * p[0], s * .18); g.rotate(p[1]); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = s * .012; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * .34); g.stroke(); lantern(g, 0, s * .46, s * .3, p[0] > .5, false); g.restore(); });
      hopper(g, s * .3, s * .5, s * .3);
    },
    create: function (api) {
      var W = api.W, H = api.H, rnd = api.rng, seed = Math.floor(rnd() * 10000);
      var land = H < 520 && W > H * 1.3, side = land ? Math.min(220, W * .27) : 0;
      var lant = [];
      for (var k = 0; k <= GOAL + 1; k++) lant.push({ k: k, amp: L.amp(k), omega: L.omega(), phase: rnd() * U.TAU, gold: L.golden(k, seed), lenf: .58 + rnd() * .08 });
      // every hop must be possible: pick each lantern's swing phase so it swings close to the one before it within two swings
      for (k = 1; k <= GOAL + 1; k++) {
        var bestPh = lant[k].phase, bestV = Infinity;
        for (var c = 0; c < 24; c++) {
          var ph = c * U.TAU / 24, mn = Infinity;
          for (var tt = 0; tt < L.period(lant[k - 1]) * 2; tt += .04) {
            var xa = Math.sin(lant[k - 1].amp * Math.sin(lant[k - 1].omega * tt + lant[k - 1].phase)) * lant[k - 1].lenf;
            var xb = L.gap(k) / 380 + Math.sin(lant[k].amp * Math.sin(lant[k].omega * tt + ph)) * lant[k].lenf;
            mn = Math.min(mn, Math.abs(xb - xa));
          }
          if (mn < bestV) { bestV = mn; bestPh = ph; }
        }
        lant[k].phase = bestPh;
      }
      var idx = 0, score = 0, hops = 0, t = 0, over = false, done = false, fall = null, hop = null, wait = 0, msg = '', msgT = 0, cam = 0, endT = 0;
      function anchorX(k) { var x = 0; for (var i = 1; i <= k; i++) x += L.gap(i); return x; }
      function lenOf(k) { return 380 * lant[k].lenf; }   // world units: the hop distances never depend on the screen size
      function pos(k) { var l = lant[k], a = L.angle(l, t), n = lenOf(k); return { x: anchorX(k) + Math.sin(a) * n, y: Math.cos(a) * n, a: a }; }
      function field() {
        var top = land ? api.safeTop + 6 : api.safeTop + 96;
        var bot = H - api.safeBottom - (land ? 60 : 64);
        var left = land ? side + 6 : 0;
        return { top: top, bot: bot, left: left, w: W - left, beam: top + 14, cx: left + (W - left) * .38 };
      }
      function finish() {
        if (over) return; over = true;
        api.end({ score: score, title: U.pl(score, 'point'), detail: done ? 'All {0} lanterns hopped'.replace('{0}', GOAL) : hops === 1 ? '1 lantern hopped' : '{0} lanterns hopped'.replace('{0}', hops), coins: U.clamp(8 + score, 8, 45), delay: 900 });
      }
      function tryHop() {
        if (over || hop || fall) return;
        if (idx >= GOAL) return;
        var a = pos(idx), b = pos(idx + 1), d = Math.abs(b.x - a.x);
        hop = { t: 0, from: idx, to: idx + 1, ok: d <= L.reach(idx + 1) };
        api.sfx('hop'); api.haptic('light');
      }
      return {
        debug: function () { var a = pos(idx), b = pos(Math.min(idx + 1, GOAL + 1)); return { idx: idx, score: score, hops: hops, t: t, over: over, done: done, falling: !!fall, hopping: !!hop, dist: Math.abs(b.x - a.x), reach: L.reach(idx + 1), wait: wait, period: L.period(lant[idx]), gold: lant.map(function (l) { return l.gold; }) }; },
        update: function (dt) {
          t += dt; if (msgT > 0) msgT -= dt;
          if (endT > 0) { endT -= dt; if (endT <= 0) finish(); return; }
          if (over) return;
          if (hop) {
            hop.t += dt * 3.2;
            if (hop.t >= 1) {
              var ok = hop.ok; hop = null;
              if (ok) {
                idx++; hops++; var pts = lant[idx].gold ? 3 : 1; score += pts; wait = 0;
                api.sfx(lant[idx].gold ? 'perfect' : 'score'); api.haptic(lant[idx].gold ? 'success' : 'light');
                var F = field(); api.popText('+' + pts, F.cx, F.beam + 90, { color: '#FFE39A', size: 22 });
                if (idx >= GOAL) { done = true; api.celebrate(F.cx, F.beam + 160, ['#FFE39A', '#FF8A65', '#fff']); endT = 1.0; }
              } else { fall = { t: 0 }; api.sfx('bad'); api.haptic('medium'); api.shake(5, .18); msg = 'Too far!'; msgT = 1; endT = 1.1; }
            }
            return;
          }
          if (fall) { fall.t += dt; return; }
          wait += dt;
          if (wait > L.period(lant[idx]) * 3.5) { fall = { t: 0 }; msg = 'Slipped off!'; msgT = 1; api.sfx('bad'); endT = 1.1; }
        },
        down: function () { tryHop(); },
        draw: function (g) {
          var th = api.theme, F = field();
          var here = pos(idx);
          var camX = hop ? U.lerp(pos(hop.from).x, pos(hop.to).x, Math.min(1, hop.t)) : here.x;
          cam = camX;
          // night sky
          var sg = g.createLinearGradient(0, F.top, 0, F.bot); sg.addColorStop(0, '#1B2347'); sg.addColorStop(1, '#34406E');
          g.fillStyle = sg; g.fillRect(0, 0, W, H);
          g.fillStyle = 'rgba(255,255,255,.6)'; for (var s = 0; s < 26; s++) { var sx = (s * 97) % W, sy = F.top + (s * 53) % Math.max(40, F.bot - F.top - 40); U.circle(g, sx, sy, 1.2); g.fill(); }
          var beamY = F.beam;
          g.fillStyle = '#6E5436'; U.rr(g, 0, beamY - 8, W, 12, 4); g.fill();
          var vs = Math.min(1, (F.bot - beamY - 30) / 400);
          function X(wx) { return F.cx + (wx - cam) * vs; }
          for (var k = Math.max(0, idx - 2); k <= Math.min(GOAL + 1, idx + 4); k++) {
            var p = pos(k), x = X(anchorX(k)), lx = X(p.x), ly = beamY + p.y;
            if (x < -120 && lx < -120 || x > W + 120) continue;
            g.strokeStyle = 'rgba(240,230,210,.7)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, beamY + 4); g.lineTo(lx, ly - 16); g.stroke();
            lantern(g, lx, ly, (land ? 46 : 54) * Math.max(.75, vs), lant[k].gold, k === idx + 1 && Math.abs(p.x - here.x) <= L.reach(idx + 1) && !hop);
          }
          // hopper
          var hp = pos(idx), hx = X(hp.x), hy = beamY + hp.y * vs - 26 * Math.max(.75, vs);
          if (hop) {
            var a = pos(hop.from), b = pos(hop.to), q = Math.min(1, hop.t);
            var ax = X(a.x), bx = hop.ok ? X(b.x) : X(a.x) + (X(b.x) - X(a.x)) * .7;
            hx = U.lerp(ax, bx, q); hy = U.lerp(beamY + a.y * vs, beamY + b.y * vs, q) - 26 - Math.sin(q * Math.PI) * 70;
            if (!hop.ok && q > .6) hy += (q - .6) * 300;
          }
          if (fall) { hy += fall.t * fall.t * 900; }
          if (!(fall && fall.t > .9)) hopper(g, hx, hy, 54 * Math.max(.75, vs));
          // HUD
          var shown = Math.min(idx, GOAL);
          if (land) {
            var lx2 = side / 2 + 8;
            U.text(g, U.pl(score, 'point'), lx2, api.safeTop + 90, 24, '#fff', 'center', 900);
            U.text(g, 'Lantern {0} / {1}'.replace('{0}', shown).replace('{1}', GOAL), lx2, api.safeTop + 124, 16, 'rgba(255,255,255,.75)', 'center', 800);
          } else {
            // score starts right of the pause button (ends at x = 56); the lantern counter is right-aligned and shrinks to fit
            var sc = U.pl(score, 'point'), cnt = 'Lantern {0} / {1}'.replace('{0}', shown).replace('{1}', GOAL);
            U.text(g, sc, 64, api.safeTop + 44, 24, '#fff', 'left', 900);
            g.font = U.font(24, 900); var sw = g.measureText(sc).width;
            var room = W - 14 - (64 + sw + 14), cs = 17;
            g.font = U.font(17, 800); while (cs > 11 && g.measureText(cnt).width * cs / 17 > room) cs -= 1;
            U.text(g, cnt, W - 14, api.safeTop + 44, cs, 'rgba(255,255,255,.75)', 'right', 800);
          }
          var line = done ? 'All lanterns hopped!' : fall ? msg : msgT > 0 ? msg : '';
          if (line) U.text(g, line, F.left + F.w / 2, F.bot - 18, 18, done ? '#FFE39A' : '#FFB3A0', 'center', 900);
        }
      };
    }
  });
})();
