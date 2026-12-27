/* Kitehover (original kite timing game): a kite flies through the sky.
 * Hold anywhere to climb, let go to sink. Drifting wind bands cross the sky; keep the kite inside the band it is flying through.
 * Bows float inside the bands: fly through a bow to collect it. Leaving a band, or touching the top or bottom of the sky, costs one of three gusts.
 * The bands drift faster and grow narrower as you fly, and a round lasts at most 60 seconds.
 * Solo: bows collected. 2 players: split screen, the same sky on each half; most bows wins.
 * Kite, bows, clouds and wind bands drawn in code. */
(function () {
  'use strict';
  var U = MG_U, LIVES = 3, TIME = 60, SKY = 600;
  var L = MG.logic.kite = {
    TIME: TIME, LIVES: LIVES, SKY: SKY,
    GRAV: 900, LIFT: 1750, MAXV: 330,
    speed: function (t) { return 120 + Math.min(110, t * 2.2); },
    halfBand: function (t) { return Math.max(70, 116 - t * .75); },
    spacing: function () { return 330; },
    /** vertical centre of the wind at world distance u (sky units, 0 top .. SKY bottom): one continuous drifting river */
    centreAt: function (u, t, seed) {
      var ph = (seed % 628) / 100;
      var y = SKY / 2 + 110 * Math.sin(u * .0034 + t * .22 + ph) + 45 * Math.sin(u * .0072 - t * .38 + ph * 1.7) + Math.min(22, t * .4) * Math.sin(u * .011 + t * .55);
      return U.clamp(y, 125, SKY - 125);
    },
    step: function (k, dt, hold) {
      k.vy += (hold ? -L.LIFT + L.GRAV * .35 : L.GRAV) * dt;
      k.vy = U.clamp(k.vy, -L.MAXV, L.MAXV);
      k.y += k.vy * dt;
    }
  };
  function kite(g, x, y, s, col, tilt) {
    g.save(); g.translate(x, y); g.rotate(tilt || 0);
    // tail
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = Math.max(1.5, s * .05); g.beginPath(); g.moveTo(0, s * .5);
    for (var i = 1; i <= 5; i++) { g.lineTo(Math.sin(i * 1.3) * s * .18 - i * s * .12, s * .5 + i * s * .2); } g.stroke();
    g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.moveTo(0, -s * .55 + 3); g.lineTo(s * .42 + 2, 3); g.lineTo(0, s * .55 + 3); g.lineTo(-s * .42 + 2, 3); g.closePath(); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(0, -s * .55); g.lineTo(s * .42, 0); g.lineTo(0, s * .55); g.lineTo(-s * .42, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(0, -s * .55); g.lineTo(s * .42, 0); g.lineTo(0, 0); g.closePath(); g.fill();
    g.fillStyle = '#FFE39A'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * .55); g.lineTo(-s * .42, 0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(60,30,40,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -s * .55); g.lineTo(s * .42, 0); g.lineTo(0, s * .55); g.lineTo(-s * .42, 0); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(0, -s * .55); g.lineTo(0, s * .55); g.moveTo(-s * .42, 0); g.lineTo(s * .42, 0); g.stroke();
    g.restore();
  }
  function bow(g, x, y, s, col) {
    g.fillStyle = col || '#FF7AA8';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - s * .5, y - s * .3); g.lineTo(x - s * .5, y + s * .3); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * .5, y - s * .3); g.lineTo(x + s * .5, y + s * .3); g.closePath(); g.fill();
    g.fillStyle = '#FFD1E0'; U.circle(g, x, y, s * .14); g.fill();
    g.strokeStyle = col || '#FF7AA8'; g.lineWidth = Math.max(1.5, s * .08); g.beginPath(); g.moveTo(x - s * .05, y + s * .1); g.lineTo(x - s * .2, y + s * .5); g.moveTo(x + s * .05, y + s * .1); g.lineTo(x + s * .2, y + s * .5); g.stroke();
  }
  MG.register({
    id: 'kite', name: 'Kitehover', color: '#CCBBDD', duo: 'split', solo: 'score', soloNote: '60 seconds', batch: 9,
    tagline: 'Hold to climb and stay in the wind.',
    rules: ['Hold anywhere to make the kite climb. Let go and it sinks.', 'Drifting wind bands cross the sky. Keep the kite inside the band.', 'Fly through the bows inside the bands to collect them.', 'Leaving a band, or touching the top or bottom of the sky, costs one of your three gusts.', 'The bands drift faster and grow narrower as you fly. A round lasts at most 60 seconds.', '2 players: split screen, the same sky; most bows wins.'],
    icon: function (g, s) {
      g.fillStyle = '#6FB7E8'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(s * .08, s * .62); g.bezierCurveTo(s * .3, s * .4, s * .6, s * .8, s * .92, s * .5); g.lineTo(s * .92, s * .68); g.bezierCurveTo(s * .6, s * .96, s * .3, s * .58, s * .08, s * .8); g.closePath(); g.fill();
      kite(g, s * .46, s * .46, s * .5, '#FF6F61', -.2);
      bow(g, s * .74, s * .3, s * .22);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var seed = Math.floor(rnd() * 100000);
      function mk(p) { return { p: p, y: L.centreAt(0, 0, seed), vy: 0, hold: false, score: 0, lives: LIVES, over: false, done: false, inv: 1.2, flash: 0, msg: '', msgT: 0, got: {} }; }
      var F = duo ? [mk(1), mk(2)] : [mk(1)], over = false, t = 0, scroll = 0;
      // bows: one per band, placed in the middle of the band
      function bowAt(k) { var r = U.rng(seed + k * 131 + 7); return { dx: .3 + r() * .4, dy: (r() - .5) * .8 }; }
      function field(f) {
        var hh = duo ? H / 2 : H, land = !duo && H < 520 && W > H * 1.3;
        var side = land ? Math.min(220, W * .27) : 0;
        var top = duo ? 40 : land ? api.safeTop + 8 : api.safeTop + 96;
        var bot = hh - (duo ? 10 : api.safeBottom + (land ? 58 : 92));   // room under the sky for the first-play hint (two lines on small phones)
        var left = land ? side + 8 : 8;
        return { hh: hh, top: top, bot: bot, left: left, w: W - left - 8, land: land, side: side, sc: (bot - top) / SKY };
      }
      function sy(D, y) { return D.top + y * D.sc; }
      function finish() {
        if (over) return;
        if (!duo) { if (F[0].over) { over = true; var s = F[0]; api.end({ score: s.score, title: U.pl(s.score, 'bow'), detail: s.done ? '60 seconds flown' : 'Out of gusts', coins: U.clamp(8 + s.score * 1.5, 8, 45), delay: 900 }); } return; }
        if (F[0].over && F[1].over) { over = true; var a = F[0].score, b = F[1].score; api.end({ winner: a > b ? 1 : b > a ? 2 : 0, detail: '{0} – {1} bows'.replace('{0}', a).replace('{1}', b), delay: 900 }); }
      }
      /** band index whose stretch the kite is in, and its centre at the kite's x */
      function bandInfo(D, f) {
        var kx = D.w * .3, world = scroll + kx, sp = L.spacing();
        var k = Math.floor(world / sp), local = world - k * sp;
        return { k: k, local: local, sp: sp, kx: kx };
      }
      function lose(f, why) {
        if (f.inv > 0 || f.over) return;
        f.lives--; f.inv = 1.4; f.flash = .35; f.msg = why; f.msgT = .9;
        api.sfx('bad'); api.haptic('medium'); if (!duo) api.shake(5, .18);
        if (f.lives <= 0) { f.lives = 0; f.over = true; finish(); }
      }
      function step(f, dt) {
        if (f.msgT > 0) f.msgT -= dt;
        f.flash = Math.max(0, f.flash - dt); f.inv = Math.max(0, f.inv - dt);
        if (f.over) return;
        L.step(f, dt, f.hold);
        var D = field(f), B = bandInfo(D, f);
        if (f.y < 14) { f.y = 14; f.vy = Math.max(0, f.vy); lose(f, 'Sky edge'); }
        if (f.y > SKY - 14) { f.y = SKY - 14; f.vy = Math.min(0, f.vy); lose(f, 'Sky edge'); }
        var c = L.centreAt(scroll + B.kx, t, seed), hb = L.halfBand(t);
        // gap between bands: short gap where the band fades; only count leaving while inside a band stretch
        var inGap = B.local > B.sp - 46;
        if (!inGap && Math.abs(f.y - c) > hb) lose(f, 'Out of the wind');
        // bows
        var bw = bowAt(B.k), bx = B.sp * bw.dx, by = c + bw.dy * hb * .6;
        if (!f.got[B.k] && Math.abs(B.local - bx) < 26 && Math.abs(f.y - by) < 30) {
          f.got[B.k] = 1; f.score++; f.msg = 'Bow!'; f.msgT = .6;
          api.sfx('score'); api.haptic('light');
          if (!duo) api.popText('+1', D.left + B.kx, sy(D, f.y) - 30, { color: '#FFE39A', size: 22 });
        }
        if (t >= TIME) { f.over = true; f.done = true; api.sfx('perfect'); finish(); }
      }
      return {
        debug: function () { return { t: t, over: over, duo: duo, scroll: scroll, seed: seed, f: F.map(function (f) { var D = field(f), B = bandInfo(D, f); return { y: f.y, vy: f.vy, hold: f.hold, score: f.score, lives: f.lives, over: f.over, inv: f.inv, band: B.k, centre: L.centreAt(scroll + B.kx, t, seed), hb: L.halfBand(t), local: B.local, kx: D.left + B.kx, sy: sy(D, f.y), sc: D.sc, top: D.top, bow: bowAt(B.k), sp: B.sp }; }) }; },
        update: function (dt) {
          if (over) { t += dt; return; }
          t += dt; scroll += L.speed(t) * dt;
          F.forEach(function (f) { step(f, dt); });
          if (!duo && !over) api.music(Math.min(1, t / TIME));
        },
        down: function (id, x, y) {
          if (over) return;
          var f = !duo ? F[0] : F[U.half.local(x, y, W, H).p - 1];
          f.hold = true; f.pid = id;
        },
        up: function (id, x, y) {
          var f = F.filter(function (q) { return q.pid === id; })[0];
          if (f) { f.hold = false; f.pid = null; }
        },
        draw: function (g) {
          F.forEach(function () {});
          if (!duo) drawField(g, F[0]);
          else { [1, 2].forEach(function (p) { U.half.begin(g, p, W, H); drawField(g, F[p - 1]); U.half.end(g); }); U.divider(g, W, H, api.theme); }
        }
      };
      function drawField(g, f) {
        var D = field(f), th = api.theme, pc = f.p === 1 ? U.P1 : U.P2;
        // sky
        var sg = g.createLinearGradient(0, D.top, 0, D.bot); sg.addColorStop(0, '#5FA8DC'); sg.addColorStop(1, '#BFE3F5');
        g.save(); U.rr(g, D.left, D.top, D.w, D.bot - D.top, 18); g.clip();
        g.fillStyle = sg; g.fillRect(D.left, D.top, D.w, D.bot - D.top);
        // clouds
        g.fillStyle = 'rgba(255,255,255,.55)';
        for (var q = 0; q < 5; q++) { var cx = D.left + ((q * 230 - scroll * .35) % (D.w + 200) + D.w + 200) % (D.w + 200) - 100, cy = D.top + (D.bot - D.top) * (.12 + (q % 3) * .3); g.beginPath(); g.ellipse(cx, cy, 34, 12, 0, 0, U.TAU); g.ellipse(cx + 18, cy - 6, 20, 12, 0, 0, U.TAU); g.fill(); }
        // bands
        var sp = L.spacing(), hb = L.halfBand(t), k0 = Math.floor(scroll / sp) - 1;
        for (var k = k0; k < k0 + Math.ceil(D.w / sp) + 3; k++) {
          var x1 = D.left + k * sp - scroll, x2 = x1 + sp - 46;
          if (x2 < D.left || x1 > D.left + D.w) continue;
          g.beginPath();
          for (var xx = Math.max(x1, D.left - 10); xx <= Math.min(x2, D.left + D.w + 10); xx += 12) { var c = L.centreAt(k * sp + (xx - x1), t, seed); var yy = sy(D, c - hb); if (xx === Math.max(x1, D.left - 10)) g.moveTo(xx, yy); else g.lineTo(xx, yy); }
          for (var xx2 = Math.min(x2, D.left + D.w + 10); xx2 >= Math.max(x1, D.left - 10); xx2 -= 12) { var c2 = L.centreAt(k * sp + (xx2 - x1), t, seed); g.lineTo(xx2, sy(D, c2 + hb)); }
          g.closePath();
          g.fillStyle = 'rgba(255,255,255,.26)'; g.fill();
          g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.stroke();
          // bow
          if (!f.got[k]) { var bw = bowAt(k), bx = x1 + sp * bw.dx, by = L.centreAt(k * sp + sp * bw.dx, t, seed) + bw.dy * hb * .6; if (bx > D.left - 20 && bx < D.left + D.w + 20) bow(g, bx, sy(D, by), Math.max(22, 40 * D.sc * 1.2) * (1 + Math.sin(t * 4 + k) * .06)); }
        }
        var kx = D.left + D.w * .3;
        g.save(); if (f.inv > 0 && Math.floor(f.inv * 10) % 2 === 0) g.globalAlpha = .45;
        kite(g, kx, sy(D, f.y), Math.max(34, 70 * D.sc * 1.1), duo ? pc : '#FF6F61', U.clamp(f.vy / 900, -.45, .45));
        g.restore();
        if (f.flash > 0) { g.fillStyle = 'rgba(255,90,90,' + f.flash * .8 + ')'; g.fillRect(D.left, D.top, D.w, D.bot - D.top); }
        g.restore();
        // HUD
        var left = Math.max(0, TIME - t);
        if (D.land) {
          var lx = D.side / 2 + 8;
          U.text(g, U.pl(f.score, 'bow'), lx, api.safeTop + 90, 24, th.ink, 'center', 900);
          U.text(g, Math.ceil(left) + ' s', lx, api.safeTop + 124, 17, th.soft, 'center', 800);
          for (var i = 0; i < LIVES; i++) bow(g, lx + (i - 1) * 24, api.safeTop + 160, 18, i < f.lives ? '#FF7AA8' : 'rgba(255,255,255,.2)');
        } else {
          var hy = duo ? 20 : api.safeTop + 44;
          U.text(g, U.pl(f.score, 'bow'), duo ? W * .72 : Math.max(W * .34, 120), hy, duo ? 20 : 24, duo ? pc : th.ink, 'center', 900);
          U.text(g, Math.ceil(left) + ' s', duo ? W * .3 : W * .74, hy, duo ? 16 : 18, th.soft, 'center', 800);
          for (var j = 0; j < LIVES; j++) bow(g, W / 2 + (j - 1) * 24, duo ? 20 : api.safeTop + 78, 16, j < f.lives ? '#FF7AA8' : 'rgba(255,255,255,.25)');
        }
        var line = f.over ? (f.done ? 'Time up!' : 'Out of gusts') : f.msgT > 0 ? f.msg : '';
        if (line) U.text(g, line, D.left + D.w / 2, D.bot - 22, duo ? 15 : 18, f.msg === 'Bow!' ? '#FFE39A' : '#FFF1F1', 'center', 900);
      }
    }
  });
})();
