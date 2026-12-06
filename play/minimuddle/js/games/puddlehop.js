/* Puddle Hop (original one-tap runner): Pip the frog-ish blob trots across an endless meadow. Tap to hop, tap again in the
 * air for a second, smaller hop. Clear puddles and logs, grab clover coins. The meadow speeds up. Solo score chase. */
(function () {
  'use strict';
  var U = MG_U;
  MG.register({
    id: 'hop', name: 'Puddle Hop', color: '#4FB0C6', duo: null, solo: 'score', soloNote: 'hop as far as you can', batch: 3,
    tagline: 'Tap to hop over puddles and logs.',
    rules: ['Pip runs by itself. Tap anywhere to hop.', 'Tap again in the air for a second, smaller hop.', 'Land in a puddle or bump a log and the run ends.', 'Clover coins are worth 5 metres. It gets faster!'],
    icon: function (g, s, o) { g.fillStyle = '#6BCB77'; g.fillRect(0, s * .72, s, s * .28); g.fillStyle = '#4FB0C6'; g.beginPath(); g.ellipse(s * .7, s * .76, s * .18, s * .05, 0, 0, Math.PI * 2); g.fill(); U.blob(g, s * .35, s * .45, s * .16, '#8FD16A', 'wow', { hat: o.hat === 'none' ? null : o.hat }); },
    create: function (api) {
      var W = api.W, H = api.H, R = api.rng;
      var ground = H * .7, fx = W * .26, fr = Math.max(16, W * .045), y = ground - fr, vy = 0, jumps = 0, sp = 230, dist = 0, clovers = 0, over = false;
      var obs = [], coins = [], nextAt = W * .9, t = 0, squash = 0, splash = null, hills = [];
      for (var i = 0; i < 6; i++) hills.push({ x: i * W * .35, h: 40 + R() * 60 });
      function spawn() {
        var kind = R() < .5 ? 'puddle' : 'log', x = W + 40, gapMin = sp * .62;
        if (kind === 'puddle') obs.push({ k: 'puddle', x: x, w: 50 + R() * Math.min(70, sp * .2) }); else obs.push({ k: 'log', x: x, w: 34 + R() * 18, h: 26 + R() * Math.min(26, sp * .06) });
        if (R() < .55) coins.push({ x: x + 20 + R() * 40, y: ground - fr - 70 - R() * 90, got: 0 });
        nextAt = gapMin + 120 + R() * 260;
      }
      function hop() { if (over) return; if (jumps === 0 && y >= ground - fr - .5) { vy = -760; jumps = 1; api.sfx('blip'); squash = .25; } else if (jumps === 1) { vy = -560; jumps = 2; api.sfx('blip', 1); api.P.burst(fx, y + fr, '#fff', 6, 80); } }
      function die(how) { if (over) return; over = true; api.sfx('bad'); api.haptic('fail'); api.shake(10, .35); if (how === 'puddle') splash = { x: fx, t: 0 }; var sc = Math.floor(dist / 10) + clovers * 5;
        api.end({ score: sc, title: sc + ' m', detail: clovers + ' clover coin' + (clovers === 1 ? '' : 's') + (how === 'puddle' ? ' · splash!' : ' · bonk!'), coins: U.clamp(sc / 8, 5, 45), canContinue: true, delay: 1000 }); }
      return {
        tension: function () { return MG_JUICE.tension({ level: Math.min(1, dist / 3000) }); },
        onContinue: function () { over = false; obs = obs.filter(function (o) { return o.x > fx + 260 || o.x + o.w < fx - 60; }); y = ground - fr; vy = 0; jumps = 0; splash = null; nextAt = 260; },
        debug: function () { return { y: y, vy: vy, jumps: jumps, dist: dist, sp: sp, obs: obs, fx: fx, fr: fr, ground: ground, over: over }; },
        update: function (dt) {
          t += dt; squash = Math.max(0, squash - dt); if (splash) splash.t += dt; if (over) return;
          sp = Math.min(520, 230 + dist * .02); var dx = sp * dt; dist += dx;
          hills.forEach(function (h) { h.x -= dx * .3; if (h.x < -W * .4) { h.x += W * .35 * 6; h.h = 40 + R() * 60; } });
          obs.forEach(function (o) { o.x -= dx; }); coins.forEach(function (c) { c.x -= dx; }); obs = obs.filter(function (o) { return o.x + o.w > -50; }); coins = coins.filter(function (c) { return c.x > -30; });
          nextAt -= dx; if (nextAt <= 0) spawn();
          vy += 2300 * dt; y += vy * dt; var onGround = false;
          if (y >= ground - fr) { var over_p = obs.some(function (o) { return o.k === 'puddle' && fx > o.x + fr * .5 && fx < o.x + o.w - fr * .5; });
            if (over_p) { if (y > ground - fr + 6) { die('puddle'); return; } } else { if (vy > 300) squash = .18; y = ground - fr; vy = 0; jumps = 0; onGround = true; } }
          for (var i = 0; i < obs.length; i++) { var o = obs[i]; if (o.k !== 'log') continue; var cx = U.clamp(fx, o.x, o.x + o.w), cy = U.clamp(y, ground - o.h, ground); if (U.dist(fx, y, cx, cy) < fr * .85) { die('log'); return; } }
          coins.forEach(function (c) { if (!c.got && U.dist(fx, y, c.x, c.y) < fr + 14) { c.got = 1; clovers++; api.sfx('coin'); api.P.burst(c.x, c.y, '#6BCB77', 10, 120, 'star'); } });
          coins = coins.filter(function (c) { return !c.got; });
        },
        down: function () { hop(); },
        draw: function (g) {
          var th = api.theme;
          hills.forEach(function (h) { g.fillStyle = 'rgba(107,203,119,.22)'; g.beginPath(); g.ellipse(h.x, ground, W * .25, h.h, 0, Math.PI, 0); g.fill(); });
          g.fillStyle = '#6BCB77'; g.fillRect(0, ground, W, H - ground); g.fillStyle = '#58B565'; g.fillRect(0, ground, W, 8);
          g.fillStyle = 'rgba(0,0,0,.08)'; for (var s = 0; s < 14; s++) { var gx = ((s * 61 - dist) % (W + 60) + W + 60) % (W + 60) - 30; g.fillRect(gx, ground + 18 + (s % 3) * 22, 18, 4); }
          obs.forEach(function (o) {
            if (o.k === 'puddle') { g.fillStyle = '#3A8FB0'; g.beginPath(); g.ellipse(o.x + o.w / 2, ground + 6, o.w / 2, 13, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(o.x + o.w * .35, ground + 3, o.w * .14, 3, 0, 0, Math.PI * 2); g.fill(); }
            else { g.fillStyle = '#8A5A33'; U.rr(g, o.x, ground - o.h, o.w, o.h, 8); g.fill(); g.fillStyle = '#C98A4B'; g.beginPath(); g.ellipse(o.x + o.w - 4, ground - o.h / 2, 6, o.h / 2 - 2, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#8A5A33'; g.lineWidth = 2; g.beginPath(); g.ellipse(o.x + o.w - 4, ground - o.h / 2, 3, o.h / 4, 0, 0, Math.PI * 2); g.stroke(); }
          });
          coins.forEach(function (c) { var b = Math.sin(t * 5 + c.x * .03) * 4; g.fillStyle = '#4FA35B'; for (var k = 0; k < 4; k++) { var a = k * Math.PI / 2 + t; U.circle(g, c.x + Math.cos(a) * 6, c.y + b + Math.sin(a) * 6, 6.5); g.fill(); } g.fillStyle = '#FFC94A'; U.circle(g, c.x, c.y + b, 3.5); g.fill(); });
          if (splash) { g.fillStyle = 'rgba(90,180,220,' + Math.max(0, .8 - splash.t) + ')'; for (var d = 0; d < 7; d++) { U.circle(g, splash.x + Math.cos(d) * splash.t * 90, ground - Math.abs(Math.sin(d * 1.7)) * splash.t * 120 + splash.t * splash.t * 200, 5); g.fill(); } }
          if (!splash || splash.t < .15) { var sq = squash > 0 ? 1 - squash : 1; g.save(); g.translate(fx, y + fr); g.scale(1 + (1 - sq) * .5, sq); U.blob(g, 0, -fr, fr, '#8FD16A', over ? 'wow' : jumps ? 'wow' : 'happy', { hat: api.hat }); g.restore(); }
          var sc = Math.floor(dist / 10) + clovers * 5;
          U.text(g, sc + ' m', W / 2, api.safeTop + 56, 40, th.ink, 'center', 900);
          U.text(g, 'Clovers ' + clovers + (api.best != null ? '  ·  Best ' + api.best + ' m' : ''), W / 2, api.safeTop + 92, 14, th.soft, 'center', 800);
          if (dist < 300 && !over) U.text(g, 'Tap to hop · tap again in the air to hop higher', W / 2, ground + 80, 15, '#fff', 'center', 800);
        }
      };
    }
  });
})();
