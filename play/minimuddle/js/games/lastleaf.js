/* Last Leaf (original presentation of Nim, an ancient public-domain take-away game): rows of leaves on twigs; on your turn
 * pull any number of leaves from ONE twig. Whoever has to take the very last leaf loses (misère). Pass-and-play or vs CPU.
 * M2 twist: Keep it mode flips the goal - whoever takes the last leaf WINS (normal play), with the matching CPU strategy. */
(function () {
  'use strict';
  var U = MG_U;
  var L = MG.logic.leaf = {
    START: [1, 3, 5, 7],
    xor: function (r) { return r.reduce(function (a, b) { return a ^ b; }, 0); },
    total: function (r) { return r.reduce(function (a, b) { return a + b; }, 0); },
    /** best misère move {row, take}; rnd adds occasional slips so the CPU is beatable.
     *  1-3-5-7 is a loss for whoever moves first, so on Hard the computer opens (opener(diff) = 2): perfect play beats it. */
    opener: function (diff, duo) { return !duo && diff === 'hard' ? 2 : 1; },
    ai: function (r, rnd, diff, normal) {
      var big = r.filter(function (n) { return n > 1; }).length, i, n;
      diff = diff || (rnd ? 'medium' : 'hard');
      var slip = diff === 'easy' ? .65 : diff === 'hard' ? .06 : .22;
      if (rnd && slip && rnd() < slip) { var opts = []; r.forEach(function (v, k) { if (v) opts.push(k); }); i = opts[Math.floor(rnd() * opts.length)]; return { row: i, take: 1 + Math.floor(rnd() * r[i]) }; }
      if (big <= 1 && !normal) { // endgame (misère only): leave an odd number of single leaves
        var bi = -1; r.forEach(function (v, k) { if (v > 1) bi = k; });
        var ones = r.filter(function (v) { return v === 1; }).length;
        if (bi < 0) { for (i = 0; i < r.length; i++) if (r[i]) return { row: i, take: 1 }; }
        return { row: bi, take: ones % 2 === 0 ? r[bi] - 1 : r[bi] };
      }
      var x = L.xor(r);
      if (x) for (i = 0; i < r.length; i++) { n = r[i] ^ x; if (n < r[i]) return { row: i, take: r[i] - n }; }
      if (rnd) { var live = []; r.forEach(function (v, k) { if (v) live.push(k); }); i = live[Math.floor(rnd() * live.length)]; return { row: i, take: 1 + Math.floor(rnd() * Math.min(2, r[i])) }; } // losing spot: stall with a small, varied move
      for (i = 0; i < r.length; i++) if (r[i]) return { row: i, take: 1 };
      return null;
    }
  };
  MG.register({
    id: 'leaf', hintBottom: 100, name: 'Last Leaf', color: '#57A333', duo: 'pass', duoNote: 'Take turns on the same screen, one move at a time.', solo: 'cpu', countdown: false, batch: 2,
    tagline: "Don't take the last leaf.",
    modes: [{ id: 'classic', name: 'Don\'t take it', note: 'Whoever has to pick the very last leaf loses.' },
      { id: 'keep', name: 'Keep it', note: 'Reversed: whoever picks the very last leaf WINS. Same rows, a whole new plan.' ,
        rules: ['Tap a leaf: it and every leaf to its right on that twig are picked.', 'You may only pick from one twig per turn.', 'Tap "Done" to end your move.', 'In this mode, whoever picks the very last leaf WINS.'] }],
    rules: ['Tap a leaf: it and every leaf to its right on that twig are picked.', 'You may only pick from one twig per turn.', 'Tap "Done" to end your move.', 'Whoever has to pick the very last leaf loses.', 'On Hard the computer moves first. With the right replies you can always win.'],
    icon: function (g, s) { g.strokeStyle = '#7A4E2D'; g.lineWidth = s * .04; g.lineCap = 'round'; for (var r = 0; r < 3; r++) { var y = s * (.3 + r * .2); g.beginPath(); g.moveTo(s * .15, y); g.lineTo(s * .85, y); g.stroke(); for (var k = 0; k <= r * 2; k++) { g.save(); g.translate(s * (.25 + k * .12), y - s * .04); g.rotate(-.5); g.fillStyle = k === r * 2 && r === 2 ? '#FFC94A' : '#8FD16A'; g.beginPath(); g.ellipse(0, 0, s * .05, s * .025, 0, 0, Math.PI * 2); g.fill(); g.restore(); } } },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var keep = api.gmode === 'keep', rows = L.START.slice(), turn = L.opener(api.diff, duo), sel = null, over = false, think = turn === 2 ? 1.2 : 0, fall = [], moves = 0;
      var top = api.safeTop + 150, bottom = H - api.safeBottom - 130, gap = (bottom - top) / rows.length, lw = Math.min(44, (W - 40) / 8.4);
      function lx(k) { return W / 2 + (k - 3) * lw * 1.15; } function ly(r) { return top + gap * (r + .5); }
      function rowX0(r) { return lx(3 - (L.START[r] - 1) / 2); }
      function leafPos(r, k) { return { x: rowX0(r) + k * lw * 1.15, y: ly(r) }; }
      function commit(row, take) {
        for (var k = rows[row] - take; k < rows[row]; k++) { var q = leafPos(row, k); fall.push({ x: q.x, y: q.y, vy: -80 - rnd() * 60, vx: (rnd() - .5) * 80, a: 0, t: 0 }); }
        rows[row] -= take; sel = null; moves++; api.sfx('whoosh'); api.buzz(10); api.impact('light'); api.popText(take === 1 ? '1 leaf' : take + ' leaves', W / 2, H * .22, { size: 22 });
        if (L.total(rows) === 0) { over = true; var winner = keep ? turn : 3 - turn; api.celebrate(W / 2, H / 2, winner === 1 ? U.P1 : U.P2);
          api.end({ winner: winner, detail: (duo ? 'Player ' + turn : turn === 1 ? 'You' : 'The computer') + ' took the last leaf' + (keep ? ' and kept it' : ''), delay: 800 }); return; }
        turn = 3 - turn; if (!duo && turn === 2) think = .8;
      }
      var doneBtn = { x: W / 2 - 80, y: H - api.safeBottom - 96, w: 160, h: 56 };
      return {
        update: function (dt) {
          fall.forEach(function (f) { f.t += dt; f.vy += 420 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += dt * 4; }); fall = fall.filter(function (f) { return f.t < 1.4; });
          if (!duo && turn === 2 && !over) { think -= dt; if (think <= 0) { var m = L.ai(rows, rnd, api.diff || 'medium', keep); sel = m; think = 99; (api.later || setTimeout)(function () { if (!over && turn === 2) commit(m.row, m.take); }, 450); } }
        },
        down: function (id, x, y) {
          if (over || (!duo && turn === 2)) return;
          if (sel && x > doneBtn.x && x < doneBtn.x + doneBtn.w && y > doneBtn.y && y < doneBtn.y + doneBtn.h) { commit(sel.row, sel.take); return; }
          for (var r = 0; r < rows.length; r++) for (var k = 0; k < rows[r]; k++) { var q = leafPos(r, k); if (Math.abs(x - q.x) < lw * .6 && Math.abs(y - q.y) < Math.max(30, lw * .7)) { sel = { row: r, take: rows[r] - k }; api.sfx('tap'); return; } }
        },
        draw: function (g) {
          var t = api.theme, pc = turn === 1 ? U.P1 : U.P2;
          var who = over ? '' : duo ? 'Player ' + turn + "'s turn" : turn === 1 ? 'Your turn' : 'Computer thinking…';
          U.text(g, who, W / 2, api.safeTop + 54, 24, pc, 'center', 900);
          U.text(g, 'Leaves left: ' + L.total(rows) + (keep ? ' · take the last one to win' : ' · don\'t take the last one'), W / 2, api.safeTop + 88, 14, keep ? t.gold : t.soft, 'center', 700);
          for (var r = 0; r < rows.length; r++) {
            var y = ly(r), x0 = rowX0(r) - lw * .8, x1 = rowX0(r) + (L.START[r] - 1) * lw * 1.15 + lw * .8;
            g.strokeStyle = '#7A4E2D'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y + 10); g.lineTo(x1, y + 10); g.stroke();
            for (var k = 0; k < rows[r]; k++) { var q = leafPos(r, k), picked = sel && sel.row === r && k >= rows[r] - sel.take, bob = Math.sin(Date.now() / 500 + k + r) * .06;
              g.save(); g.translate(q.x, q.y - (picked ? 10 : 0)); g.rotate(-.55 + bob);
              g.fillStyle = picked ? t.gold : '#8FD16A'; g.beginPath(); g.ellipse(0, 0, lw * .48, lw * .24, 0, 0, Math.PI * 2); g.fill();
              g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-lw * .4, 0); g.lineTo(lw * .4, 0); g.stroke(); g.restore(); }
          }
          fall.forEach(function (f) { g.save(); g.globalAlpha = Math.max(0, 1 - f.t / 1.4); g.translate(f.x, f.y); g.rotate(f.a); g.fillStyle = '#C9A227'; g.beginPath(); g.ellipse(0, 0, lw * .45, lw * .22, 0, 0, Math.PI * 2); g.fill(); g.restore(); });
          if (!duo && turn === 2 && !over) U.thinking(g, W / 2, doneBtn.y + 28, U.P2);
          else if (sel && !over && (duo || turn === 1)) { g.fillStyle = pc; U.rr(g, doneBtn.x, doneBtn.y, doneBtn.w, doneBtn.h, 28); g.fill(); U.text(g, 'Done · take ' + sel.take, W / 2, doneBtn.y + doneBtn.h / 2, 18, '#fff', 'center', 900); U.text(g, 'Tap Done to end your move', W / 2, doneBtn.y - 14, 13, t.soft, 'center', 700); }
          else if (!over) U.text(g, 'Tap a leaf to pick it and the ones to its right', W / 2, doneBtn.y + 28, 13, t.soft, 'center', 700);
        }
      };
    }
  });
})();
