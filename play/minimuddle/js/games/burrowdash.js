/* Burrowdash (original lane-dodging dash): a round burrow critter dashes through an underground burrow with three lanes.
 * Swipe left or right to change lane, or tap a lane to hop straight into it.
 * Seeds lie in the lanes: grab them for points. Golden seeds are worth 3. Grabbing seeds one after another builds a streak with bonus points.
 * Tangled roots block a lane: bumping into roots costs one of three dashes and breaks the streak.
 * The dash gets faster as you go. A run ends after 60 seconds, or sooner if all three dashes are lost.
 * Solo: points. Lanes, critter, seeds and roots drawn in code. */
(function () {
  'use strict';
  var U = MG_U, TIME = 60, LIVES = 3, LANES = 3;
  var L = MG.logic.dash = {
    TIME: TIME, LIVES: LIVES,
    /** scroll speed in screen-heights per second at time t */
    speed: function (t) { return .62 + Math.min(.62, t * .011); },
    /** seconds between rows of things at time t */
    gap: function (t) { return Math.max(.42, .95 - t * .009); },
    rootChance: function (t) { return Math.min(.62, .3 + t * .006); }
  };
  function critter(g, x, y, s, hurt) {
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y + s * .42, s * .36, s * .1, 0, 0, U.TAU); g.fill();
    var gr = g.createRadialGradient(x - s * .12, y - s * .18, s * .05, x, y, s * .5); gr.addColorStop(0, hurt ? '#FFD0C0' : '#F6D7A8'); gr.addColorStop(1, hurt ? '#D98A70' : '#C98E55');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, s * .4, s * .42, 0, 0, U.TAU); g.fill();
    // ears
    [-1, 1].forEach(function (k) { g.fillStyle = '#C98E55'; U.circle(g, x + k * s * .26, y - s * .34, s * .13); g.fill(); g.fillStyle = '#F2B6A0'; U.circle(g, x + k * s * .26, y - s * .34, s * .065); g.fill(); });
    g.fillStyle = '#FBEBD0'; g.beginPath(); g.ellipse(x, y + s * .12, s * .22, s * .18, 0, 0, U.TAU); g.fill();
    [-1, 1].forEach(function (k) { g.fillStyle = '#2A1A10'; U.circle(g, x + k * s * .14, y - s * .06, s * .045); g.fill(); });
    g.fillStyle = '#7A3E2A'; g.beginPath(); g.ellipse(x, y + s * .06, s * .05, s * .035, 0, 0, U.TAU); g.fill();
    // little scarf
    g.fillStyle = '#E8553E'; U.rr(g, x - s * .26, y + s * .22, s * .52, s * .09, s * .04); g.fill();
  }
  function seed(g, x, y, r, gold) {
    g.save(); g.translate(x, y); g.rotate(-.5);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(1.5, 2.5, r * .7, r, 0, 0, U.TAU); g.fill();
    var gr = g.createRadialGradient(-r * .2, -r * .3, r * .1, 0, 0, r); gr.addColorStop(0, gold ? '#FFF4B8' : '#F3E3B0'); gr.addColorStop(1, gold ? '#E0A21A' : '#C9A15A');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r * .68, r, 0, 0, U.TAU); g.fill();
    g.strokeStyle = gold ? '#8A5E00' : '#7A5A2A'; g.lineWidth = 1.4; g.stroke();
    g.strokeStyle = gold ? 'rgba(138,94,0,.6)' : 'rgba(122,90,42,.55)'; g.beginPath(); g.moveTo(0, -r * .7); g.lineTo(0, r * .7); g.stroke();
    g.restore();
    if (gold) { g.fillStyle = 'rgba(255,227,154,.25)'; U.circle(g, x, y, r * 1.7); g.fill(); }
  }
  function roots(g, x, y, w, h) {
    g.fillStyle = 'rgba(60,38,22,.85)'; U.rr(g, x - w / 2, y - h / 2, w, h, h * .3); g.fill();
    g.strokeStyle = '#8A5E36'; g.lineWidth = Math.max(3, h * .16); g.lineCap = 'round';
    for (var k = 0; k < 4; k++) {
      var yy = y - h * .3 + k * h * .2;
      g.beginPath(); g.moveTo(x - w * .46, yy);
      g.quadraticCurveTo(x - w * .15, yy - h * .22, x + w * .05, yy);
      g.quadraticCurveTo(x + w * .25, yy + h * .22, x + w * .46, yy - h * .05);
      g.stroke();
    }
    g.strokeStyle = '#B98A55'; g.lineWidth = Math.max(1.5, h * .06);
    g.beginPath(); g.moveTo(x - w * .3, y - h * .42); g.lineTo(x - w * .2, y + h * .4); g.moveTo(x + w * .28, y - h * .4); g.lineTo(x + w * .2, y + h * .42); g.stroke();
  }
  MG.register({
    id: 'dash', name: 'Burrowdash', color: '#660000', duo: null, solo: 'score', soloNote: '60 seconds', batch: 10,
    tagline: 'Dash through the lanes, grab seeds, dodge roots.',
    rules: ['A round critter dashes through a burrow with three lanes.', 'Swipe left or right to change lane, or tap a lane to hop straight into it.', 'Grab the seeds in the lanes. Golden seeds are worth 3.', 'Grabbing seeds one after another builds a streak with bonus points.', 'Tangled roots block a lane. Bumping into roots costs one of your three dashes and breaks the streak.', 'The dash gets faster as you go. A run ends after 60 seconds, or sooner if all three dashes are lost.'],
    icon: function (g, s) {
      g.fillStyle = '#3E2A1F'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      g.strokeStyle = 'rgba(255,220,170,.18)'; g.lineWidth = s * .02;
      [1 / 3, 2 / 3].forEach(function (k) { g.beginPath(); g.moveTo(s * (.08 + .84 * k), s * .1); g.lineTo(s * (.08 + .84 * k), s * .9); g.stroke(); });
      seed(g, s * .24, s * .3, s * .08, false); seed(g, s * .76, s * .26, s * .08, true);
      roots(g, s * .5, s * .36, s * .24, s * .14);
      critter(g, s * .5, s * .68, s * .42);
    },
    create: function (api) {
      var W = api.W, H = api.H, rnd = api.rng;
      var land = H < 520 && W > H * 1.3, side = land ? Math.min(220, W * .27) : 0;
      var time = TIME, over = false, endT = 0, score = 0, lives = LIVES, streak = 0, best = 0, got = 0, bumps = 0;
      var lane = 1, cx = 0, items = [], parts = [], next = .8, msg = '', msgT = 0, hurt = 0, scroll = 0, grace = 0;
      function geo() {
        var left = land ? side + 10 : 10, wid = W - left - 10;
        if (!land && wid > 620) { wid = 620; left = (W - wid) / 2; }
        var top = land ? api.safeTop + 6 : api.safeTop + 96;
        // portrait: keep room under the lanes for a 3-line first-play hint (DE, IT), so it never covers the critter
        var bot = H - api.safeBottom - (land ? 8 : H < 640 ? 64 : 40);
        var lw = wid / LANES;
        return { left: left, wid: wid, top: top, bot: bot, lw: lw, cy: bot - (bot - top) * .16, size: Math.min(lw * .78, (bot - top) * .2, 92) };
      }
      function laneX(G, l) { return G.left + G.lw * (l + .5); }
      cx = laneX(geo(), lane);
      function spawnRow() {
        var t = TIME - time, G = geo();
        var lanes = [0, 1, 2];
        // roots in 0, 1 or 2 lanes, never all three, so a safe lane always exists
        var nRoots = rnd() < L.rootChance(t) ? (t > 18 && rnd() < .45 ? 2 : 1) : 0;
        for (var i = lanes.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), tmp = lanes[i]; lanes[i] = lanes[j]; lanes[j] = tmp; }
        var rootsIn = lanes.slice(0, nRoots), free = lanes.slice(nRoots);
        rootsIn.forEach(function (l) { items.push({ lane: l, y: G.top - 40, kind: 'root', done: false }); });
        // seeds in one or two free lanes
        var nSeeds = free.length && rnd() < .85 ? (free.length > 1 && rnd() < .4 ? 2 : 1) : 0;
        for (var s = 0; s < nSeeds; s++) { var l2 = free[s]; items.push({ lane: l2, y: G.top - 40 - (rnd() < .5 ? 0 : 0), kind: rnd() < .14 ? 'gold' : 'seed', done: false }); }
        next = L.gap(t) * (.85 + rnd() * .3);
      }
      function pop(x, y, c, n) { for (var k = 0; k < n; k++) parts.push({ x: x, y: y, vx: (rnd() - .5) * 220, vy: -rnd() * 180, t: 0, c: c }); }
      function finish() {
        if (over) return; over = true;
        var why = lives <= 0 ? 'Out of dashes' : '60 seconds dashed';
        api.end({ score: score, title: U.pl(score, 'point'), detail: why + ' · ' + (got === 1 ? '1 seed grabbed' : '{0} seeds grabbed'.replace('{0}', got)) + ' · ' + 'best streak {0}'.replace('{0}', best), coins: U.clamp(8 + score / 4, 8, 45), delay: 800 });
      }
      function goLane(l) {
        l = U.clamp(l, 0, LANES - 1);
        if (l === lane || over) return;
        lane = l; api.sfx('hop'); api.haptic('light');
      }
      var drag = null;
      return {
        tension: function () { return MG_JUICE.tension({ timeLeft: time, timeTotal: TIME }); },
        debug: function () { var G = geo(); return { lane: lane, cx: cx, score: score, lives: lives, streak: streak, got: got, time: time, over: over, geo: G, items: items.map(function (it) { return { lane: it.lane, y: it.y, kind: it.kind, done: it.done }; }) }; },
        update: function (dt) {
          var G = geo();
          parts.forEach(function (q) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; }); parts = parts.filter(function (q) { return q.t < .55; });
          if (msgT > 0) msgT -= dt;
          if (hurt > 0) hurt -= dt;
          if (grace > 0) grace -= dt;
          if (endT > 0) { endT -= dt; if (endT <= 0) finish(); return; }
          if (over) return;
          time -= dt;
          var v = L.speed(TIME - time) * (G.bot - G.top);
          scroll += v * dt;
          cx += (laneX(G, lane) - cx) * Math.min(1, dt * 18);
          next -= dt; if (next <= 0) spawnRow();
          for (var i = items.length - 1; i >= 0; i--) {
            var it = items[i]; it.y += v * dt;
            if (!it.done && Math.abs(it.y - G.cy) < G.size * .48 && it.lane === lane && Math.abs(laneX(G, it.lane) - cx) < G.lw * .45) {
              it.done = true;
              if (it.kind === 'root') {
                if (grace > 0) { /* still blinking after a bump: the roots pass through harmlessly */ }
                else {
                  lives--; bumps++; streak = 0; hurt = .5; grace = 1.1; msg = 'Roots!'; msgT = .9;
                  api.sfx('bad'); api.haptic('medium'); api.shake(6, .2); pop(cx, G.cy, '#8A5E36', 10);
                  if (lives <= 0) { lives = 0; endT = .9; }
                }
              } else {
                streak++; best = Math.max(best, streak); got++;
                var pts = (it.kind === 'gold' ? 3 : 1) + (streak > 0 && streak % 5 === 0 ? 2 : 0);
                score += pts; api.sfx(it.kind === 'gold' ? 'coin' : 'drop'); api.haptic('light');
                pop(laneX(G, it.lane), it.y, it.kind === 'gold' ? '#FFD45A' : '#F3E3B0', 6);
                if (it.kind === 'gold' || streak % 5 === 0) api.popText('+' + pts, cx, G.cy - G.size * .6, { color: '#FFE39A', size: 20 });
              }
            }
            if (it.y > G.bot + 60) items.splice(i, 1);
          }
          if (time <= 0 && endT <= 0 && !over) { time = 0; endT = .6; api.sfx('perfect'); }
        },
        down: function (id, x, y) { if (over) return; drag = { id: id, x: x, y: y, lane: lane, moved: false }; },
        move: function (id, x, y) {
          if (!drag || drag.id !== id || over) return;
          var G = geo(), dx = x - drag.x;
          if (Math.abs(dx) >= G.lw * .38) { var steps = Math.round(dx / (G.lw * .8)) || (dx > 0 ? 1 : -1); goLane(drag.lane + steps); drag.moved = true; }
        },
        up: function (id, x, y) {
          if (!drag || drag.id !== id) return;
          var d = drag; drag = null;
          if (d.moved || over) return;
          var G = geo();
          if (x >= G.left && x <= G.left + G.wid) { var l = Math.floor((x - G.left) / G.lw); if (l !== lane) goLane(l); }
        },
        draw: function (g) {
          var th = api.theme, G = geo();
          // earth
          var eg = g.createLinearGradient(0, G.top, 0, G.bot); eg.addColorStop(0, '#4A3326'); eg.addColorStop(1, '#2E1F17');
          g.fillStyle = '#241812'; g.fillRect(0, 0, W, H);
          g.fillStyle = eg; U.rr(g, G.left - 4, G.top - 4, G.wid + 8, G.bot - G.top + 8, 22); g.fill();
          g.save(); U.rr(g, G.left - 4, G.top - 4, G.wid + 8, G.bot - G.top + 8, 22); g.clip();
          // lane floors
          for (var l = 0; l < LANES; l++) { g.fillStyle = l % 2 ? 'rgba(255,210,150,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(G.left + l * G.lw, G.top - 4, G.lw, G.bot - G.top + 8); }
          g.strokeStyle = 'rgba(255,220,170,.14)'; g.lineWidth = 2; g.setLineDash([10, 12]); g.lineDashOffset = -scroll % 22;
          for (l = 1; l < LANES; l++) { g.beginPath(); g.moveTo(G.left + l * G.lw, G.top - 4); g.lineTo(G.left + l * G.lw, G.bot + 4); g.stroke(); }
          g.setLineDash([]);
          // pebbles drifting by
          g.fillStyle = 'rgba(255,220,170,.10)';
          for (var k = 0; k < 18; k++) { var px = G.left + ((k * 73) % G.wid), py = G.top + ((k * 131 + scroll * .8) % (G.bot - G.top)); U.circle(g, px, py, 2 + (k % 3)); g.fill(); }
          items.forEach(function (it) {
            if (it.done && it.kind !== 'root') return;
            var x = laneX(G, it.lane);
            if (it.kind === 'root') { g.globalAlpha = it.done ? .45 : 1; roots(g, x, it.y, G.lw * .82, G.size * .5); g.globalAlpha = 1; }
            else seed(g, x, it.y, G.size * .2, it.kind === 'gold');
          });
          parts.forEach(function (q) { g.globalAlpha = 1 - q.t / .55; g.fillStyle = q.c; U.circle(g, q.x, q.y, 3.5); g.fill(); }); g.globalAlpha = 1;
          if (!(grace > 0 && Math.floor(grace * 10) % 2 === 0)) critter(g, cx, G.cy, G.size, hurt > 0);
          g.restore();
          // HUD
          var shown = Math.max(0, Math.ceil(time));
          if (land) {
            var lx = side / 2 + 8;
            U.text(g, 'Points ' + score, lx, api.safeTop + 84, 24, '#fff', 'center', 900);
            U.text(g, shown + ' s', lx, api.safeTop + 118, 20, time < 6 ? '#FFB3A0' : 'rgba(255,255,255,.75)', 'center', 900);
            for (var q = 0; q < LIVES; q++) { g.fillStyle = q < lives ? '#E8B27A' : 'rgba(255,255,255,.18)'; U.circle(g, lx + (q - 1) * 22, api.safeTop + 152, 7); g.fill(); }
            if (streak >= 3) U.text(g, 'Streak ' + streak, lx, api.safeTop + 184, 16, '#FFE39A', 'center', 800);
          } else {
            U.text(g, 'Points ' + score, 64, api.safeTop + 44, 24, '#fff', 'left', 900);
            U.text(g, shown + ' s', W - 14, api.safeTop + 44, 22, time < 6 ? '#FFB3A0' : 'rgba(255,255,255,.75)', 'right', 900);
            for (var q2 = 0; q2 < LIVES; q2++) { g.fillStyle = q2 < lives ? '#E8B27A' : 'rgba(255,255,255,.18)'; U.circle(g, W / 2 + (q2 - 1) * 20, api.safeTop + 76, 6); g.fill(); }
            if (streak >= 3) U.text(g, 'Streak ' + streak, W - 14, api.safeTop + 76, 15, '#FFE39A', 'right', 800);
          }
          if (msgT > 0) U.text(g, msg, cx, G.cy - G.size * .75, 18, '#FFB3A0', 'center', 900);
        }
      };
    }
  });
})();
