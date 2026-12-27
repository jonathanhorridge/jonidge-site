/* Curlpond (original stone-sliding game on a frozen pond): drag back from anywhere and let go to slide a smooth stone toward the target rings.
 * The stone slowly curls to one side as it glides. Hold anywhere while it slides to sweep: sweeping keeps it straighter and lets it glide farther.
 * Where the stone stops scores by the ring it rests in: 5 in the middle, then 3, 2 and 1.
 * Solo: 5 stones, total points. 2 players: take turns, 3 stones each, most points wins. Ice, rings and stones drawn in code. */
(function () {
  'use strict';
  var U = MG_U, PW = 600, PL = 1000;
  var L = MG.logic.curl = {
    PW: PW, PL: PL, HOUSE: { x: 300, y: 230 }, RINGS: [34, 72, 112, 152], POINTS: [5, 3, 2, 1], STONE_R: 26,
    START: { x: 300, y: 920 }, FRICTION: 62, CURL: 16,
    launch: function (dx, dy, maxDrag) {
      var d = Math.sqrt(dx * dx + dy * dy); if (d < 14 || dy >= -4) return null;   // drag back (down) to slide forward (up)
      var pw = Math.min(1, d / maxDrag), sp = 230 + pw * 330;
      var a = Math.atan2(dx, -dy); a = U.clamp(a, -.5, .5);
      return { vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp, power: pw };
    },
    /** s = {x, y, vx, vy, spin}; sweeping reduces curl and friction */
    step: function (s, dt, sweep) {
      var sp = Math.sqrt(s.vx * s.vx + s.vy * s.vy); if (sp <= 0) return;
      var fr = L.FRICTION * (sweep ? .62 : 1), dec = Math.min(sp, fr * dt);
      s.vx -= s.vx / sp * dec; s.vy -= s.vy / sp * dec;
      // curl grows as the stone slows
      var slow = 1 - Math.min(1, sp / 560), c = L.CURL * (.35 + slow) * (sweep ? .18 : 1) * s.spin;
      var nx = -s.vy / sp, ny = s.vx / sp;
      s.vx += nx * c * dt; s.vy += ny * c * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.x < L.STONE_R) { s.x = L.STONE_R; s.vx = Math.abs(s.vx) * .4; }
      if (s.x > PW - L.STONE_R) { s.x = PW - L.STONE_R; s.vx = -Math.abs(s.vx) * .4; }
    },
    speed: function (s) { return Math.sqrt(s.vx * s.vx + s.vy * s.vy); },
    /** points for a stone resting at (x, y); the stone counts if any part of it touches the ring */
    score: function (x, y) {
      if (y > PL + L.STONE_R || y < -L.STONE_R) return 0;
      var d = Math.sqrt((x - L.HOUSE.x) * (x - L.HOUSE.x) + (y - L.HOUSE.y) * (y - L.HOUSE.y));
      for (var i = 0; i < L.RINGS.length; i++) if (d <= L.RINGS[i] + L.STONE_R * .6) return L.POINTS[i];
      return 0;
    }
  };
  function stone(g, x, y, r, col, rot) {
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x + 2, y + 4, r, r * .9, 0, 0, U.TAU); g.fill();
    var gr = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); gr.addColorStop(0, '#E6E1D6'); gr.addColorStop(1, '#9A938A');
    g.fillStyle = gr; U.circle(g, x, y, r); g.fill(); g.strokeStyle = '#6E675E'; g.lineWidth = 2; g.stroke();
    g.save(); g.translate(x, y); g.rotate(rot || 0);
    g.fillStyle = col; U.circle(g, 0, 0, r * .55); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = Math.max(2, r * .14); g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * .3, 0); g.lineTo(r * .3, 0); g.stroke();
    g.fillStyle = '#5A4632'; U.rr(g, -r * .1, -r * .62, r * .2, r * .5, r * .08); g.fill();
    g.restore();
  }
  MG.register({
    id: 'curl', name: 'Curlpond', color: '#1A237E', duo: 'pass', duoNote: 'Take turns on the same phone: 3 stones each.', solo: 'score', soloNote: '5 stones', countdown: false, batch: 8,
    tagline: 'Slide the stone into the rings.',
    rules: ['Drag back from anywhere and let go to slide a stone toward the target rings. A longer drag slides it harder.', 'The stone slowly curls to one side as it glides. The arrow shows which way.', 'Hold anywhere while the stone slides to sweep: sweeping keeps it straighter and lets it glide farther.', 'Where the stone stops scores by the ring it rests in: 5 in the middle, then 3, 2 and 1.', 'Solo: 5 stones, add up your points. 2 players: 3 stones each, most points wins.'],
    bestFmt: function (v) { return v === 1 ? '1 point' : '{0} points'.replace('{0}', v); },
    icon: function (g, s) {
      g.fillStyle = '#BFE3F2'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      [[.34, '#5B8FD6'], [.24, '#F4FBFF'], [.14, '#E2574C']].forEach(function (q) { g.fillStyle = q[1]; U.circle(g, s * .56, s * .4, s * q[0]); g.fill(); });
      stone(g, s * .36, s * .72, s * .13, '#3E6FD8', 0);
      g.strokeStyle = 'rgba(60,90,140,.6)'; g.lineWidth = s * .02; g.setLineDash([s * .03, s * .03]); g.beginPath(); g.moveTo(s * .36, s * .6); g.quadraticCurveTo(s * .4, s * .5, s * .52, s * .44); g.stroke(); g.setLineDash([]);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var land = H < 520 && W > H * 1.3;
      var side = land ? Math.min(220, W * .28) : 0;
      var STONES = duo ? 3 : 5;
      var score = [0, 0], left = [STONES, STONES], player = 1, phase = duo ? 'pass' : 'aim';
      var st = null, aim = null, sweep = {}, sweeping = false, t = 0, over = false, endT = 0, spin = rnd() < .5 ? -1 : 1, lastPts = null, trail = [], rests = [], msg = '';
      function geo() {
        var top = land ? api.safeTop + 8 : api.safeTop + 100, bottom = H - api.safeBottom - (land ? 72 : (H < 640 ? 112 : 100));   // room under the pond for the first-play hint
        var left = land ? side + 10 : 8, wid = W - left - 8;
        var sc = land ? Math.min(wid / PL, (bottom - top) / PW) : Math.min(wid / PW, (bottom - top) / PL);
        if (land) return { sc: sc, ox: left + (wid - PL * sc) / 2, oy: top + (bottom - top - PW * sc) / 2 };
        return { sc: sc, ox: left + (wid - PW * sc) / 2, oy: top + (bottom - top - PL * sc) / 2 };
      }
      function sx(G, x, y) { return land ? G.ox + (PL - y) * G.sc : G.ox + x * G.sc; }
      function sy(G, y, x) { return land ? G.oy + x * G.sc : G.oy + y * G.sc; }
      function pull(dx, dy) { return land ? { dx: -dy, dy: -dx } : { dx: dx, dy: dy }; }
      function maxDrag() { return Math.min(W, H) * (land ? .5 : .38); }
      function setup() { st = null; aim = null; sweep = {}; sweeping = false; trail = []; endT = 0; lastPts = null; spin = rnd() < .5 ? -1 : 1; }
      setup();
      function nextTurn() {
        rests = [];
        if (duo) {
          if (left[0] <= 0 && left[1] <= 0) { over = true; var a = score[0], b = score[1]; api.end({ winner: a > b ? 1 : b > a ? 2 : 0, detail: '{0} – {1} points'.replace('{0}', a).replace('{1}', b), delay: 500 }); return; }
          player = player === 1 ? 2 : 1; if (left[player - 1] <= 0) player = player === 1 ? 2 : 1;
          phase = 'pass'; setup(); phase = 'pass'; return;
        }
        if (left[0] <= 0) { over = true; var s = score[0]; api.end({ score: s, title: s === 1 ? '1 point' : '{0} points'.replace('{0}', s), detail: '5 stones slid', coins: U.clamp(8 + s * 1.5, 8, 45), delay: 500 }); return; }
        setup(); phase = 'aim';
      }
      function settle() {
        phase = 'settle'; endT = 0;
        var out = st.y < -L.STONE_R || st.y > PL + 10;
        var pts = out ? 0 : L.score(st.x, st.y); lastPts = pts; score[player - 1] += pts;
        var G = geo();
        if (pts > 0) { api.sfx(pts === 5 ? 'perfect' : 'score'); api.haptic(pts >= 3 ? 'success' : 'medium'); api.popText('+' + pts, sx(G, st.x, st.y), sy(G, st.y, st.x) - 40 * G.sc, { color: pts === 5 ? '#FFE39A' : '#fff', size: 28 }); if (pts === 5) api.celebrate(sx(G, st.x, st.y), sy(G, st.y, st.x), ['#FFE39A', '#E2574C', '#fff']); }
        else { api.sfx('soft'); msg = st.y < L.HOUSE.y - 200 ? 'Too far!' : 'No ring'; }
        rests.push({ x: st.x, y: st.y, col: player === 1 ? U.P1 : U.P2 });
        left[player - 1]--;
      }
      return {
        debug: function () { var G = geo(); return { score: score.slice(), left: left.slice(), player: player, phase: phase, st: st, spin: spin, sweeping: sweeping, over: over, sc: G.sc, ox: G.ox, oy: G.oy, land: land, lastPts: lastPts, STONES: STONES, house: L.HOUSE }; },
        update: function (dt) {
          t += dt; if (over) return;
          sweeping = Object.keys(sweep).length > 0;
          if (phase === 'slide' && st) {
            var n = 4, hh = dt / n;
            for (var k = 0; k < n; k++) L.step(st, hh, sweeping);
            st.rot += dt * 2 * st.spin;
            trail.push({ x: st.x, y: st.y }); if (trail.length > 30) trail.shift();
            if (sweeping && Math.floor(t * 12) !== Math.floor((t - dt) * 12)) api.sfx('soft');
            if (st.y < -L.STONE_R - 10) { settle(); return; }
            if (L.speed(st) < 6) settle();
          } else if (phase === 'settle') { endT += dt; if (endT > 1.4) nextTurn(); }
        },
        down: function (id, x, y) {
          if (over) return;
          if (phase === 'pass') { phase = 'aim'; api.sfx('tap'); return; }
          if (phase === 'slide') { sweep[id] = 1; api.haptic('light'); return; }
          if (phase !== 'aim' || aim) return;
          aim = { id: id, x0: x, y0: y, x: x, y: y };
        },
        move: function (id, x, y) { if (aim && aim.id === id) { aim.x = x; aim.y = y; } },
        up: function (id, x, y) {
          if (sweep[id]) { delete sweep[id]; return; }
          if (!aim || aim.id !== id) return;
          var pl = pull(aim.x0 - aim.x, aim.y0 - aim.y); aim = null;
          var v = L.launch(pl.dx, pl.dy, maxDrag());
          if (!v) { api.sfx('soft'); return; }
          st = { x: L.START.x, y: L.START.y, vx: v.vx, vy: v.vy, spin: spin, rot: 0 };
          phase = 'slide'; api.sfx('whoosh'); api.haptic(v.power > .8 ? 'medium' : 'light');
        },
        draw: function (g) {
          var th = api.theme, G = geo(), pc = player === 1 ? U.P1 : U.P2;
          var used = STONES - left[player - 1], shown = Math.min(STONES, used + (phase === 'settle' ? 0 : 1));
          if (phase === 'settle') shown = Math.min(STONES, used);
          var curlTxt = spin < 0 ? (land ? 'Curls up ↑' : 'Curls left ←') : (land ? 'Curls down ↓' : 'Curls right →');
          if (land) {
            var lx = side / 2 + 8;
            U.text(g, duo ? 'Player ' + player : 'Points ' + score[0], lx, api.safeTop + 80, 24, duo ? pc : th.ink, 'center', 900);
            if (duo) U.text(g, score[0] + ' – ' + score[1], lx, api.safeTop + 112, 18, th.ink, 'center', 900);
            U.text(g, 'Stone {0} / {1}'.replace('{0}', shown).replace('{1}', STONES), lx, api.safeTop + (duo ? 142 : 114), 16, th.soft, 'center', 800);
            U.text(g, curlTxt, lx, api.safeTop + (duo ? 176 : 150), 16, '#CFEFFF', 'center', 800);
          } else {
            U.text(g, duo ? 'Player ' + player + ' · ' + score[player - 1] : 'Points ' + score[0], Math.max(W * .33, 118), api.safeTop + 44, 22, duo ? pc : th.ink, 'center', 900);
            U.text(g, 'Stone {0} / {1}'.replace('{0}', shown).replace('{1}', STONES), W * .76, api.safeTop + 44, 16, th.soft, 'center', 800);
            U.text(g, curlTxt, W / 2, api.safeTop + 78, 16, '#CFEFFF', 'center', 800);
          }
          // ice
          var x0 = sx(G, 0, PL), y0 = sy(G, 0, 0), w = (land ? PL : PW) * G.sc, h = (land ? PW : PL) * G.sc;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, x0 - 6, y0 - 2, w + 12, h + 12, 18); g.fill();
          var ig = g.createLinearGradient(0, y0, 0, y0 + h); ig.addColorStop(0, '#D8F0FA'); ig.addColorStop(1, '#B4DDF0');
          g.fillStyle = ig; U.rr(g, x0 - 6, y0 - 6, w + 12, h + 12, 18); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5;
          for (var k = 0; k < 7; k++) { var fx = x0 + w * ((k * .37) % 1), fy = y0 + h * ((k * .61) % 1); g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + 30 * G.sc + 8, fy + 12); g.lineTo(fx + 50 * G.sc + 10, fy + 4); g.stroke(); }
          // centre line and hog lines
          g.strokeStyle = 'rgba(70,110,160,.35)'; g.lineWidth = 2;
          function line(yw) { g.beginPath(); g.moveTo(sx(G, 0, yw), sy(G, yw, 0)); g.lineTo(sx(G, PW, yw), sy(G, yw, PW)); g.stroke(); }
          if (land) { g.beginPath(); g.moveTo(sx(G, PW / 2, 0), sy(G, 0, PW / 2)); g.lineTo(sx(G, PW / 2, PL), sy(G, PL, PW / 2)); g.stroke(); } else { g.beginPath(); g.moveTo(sx(G, PW / 2, 0), sy(G, 0, PW / 2)); g.lineTo(sx(G, PW / 2, PL), sy(G, PL, PW / 2)); g.stroke(); }
          line(420); line(860);
          // rings
          var hx = sx(G, L.HOUSE.x, L.HOUSE.y), hy = sy(G, L.HOUSE.y, L.HOUSE.x);
          [['#5B8FD6', 3], ['#F8FCFF', 2], ['#E2574C', 1], ['#FFF1B8', 0]].forEach(function (q) { g.fillStyle = q[0]; U.circle(g, hx, hy, L.RINGS[q[1]] * G.sc); g.fill(); });
          g.strokeStyle = 'rgba(150,110,30,.5)'; g.lineWidth = 1.5; U.circle(g, hx, hy, L.RINGS[0] * G.sc); g.stroke();
          g.strokeStyle = 'rgba(40,60,100,.35)'; g.lineWidth = 1.5; L.RINGS.forEach(function (r) { U.circle(g, hx, hy, r * G.sc); g.stroke(); });
          // start mark
          g.strokeStyle = 'rgba(70,110,160,.45)'; g.lineWidth = 2; U.circle(g, sx(G, L.START.x, L.START.y), sy(G, L.START.y, L.START.x), 36 * G.sc); g.stroke();
          trail.forEach(function (q, j) { g.fillStyle = 'rgba(90,130,180,' + (j / trail.length * .25) + ')'; U.circle(g, sx(G, q.x, q.y), sy(G, q.y, q.x), 6 * G.sc); g.fill(); });
          rests.forEach(function (r) { if (r.y > -L.STONE_R) stone(g, sx(G, r.x, r.y), sy(G, r.y, r.x), L.STONE_R * G.sc, r.col, 0); });
          if (!st && (phase === 'aim' || phase === 'pass')) stone(g, sx(G, L.START.x, L.START.y), sy(G, L.START.y, L.START.x), L.STONE_R * G.sc, pc, 0);
          if (st && phase === 'slide') {
            stone(g, sx(G, st.x, st.y), sy(G, st.y, st.x), L.STONE_R * G.sc, pc, st.rot);
            if (sweeping) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; for (var q = 0; q < 3; q++) { var a0 = t * 10 + q * 2; g.beginPath(); g.arc(sx(G, st.x, st.y), sy(G, st.y, st.x), L.STONE_R * G.sc + 8 + q * 5, a0, a0 + 1.2); g.stroke(); } }
          }
          if (aim) {
            var pl = pull(aim.x0 - aim.x, aim.y0 - aim.y), v = L.launch(pl.dx, pl.dy, maxDrag());
            if (v) {
              var ax = sx(G, L.START.x, L.START.y), ay = sy(G, L.START.y, L.START.x), len = 50 + v.power * 150;
              var ang = land ? Math.atan2(v.vx, -v.vy) : Math.atan2(v.vy, v.vx);
              g.setLineDash([6, 8]); g.strokeStyle = 'rgba(40,70,120,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + Math.cos(ang) * len, ay + Math.sin(ang) * len); g.stroke(); g.setLineDash([]);
              var bx = land ? side + (W - side) / 2 : W / 2, by = land ? H - api.safeBottom - 16 : H - api.safeBottom - 44;
              g.fillStyle = 'rgba(0,0,0,.3)'; U.rr(g, bx - 80, by, 160, 12, 6); g.fill(); g.fillStyle = v.power > .85 ? '#FF6F61' : '#FFC94A'; U.rr(g, bx - 80, by, 160 * v.power, 12, 6); g.fill();
            }
          }
          if (phase === 'pass' && !over) { g.fillStyle = 'rgba(0,0,0,.66)'; g.fillRect(0, 0, W, H); U.text(g, 'Player {0} · stone {1}'.replace('{0}', player).replace('{1}', STONES - left[player - 1] + 1), W / 2, H / 2 - 20, 30, pc, 'center', 900); U.text(g, 'Your turn · tap when ready', W / 2, H / 2 + 22, 16, '#fff', 'center', 700); }
          var hintLine = phase === 'slide' ? (sweeping ? 'Sweeping!' : 'Hold to sweep') : phase === 'settle' && lastPts === 0 ? msg : '';
          if (hintLine) U.text(g, hintLine, land ? sx(G, 300, 640) : W / 2, land ? sy(G, 640, 300) : sy(G, 640, 300), 18, sweeping ? '#2F6F95' : '#3E5C80', 'center', 900);
        }
      };
    }
  });
})();
