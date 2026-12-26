/* Paddlebloom (original brick-bouncing arcade game): slide a leaf paddle to bounce a dewdrop up into rows of flower buds.
 * Each bud that bursts scores; every few buds the dewdrop flies a little faster. Some buds hide a dew pearl: catch it with the
 * paddle for an extra dewdrop. Clear the patch and a new one blooms. Solo: 3 dewdrops. Split screen: each player has their own
 * patch on their half; the last player with dewdrops wins. Art drawn in code. */
(function () {
  'use strict';
  var U = MG_U;
  var COLS = ['#FF7A8A', '#FFC94A', '#9B8CFF', '#6FD3C7', '#F39AC4'];
  var L = MG.logic.paddle = {
    /** rows of buds for wave n: 1 = bud, 2 = bud with a pearl, 0 = empty */
    wave: function (n, r) {
      var rows = Math.min(6, 3 + Math.floor(n / 2)), cols = 6, out = [];
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var empty = n >= 2 && r() < Math.min(.3, .08 * n);
        out.push(empty ? 0 : (r() < .12 ? 2 : 1));
      }
      if (!out.some(function (v) { return v; })) out[0] = 1;
      return { rows: rows, cols: cols, buds: out };
    },
    speed: function (hits, hh, wave) { return hh * (.6 + Math.min(.3, hits * .008) + Math.min(1.1, (wave || 0) * .14)); },   // keeps rising with every cleared patch, so every run ends
    /** bounce the dewdrop off the paddle: where it hits sets the angle */
    paddleBounce: function (b, px, pw, speed) {
      var k = U.clamp((b.x - px) / (pw / 2), -1, 1), a = k * 1.05;
      b.vx = Math.sin(a) * speed; b.vy = -Math.cos(a) * speed;
    }
  };
  function bud(g, x, y, w, h, c, pearl) {
    g.fillStyle = 'rgba(0,0,0,.2)'; U.rr(g, x + 1.5, y + 3, w, h, h * .45); g.fill();
    var gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, U.shade(c, 30)); gr.addColorStop(1, U.shade(c, -15));
    g.fillStyle = gr; U.rr(g, x, y, w, h, h * .45); g.fill();
    g.fillStyle = 'rgba(255,255,255,.28)'; U.rr(g, x + w * .15, y + h * .18, w * .4, h * .18, h * .09); g.fill();
    if (pearl) { g.fillStyle = '#EAFBFF'; U.circle(g, x + w / 2, y + h / 2, h * .22); g.fill(); g.strokeStyle = '#7FC8E8'; g.lineWidth = 1.5; g.stroke(); }
  }
  function leaf(g, x, y, w, h, c) {
    g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, x - w / 2 + 2, y + 3, w, h, h / 2); g.fill();
    var gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#A6E08A'); gr.addColorStop(1, '#5DAA55');
    g.fillStyle = gr; U.rr(g, x - w / 2, y, w, h, h / 2); g.fill();
    g.strokeStyle = c; g.lineWidth = 3; U.rr(g, x - w / 2, y, w, h, h / 2); g.stroke();
    g.strokeStyle = 'rgba(40,90,40,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - w * .38, y + h / 2); g.lineTo(x + w * .38, y + h / 2); g.stroke();
  }
  MG.register({
    id: 'paddle', name: 'Paddlebloom', color: '#00BBFF', duo: 'split', solo: 'score', soloNote: '3 dewdrops', batch: 5,
    tagline: 'Bounce the dewdrop, burst the buds.',
    rules: ['Drag left and right to slide your leaf paddle.', 'Bounce the dewdrop into the flower buds to burst them.', 'Catch a falling dew pearl with the paddle for an extra dewdrop.', 'Solo: 3 dewdrops. Clear the patch and a new one blooms. 2 players: your own patch on your half; last one with dewdrops wins.'],
    icon: function (g, s) {
      for (var y = 0; y < 2; y++) for (var x = 0; x < 4; x++) bud(g, s * (.12 + x * .2), s * (.14 + y * .15), s * .16, s * .1, COLS[(x + y) % 5]);
      g.fillStyle = '#DFF6FF'; U.circle(g, s * .56, s * .58, s * .05); g.fill();
      leaf(g, s * .5, s * .76, s * .42, s * .09, U.P1);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, r = api.rng;
      var waveSeed = []; for (var i = 0; i < 40; i++) waveSeed.push(r());
      function mk(p) {
        var hh = duo ? H / 2 : H, top = duo ? 44 : api.safeTop + 96;
        var f = { p: p, hh: hh, top: top, score: 0, lives: 3, wave: 0, hits: 0, buds: null, rows: 0, pearls: [], parts: [], over: false, serve: 1, px: W / 2, target: W / 2, ball: null, flash: 0, msg: '', msgT: 0 };
        f.pw = W * (duo ? .24 : .26); f.ph = 16; f.py = hh - (duo ? 34 : api.safeBottom + 60); f.br = Math.max(7, W * .02);
        newWave(f); return f;
      }
      function newWave(f) {
        var rr = U.rng(Math.floor(waveSeed[f.wave % 40] * 1e9) + f.wave * 31 + 7), wv = L.wave(f.wave, rr);
        f.rows = wv.rows; f.buds = wv.buds; f.pearls = []; serve(f);
      }
      function serve(f) { f.serve = duo ? .9 : 1.0; f.ball = { x: f.px, y: f.py - f.br - 2, vx: 0, vy: 0, stuck: true }; }
      function launch(f) { if (!f.ball.stuck) return; var sp = L.speed(f.hits, f.hh, f.wave), a = (r() - .5) * .6; f.ball.vx = Math.sin(a) * sp; f.ball.vy = -Math.cos(a) * sp; f.ball.stuck = false; api.sfx('pop'); }
      var F = duo ? [mk(1), mk(2)] : [mk(1)];
      var over = false, endT = 0;
      function burst(f, i) {
        var cols = 6, bw = (W - 28) / cols, bh = Math.min(26, (f.py - f.top - 120) / 7), x = 14 + (i % cols) * bw, y = f.top + Math.floor(i / cols) * (bh + 6);
        var pearl = f.buds[i] === 2; f.buds[i] = 0; f.score += 10; f.hits++;
        api.sfx('pop'); api.haptic('light');
        for (var k = 0; k < 7; k++) f.parts.push({ x: x + bw / 2, y: y + bh / 2, vx: (r() - .5) * 220, vy: (r() - .5) * 220, t: 0, c: COLS[Math.floor(i / cols) % 5] });
        if (pearl) f.pearls.push({ x: x + bw / 2, y: y + bh / 2, vy: f.hh * .32 });
        if (!duo) { api.popText('+10', x + bw / 2, y, { color: '#FFE39A', size: 18 }); }
        if (!f.buds.some(function (v) { return v; })) { f.wave++; f.score += 50; f.msg = 'Patch cleared! +50'; f.msgT = 1.4; api.sfx('perfect'); if (!duo) api.celebrate(W / 2, f.hh * .5); newWave(f); }
      }
      function loseLife(f) {
        f.lives--; api.sfx('bad'); if (!duo) api.shake(7, .25); api.haptic('medium');
        if (f.lives <= 0) { f.over = true; f.lives = 0; checkEnd(); } else serve(f);
      }
      function checkEnd() {
        if (over) return;
        if (!duo) { if (F[0].over) { over = true; var s = F[0]; api.end({ score: s.score, title: s.score + ' points', detail: (s.wave === 1 ? '1 patch cleared' : '{0} patches cleared').replace('{0}', s.wave), coins: U.clamp(8 + s.score / 40, 8, 45), delay: 900 }); } return; }
        if (F[0].over && F[1].over) { over = true; var a = F[0].score, b = F[1].score, w = a > b ? 1 : b > a ? 2 : 0; api.end({ winner: w, detail: '{0} – {1} points'.replace('{0}', a).replace('{1}', b), delay: 900 }); }
        else if (F[0].over || F[1].over) { over = true; var win = F[0].over ? 2 : 1; api.celebrate(W / 2, H / 2, win === 1 ? U.P1 : U.P2); api.end({ winner: win, detail: '{0} – {1} points'.replace('{0}', F[0].score).replace('{1}', F[1].score), delay: 900 }); }
      }
      function step(f, dt) {
        f.parts.forEach(function (q) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; }); f.parts = f.parts.filter(function (q) { return q.t < .5; });
        if (f.msgT > 0) f.msgT -= dt;
        if (f.over || over) return;
        f.px += (f.target - f.px) * Math.min(1, dt * 22); f.px = U.clamp(f.px, f.pw / 2 + 4, W - f.pw / 2 - 4);
        f.pearls.forEach(function (q) { q.y += q.vy * dt; if (q.y >= f.py && q.y <= f.py + f.ph + 8 && Math.abs(q.x - f.px) < f.pw / 2 + 6) { q.got = true; f.lives = Math.min(5, f.lives + 1); api.sfx('coin'); api.haptic('success'); if (!duo) api.popText('+1 dewdrop', q.x, f.py - 24, { color: '#BDEBFF', size: 20 }); } });
        f.pearls = f.pearls.filter(function (q) { return !q.got && q.y < f.hh + 20; });
        var b = f.ball;
        if (b.stuck) { b.x = f.px; b.y = f.py - f.br - 2; f.serve -= dt; if (f.serve <= 0) launch(f); return; }
        var n = 3, h = dt / n;
        for (var k = 0; k < n; k++) {
          b.x += b.vx * h; b.y += b.vy * h;
          if (b.x < f.br + 4) { b.x = f.br + 4; b.vx = Math.abs(b.vx); api.sfx('bounce'); }
          if (b.x > W - f.br - 4) { b.x = W - f.br - 4; b.vx = -Math.abs(b.vx); api.sfx('bounce'); }
          var ceil = duo ? 8 : 4; if (b.y < f.top - (duo ? 36 : 0) + f.br + ceil && b.vy < 0) { b.y = f.top - (duo ? 36 : 0) + f.br + ceil; b.vy = Math.abs(b.vy); api.sfx('bounce'); }
          if (b.vy > 0 && b.y + f.br >= f.py && b.y - f.br <= f.py + f.ph && Math.abs(b.x - f.px) <= f.pw / 2 + f.br) {
            L.paddleBounce(b, f.px, f.pw, L.speed(f.hits, f.hh, f.wave)); b.y = f.py - f.br - .5; api.sfx('hit'); api.haptic('light');
          }
          var cols = 6, bw = (W - 28) / cols, bh = Math.min(26, (f.py - f.top - 120) / 7);
          for (var i = 0; i < f.buds.length; i++) { if (!f.buds[i]) continue;
            var x = 14 + (i % cols) * bw + 3, y = f.top + Math.floor(i / cols) * (bh + 6), w = bw - 6;
            var cx = U.clamp(b.x, x, x + w), cy = U.clamp(b.y, y, y + bh);
            if (U.dist(b.x, b.y, cx, cy) < f.br) {
              if (Math.abs(b.x - cx) > Math.abs(b.y - cy)) b.vx = b.x < cx ? -Math.abs(b.vx) : Math.abs(b.vx); else b.vy = b.y < cy ? -Math.abs(b.vy) : Math.abs(b.vy);
              burst(f, i); break;
            }
          }
          var sp2 = Math.hypot(b.vx, b.vy), minVy = sp2 * .3;
          if (Math.abs(b.vy) < minVy) { b.vy = (b.vy < 0 ? -1 : 1) * minVy; b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(Math.max(0, sp2 * sp2 - minVy * minVy)); }
          if (b.y - f.br > f.hh) { loseLife(f); return; }
        }
      }
      function drawField(g, f, ox, oy) {
        var pc = f.p === 1 ? U.P1 : U.P2, th = api.theme;
        var cols = 6, bw = (W - 28) / cols, bh = Math.min(26, (f.py - f.top - 120) / 7);
        f.buds.forEach(function (v, i) { if (!v) return; bud(g, 14 + (i % cols) * bw + 3, f.top + Math.floor(i / cols) * (bh + 6), bw - 6, bh, COLS[Math.floor(i / cols) % 5], v === 2); });
        f.parts.forEach(function (q) { g.globalAlpha = 1 - q.t / .5; g.fillStyle = q.c; U.circle(g, q.x, q.y, 4); g.fill(); }); g.globalAlpha = 1;
        f.pearls.forEach(function (q) { g.fillStyle = '#EAFBFF'; U.circle(g, q.x, q.y, 8); g.fill(); g.strokeStyle = '#7FC8E8'; g.lineWidth = 2; g.stroke(); });
        leaf(g, f.px, f.py, f.pw, f.ph, pc);
        var b = f.ball; if (!f.over) { g.fillStyle = 'rgba(190,235,255,.35)'; U.circle(g, b.x, b.y, f.br * 1.6); g.fill(); g.fillStyle = '#F2FCFF'; U.circle(g, b.x, b.y, f.br); g.fill(); g.fillStyle = '#fff'; U.circle(g, b.x - f.br * .3, b.y - f.br * .35, f.br * .3); g.fill(); }
        // HUD
        if (duo) {
          U.text(g, f.score, W * .12, 26, 22, pc, 'center', 900);
          for (var d = 0; d < 5; d++) { g.fillStyle = d < f.lives ? '#BDEBFF' : 'rgba(255,255,255,.15)'; U.circle(g, W * .8 + d * 14, 26, 5); g.fill(); }
          if (f.over) U.text(g, 'Out of dewdrops', W / 2, f.hh * .55, 22, th.soft, 'center', 900);
        }
        if (f.msgT > 0) U.text(g, f.msg, W / 2, f.py - 70, 22, '#FFE39A', 'center', 900);
      }
      return {
        tension: function () { return MG_JUICE.tension({ level: Math.min(1, F[0].hits / 60) }); },
        debug: function () { return { duo: duo, over: over, f: F.map(function (f) { return { score: f.score, lives: f.lives, px: f.px, py: f.py, ball: f.ball, buds: f.buds.filter(Boolean).length, over: f.over, wave: f.wave, serve: f.serve }; }) }; },
        update: function (dt) { F.forEach(function (f) { step(f, dt); }); },
        down: function (id, x, y) {
          if (over) return;
          if (!duo) { F[0].target = x; if (F[0].ball.stuck) launch(F[0]); return; }
          var loc = U.half.local(x, y, W, H), f = F[loc.p - 1]; f.target = loc.x; if (f.ball.stuck) launch(f);
        },
        move: function (id, x, y) {
          if (over) return;
          if (!duo) { F[0].target = x; return; }
          var loc = U.half.local(x, y, W, H); F[loc.p - 1].target = loc.x;
        },
        draw: function (g) {
          var th = api.theme;
          if (!duo) {
            var f = F[0];
            U.text(g, 'Points {0}'.replace('{0}', f.score), W * .3, api.safeTop + 40, 24, th.ink, 'center', 900);
            if (api.best != null) U.text(g, 'Best ' + api.best, W * .72, api.safeTop + 40, 17, th.soft, 'center', 800);
            for (var d = 0; d < 5; d++) { if (d >= 3 && d >= f.lives) continue; g.fillStyle = d < f.lives ? '#BDEBFF' : 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(W / 2 + (d - 1) * 24, api.safeTop + 62); g.bezierCurveTo(W / 2 + (d - 1) * 24 + 8, api.safeTop + 72, W / 2 + (d - 1) * 24 + 6, api.safeTop + 80, W / 2 + (d - 1) * 24, api.safeTop + 80); g.bezierCurveTo(W / 2 + (d - 1) * 24 - 6, api.safeTop + 80, W / 2 + (d - 1) * 24 - 8, api.safeTop + 72, W / 2 + (d - 1) * 24, api.safeTop + 62); g.fill(); }
            drawField(g, f, 0, 0);
          } else {
            [1, 2].forEach(function (p) { U.half.begin(g, p, W, H); drawField(g, F[p - 1], 0, 0); U.half.end(g); });
            U.divider(g, W, H, th);
          }
        }
      };
    }
  });
})();
