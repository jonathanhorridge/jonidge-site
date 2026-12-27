/* Hoopbloom (original hoop-toss game): flick a flower hoop across the garden onto the pegs.
 * Drag back from anywhere and let go to flick; a longer drag throws harder. The wind drifts every throw sideways, and the pegs sway.
 * A hoop that settles around a peg scores the peg's points (near pegs 1, middle 2, far 3); the golden peg counts double.
 * Solo: 8 hoops, total points. 2 players: take turns, 4 hoops each, most points wins. Garden, pegs and hoops drawn in code. */
(function () {
  'use strict';
  var U = MG_U, GW = 600, GH = 1000;
  var L = MG.logic.hoop = {
    GW: GW, GH: GH, FRICTION: .55, WIND_ACC: 45, HOOP_R: 30, PEG_R: 11, START: { x: 300, y: 930 },
    /** pegs for a throw: 5 pegs, one of them golden. [{x, y, pts, gold, amp, spd, ph}] */
    pegs: function (r, k) {
      var rows = [[760, 1], [560, 2], [360, 3]], out = [];
      rows.forEach(function (rw, i) {
        var n = i === 2 ? 1 : 2;
        for (var j = 0; j < n; j++) {
          var x = n === 1 ? 300 + (r() - .5) * 200 : (j === 0 ? 170 : 430) + (r() - .5) * 90;
          out.push({ x: x, y: rw[0] + (r() - .5) * 50, pts: rw[1], gold: false, amp: 8 + r() * 10 + k * 1.5, spd: 1.1 + r() * .9, ph: r() * U.TAU });
        }
      });
      out[Math.floor(r() * out.length)].gold = true;
      return out;
    },
    wind: function (r, k) { return (r() * 2 - 1) * (40 + Math.min(60, k * 8) + r() * 30); },
    pegX: function (p, t) { return p.x + Math.sin(t * p.spd + p.ph) * p.amp; },
    launch: function (dx, dy, maxDrag) {
      var d = Math.sqrt(dx * dx + dy * dy); if (d < 14 || dy >= -4) return null;   // drag back (down) to flick forward (up)
      var pw = Math.min(1, d / maxDrag), sp = 90 + pw * 430;
      var a = Math.atan2(dx, -dy); a = U.clamp(a, -.95, .95);
      return { vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp, power: pw };
    },
    step: function (h, dt, wind) {
      h.x += h.vx * dt; h.y += h.vy * dt; h.vx += wind * L.WIND_ACC / 100 * Math.min(1, L.speed(h) / 160) * dt;   // wind pushes less as the hoop slows, so every throw settles
      var f = Math.pow(L.FRICTION, dt); h.vx *= f; h.vy *= f;
      if (h.x < L.HOOP_R) { h.x = L.HOOP_R; h.vx = Math.abs(h.vx) * .5; }
      if (h.x > GW - L.HOOP_R) { h.x = GW - L.HOOP_R; h.vx = -Math.abs(h.vx) * .5; }
    },
    speed: function (h) { return Math.sqrt(h.vx * h.vx + h.vy * h.vy); },
    /** peg the hoop settled on, or -1 */
    landed: function (h, pegs, t) {
      for (var i = 0; i < pegs.length; i++) { var px = L.pegX(pegs[i], t), d = Math.sqrt((h.x - px) * (h.x - px) + (h.y - pegs[i].y) * (h.y - pegs[i].y)); if (d < L.HOOP_R - L.PEG_R + 4) return i; }
      return -1;
    },
    points: function (p) { return p.pts * (p.gold ? 2 : 1); }
  };
  function hoop(g, x, y, r, col, spin) {
    g.save(); g.translate(x, y); g.rotate(spin || 0);
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = r * .3; g.beginPath(); g.ellipse(2, 4, r, r * .82, 0, 0, U.TAU); g.stroke();
    g.strokeStyle = U.shade(col, -30); g.lineWidth = r * .3; g.beginPath(); g.ellipse(0, 0, r, r * .82, 0, 0, U.TAU); g.stroke();
    g.strokeStyle = col; g.lineWidth = r * .2; g.beginPath(); g.ellipse(0, 0, r, r * .82, 0, 0, U.TAU); g.stroke();
    g.fillStyle = '#FFF4DC'; for (var k = 0; k < 5; k++) { var a = k * U.TAU / 5; U.circle(g, Math.cos(a) * r, Math.sin(a) * r * .82, r * .13); g.fill(); }
    g.restore();
  }
  function peg(g, x, y, s, gold, col) {
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x + 2, y + s * .25, s * .55, s * .25, 0, 0, U.TAU); g.fill();
    g.fillStyle = gold ? '#C9962A' : '#8A5A36'; g.beginPath(); g.ellipse(x, y + s * .12, s * .42, s * .2, 0, 0, U.TAU); g.fill();
    var gr = g.createLinearGradient(x - s * .3, 0, x + s * .3, 0); gr.addColorStop(0, gold ? '#FFE39A' : '#C99A66'); gr.addColorStop(1, gold ? '#D9A63A' : '#7A4E2C');
    g.fillStyle = gr; U.rr(g, x - s * .26, y - s * .95, s * .52, s * 1.05, s * .2); g.fill();
    g.fillStyle = gold ? '#FFF1B8' : '#E2B98A'; g.beginPath(); g.ellipse(x, y - s * .95, s * .26, s * .12, 0, 0, U.TAU); g.fill();
    // little blossom on top
    var fc = gold ? '#FF9F43' : col || '#FF8FB8';
    g.fillStyle = fc; for (var k = 0; k < 5; k++) { var a = -Math.PI / 2 + k * U.TAU / 5; U.circle(g, x + Math.cos(a) * s * .2, y - s * 1.2 + Math.sin(a) * s * .2, s * .15); g.fill(); }
    g.fillStyle = '#FFE39A'; U.circle(g, x, y - s * 1.2, s * .1); g.fill();
  }
  MG.register({
    id: 'hoop', name: 'Hoopbloom', color: '#880E4F', duo: 'pass', duoNote: 'Take turns on the same phone: 4 hoops each.', solo: 'score', soloNote: '8 hoops', countdown: false, batch: 8,
    tagline: 'Flick hoops onto the garden pegs.',
    rules: ['Drag back from anywhere and let go to flick a flower hoop. A longer drag throws harder.', 'The wind drifts every throw sideways. Watch the wind arrow before you flick.', 'The pegs sway from side to side.', 'A hoop that settles around a peg scores: near pegs 1, middle pegs 2, the far peg 3.', 'The golden peg counts double.', 'Solo: 8 hoops, add up your points. 2 players: 4 hoops each, most points wins.'],
    bestFmt: function (v) { return v === 1 ? '1 point' : '{0} points'.replace('{0}', v); },
    icon: function (g, s) {
      g.fillStyle = '#4E8F4A'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      peg(g, s * .5, s * .52, s * .26, true);
      g.strokeStyle = '#FFF4DC'; g.lineWidth = s * .06; g.beginPath(); g.ellipse(s * .5, s * .62, s * .27, s * .12, 0, 0, U.TAU); g.stroke();
      g.strokeStyle = '#FF8FB8'; g.lineWidth = s * .05; g.beginPath(); g.ellipse(s * .28, s * .8, s * .13, s * .06, 0, 0, U.TAU); g.stroke();
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var land = H < 520 && W > H * 1.3;
      var side = land ? Math.min(220, W * .28) : 0;
      var THROWS = duo ? 4 : 8;
      var seeds = []; for (var i = 0; i < 20; i++) seeds.push(Math.floor(rnd() * 1e9) + 1);
      var score = [0, 0], throwsLeft = [THROWS, THROWS], player = 1, turn = 0, phase = duo ? 'pass' : 'aim';
      var pegs = [], wind = 0, h = null, aim = null, t = 0, over = false, endT = 0, landedPeg = -1, rings = [], msg = '', msgT = 0, trail = [];
      function setup() {
        var k = THROWS - throwsLeft[player - 1], R = U.rng(seeds[(duo ? (player - 1) * 8 : 0) + k] + k);
        pegs = L.pegs(R, k); wind = L.wind(R, k); h = null; aim = null; landedPeg = -1; rings = []; trail = []; endT = 0;
      }
      setup();
      function geo() {
        var top = land ? api.safeTop + 8 : api.safeTop + 100, bottom = H - api.safeBottom - (land ? 72 : (H < 640 ? 112 : 100));   // room under the garden for the first-play hint
        var left = land ? side + 10 : 8, wid = W - left - 8;
        // landscape: the garden lies on its side, throw from the left toward the right
        var sc = land ? Math.min(wid / GH, (bottom - top) / GW) : Math.min(wid / GW, (bottom - top) / GH);
        if (land) return { sc: sc, ox: left + (wid - GH * sc) / 2, oy: top + (bottom - top - GW * sc) / 2, top: top, bottom: bottom };
        return { sc: sc, ox: left + (wid - GW * sc) / 2, oy: top + (bottom - top - GH * sc) / 2, top: top, bottom: bottom };
      }
      function sx(G, x, y) { return land ? G.ox + (GH - y) * G.sc : G.ox + x * G.sc; }
      function sy(G, y, x) { return land ? G.oy + x * G.sc : G.oy + y * G.sc; }
      /** screen drag (dx, dy = pull) -> throw-space drag used by L.launch (forward = up in throw space) */
      function pull(dx, dy) { return land ? { dx: -dy, dy: -dx } : { dx: dx, dy: dy }; }
      function maxDrag() { return Math.min(W, H) * (land ? .5 : .38); }
      function nextTurn() {
        if (duo) {
          if (player === 1 && throwsLeft[1] > 0) { player = 2; phase = 'pass'; setup(); phase = 'pass'; return; }
          if (player === 2 && throwsLeft[0] > 0) { player = 1; phase = 'pass'; setup(); phase = 'pass'; return; }
          if (throwsLeft[0] > 0 || throwsLeft[1] > 0) { player = throwsLeft[0] > 0 ? 1 : 2; phase = 'pass'; setup(); phase = 'pass'; return; }
          over = true; var a = score[0], b = score[1];
          api.end({ winner: a > b ? 1 : b > a ? 2 : 0, detail: '{0} – {1} points'.replace('{0}', a).replace('{1}', b), delay: 500 }); return;
        }
        if (throwsLeft[0] <= 0) {
          over = true; var s = score[0];
          api.end({ score: s, title: s === 1 ? '1 point' : '{0} points'.replace('{0}', s), detail: '8 hoops thrown', coins: U.clamp(8 + s * 1.4, 8, 45), delay: 500 }); return;
        }
        setup(); phase = 'aim';
      }
      function settle() {
        phase = 'settle'; endT = 0;
        landedPeg = L.landed(h, pegs, t);
        if (landedPeg >= 0) {
          var p = pegs[landedPeg], pts = L.points(p); score[player - 1] += pts; rings.push({ i: landedPeg, col: player === 1 ? U.P1 : U.P2 });
          var G = geo(); api.sfx(p.gold ? 'perfect' : 'score'); api.haptic(p.gold ? 'success' : 'medium');
          api.popText(pts === 1 ? '+1' : '+' + pts, sx(G, L.pegX(p, t), p.y), sy(G, p.y, L.pegX(p, t)) - 50 * G.sc, { color: p.gold ? '#FFE39A' : '#fff', size: 28 });
          if (p.gold) api.celebrate(sx(G, L.pegX(p, t), p.y), sy(G, p.y, L.pegX(p, t)), ['#FFE39A', '#FF9F43', '#fff']);
        } else { api.sfx('soft'); msg = h.y < 40 ? 'Too far!' : 'Missed'; msgT = 1.2; }
      }
      return {
        debug: function () { var G = geo(); return { score: score.slice(), throwsLeft: throwsLeft.slice(), player: player, phase: phase, wind: wind, pegs: pegs.map(function (p) { return { x: L.pegX(p, t), y: p.y, pts: p.pts, gold: p.gold }; }), h: h, over: over, sc: G.sc, ox: G.ox, oy: G.oy, land: land, t: t, THROWS: THROWS }; },
        update: function (dt) {
          t += dt; if (msgT > 0) msgT -= dt; if (over) return;
          if (phase === 'fly' && h) {
            var n = 4, hh = dt / n;
            for (var k = 0; k < n; k++) L.step(h, hh, wind); h.flyT += dt;
            trail.push({ x: h.x, y: h.y }); if (trail.length > 14) trail.shift();
            h.spin += dt * 6;
            if (h.y < -L.HOOP_R || h.flyT > 8) { settle(); return; }
            if (L.speed(h) < 22) settle();
          } else if (phase === 'settle') {
            endT += dt; if (endT > 1.3) { throwsLeft[player - 1]--; nextTurn(); }
          }
        },
        down: function (id, x, y) {
          if (over) return;
          if (phase === 'pass') { phase = 'aim'; api.sfx('tap'); return; }
          if (phase !== 'aim' || aim) return;
          aim = { id: id, x0: x, y0: y, x: x, y: y };
        },
        move: function (id, x, y) { if (aim && aim.id === id) { aim.x = x; aim.y = y; } },
        up: function (id, x, y) {
          if (!aim || aim.id !== id) return;
          var pl = pull(aim.x0 - aim.x, aim.y0 - aim.y), dx = pl.dx, dy = pl.dy; aim = null;
          var G = geo(), v = L.launch(dx, dy, maxDrag());
          if (!v) { api.sfx('soft'); return; }
          h = { x: L.START.x, y: L.START.y, vx: v.vx, vy: v.vy, spin: 0, flyT: 0 };
          phase = 'fly'; api.sfx('whoosh'); api.haptic(v.power > .8 ? 'medium' : 'light');
        },
        draw: function (g) {
          var th = api.theme, G = geo(), pc = player === 1 ? U.P1 : U.P2;
          var thrown = THROWS - throwsLeft[player - 1] + (phase === 'settle' ? 0 : 1), shown = Math.min(THROWS, thrown);
          var wtxt = Math.abs(wind) < 12 ? 'Calm' : (wind < 0 ? '← ' : '→ ') + (Math.abs(wind) < 55 ? 'Light wind' : Math.abs(wind) < 95 ? 'Wind' : 'Strong wind');
          if (land) {
            var lx = side / 2 + 8;
            U.text(g, duo ? 'Player ' + player : 'Points ' + score[0], lx, api.safeTop + 80, 24, duo ? pc : th.ink, 'center', 900);
            if (duo) U.text(g, score[0] + ' – ' + score[1], lx, api.safeTop + 112, 18, th.ink, 'center', 900);
            U.text(g, 'Hoop {0} / {1}'.replace('{0}', shown).replace('{1}', THROWS), lx, api.safeTop + (duo ? 142 : 114), 16, th.soft, 'center', 800);
            U.text(g, wtxt, lx, api.safeTop + (duo ? 176 : 150), 16, '#CFEFFF', 'center', 800);
          } else {
            U.text(g, duo ? 'Player ' + player + ' · ' + score[player - 1] : 'Points ' + score[0], Math.max(W * .33, 118), api.safeTop + 44, 22, duo ? pc : th.ink, 'center', 900);
            U.text(g, 'Hoop {0} / {1}'.replace('{0}', shown).replace('{1}', THROWS), W * .76, api.safeTop + 44, 16, th.soft, 'center', 800);
            U.text(g, wtxt, W / 2, api.safeTop + 78, 16, '#CFEFFF', 'center', 800);
          }
          // garden
          var gx = sx(G, 0, GH), gy = sy(G, 0, 0), gw = (land ? GH : GW) * G.sc, gh = (land ? GW : GH) * G.sc;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, gx - 6, gy - 2, gw + 12, gh + 12, 18); g.fill();
          var gg = g.createLinearGradient(0, gy, 0, gy + gh); gg.addColorStop(0, '#5DAA55'); gg.addColorStop(1, '#3F8444');
          g.fillStyle = gg; U.rr(g, gx - 6, gy - 6, gw + 12, gh + 12, 18); g.fill();
          g.fillStyle = 'rgba(255,255,255,.05)'; for (var s = 0; s < 10; s++) if (s % 2) { if (land) g.fillRect(gx + s * gw / 10, gy, gw / 10, gh); else g.fillRect(gx, gy + s * gh / 10, gw, gh / 10); }
          // flower beds along the edges
          for (s = 0; s < 9; s++) [0, 1].forEach(function (q) { var fx, fy; if (land) { fx = gx + gw * (s + .5) / 9; fy = q ? gy + gh - 10 : gy + 10; } else { fx = q ? gx + gw - 10 : gx + 10; fy = gy + gh * (s + .5) / 9; } g.fillStyle = (s + q) % 3 === 0 ? '#FFD1E3' : (s + q) % 3 === 1 ? '#FFE39A' : '#E3D4FF'; U.circle(g, fx, fy, 5 * Math.max(.7, G.sc * 1.4)); g.fill(); });
          // throwing mat
          g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); if (land) g.ellipse(sx(G, L.START.x, L.START.y) - 8 * G.sc, sy(G, L.START.y, L.START.x), 22 * G.sc, 70 * G.sc, 0, 0, U.TAU); else g.ellipse(sx(G, L.START.x, L.START.y), sy(G, L.START.y, L.START.x) + 8 * G.sc, 70 * G.sc, 22 * G.sc, 0, 0, U.TAU); g.fill();
          // pegs (far first)
          var order = pegs.map(function (p, i) { return i; }).sort(function (a, b) { return pegs[a].y - pegs[b].y; });
          order.forEach(function (i) {
            var p = pegs[i], px = sx(G, L.pegX(p, t), p.y), py = sy(G, p.y, L.pegX(p, t));
            peg(g, px, py, 34 * G.sc * 1.15, p.gold);
            U.text(g, String(L.points(p)), px, py + 24 * G.sc, Math.max(11, 17 * G.sc), p.gold ? '#FFE39A' : '#F2FFE8', 'center', 900);
            rings.forEach(function (rg) { if (rg.i === i) hoop(g, px, py + 6 * G.sc, L.HOOP_R * G.sc, rg.col, 0); });
          });
          trail.forEach(function (q, j) { g.fillStyle = 'rgba(255,255,255,' + (j / trail.length * .3) + ')'; U.circle(g, sx(G, q.x, q.y), sy(G, q.y, q.x), 4 * G.sc); g.fill(); });
          if (h && !(phase === 'settle' && landedPeg >= 0)) hoop(g, sx(G, h.x, h.y), sy(G, h.y, h.x), L.HOOP_R * G.sc, pc, h.spin * .2);
          if (!h && (phase === 'aim' || phase === 'pass')) hoop(g, sx(G, L.START.x, L.START.y), sy(G, L.START.y, L.START.x), L.HOOP_R * G.sc, pc, 0);
          if (aim) {
            var pl = pull(aim.x0 - aim.x, aim.y0 - aim.y), dx = pl.dx, dy = pl.dy, v = L.launch(dx, dy, maxDrag());
            if (v) {
              var hx = sx(G, L.START.x, L.START.y), hy = sy(G, L.START.y, L.START.x), len = 50 + v.power * 150;
              g.setLineDash([6, 8]); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, hy);
              var ang = land ? Math.atan2(v.vx, -v.vy) : Math.atan2(v.vy, v.vx); g.lineTo(hx + Math.cos(ang) * len, hy + Math.sin(ang) * len); g.stroke(); g.setLineDash([]);
              var bx = land ? side + (W - side) / 2 : W / 2, by = land ? H - api.safeBottom - 16 : H - api.safeBottom - 44;
              g.fillStyle = 'rgba(0,0,0,.3)'; U.rr(g, bx - 80, by, 160, 12, 6); g.fill(); g.fillStyle = v.power > .85 ? '#FF6F61' : '#FFC94A'; U.rr(g, bx - 80, by, 160 * v.power, 12, 6); g.fill();
            }
          }
          if (msgT > 0 && !land) U.text(g, msg, sx(G, 300, 860), sy(G, 860, 300), 22, '#fff', 'center', 900);
          if (phase === 'pass' && !over) { g.fillStyle = 'rgba(0,0,0,.66)'; g.fillRect(0, 0, W, H); U.text(g, 'Player {0} · hoop {1}'.replace('{0}', player).replace('{1}', THROWS - throwsLeft[player - 1] + 1), W / 2, H / 2 - 20, 30, pc, 'center', 900); U.text(g, 'Your turn · tap when ready', W / 2, H / 2 + 22, 16, '#fff', 'center', 700); }
        }
      };
    }
  });
})();
