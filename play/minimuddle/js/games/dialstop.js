/* Dial Stop (original): a needle sweeps around a dial; tap when it is inside the golden zone. Each hit shrinks the zone,
 * speeds the needle up and flips its direction. Duo: race to 6 hits (a miss stuns you briefly). Solo: 3 lives. */
(function () {
  'use strict';
  var U = MG_U, TAU = Math.PI * 2;
  var L = MG.logic.dial = {
    inZone: function (a, z, w) { var d = ((a - z) % TAU + TAU * 1.5) % TAU - Math.PI; return Math.abs(d) <= w / 2; }
  };
  MG.register({
    id: 'dial', name: 'Dial Stop', color: '#C9A227', duo: 'split', solo: 'score', soloNote: '3 lives', lockCost: 150,
    tagline: 'Stop the needle in the gold.',
    rules: ['The needle sweeps around your dial.', 'Tap when it is inside the golden zone.', 'Each hit shrinks the zone and speeds up the needle.', 'Solo: 3 misses and you are out. 2 players: first to 6 hits.'],
    icon: function (g, s) { g.fillStyle = '#FFF6E9'; U.circle(g, s / 2, s / 2, s * .32); g.fill(); g.strokeStyle = '#FFC94A'; g.lineWidth = s * .08; g.beginPath(); g.arc(s / 2, s / 2, s * .25, -1.2, -.4); g.stroke(); g.strokeStyle = '#2B2350'; g.lineWidth = s * .035; g.lineCap = 'round'; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + Math.cos(-.8) * s * .27, s / 2 + Math.sin(-.8) * s * .27); g.stroke(); g.fillStyle = '#2B2350'; U.circle(g, s / 2, s / 2, s * .04); g.fill(); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, seed = Math.floor(api.rng() * 1e9), GOAL = 6;
      var ps = (duo ? [1, 2] : [1]).map(function (p) { var r = U.rng(seed); return { p: p, r: r, a: -Math.PI / 2, dir: 1, sp: 2.6, z: r() * TAU, w: .95, hits: 0, miss: 0, stun: 0, flash: 0, ok: 0 }; });
      var over = false;
      function shot(P) {
        if (over || P.stun > 0) return;
        if (L.inZone(P.a, P.z, P.w)) { P.hits++; P.ok = .5; api.sfx('perfect'); api.buzz(12); P.dir *= -1; P.sp = Math.min(6.2, P.sp + .3); P.w = Math.max(.3, P.w * .88); var nz; do { nz = P.r() * TAU; } while (L.inZone(P.a, nz, 1.6)); P.z = nz;
          if (duo && P.hits >= GOAL) { over = true; api.celebrate(W / 2, P.p === 1 ? H * .75 : H * .25, P.p === 1 ? U.P1 : U.P2); api.end({ winner: P.p, detail: ps[0].hits + ' – ' + ps[1].hits + ' hits' }); } }
        else { P.miss++; P.flash = .6; P.stun = duo ? .8 : .5; api.sfx('miss'); api.buzz(30);
          if (!duo && P.miss >= 3) { over = true; api.end({ score: P.hits, title: P.hits + ' hits', detail: P.hits >= 15 ? 'Golden timing!' : 'Wait for the gold, then tap.', coins: U.clamp(P.hits * 2 + 4, 5, 45) }); } }
      }
      function dial(g, P, x, y, r) {
        var t = api.theme, c = P.p === 1 ? U.P1 : U.P2;
        g.fillStyle = 'rgba(0,0,0,.22)'; U.circle(g, x + 3, y + 6, r + 10); g.fill();
        g.fillStyle = c; U.circle(g, x, y, r + 10); g.fill(); g.fillStyle = '#FFF6E9'; U.circle(g, x, y, r); g.fill();
        g.strokeStyle = 'rgba(43,35,80,.25)'; g.lineWidth = 2; for (var i = 0; i < 24; i++) { var a = i / 24 * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .86, y + Math.sin(a) * r * .86); g.lineTo(x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95); g.stroke(); }
        g.strokeStyle = P.ok > 0 ? '#fff' : '#FFC94A'; g.lineWidth = r * .2; g.beginPath(); g.arc(x, y, r * .74, P.z - P.w / 2, P.z + P.w / 2); g.stroke();
        g.strokeStyle = P.stun > 0 ? '#E0565B' : '#2B2350'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(P.a) * r * .9, y + Math.sin(P.a) * r * .9); g.stroke();
        g.fillStyle = '#2B2350'; U.circle(g, x, y, 11); g.fill();
        if (P.flash > 0) { g.globalAlpha = P.flash; g.strokeStyle = '#E0565B'; g.lineWidth = 6; U.circle(g, x, y, r + 14); g.stroke(); g.globalAlpha = 1; }
      }
      return {
        update: function (dt) {
          ps.forEach(function (P) { P.stun = Math.max(0, P.stun - dt); P.flash = Math.max(0, P.flash - dt); P.ok = Math.max(0, P.ok - dt); if (!over) P.a += P.dir * P.sp * dt * (P.stun > 0 ? .3 : 1); });
        },
        down: function (id, x, y) { var P = duo ? ps[y < H / 2 ? 1 : 0] : ps[0]; shot(P); },
        draw: function (g) {
          var t = api.theme;
          if (duo) {
            ps.forEach(function (P) { U.half.begin(g, P.p, W, H); var hh = H / 2, c = P.p === 1 ? U.P1 : U.P2;
              g.fillStyle = c; g.globalAlpha = .08; g.fillRect(0, 0, W, hh); g.globalAlpha = 1;
              dial(g, P, W / 2, hh * .5, Math.min(W * .3, hh * .32));
              for (var i = 0; i < GOAL; i++) { U.circle(g, W / 2 + (i - (GOAL - 1) / 2) * 24, hh * .9, 8); g.fillStyle = i < P.hits ? c : 'rgba(255,255,255,.18)'; g.fill(); }
              U.text(g, P.stun > 0 ? 'Missed!' : 'Player ' + P.p, W / 2, hh * .09 + 8, 16, P.stun > 0 ? '#E0565B' : t.soft, 'center', 900);
              U.half.end(g); });
            U.divider(g, W, H, t);
          } else {
            var P = ps[0]; dial(g, P, W / 2, H * .52, Math.min(W * .36, H * .22));
            U.text(g, P.hits, W / 2, api.safeTop + 64, 56, t.ink, 'center', 900);
            for (var k = 0; k < 3; k++) { U.path(g, 'heart', W / 2 + (k - 1) * 34, api.safeTop + 112, 11); g.fillStyle = k < 3 - P.miss ? '#FF6F91' : 'rgba(255,255,255,.18)'; g.fill(); }
            U.text(g, 'Tap anywhere when the needle is in the gold', W / 2, H - api.safeBottom - 44, 15, t.soft, 'center', 700);
          }
        }
      };
    }
  });
})();
