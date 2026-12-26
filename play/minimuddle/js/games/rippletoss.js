/* Rippletoss (original stone-skipping game): drag back from anywhere and let go to skim a flat stone across the pond.
 * A shallow, fast landing skips off the water; a steep or slow one plops in. Lily pads give a springy bonus skip.
 * Solo: 5 throws, total points. 2 players: take turns, 3 throws each, most points wins. All art drawn in code. */
(function () {
  'use strict';
  var U = MG_U;
  var L = MG.logic.ripple = {
    G: 1500,            // gravity px/s^2 (world units: pond is 1000 units wide)
    SKIP_ANGLE: 24,     // degrees from the water: flatter than this can skip
    SKIP_SPEED: 230,    // minimum speed (units/s) to skip
    MAX_SKIPS: 14,
    /** launch from a drag (dx, dy = pull vector, opposite to the throw), returns velocity or null for a too-short drag */
    launch: function (dx, dy, maxDrag) {
      var d = Math.sqrt(dx * dx + dy * dy); if (d < 14 || dx <= 0) return null;
      var pw = Math.min(1, d / maxDrag), sp = 420 + pw * 760, a = Math.atan2(dy, dx);
      a = U.clamp(a, -45 * Math.PI / 180, 45 * Math.PI / 180);   // steep up or steep down both plop
      return { vx: Math.cos(a) * sp, vy: -Math.sin(a) * sp, power: pw, angle: a };
    },
    /** resolve a water touch: returns 'skip' or 'sink' and updates the stone */
    touch: function (s) {
      var sp = Math.sqrt(s.vx * s.vx + s.vy * s.vy), ang = Math.atan2(s.vy, Math.abs(s.vx)) * 180 / Math.PI;
      if (s.vy > 0 && ang < L.SKIP_ANGLE && sp > L.SKIP_SPEED && s.vx > 0 && s.skips < L.MAX_SKIPS) {
        s.vy = -s.vy * .5; s.vx *= .82; s.skips++; return 'skip';
      }
      return 'sink';
    },
    /** lily pads for a throw: [{x, w}] in world units, from the seeded rng */
    pads: function (r, n) {
      var out = [], x = 170;
      for (var i = 0; i < n; i++) { x += 170 + r() * 150; out.push({ x: x, w: 70 + r() * 18, hit: false }); }
      return out;
    }
  };
  function stone(g, x, y, s, rot, col) {
    g.save(); g.translate(x, y); g.rotate(rot || 0);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(2, 3, s, s * .42, 0, 0, U.TAU); g.fill();
    var gr = g.createLinearGradient(0, -s * .4, 0, s * .4); gr.addColorStop(0, '#D8D2C4'); gr.addColorStop(1, '#8E877A');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, s, s * .42, 0, 0, U.TAU); g.fill();
    g.strokeStyle = col || '#5E584C'; g.lineWidth = Math.max(1.5, s * .1); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-s * .3, -s * .12, s * .3, s * .1, 0, 0, U.TAU); g.fill();
    g.restore();
  }
  function pad(g, x, y, w, glow) {
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x + 2, y + 4, w / 2, w * .2, 0, 0, U.TAU); g.fill();
    g.fillStyle = glow ? '#B4F0A0' : '#7ED07A'; g.beginPath(); g.ellipse(x, y, w / 2, w * .2, 0, 0, U.TAU); g.fill(); g.strokeStyle = '#3E8A4E'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#4C9A58'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * .5, y - w * .06); g.lineTo(x + w * .42, y + w * .12); g.closePath(); g.fill();
    g.fillStyle = '#FFB3D1'; U.circle(g, x - w * .12, y - w * .1, w * .08); g.fill();
  }
  MG.register({
    id: 'ripple', name: 'Rippletoss', color: '#FF9900', duo: 'pass', duoNote: 'Take turns on the same phone: 3 throws each.', solo: 'score', soloNote: '5 throws', countdown: false, batch: 5,
    tagline: 'Skim the stone, count the skips.',
    rules: ['Drag back from anywhere and let go to throw. Longer drag, harder throw.', 'A flat, fast landing skips off the water. A steep or slow one plops in.', 'Land on a lily pad for a springy bonus skip worth 2.', 'Solo: 5 throws, add up your points. 2 players: 3 throws each, most points wins.'],
    bestFmt: function (v) { return v === 1 ? '1 point' : '{0} points'.replace('{0}', v); },
    icon: function (g, s) {
      g.fillStyle = '#3E86B5'; U.rr(g, s * .08, s * .58, s * .84, s * .3, s * .06); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = s * .025; g.setLineDash([s * .05, s * .05]); g.beginPath(); g.moveTo(s * .14, s * .5); g.quadraticCurveTo(s * .3, s * .2, s * .44, s * .58); g.quadraticCurveTo(s * .56, s * .36, s * .68, s * .58); g.quadraticCurveTo(s * .76, s * .46, s * .84, s * .58); g.stroke(); g.setLineDash([]);
      [.44, .68, .84].forEach(function (x) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(s * x, s * .6, s * .06, s * .02, 0, 0, U.TAU); g.stroke(); });
      stone(g, s * .2, s * .42, s * .11, -.3);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, r = api.rng;
      var waterY = Math.round(H * .64), shoreX = W * .2, scale = W / 390;   // world->screen: x grows with screen width
      var THROWS = duo ? 3 : 5;
      var player = 1, throwsLeft = [THROWS, THROWS], pts = [0, 0], phase = duo ? 'pass' : 'aim', aim = null, st = null, pads = [], rings = [], trail = [];
      var cam = 0, msg = '', msgT = 0, over = false, endT = 0, lastThrow = 0, t = 0, best = 0;
      function wx(x) { return shoreX + (x - cam) * scale; }
      function newThrow() { st = null; aim = null; cam = 0; trail = []; pads = L.pads(r, 3); msg = ''; }
      function throwIt(v) {
        st = { x: 0, y: -6, vx: v.vx, vy: v.vy, skips: 0, bonus: 0, rot: -.3, done: false };
        phase = 'fly'; api.sfx('whoosh'); api.haptic(v.power > .75 ? 'medium' : 'light');
      }
      function finishThrow() {
        var p = st.skips + st.bonus * 2; lastThrow = p; pts[player - 1] += p; throwsLeft[player - 1]--; best = Math.max(best, p);
        msg = st.skips === 0 ? 'Plop! No skip' : st.bonus ? (st.skips === 1 ? '1 skip + {0} lily · +{1}' : '{0} skips + {1} lily · +{2}').replace('{0}', st.skips === 1 ? st.bonus : st.skips).replace('{1}', st.skips === 1 ? p : st.bonus).replace('{2}', p) : (st.skips === 1 ? '1 skip · +{0}' : '{0} skips · +{1}').replace('{0}', st.skips === 1 ? p : st.skips).replace('{1}', p);
        phase = 'result'; endT = 0; api.popText('+' + p, W / 2, waterY - 90, { color: p ? '#FFE39A' : '#FFB3A8', size: 34 });
      }
      function nextTurn() {
        var doneAll = throwsLeft[0] === 0 && throwsLeft[1] === 0;
        if (duo) {
          if (doneAll) { over = true; var w = pts[0] > pts[1] ? 1 : pts[1] > pts[0] ? 2 : 0; if (w) api.celebrate(W / 2, waterY - 60, w === 1 ? U.P1 : U.P2);
            api.end({ winner: w, detail: '{0} – {1} points'.replace('{0}', pts[0]).replace('{1}', pts[1]), delay: 700 }); return; }
          player = 3 - player;
          newThrow(); phase = 'pass'; return;
        }
        if (throwsLeft[0] === 0) { over = true; var sc = pts[0]; if (sc >= 12) api.celebrate(W / 2, waterY - 60);
          api.end({ score: sc, title: U.pl(sc, 'point'), detail: (best === 1 ? 'Best throw: 1 point' : 'Best throw: {0} points').replace('{0}', best), coins: U.clamp(8 + sc * 1.2, 8, 45), delay: 700 }); return; }
        newThrow(); phase = 'aim';
      }
      newThrow();
      return {
        tension: function () { return MG_JUICE.tension({ level: (THROWS - throwsLeft[0]) / THROWS * .6 }); },
        debug: function () { return { phase: phase, player: player, pts: pts.slice(), throwsLeft: throwsLeft.slice(), over: over, aim: aim, stone: st, pads: pads.map(function (p) { return { x: wx(p.x), w: p.w * scale }; }), waterY: waterY, shoreX: shoreX, cam: cam, scale: scale, lastThrow: lastThrow }; },
        update: function (dt) {
          t += dt; if (msgT > 0) msgT -= dt;
          rings.forEach(function (q) { q.t += dt; }); rings = rings.filter(function (q) { return q.t < 1; });
          if (over) return;
          if (phase === 'result') { endT += dt; if (endT > 1.6) nextTurn(); }
          if (phase !== 'fly' || !st) return;
          var n = 4, h = dt / n;
          for (var k = 0; k < n; k++) {
            st.vy += L.G * h; st.x += st.vx * h; st.y += st.vy * h; st.rot += dt * 6;
            if (st.y >= 0 && st.vy > 0) {
              st.y = 0; var onPad = null;
              pads.forEach(function (p) { if (!p.hit && Math.abs(st.x - p.x) < p.w / 2 + 8) onPad = p; });
              var res = L.touch(st);
              if (onPad && st.vx > 0) { onPad.hit = true; st.bonus++; if (res === 'sink') { st.vy = -Math.max(160, Math.abs(st.vy) * .6 + 120); st.vx *= .92; res = 'skip'; st.skips++; } else { st.vy *= 1.15; }
                api.sfx('bounce'); api.popText('Lily +2', wx(st.x), waterY - 40, { color: '#B6F5A8', size: 22 }); }
              rings.push({ x: st.x, t: 0, big: res === 'sink' });
              if (res === 'skip') { api.sfx(onPad ? 'pop' : 'blip', st.skips); api.haptic('light'); api.P.burst(wx(st.x), waterY, ['#DFF4FF', '#fff', '#9ED8F5'], 8, 120); }
              else { st.done = true; api.sfx('drop'); api.haptic('medium'); api.P.burst(wx(st.x), waterY, ['#DFF4FF', '#9ED8F5'], 18, 180); finishThrow(); return; }
            }
            trail.push({ x: st.x, y: st.y }); if (trail.length > 26) trail.shift();
          }
          var target = Math.max(0, st.x - 150); cam += (target - cam) * Math.min(1, dt * 5);
        },
        down: function (id, x, y) {
          if (over) return;
          if (phase === 'pass') { phase = 'aim'; api.sfx('tap'); return; }
          if (phase === 'result') { if (endT > .4) { endT = 1.6; } return; }
          if (phase !== 'aim' || aim) return; aim = { id: id, x0: x, y0: y, x: x, y: y };
        },
        move: function (id, x, y) { if (aim && aim.id === id) { aim.x = x; aim.y = y; } },
        up: function (id, x, y) {
          if (!aim || aim.id !== id) return; var v = L.launch(aim.x0 - aim.x, aim.y0 - aim.y, W * .42); aim = null;
          if (v) throwIt(v);
        },
        draw: function (g) {
          var th = api.theme, pc = player === 1 ? U.P1 : U.P2;
          // sky, far hills, pond
          // sky scenery: sun, drifting clouds, far hills and reeds on the bank (parallax with the camera)
          var par = cam * scale;
          g.fillStyle = 'rgba(255,227,154,.9)'; U.circle(g, W * .8 - par * .05, api.safeTop + 190, 30); g.fill();
          g.fillStyle = 'rgba(255,255,255,.16)'; [[.2, 250, 1], [.62, 300, .8], [1.05, 230, 1.1], [1.5, 320, .9]].forEach(function (c) { var cx = ((c[0] * W - par * .15) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * .3, cy = api.safeTop + c[1], k = c[2];
            U.circle(g, cx, cy, 18 * k); g.fill(); U.circle(g, cx + 20 * k, cy + 4 * k, 14 * k); g.fill(); U.circle(g, cx - 20 * k, cy + 5 * k, 13 * k); g.fill(); g.fillRect(cx - 22 * k, cy + 4 * k, 44 * k, 12 * k); });
          g.fillStyle = 'rgba(120,170,140,.35)'; g.beginPath(); g.moveTo(0, waterY); for (var hx = 0; hx <= W; hx += 20) g.lineTo(hx, waterY - 40 - 22 * Math.sin((hx + par * .3) / 70) - 10 * Math.sin((hx + par * .3) / 31)); g.lineTo(W, waterY); g.closePath(); g.fill();
          g.strokeStyle = '#4E8A52'; g.lineWidth = 3; g.lineCap = 'round'; [shoreX * .2, shoreX * .38, W + shoreX * .3 - par].forEach(function (rx, j) { for (var q = 0; q < 3; q++) { var x0 = rx + q * 7; g.beginPath(); g.moveTo(x0, waterY + 4); g.quadraticCurveTo(x0 + 3, waterY - 30, x0 + (q - 1) * 8 + Math.sin(t * 1.5 + j) * 3, waterY - 52 - q * 6); g.stroke(); } });
          g.fillStyle = '#5DA9D6'; g.fillRect(0, waterY - 6, W, H - waterY + 6);
          g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, waterY - 6, W, 3);
          g.fillStyle = '#6AA6CC'; for (var i = 0; i < 7; i++) { var yy = waterY + 26 + i * 34; g.fillRect(0, yy, W, 2); }
          g.fillStyle = '#5E9A62'; g.beginPath(); g.moveTo(0, waterY); g.quadraticCurveTo(W * .1, waterY - 70, shoreX + 10, waterY); g.closePath(); g.fill();
          g.fillStyle = '#8A6642'; U.rr(g, -10, waterY - 8, shoreX * .62, 16, 6); g.fill();
          // HUD
          var tn = THROWS - throwsLeft[player - 1] + (phase === 'result' ? 0 : 1);
          if (duo) [1, 2].forEach(function (p) { var x = p === 1 ? W * .27 : W * .73, on = p === player && !over, c = p === 1 ? U.P1 : U.P2;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - 76, api.safeTop + 30, 152, 60, 20); g.fill();
            U.text(g, 'Player ' + p, x, api.safeTop + 48, 14, on ? '#fff' : th.soft, 'center', 800); U.text(g, U.pl(pts[p - 1], 'point'), x, api.safeTop + 72, 19, on ? '#fff' : c, 'center', 900); });
          else { U.text(g, 'Points {0}'.replace('{0}', pts[0]), W * .3, api.safeTop + 56, 24, th.ink, 'center', 900); if (api.best != null) U.text(g, 'Best ' + api.best, W * .72, api.safeTop + 56, 18, th.soft, 'center', 800); }
          U.text(g, 'Throw {0} / {1}'.replace('{0}', Math.min(THROWS, Math.max(1, tn))).replace('{1}', THROWS), W / 2, api.safeTop + (duo ? 116 : 92), 15, th.soft, 'center', 800);
          var hint = phase === 'aim' ? 'Drag back and let go to throw' : phase === 'result' ? msg : '';
          U.text(g, hint, W / 2, api.safeTop + (duo ? 142 : 118), 16, phase === 'result' ? th.gold : th.soft, 'center', 800);
          // pads, rings
          pads.forEach(function (p) { var x = wx(p.x); if (x > -60 && x < W + 60) pad(g, x, waterY, p.w * scale, p.hit); });
          rings.forEach(function (q) { var k = q.t; g.strokeStyle = 'rgba(255,255,255,' + (.7 * (1 - k)) + ')'; g.lineWidth = q.big ? 3 : 2; g.beginPath(); g.ellipse(wx(q.x), waterY, (8 + k * (q.big ? 50 : 34)) * scale, (3 + k * 12) * scale, 0, 0, U.TAU); g.stroke(); });
          // trail and stone
          trail.forEach(function (q, j) { g.fillStyle = 'rgba(255,255,255,' + (j / trail.length * .35) + ')'; U.circle(g, wx(q.x), waterY + q.y * scale, 3 * scale); g.fill(); });
          var sx = st ? wx(st.x) : shoreX * .8, sy = st ? waterY + st.y * scale - (st.done ? Math.min(30, endT * 40) : 0) : waterY - 8 * scale;
          if (!(st && st.done && endT > .7)) stone(g, sx, sy, 21 * scale, st ? st.rot * .3 : -.25, pc);
          if (!st && phase === 'aim') { g.fillStyle = pc; U.circle(g, sx, sy + 26 * scale, 9 * scale); g.fill(); }   // the thrower's little hand marker
          if (st && phase === 'fly') U.text(g, U.pl(st.skips, 'skip'), W / 2, waterY + 60, 26, '#fff', 'center', 900);
          // aim
          if (aim) { var dx = aim.x0 - aim.x, dy = aim.y0 - aim.y, v = L.launch(dx, dy, W * .42);
            if (v) { g.setLineDash([6, 8]); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); var px = sx, py = sy, vx = v.vx * scale, vy = v.vy * scale;
              g.moveTo(px, py); for (var s = 0; s < 26; s++) { vx += 0; vy += L.G * scale * .03; px += vx * .03; py += vy * .03; if (py > waterY) break; g.lineTo(px, py); } g.stroke(); g.setLineDash([]);
              g.fillStyle = 'rgba(0,0,0,.3)'; U.rr(g, W / 2 - 80, H - api.safeBottom - 60, 160, 14, 7); g.fill(); g.fillStyle = v.power > .85 ? '#FF6F61' : '#FFC94A'; U.rr(g, W / 2 - 80, H - api.safeBottom - 60, 160 * v.power, 14, 7); g.fill();
              U.text(g, 'Power', W / 2, H - api.safeBottom - 76, 13, th.soft, 'center', 800); } }
          if (phase === 'pass' && !over) { g.fillStyle = 'rgba(0,0,0,.62)'; g.fillRect(0, 0, W, H); U.text(g, 'Player {0} · throw {1}'.replace('{0}', player).replace('{1}', THROWS - throwsLeft[player - 1] + 1), W / 2, H / 2 - 20, 30, pc, 'center', 900); U.text(g, 'Your turn · tap when ready', W / 2, H / 2 + 22, 16, '#fff', 'center', 700); }
        }
      };
    }
  });
})();
