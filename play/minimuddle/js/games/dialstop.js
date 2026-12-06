/* Dial Stop (original): a needle sweeps around a dial; tap when it is inside the golden zone. Each hit shrinks the zone,
 * speeds the needle up and flips its direction. Duo: race to 6 hits (a miss stuns you briefly). Solo: 3 lives.
 * M2 twist: Drifting gold mode - the zone itself slides around the rim (faster after each hit), so you time two moving things. */
(function () {
  'use strict';
  var U = MG_U, TAU = Math.PI * 2;
  var TOL = 4 * Math.PI / 180;   // a few degrees of grace so the edge of the drawn gold always counts
  var L = MG.logic.dial = {
    TOL: TOL,
    /** signed shortest angle from zone centre z to needle a, in [-PI, PI) (handles any number of turns either way) */
    diff: function (a, z) { var d = ((a - z) % TAU + TAU) % TAU; return d >= Math.PI ? d - TAU : d; },
    /** same geometry as the drawing: gold arc spans z - w/2 .. z + w/2 */
    inZone: function (a, z, w, tol) { return Math.abs(L.diff(a, z)) <= w / 2 + (tol == null ? TOL : tol); },
    /** degrees outside the gold edge (0 when inside) */
    /** degrees past the grace edge (0 when it counts); a real miss always reports at least 1° */
    missBy: function (a, z, w, tol) { var t = tol == null ? TOL : tol, m = (Math.abs(L.diff(a, z)) - w / 2 - t) * 180 / Math.PI; return m <= 1e-9 ? 0 : Math.max(1, Math.round(m)); },
    /** the gold arc exactly as drawn (butt caps, so no extra visible gold past these angles) */
    goldArc: function (z, w) { return [z - w / 2, z + w / 2]; },
    /** full judgement of a tap at needle angle a (dir = +1 clockwise on screen / -1): signed shortest delta to each gold
     *  edge, d = ((a - edge + 180°) mod 360°) - 180°; the nearer edge decides early/late (by spin direction) and the
     *  dashed arc (edge -> needle, |d| <= 180°). by = degrees past the grace edge. */
    judge: function (a, z, w, tol, dir) {
      var t = tol == null ? TOL : tol, lo = z - w / 2, hi = z + w / 2, dl = L.diff(a, lo), dh = L.diff(a, hi);
      var hit = L.inZone(a, z, w, t), near = Math.abs(dl) <= Math.abs(dh) ? { e: lo, d: dl } : { e: hi, d: dh };
      var early = (dir || 1) > 0 ? near.d < 0 : near.d > 0;
      return { hit: hit, by: hit ? 0 : L.missBy(a, z, w, t), early: !hit && early, arc: [near.e, near.e + near.d, near.d < 0], span: Math.abs(near.d) };
    },
    /** shortest arc from the nearer gold edge to the needle: [start, end, anticlockwise] */
    missArc: function (a, z, w) { var d = L.diff(a, z), edge = d < 0 ? z - w / 2 : z + w / 2, delta = L.diff(a, edge); return [edge, edge + delta, delta < 0]; },
    /** grace in radians: half the 7px needle (its round cap has the same radius) plus 2px, at the gold radius; never below TOL */
    /** Drifting gold: zone speed (rad/s) after n hits */
    driftSpeed: function (hits) { return Math.min(2.2, .55 + hits * .09); },
    tolFor: function (r) { return Math.max(TOL, (3.5 + 2) / (r * .74)); }
  };
  MG.register({
    id: 'dial', name: 'Dial Stop', color: '#C9A227', duo: 'split', solo: 'score', soloNote: '3 lives', lockCost: 150,
    tagline: 'Stop the needle in the gold.',
    rules: ['The needle sweeps around your dial.', 'Tap when it is inside the golden zone.', 'Each hit shrinks the zone and speeds up the needle.', 'Solo: 3 misses and you are out. 2 players: first to 6 hits.'],
    modes: [{ id: 'classic', name: 'Classic', note: 'The gold sits still; the needle speeds up after every hit.' },
      { id: 'drift', name: 'Drifting gold', note: 'The gold zone slides around the rim too, a little faster after every hit.' ,
        rules: ['Stop the needle in the gold zone.', 'In this mode the gold zone slides around the rim as well as the needle.', 'It drifts a little faster after every hit.', 'You have 3 lives.'] }],
    icon: function (g, s) { g.fillStyle = '#FFF6E9'; U.circle(g, s / 2, s / 2, s * .32); g.fill(); g.strokeStyle = '#FFC94A'; g.lineWidth = s * .08; g.beginPath(); g.arc(s / 2, s / 2, s * .25, -1.2, -.4); g.stroke(); g.strokeStyle = '#2B2350'; g.lineWidth = s * .035; g.lineCap = 'round'; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + Math.cos(-.8) * s * .27, s / 2 + Math.sin(-.8) * s * .27); g.stroke(); g.fillStyle = '#2B2350'; U.circle(g, s / 2, s / 2, s * .04); g.fill(); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, seed = Math.floor(api.rng() * 1e9), GOAL = 6;
      var ps = (duo ? [1, 2] : [1]).map(function (p) { var r = U.rng(seed); return { p: p, r: r, a: -Math.PI / 2, shown: -Math.PI / 2, dir: 1, sp: 2.6, z: r() * TAU, w: .95, hits: 0, miss: 0, stun: 0, flash: 0, ok: 0, hold: 0, mark: null }; });
      var over = false, drift = api.gmode === 'drift';
      function shot(P) {
        if (over || P.stun > 0 || P.hold > 0) return;
        // judge on exactly the angle that was last drawn, then freeze the needle there
        var a = P.shown; P.a = a;
        if (L.judge(a, P.z, P.w, P.tol, P.dir).hit) { P.hits++; if (drift) P.zd = P.r() < .5 ? -1 : 1; P.ok = .5; P.hold = .12; P.mark = null; api.sfx('perfect'); api.haptic('light'); api.shake(2.5, .12); api.popText('+1', W / 2, P.p === 2 ? H * .25 + 70 : (duo ? H * .75 : H * .5) - 70, { color: '#FFE39A', flip: duo && P.p === 2 }); P.dir *= -1; P.sp = Math.min(6.2, P.sp + .3); P.w = Math.max(.3, P.w * .88); var nz; do { nz = P.r() * TAU; } while (L.inZone(a, nz, 1.6, 0)); P.z = nz;
          if (duo && P.hits >= GOAL) { over = true; api.celebrate(W / 2, P.p === 1 ? H * .75 : H * .25, P.p === 1 ? U.P1 : U.P2); api.end({ winner: P.p, detail: ps[0].hits + ' – ' + ps[1].hits + ' hits' }); } }
        else { P.miss++; P.flash = .9; P.hold = .9; P.stun = duo ? .9 : .9; var J = L.judge(a, P.z, P.w, P.tol, P.dir); P.mark = { a: a, z: P.z, w: P.w, by: J.by, early: J.early, arc: J.arc, t: 1.2 }; api.sfx('miss'); api.haptic(!duo && P.miss >= 3 ? 'fail' : 'heavy'); api.shake(9, .3);
          if (!duo && P.miss >= 3) { over = true; api.end({ score: P.hits, title: U.pl(P.hits, 'hit'), detail: P.hits >= 15 ? 'Golden timing!' : 'Wait for the gold, then tap.', coins: U.clamp(P.hits * 2 + 4, 5, 45), delay: 1400 }); } }
      }
      function dial(g, P, x, y, r) {
        var t = api.theme, c = P.p === 1 ? U.P1 : U.P2;
        g.fillStyle = 'rgba(0,0,0,.22)'; U.circle(g, x + 3, y + 6, r + 10); g.fill();
        g.fillStyle = c; U.circle(g, x, y, r + 10); g.fill(); g.fillStyle = '#FFF6E9'; U.circle(g, x, y, r); g.fill();
        g.strokeStyle = 'rgba(43,35,80,.25)'; g.lineWidth = 2; for (var i = 0; i < 24; i++) { var a = i / 24 * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .86, y + Math.sin(a) * r * .86); g.lineTo(x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95); g.stroke(); }
        P.shown = P.a;   // the exact angle on screen; taps are judged on this value
        P.tol = L.tolFor(r);   // grace: half the 7px needle / its round cap + 2px, as an angle at the gold radius
        var zz = P.mark ? P.mark.z : P.z, ww = P.mark ? P.mark.w : P.w;
        var ga = L.goldArc(zz, ww); g.save(); g.lineCap = 'butt'; g.strokeStyle = P.ok > 0 ? '#fff' : '#FFC94A'; g.lineWidth = r * .2; g.beginPath(); g.arc(x, y, r * .74, ga[0], ga[1]); g.stroke(); g.restore();
        if (P.mark) { // miss indicator: where the needle stopped vs the gold
          g.strokeStyle = '#E0565B'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + Math.cos(P.mark.a) * r * .6, y + Math.sin(P.mark.a) * r * .6); g.lineTo(x + Math.cos(P.mark.a) * r * 1.02, y + Math.sin(P.mark.a) * r * 1.02); g.stroke();
          var ma = P.mark.arc;   // always the short way round, even across 0°/360°
          g.save(); g.lineCap = 'butt'; g.strokeStyle = 'rgba(224,86,91,.55)'; g.lineWidth = 4; g.setLineDash([5, 5]); g.beginPath(); g.arc(x, y, r * .96, ma[0], ma[1], ma[2]); g.stroke(); g.restore();
        }
        g.save(); g.strokeStyle = P.mark ? '#E0565B' : '#2B2350'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(P.a) * r * .9, y + Math.sin(P.a) * r * .9); g.stroke(); g.restore();
        g.fillStyle = '#2B2350'; U.circle(g, x, y, 11); g.fill();
        if (P.flash > 0) { g.globalAlpha = P.flash; g.strokeStyle = '#E0565B'; g.lineWidth = 6; U.circle(g, x, y, r + 14); g.stroke(); g.globalAlpha = 1; }
      }
      return {
        tension: function () { return duo ? MG_JUICE.tension({ scores: [ps[0].hits, ps[1].hits], goal: GOAL }) : MG_JUICE.tension({ level: ps[0].miss / 3 * .8 + Math.min(.3, ps[0].hits / 40) }); },
        debug: function () { return { ps: ps }; },   // read-only test hook (headless checks)
        update: function (dt) {
          ps.forEach(function (P) { P.stun = Math.max(0, P.stun - dt); P.flash = Math.max(0, P.flash - dt); P.ok = Math.max(0, P.ok - dt); if (P.mark && !over) { P.mark.t -= dt; if (P.mark.t <= 0) P.mark = null; } if (P.hold > 0) { P.hold -= dt; return; } if (!over) { P.a += P.dir * P.sp * dt; if (drift) P.z += (P.zd || 1) * L.driftSpeed(P.hits) * dt; } });
        },
        down: function (id, x, y) { var P = duo ? ps[y < H / 2 ? 1 : 0] : ps[0]; shot(P); },
        draw: function (g) {
          var t = api.theme;
          if (duo) {
            ps.forEach(function (P) { U.half.begin(g, P.p, W, H); var hh = H / 2, c = P.p === 1 ? U.P1 : U.P2;
              g.fillStyle = c; g.globalAlpha = .08; g.fillRect(0, 0, W, hh); g.globalAlpha = 1;
              dial(g, P, W / 2, hh * .5, Math.min(W * .3, hh * .32));
              for (var i = 0; i < GOAL; i++) { U.circle(g, W / 2 + (i - (GOAL - 1) / 2) * 24, hh * .9, 8); g.fillStyle = i < P.hits ? c : 'rgba(255,255,255,.18)'; g.fill(); }
              U.text(g, P.mark ? 'Missed by ' + P.mark.by + '° (' + (P.mark.early ? 'early' : 'late') + ')' : 'Player ' + P.p, W / 2, hh * .09 + 8, 16, P.mark ? '#E0565B' : t.soft, 'center', 900);
              U.half.end(g); });
            U.divider(g, W, H, t);
          } else {
            var P = ps[0]; dial(g, P, W / 2, H * .52, Math.min(W * .36, H * .22));
            U.text(g, P.hits, W / 2, api.safeTop + 64, 56, t.ink, 'center', 900);
            for (var k = 0; k < 3; k++) { U.path(g, 'heart', W / 2 + (k - 1) * 34, api.safeTop + 112, 11); g.fillStyle = k < 3 - P.miss ? '#FF6F91' : 'rgba(255,255,255,.18)'; g.fill(); }
            U.text(g, P.mark ? 'Missed by ' + P.mark.by + '° (' + (P.mark.early ? 'too early' : 'too late') + ')' : 'Tap anywhere when the needle is in the gold', W / 2, H - api.safeBottom - 44, P.mark ? 18 : 15, P.mark ? '#E0565B' : t.soft, 'center', P.mark ? 900 : 700);
          }
        }
      };
    }
  });
})();
