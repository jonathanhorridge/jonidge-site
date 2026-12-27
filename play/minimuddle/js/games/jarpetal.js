/* Jarpetal (original presentation of the public-domain colour-sorting puzzle): glass jars hold stacks of flower petals.
 * Tap a jar to lift its top run of petals of one colour, then tap another jar to pour them in. Petals only pour into an empty jar
 * or onto petals of the same colour, and only as many as fit. One jar is cracked: it only takes petals of the colour it is marked with.
 * Sort until every jar holds one colour. Undo is free and gives the move back. Every shelf is mixed from a sorted shelf,
 * so it can always be solved. Solo: 6 shelves, moves add up, fewest moves. Jars and petals drawn in code. */
(function () {
  'use strict';
  var U = MG_U, CAP = 4, SHELVES = 6;
  var L = MG.logic.jar = {
    CAP: CAP, SHELVES: SHELVES,
    topRun: function (j) { if (!j.length) return 0; var c = j[j.length - 1], k = 0; while (k < j.length && j[j.length - 1 - k] === c) k++; return k; },
    /** G = {J, cracked, cc} */
    canPour: function (G, a, b) {
      var J = G.J; if (a === b || !J[a].length || J[b].length >= CAP) return false;
      var c = J[a][J[a].length - 1];
      if (b === G.cracked && c !== G.cc) return false;
      if (J[b].length && J[b][J[b].length - 1] !== c) return false;
      return true;
    },
    /** pour and return the new jar list (does not check legality) */
    pour: function (J, a, b) {
      var N = J.map(function (j) { return j.slice(); }), c = N[a][N[a].length - 1];
      while (N[a].length && N[a][N[a].length - 1] === c && N[b].length < CAP) N[b].push(N[a].pop());
      return N;
    },
    solved: function (J) { return J.every(function (j) { return j.every(function (c) { return c === j[0]; }); }); },
    key: function (J, cracked) { return J[cracked].join('') + '|' + J.filter(function (_, i) { return i !== cracked; }).map(function (j) { return j.join(''); }).sort().join('|'); },
    /** fewest pours to solve, or -1 */
    solve: function (G, limit) {
      if (L.solved(G.J)) return 0;
      var seen = {}; seen[L.key(G.J, G.cracked)] = 1; var frontier = [G.J], d = 0;
      while (frontier.length && d < (limit || 40)) {
        var next = []; d++;
        for (var s = 0; s < frontier.length; s++) for (var a = 0; a < G.J.length; a++) for (var b = 0; b < G.J.length; b++) {
          var S = { J: frontier[s], cracked: G.cracked, cc: G.cc };
          if (!L.canPour(S, a, b)) continue;
          var T = L.pour(S.J, a, b); if (L.solved(T)) return d;
          var k = L.key(T, G.cracked); if (!seen[k]) { seen[k] = 1; next.push(T); }
        }
        frontier = next;
      }
      return -1;
    },
    plan: function (k) { return { colors: k < 2 ? 3 : k < 4 ? 4 : 5, empties: 2 }; },
    /** shelf k: {J, cracked, cc, par}. Mixed by reverse pours from a sorted shelf; the cracked jar only ever holds its own colour. */
    make: function (k, rnd) {
      var P = L.plan(k), best = null;
      for (var tries = 0; tries < 200; tries++) {
        var J = [], c, e;
        for (c = 0; c < P.colors; c++) { var jar = []; for (e = 0; e < CAP; e++) jar.push(c); J.push(jar); }
        for (e = 0; e < P.empties; e++) J.push([]);
        var cracked = 0, cc = 0, steps = 14 + k * 5;
        for (var s = 0; s < steps; s++) {
          for (var t = 0; t < 40; t++) {
            var a = Math.floor(rnd() * J.length), b = Math.floor(rnd() * J.length);
            if (a === b || !J[a].length) continue;
            var col = J[a][J[a].length - 1];
            if (b === cracked && col !== cc) continue;          // never put another colour into the cracked jar
            var maxM = Math.min(L.topRun(J[a]), CAP - J[b].length); if (maxM < 1) continue;
            var m = 1 + Math.floor(rnd() * maxM), A = J.map(function (j) { return j.slice(); });
            for (var q = 0; q < m; q++) A[b].push(A[a].pop());
            // the forward pour b -> a must be legal and move exactly these m petals back
            if (A[a].length && A[a][A[a].length - 1] !== col) continue;
            if (a === cracked && col !== cc) continue;
            if (Math.min(L.topRun(A[b]), CAP - A[a].length) !== m) continue;
            J = A; break;
          }
        }
        if (L.solved(J)) continue;
        // shuffle jar order but keep track of the cracked jar
        var idx = J.map(function (_, i) { return i; });
        for (var z = idx.length - 1; z > 0; z--) { var y = Math.floor(rnd() * (z + 1)), tmp = idx[z]; idx[z] = idx[y]; idx[y] = tmp; }
        var G = { J: idx.map(function (i) { return J[i]; }), cracked: idx.indexOf(cracked), cc: cc, par: 0 };
        var d = L.solve(G);
        if (d < 0) continue;
        G.par = d;
        if (!best || d > best.par) best = G;
        if (d >= 4 + k) return G;
      }
      return best;
    },
    stars: function (moves, par) { return moves <= Math.ceil(par * 1.3) ? 3 : moves <= Math.ceil(par * 1.9) ? 2 : 1; }
  };
  var PAL = ['#FF7A6B', '#FFC94A', '#6BCB77', '#5FB8F0', '#C79BFF'];
  var MARK = ['dot', 'diamond', 'triangle', 'square', 'star'];
  function mark(g, x, y, r, c, col) {
    g.fillStyle = col; g.beginPath();
    if (MARK[c] === 'dot') U.circle(g, x, y, r * .8);
    else if (MARK[c] === 'diamond') { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); }
    else if (MARK[c] === 'triangle') { g.moveTo(x, y - r); g.lineTo(x + r * .95, y + r * .75); g.lineTo(x - r * .95, y + r * .75); g.closePath(); }
    else if (MARK[c] === 'square') g.rect(x - r * .72, y - r * .72, r * 1.44, r * 1.44);
    else { for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
    g.fill();
  }
  function petal(g, x, y, w, h, c) {
    var col = PAL[c];
    g.fillStyle = U.shade(col, -18); U.rr(g, x - w / 2, y - h, w, h, h * .42); g.fill();
    g.fillStyle = col; U.rr(g, x - w / 2 + 2, y - h + 1, w - 4, h - 4, h * .4); g.fill();
    g.fillStyle = 'rgba(255,255,255,.25)'; U.rr(g, x - w * .32, y - h + 3, w * .3, Math.max(2, h * .18), 3); g.fill();
    mark(g, x, y - h / 2, Math.min(h * .28, 7), c, 'rgba(50,25,40,.55)');
  }
  function jarPath(g, x, y, w, h) {
    // x,y = bottom centre
    var r = w * .18, neck = w * .78;
    g.beginPath(); g.moveTo(x - neck / 2, y - h); g.lineTo(x - w / 2, y - h + w * .22); g.lineTo(x - w / 2, y - r); g.quadraticCurveTo(x - w / 2, y, x - w / 2 + r, y);
    g.lineTo(x + w / 2 - r, y); g.quadraticCurveTo(x + w / 2, y, x + w / 2, y - r); g.lineTo(x + w / 2, y - h + w * .22); g.lineTo(x + neck / 2, y - h); g.closePath();
  }
  MG.register({
    id: 'jar', name: 'Jarpetal', color: '#F000F8', duo: null, solo: 'score', soloNote: 'fewest moves', countdown: false, lowerIsBetter: true, batch: 7,
    tagline: 'Sort the petals until every jar holds one colour.',
    rules: ['Glass jars hold stacks of flower petals.', 'Tap a jar to lift its top petals of one colour, then tap another jar to pour them in.', 'Petals only pour into an empty jar or onto petals of the same colour, and only as many as fit.', 'One jar is cracked: it only takes petals of the colour it is marked with.', 'Sort until every jar holds one colour. Undo is free.', 'Six shelves. Fewer moves earns more stars.'],
    bestFmt: function (v) { return U.pl(v, 'move'); },
    icon: function (g, s) {
      g.fillStyle = '#3E2A44'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      [[.32, [0, 0, 0]], [.68, [2, 2, 4]]].forEach(function (q, qi) {
        var x = s * q[0], w = s * .26, h = s * .56, y = s * .82;
        q[1].forEach(function (c, k) { petal(g, x, y - 4 - k * s * .12, w * .8, s * .11, c); });
        jarPath(g, x, y, w, h); g.strokeStyle = qi ? '#CFEFFF' : '#FFB3A0'; g.lineWidth = s * .025; g.stroke();
      });
      g.strokeStyle = '#FFB3A0'; g.lineWidth = s * .02; g.beginPath(); g.moveTo(s * .62, s * .5); g.lineTo(s * .68, s * .58); g.lineTo(s * .64, s * .66); g.stroke();
    },
    create: function (api) {
      var W = api.W, H = api.H, rnd = api.rng;
      var land = H < 520 && W > H * 1.3;
      var seeds = []; for (var i = 0; i < SHELVES; i++) seeds.push(Math.floor(rnd() * 1e9) + 1);
      var shelves = [];
      function shelf(k) { if (!shelves[k]) shelves[k] = L.make(k, U.rng(seeds[k])); return shelves[k]; }
      var level = 0, G = shelf(0), J = G.J.map(function (j) { return j.slice(); }), moves = 0, total = 0, parTotal = 0, hist = [], sel = -1;
      var over = false, solvedNow = false, doneT = 0, shake = 0, shakeJar = -1, t = 0, msg = '', msgT = 0;
      var side = land ? Math.min(220, W * .28) : 0;
      function state() { return { J: J, cracked: G.cracked, cc: G.cc }; }
      function geo() {
        var n = J.length, cols = land ? n : n <= 5 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols);
        var top = land ? api.safeTop + 10 : api.safeTop + 104, bottom = H - api.safeBottom - (land ? 50 : (H < 640 ? 104 : 72) + 56);
        var left = land ? side + 8 : 8, wid = W - left - 8;
        var cw = wid / cols, jw = Math.min(cw * .74, 92);
        var jh = Math.min((bottom - top) / rows - 26, jw * 2.1, 210);
        var rowH = (bottom - top) / rows;
        return { n: n, cols: cols, rows: rows, top: top, bottom: bottom, left: left, cw: cw, jw: jw, jh: jh, rowH: rowH };
      }
      function jarBox(D, i) {
        var r = Math.floor(i / D.cols), c = i % D.cols, inRow = Math.min(D.cols, D.n - r * D.cols);
        var x = D.left + (D.cw * D.cols - inRow * D.cw) / 2 + D.cw * (c + .5);
        var yb = D.top + D.rowH * r + (D.rowH + D.jh) / 2 - 6;
        return { x: x, yb: yb, w: D.jw, h: D.jh };
      }
      function undoBtn() {
        if (land) { var w = Math.min(side - 28, 160); return { x: side / 2 + 8 - w / 2, y: api.safeTop + 214, w: w, h: 46 }; }
        var w2 = Math.min(170, W * .44); return { x: W / 2 - w2 / 2, y: H - api.safeBottom - (H < 640 ? 104 : 72) - 46, w: w2, h: 46 };   // short phones: Undo stays above the first-play hint
      }
      function inRect(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
      function finishShelf() { solvedNow = true; doneT = 0; sel = -1; api.sfx('perfect'); api.haptic('success'); api.celebrate(W / 2, H / 2, PAL); }
      function nextAfterSolve() {
        total += moves; parTotal += G.par; level++;
        if (level >= SHELVES) { over = true; var st = L.stars(total, parTotal); api.end({ score: total, stars: st, title: U.pl(total, 'move'), detail: '6 shelves sorted', coins: [0, 12, 25, 40][st], delay: 700 }); return; }
        G = shelf(level); J = G.J.map(function (j) { return j.slice(); }); moves = 0; hist = []; sel = -1; solvedNow = false; api.sfx('tap');
      }
      function tapJar(i) {
        if (sel < 0) { if (!J[i].length) { api.sfx('soft'); return; } sel = i; api.sfx('blip', J[i][J[i].length - 1]); api.haptic('light'); return; }
        if (sel === i) { sel = -1; api.sfx('soft'); return; }
        if (!L.canPour(state(), sel, i)) {
          shake = .35; shakeJar = i; api.sfx('bad'); api.haptic('medium');
          msg = i === G.cracked && J[sel][J[sel].length - 1] !== G.cc ? 'The cracked jar only takes its own colour' : 'Petals only go on the same colour or into an empty jar';
          msgT = 1.6; sel = -1; return;
        }
        hist.push(J.map(function (j) { return j.slice(); }));
        J = L.pour(J, sel, i); moves++; sel = -1; api.sfx('drop'); api.haptic('light');
        if (L.solved(J)) finishShelf();
      }
      return {
        debug: function () { var D = geo(); return { J: J.map(function (j) { return j.slice(); }), cracked: G.cracked, cc: G.cc, par: G.par, moves: moves, total: total, level: level, sel: sel, over: over, solvedNow: solvedNow, jars: J.map(function (_, i) { return jarBox(D, i); }), undo: undoBtn(), land: land }; },
        update: function (dt) {
          t += dt; shake = Math.max(0, shake - dt); if (msgT > 0) msgT -= dt;
          if (solvedNow && !over) { doneT += dt; if (doneT > 1.3) nextAfterSolve(); }
        },
        down: function (id, x, y) {
          if (over || solvedNow) return;
          if (inRect(undoBtn(), x, y)) { if (!hist.length) { api.sfx('soft'); return; } J = hist.pop(); moves = Math.max(0, moves - 1); sel = -1; api.sfx('whoosh'); api.haptic('light'); return; }
          var D = geo();
          for (var i = 0; i < J.length; i++) { var b = jarBox(D, i); if (Math.abs(x - b.x) <= D.cw / 2 && y >= b.yb - b.h - 30 && y <= b.yb + 16) { tapJar(i); return; } }
        },
        draw: function (g) {
          var th = api.theme, D = geo();
          if (land) {
            var lx = side / 2 + 8;
            U.text(g, 'Moves ' + moves, lx, api.safeTop + 84, 24, th.ink, 'center', 900);
            U.text(g, 'Shelf {0} / {1}'.replace('{0}', Math.min(level + 1, SHELVES)).replace('{1}', SHELVES), lx, api.safeTop + 118, 17, th.soft, 'center', 800);
            U.text(g, 'Best possible {0}'.replace('{0}', G.par), lx, api.safeTop + 148, 14, th.soft, 'center', 800);
          } else {
            U.text(g, 'Moves ' + moves, Math.max(W * .33, 118), api.safeTop + 44, 24, th.ink, 'center', 900);
            U.text(g, 'Shelf {0} / {1}'.replace('{0}', Math.min(level + 1, SHELVES)).replace('{1}', SHELVES), W * .74, api.safeTop + 44, 17, th.soft, 'center', 800);
            U.text(g, 'Best possible {0}'.replace('{0}', G.par), W / 2, api.safeTop + 80, 15, th.soft, 'center', 800);
          }
          for (var i = 0; i < J.length; i++) {
            var b = jarBox(D, i), x = b.x + (shake > 0 && shakeJar === i ? Math.sin(t * 60) * 5 : 0), cracked = i === G.cracked;
            var ph = (b.h - b.w * .3) / CAP, lift = sel === i ? Math.min(22, ph * .8) : 0;
            var run = sel === i ? L.topRun(J[i]) : 0;
            // glass back
            jarPath(g, x, b.yb, b.w, b.h); g.fillStyle = 'rgba(255,255,255,.07)'; g.fill();
            var j = J[i];
            for (var k = 0; k < j.length; k++) {
              var up = k >= j.length - run ? lift : 0;
              petal(g, x, b.yb - 5 - k * ph - up, b.w * .8, ph - 3, j[k]);
            }
            jarPath(g, x, b.yb, b.w, b.h); g.strokeStyle = cracked ? '#FFB3A0' : 'rgba(215,240,255,.75)'; g.lineWidth = cracked ? 3 : 2.5; g.stroke();
            g.fillStyle = cracked ? '#FFB3A0' : 'rgba(215,240,255,.75)'; U.rr(g, x - b.w * .44, b.yb - b.h - 5, b.w * .88, 6, 3); g.fill();
            g.fillStyle = 'rgba(255,255,255,.18)'; U.rr(g, x - b.w * .36, b.yb - b.h + b.w * .3, 4, b.h * .5, 2); g.fill();
            if (cracked) {
              g.strokeStyle = '#FFB3A0'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x + b.w * .18, b.yb - b.h + 4); g.lineTo(x + b.w * .08, b.yb - b.h * .78); g.lineTo(x + b.w * .2, b.yb - b.h * .66); g.lineTo(x + b.w * .1, b.yb - b.h * .52); g.stroke();
              // colour badge: the only colour this jar accepts
              var bx2 = x, by2 = b.yb + 16; g.fillStyle = PAL[G.cc]; U.circle(g, bx2, by2, 9); g.fill(); mark(g, bx2, by2, 5, G.cc, 'rgba(50,25,40,.6)');
            }
            if (sel === i) { g.strokeStyle = '#FFE39A'; g.lineWidth = 3; jarPath(g, x, b.yb, b.w + 8, b.h + 6); g.stroke(); }
          }
          var ub = undoBtn(), can = hist.length > 0;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, ub.x, ub.y + 3, ub.w, ub.h, 14); g.fill();
          g.fillStyle = can ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)'; U.rr(g, ub.x, ub.y, ub.w, ub.h, 14); g.fill();
          U.text(g, 'Undo', ub.x + ub.w / 2, ub.y + ub.h / 2, 18, can ? th.ink : th.soft, 'center', 900);
          var line = solvedNow ? 'Every jar holds one colour!' : msgT > 0 ? msg : sel >= 0 ? 'Now tap a jar to pour into' : '';
          if (line) U.text(g, line, land ? side + (W - side) / 2 : W / 2, land ? Math.min(H - api.safeBottom - 20, D.bottom + 26) : ub.y - 18, 15, solvedNow ? '#FFE39A' : msgT > 0 ? '#FFB3A0' : th.soft, 'center', 800);
        }
      };
    }
  });
})();
