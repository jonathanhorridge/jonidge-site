/* Quiltglow (original memory pattern game): a patchwork quilt glows on a growing set of patches for a moment, then the glow
 * fades. Tap the patches that glowed, in any order. A wrong patch costs one of three threads. From round 6 some patches glow in a
 * second colour (rose, marked with a dot; teal, marked with a stripe): tap every rose patch before any teal one.
 * Solo: play until the threads run out; score = patches remembered. 2 players: split screen, the same patterns on each half,
 * each player has their own threads; the one who remembers more patches wins.
 * Quilt patches, stitches and glows drawn in code. */
(function () {
  'use strict';
  var U = MG_U, LIVES = 3;
  var ROSE = '#FF6FA8', TEAL = '#3FD1C0';
  var L = MG.logic.quilt = {
    /** grid size for round k (1-based) */
    size: function (k) { return k < 4 ? 3 : k < 9 ? 4 : 5; },
    /** pattern for round k: [{i, c}] c = 0 rose, 1 teal */
    pattern: function (k, rnd) {
      var n = L.size(k), N = n * n, count = Math.min(N - 2, 2 + Math.floor((k + 1) / 2)), idx = [];
      for (var i = 0; i < N; i++) idx.push(i);
      for (i = N - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
      var two = k >= 6, out = idx.slice(0, count).map(function (q) { return { i: q, c: 0 }; });
      if (two) { var teal = Math.max(1, Math.floor(count / 3)); for (i = 0; i < teal; i++) out[out.length - 1 - i].c = 1; }
      return { n: n, cells: out, two: two };
    },
    showTime: function (k) { return Math.max(1.1, 2.4 - k * .08) + (k >= 6 ? .5 : 0); },
    /** seconds to tap the pattern back: generous early, tighter later, so even a perfect memory ends a run */
    // rounds 1-8 (up to the 36-patch 3-star mark) keep the original generous window; from round 9 the window shrinks by
    // 0.55 s per round on top of that, down to a 2.2 s floor. A perfect memory can still beat that floor, so a hard cap ends
    // every run after round 25 (MAX_ROUND): finishing round 25 ends the run cleanly, even for a perfect player
    recallTime: function (k, count) { var base = Math.max(3.5, 4 + count * 1.1 - k * .25); return k <= 8 ? base : Math.max(2.2, base - (k - 8) * .55); },
    MAX_ROUND: 25
  };
  var PATCH = ['#F3D9A4', '#E8C48A', '#F7E6C4', '#E2B77A'];
  function patchBg(g, x, y, s, k) {
    g.fillStyle = PATCH[k % 4]; g.fillRect(x, y, s, s);
    g.strokeStyle = 'rgba(120,80,40,.25)'; g.lineWidth = 1; g.setLineDash([3, 3]); g.strokeRect(x + 3, y + 3, s - 6, s - 6); g.setLineDash([]);
    g.strokeStyle = 'rgba(90,60,30,.35)'; g.strokeRect(x, y, s, s);
  }
  function glowPatch(g, x, y, s, c, a) {
    var col = c === 1 ? TEAL : ROSE;
    g.save(); g.globalAlpha = a; g.fillStyle = col; U.rr(g, x + 4, y + 4, s - 8, s - 8, s * .16); g.fill();
    g.globalAlpha = Math.min(1, a * 1.2); g.fillStyle = 'rgba(255,255,255,.85)';
    if (c === 1) { g.fillRect(x + s * .3, y + s * .46, s * .4, s * .08); g.fillRect(x + s * .3, y + s * .58, s * .4, s * .05); }
    else U.circle(g, x + s / 2, y + s / 2, s * .1), g.fill();
    g.restore();
  }
  MG.register({
    id: 'quilt', name: 'Quiltglow', color: '#7A1FFF', duo: 'split', solo: 'score', soloNote: '3 threads', batch: 6,
    tagline: 'Remember which patches glowed.',
    rules: ['Watch the quilt: some patches glow, then the glow fades.', 'Tap the patches that glowed, in any order.', 'A wrong patch, or running out of time, costs one of your three threads.', 'From round 6 some patches glow rose (dot) and some teal (stripe): tap every rose patch before any teal one.', '2 players: split screen, same patterns; the one who remembers more patches wins.'],
    icon: function (g, s) {
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) patchBg(g, s * (.12 + c * .25), s * (.12 + r * .25), s * .25, r * 3 + c);
      glowPatch(g, s * .12, s * .37, s * .25, 0, 1); glowPatch(g, s * .62, s * .12, s * .25, 1, 1); glowPatch(g, s * .37, s * .62, s * .25, 0, 1);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var pats = [], seeds = []; for (var i = 0; i < 60; i++) seeds.push(Math.floor(rnd() * 1e9) + 1);
      function pat(k) { if (!pats[k]) pats[k] = L.pattern(k, U.rng(seeds[k % 60] + k)); return pats[k]; }
      function mk(p) { return { p: p, round: 1, score: 0, lives: LIVES, phase: 'show', t: 0, tapped: {}, need: 0, wrong: -1, flash: 0, over: false, msg: '', msgT: 0 }; }
      var F = duo ? [mk(1), mk(2)] : [mk(1)], over = false;
      F.forEach(function (f) { startRound(f); });
      function startRound(f) { f.phase = 'show'; f.t = 0; f.tapped = {}; f.wrong = -1; f.need = 0; }
      function field(f) {
        var hh = duo ? H / 2 : H, P = pat(f.round), n = P.n;
        var land = !duo && H < 520 && W > H * 1.3;
        var top = duo ? 50 : land ? api.safeTop + 62 : api.safeTop + 110, bot = hh - (duo ? (hh < 300 ? 40 : 104) : api.safeBottom + 50);   // split: clear of the hold-to-pause pill
        var size = Math.min(W - (duo ? (hh < 300 ? 230 : 64) : 40), bot - top, land ? 520 : 1e9), cell = size / n;
        return { hh: hh, top: top, size: size, cell: cell, bx: (W - size) / 2, by: top + (bot - top - size) / 2, n: n, P: P };
      }
      function finish() {
        if (over) return;
        if (!duo) { if (F[0].over) { over = true; var s = F[0]; api.end({ score: s.score, title: U.pl(s.score, 'patch', 'patches'), detail: 'Reached round ' + s.round, coins: U.clamp(8 + s.score / 3, 8, 45), delay: 900 }); } return; }
        if (F[0].over && F[1].over) { over = true; var a = F[0].score, b = F[1].score; api.end({ winner: a > b ? 1 : b > a ? 2 : 0, detail: '{0} – {1} patches'.replace('{0}', a).replace('{1}', b), delay: 900 }); }
      }
      function fail(f, j) {
        f.lives--; f.wrong = j; f.phase = 'wrong'; f.t = 0; api.sfx('bad'); api.haptic('medium'); if (!duo) api.shake(6, .2);
        if (f.lives <= 0) { f.lives = 0; }
      }
      function tapCell(f, j) {
        if (f.phase !== 'input' || f.over) return;
        var P = pat(f.round), cell = P.cells.filter(function (q) { return q.i === j; })[0];
        if (f.tapped[j]) { api.sfx('soft'); return; }
        if (!cell) { fail(f, j); return; }
        if (P.two && cell.c === 1 && P.cells.some(function (q) { return q.c === 0 && !f.tapped[q.i]; })) { fail(f, j); f.msg = 'Rose patches first'; f.msgT = 1.4; return; }
        f.tapped[j] = cell.c + 1; f.score++; f.need++; api.sfx('chime', f.need); api.haptic('light');
        if (f.need >= P.cells.length) { f.phase = 'good'; f.t = 0; api.sfx('perfect'); if (!duo) api.popText('Round ' + f.round + ' done', W / 2, field(f).by - 16, { color: '#FFE39A', size: 22 }); }
      }
      function step(f, dt) {
        if (f.msgT > 0) f.msgT -= dt;
        if (f.over) return;
        f.t += dt;
        if (f.phase === 'show' && f.t >= L.showTime(f.round)) { f.phase = 'input'; f.t = 0; }
        else if (f.phase === 'input' && f.t >= L.recallTime(f.round, pat(f.round).cells.length)) { f.msg = 'Too slow'; f.msgT = 1.2; fail(f, -1); }
        else if (f.phase === 'good' && f.t >= .9) { if (f.round >= L.MAX_ROUND) { f.over = true; f.msg = 'Round ' + L.MAX_ROUND + ' done'; f.msgT = 1.2; finish(); } else { f.round++; startRound(f); } }
        else if (f.phase === 'wrong' && f.t >= 1.1) { if (f.lives <= 0) { f.over = true; finish(); } else startRound(f); }
      }
      // P1 (Batch 6 QA): on narrow solo screens the left HUD label starts at x >= 62, clear of the pause button (left 12, 44 wide)
      function hudLeft(g, s, cx, y, size, col) {
        if (duo) { U.text(g, s, cx, y, size, col, 'center', 900); return; }
        var out = (typeof MG_I18N !== 'undefined' && MG_I18N.tr) ? MG_I18N.tr(s) : s;
        g.font = U.font(size, 900); var w = g.measureText(out).width;
        if (cx - w / 2 < 62) U.text(g, s, 62, y, size, col, 'left', 900); else U.text(g, s, cx, y, size, col, 'center', 900);
      }
      function drawField(g, f) {
        var D = field(f), P = D.P, th = api.theme, pc = f.p === 1 ? U.P1 : U.P2;
        for (var r = 0; r < D.n; r++) for (var c = 0; c < D.n; c++) patchBg(g, D.bx + c * D.cell, D.by + r * D.cell, D.cell, r * D.n + c);
        var showAll = f.phase === 'show' || f.phase === 'wrong' || f.phase === 'good';
        P.cells.forEach(function (q) {
          var x = D.bx + (q.i % D.n) * D.cell, y = D.by + Math.floor(q.i / D.n) * D.cell;
          if (f.phase === 'show') { var a = Math.min(1, f.t * 4) * (f.t > L.showTime(f.round) - .3 ? Math.max(0, (L.showTime(f.round) - f.t) / .3) : 1); glowPatch(g, x, y, D.cell, q.c, a); }
          else if (f.tapped[q.i]) glowPatch(g, x, y, D.cell, q.c, 1);
          else if (f.phase === 'wrong' || f.phase === 'good') glowPatch(g, x, y, D.cell, q.c, .45);
        });
        if (f.wrong >= 0 && f.phase === 'wrong') { var wx = D.bx + (f.wrong % D.n) * D.cell, wy = D.by + Math.floor(f.wrong / D.n) * D.cell; g.strokeStyle = '#FF4D4D'; g.lineWidth = 5; g.beginPath(); g.moveTo(wx + D.cell * .3, wy + D.cell * .3); g.lineTo(wx + D.cell * .7, wy + D.cell * .7); g.moveTo(wx + D.cell * .7, wy + D.cell * .3); g.lineTo(wx + D.cell * .3, wy + D.cell * .7); g.stroke(); }
        if (f.phase === 'input' && !f.over) { var lim = L.recallTime(f.round, P.cells.length), left = Math.max(0, 1 - f.t / lim), bw2 = D.size * .6; g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, W / 2 - bw2 / 2, D.by - 16, bw2, 6, 3); g.fill(); g.fillStyle = left < .3 ? '#FF8A7A' : '#FFE39A'; if (left > 0) { U.rr(g, W / 2 - bw2 / 2, D.by - 16, bw2 * left, 6, 3); g.fill(); } }
        // HUD
        var hy = duo ? 22 : api.safeTop + 44;
        hudLeft(g, 'Round ' + f.round, W * .27, hy, duo ? 18 : 22, duo ? pc : th.ink);   // P1: at 320 the label starts right of the pause button
        U.text(g, duo ? f.score : 'Patches ' + f.score, W * .7, hy, duo ? 18 : 22, duo ? pc : th.ink, 'center', 900);
        for (var k = 0; k < LIVES; k++) { var tx = W / 2 + (k - 1) * 20, ty = duo ? 22 : api.safeTop + 80; g.strokeStyle = k < f.lives ? '#FFD45A' : 'rgba(255,255,255,.2)'; g.lineWidth = 3; g.beginPath(); g.arc(tx, ty, 6, 0, Math.PI * 2); g.stroke(); }
        var hint = f.over ? (f.lives > 0 ? 'Round ' + L.MAX_ROUND + ' done' : 'Out of threads') : f.phase === 'show' ? 'Watch the quilt' : f.phase === 'input' ? (P.two ? 'Rose patches first, then teal' : 'Tap the patches that glowed') : '';
        if (f.msgT > 0) hint = f.msg;
        U.text(g, hint, W / 2, Math.min(D.hh - (duo ? 4 : api.safeBottom + 22), D.by + D.size + (duo ? 18 : 30)), duo ? 13 : 16, f.msgT > 0 ? '#FFB3A0' : th.soft, 'center', 800);
      }
      return {
        debug: function () { return { duo: duo, over: over, f: F.map(function (f) { var D = field(f); return { round: f.round, score: f.score, lives: f.lives, phase: f.phase, over: f.over, n: D.n, bx: D.bx, by: D.by, cell: D.cell, cells: pat(f.round).cells.map(function (q) { return { i: q.i, c: q.c }; }), two: pat(f.round).two, tapped: Object.keys(f.tapped).map(Number) }; }) }; },
        update: function (dt) { F.forEach(function (f) { step(f, dt); }); },
        down: function (id, x, y) {
          if (over) return;
          var f, lx = x, ly = y;
          if (!duo) f = F[0]; else { var loc = U.half.local(x, y, W, H); f = F[loc.p - 1]; lx = loc.x; ly = loc.y; }
          var D = field(f), c = Math.floor((lx - D.bx) / D.cell), r = Math.floor((ly - D.by) / D.cell);
          if (c < 0 || r < 0 || c >= D.n || r >= D.n) return;
          tapCell(f, r * D.n + c);
        },
        draw: function (g) {
          if (!duo) drawField(g, F[0]);
          else { [1, 2].forEach(function (p) { U.half.begin(g, p, W, H); drawField(g, F[p - 1]); U.half.end(g); }); U.divider(g, W, H, api.theme); }
        }
      };
    }
  });
})();
