/* Knot Untie (original): dots joined by strings arrive in a tangle. Drag the dots until no two strings cross – crossed
 * strings glow red, free ones turn green. Three knots, each a little bigger; your score is the total time. Every knot is
 * generated from a layout that is guaranteed to be untangle-able. Solo. */
(function () {
  'use strict';
  var U = MG_U;
  var L = MG.logic.knot = {
    /** planar source: jittered grid, edges right/down + one diagonal per cell, some removed; then scrambled on a circle */
    make: function (cols, rows, rnd, keep) {
      var pts = [], E = [];
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) pts.push({ x: c + (rnd() - .5) * .3, y: r + (rnd() - .5) * .3 });
      var id = function (c, r) { return r * cols + c; };
      for (var r2 = 0; r2 < rows; r2++) for (var c2 = 0; c2 < cols; c2++) {
        if (c2 < cols - 1) E.push([id(c2, r2), id(c2 + 1, r2)]); if (r2 < rows - 1) E.push([id(c2, r2), id(c2, r2 + 1)]);
        if (c2 < cols - 1 && r2 < rows - 1) E.push(rnd() < .5 ? [id(c2, r2), id(c2 + 1, r2 + 1)] : [id(c2 + 1, r2), id(c2, r2 + 1)]);
      }
      E = E.filter(function () { return rnd() < (keep || .8); });
      return { n: pts.length, E: E, solution: pts };
    },
    cross: function (a, b, c, d) { function o(p, q, r) { return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); }
      var d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d); return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0)) && d1 && d2 && d3 && d4; },
    /** set of edge indexes that cross something */
    crossings: function (P, E) { var bad = {}, n = 0; for (var i = 0; i < E.length; i++) for (var j = i + 1; j < E.length; j++) { var a = E[i], b = E[j]; if (a[0] === b[0] || a[0] === b[1] || a[1] === b[0] || a[1] === b[1]) continue;
      if (L.cross(P[a[0]], P[a[1]], P[b[0]], P[b[1]])) { bad[i] = bad[j] = 1; n++; } } return { bad: bad, n: n }; }
  };
  var LEVELS = [[3, 3, .85], [4, 3, .8], [4, 4, .72]];
  MG.register({
    id: 'knot', name: 'Knot Untie', color: '#7A64C8', duo: null, solo: 'score', soloNote: 'fastest untie', countdown: false, lowerIsBetter: true, batch: 3,
    tagline: 'Drag the dots until no strings cross.',
    rules: ['Dots are joined by strings. Some strings cross – they glow red.', 'Drag any dot to move it. Strings stretch with it.', 'When no two strings cross, the knot is untied.', 'Three knots, each bigger. Your score is the total time.'],
    bestFmt: function (v) { return v + ' s'; },
    icon: function (g, s) { var P = [[.25, .3], [.75, .3], [.25, .72], [.75, .72]]; g.lineWidth = s * .03; g.strokeStyle = '#FF6F61'; g.beginPath(); g.moveTo(s * P[0][0], s * P[0][1]); g.lineTo(s * P[3][0], s * P[3][1]); g.moveTo(s * P[1][0], s * P[1][1]); g.lineTo(s * P[2][0], s * P[2][1]); g.stroke(); g.strokeStyle = '#6BCB77'; g.beginPath(); g.moveTo(s * P[0][0], s * P[0][1]); g.lineTo(s * P[1][0], s * P[1][1]); g.stroke(); P.forEach(function (p) { g.fillStyle = '#FFF6E9'; U.circle(g, s * p[0], s * p[1], s * .07); g.fill(); }); },
    create: function (api) {
      var W = api.W, H = api.H, R = api.rng, lvl = 0, K, P, drag = {}, time = 0, over = false, solvedT = -1, cr = { n: 0, bad: {} };
      var ax = 24, ay = api.safeTop + 130, aw = W - 48, ah = H - api.safeBottom - 40 - ay, DR = Math.max(13, Math.min(W, H) * .032);
      function load() { var Lv = LEVELS[lvl]; for (var tries = 0; tries < 30; tries++) { K = L.make(Lv[0], Lv[1], R, Lv[2]); var cx = ax + aw / 2, cy = ay + ah / 2, rad = Math.min(aw, ah) * .42, order = U.shuffle(K.solution.map(function (_, i) { return i; }), R);
          P = []; order.forEach(function (v, k) { var a = k / order.length * Math.PI * 2 - Math.PI / 2; P[v] = { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad }; }); cr = L.crossings(P, K.E); if (cr.n >= 2 + lvl * 2) break; } solvedT = -1; drag = {}; }
      load();
      return {
        debug: function () { return { lvl: lvl, P: P, E: K.E, sol: K.solution, cross: cr.n, ax: ax, ay: ay, aw: aw, ah: ah, over: over, solvedT: solvedT }; },
        update: function (dt) { if (over) return; time += dt; if (solvedT >= 0) { solvedT += dt; if (solvedT > 1.1) { lvl++; if (lvl >= LEVELS.length) { over = true; var s = Math.round(time); api.end({ score: s, title: s + ' s', detail: 'All three knots untied!', coins: U.clamp(70 - s / 3, 10, 45), delay: 300 }); } else load(); } } },
        down: function (id, x, y) { if (over || solvedT >= 0) return; var best = -1, bd = DR * 2.2; P.forEach(function (p, i) { var d = U.dist(x, y, p.x, p.y); if (d < bd) { bd = d; best = i; } }); if (best >= 0) { drag[id] = { i: best, ox: P[best].x - x, oy: P[best].y - y }; api.sfx('tap'); } },
        move: function (id, x, y) { var d = drag[id]; if (!d) return; P[d.i].x = U.clamp(x + d.ox, ax + DR, ax + aw - DR); P[d.i].y = U.clamp(y + d.oy, ay + DR, ay + ah - DR); cr = L.crossings(P, K.E); },
        up: function (id) { if (!drag[id]) return; delete drag[id]; cr = L.crossings(P, K.E); if (cr.n === 0 && solvedT < 0) { solvedT = 0; api.sfx('perfect'); api.haptic('success'); api.shake(4, .2); api.P.burst(ax + aw / 2, ay + ah / 2, ['#6BCB77', '#FFC94A', '#fff'], 30, 220, 'star'); } else api.sfx('soft'); },
        draw: function (g) {
          var t = api.theme;
          U.text(g, 'Knot ' + (Math.min(lvl, LEVELS.length - 1) + 1) + ' / ' + LEVELS.length, W * .3, api.safeTop + 52, 24, t.ink, 'center', 900); U.text(g, Math.floor(time) + ' s', W * .72, api.safeTop + 52, 24, t.soft, 'center', 900);
          U.text(g, solvedT >= 0 ? 'Untied!' : cr.n + ' crossing' + (cr.n === 1 ? '' : 's') + ' left', W / 2, api.safeTop + 90, 17, solvedT >= 0 ? '#6BCB77' : cr.n ? '#FF8A80' : t.soft, 'center', 900);
          if (api.best != null) U.text(g, 'Best ' + api.best + ' s', W / 2, api.safeTop + 114, 13, t.soft, 'center', 700);
          g.fillStyle = 'rgba(0,0,0,.18)'; U.rr(g, ax, ay, aw, ah, 22); g.fill();
          g.lineCap = 'round'; K.E.forEach(function (e, i) { var a = P[e[0]], b = P[e[1]], bad = cr.bad[i]; g.strokeStyle = bad ? '#FF6F61' : solvedT >= 0 ? '#FFC94A' : '#6BCB77'; g.lineWidth = bad ? 4 : 3.5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); });
          var held = {}; Object.keys(drag).forEach(function (k) { held[drag[k].i] = 1; });
          P.forEach(function (p, i) { g.fillStyle = 'rgba(0,0,0,.3)'; U.circle(g, p.x + 1, p.y + 3, DR); g.fill(); g.fillStyle = held[i] ? '#FFC94A' : '#FFF6E9'; U.circle(g, p.x, p.y, DR * (held[i] ? 1.2 : 1)); g.fill(); g.fillStyle = '#7A64C8'; U.circle(g, p.x, p.y, DR * .38); g.fill(); });
        }
      };
    }
  });
})();
