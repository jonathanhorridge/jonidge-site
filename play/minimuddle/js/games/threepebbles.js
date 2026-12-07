/* Three Pebbles (original twist on ancient noughts-and-crosses): three in a row wins, but each player only owns
 * three pebbles; placing a fourth lifts your oldest one away. No board ever fills up. First to 2 rounds.
 * M2 twist: Snatch mode - once per round you may drop your pebble right on top of the opponent's OLDEST pebble, taking its spot. */
(function () {
  'use strict';
  var U = MG_U, LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  var L = MG.logic.pebbles = {
    LINES: LINES,
    /** state: { b:[9], q:{1:[cells oldest first],2:[...]} } */
    make: function (snatch) { var s = { b: [0, 0, 0, 0, 0, 0, 0, 0, 0], q: { 1: [], 2: [] } }; if (snatch) s.sn = { 1: 1, 2: 1 }; return s; },
    /** Snatch mode: the cell p may snatch this turn (the opponent's oldest pebble), or -1 */
    snatchCell: function (s, p) { var o = 3 - p; return s.sn && s.sn[p] > 0 && s.q[o].length >= 3 ? s.q[o][0] : -1; },
    place: function (s, i, p) { var gone = null;
      if (s.b[i] === 3 - p) { var oq = s.q[3 - p], k = oq.indexOf(i); if (k >= 0) oq.splice(k, 1); s.b[i] = 0; if (s.sn) s.sn[p]--; } if (s.q[p].length >= 3) { gone = s.q[p].shift(); s.b[gone] = 0; } s.b[i] = p; s.q[p].push(i); return gone; },
    win: function (b) { for (var k = 0; k < 8; k++) { var l = LINES[k]; if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { p: b[l[0]], line: l }; } return null; },
    clone: function (s) { var c = { b: s.b.slice(), q: { 1: s.q[1].slice(), 2: s.q[2].slice() } }; if (s.sn) c.sn = { 1: s.sn[1], 2: s.sn[2] }; return c; },
    legal: function (s, p) { var out = [], old = s.q[p].length >= 3 ? s.q[p][0] : -1, sc = L.snatchCell(s, p); for (var i = 0; i < 9; i++) if ((!s.b[i] && i !== old) || i === sc) out.push(i); return out; },
    winsAt: function (s, p) { return L.legal(s, p).filter(function (i) { var c = L.clone(s); L.place(c, i, p); var w = L.win(c.b); return w && w.p === p; }); },
    ai: function (s, p, rnd, diff) {
      var r = rnd || Math.random, mv = L.legal(s, p), o = 3 - p; diff = diff || 'medium';
      var w = L.winsAt(s, p);
      if (w.length && (diff !== 'easy' || r() > .5)) return w[0];
      if (diff === 'easy' && r() < .5) return mv[Math.floor(r() * mv.length)];
      if (diff === 'medium' && r() < .12) return mv[Math.floor(r() * mv.length)];
      var blocks = L.winsAt(s, o);
      if (blocks.length && (diff === 'hard' || (diff === 'medium' && r() > .1) || (diff === 'easy' && r() > .65))) {
        var b = blocks.filter(function (i) { return mv.indexOf(i) >= 0; }); if (b.length) return b[0];
      }
      var safe = mv.filter(function (i) { var c = L.clone(s); L.place(c, i, p); return L.winsAt(c, o).length === 0; });
      var pool = (diff === 'easy' ? mv : (safe.length ? safe : mv));
      if (pool.indexOf(4) >= 0 && (diff === 'hard' || r() < .7)) return 4;
      var corners = pool.filter(function (i) { return i % 2 === 0; });
      var arr = corners.length && (diff === 'hard' || r() < .6) ? corners : pool; return arr[Math.floor(r() * arr.length)];
    }
  };
  MG.register({
    id: 'pebbles', name: 'Three Pebbles', color: '#BA5E70', duo: 'pass', duoNote: 'Take turns on the same screen, one move at a time.', solo: 'cpu', countdown: false,
    tagline: 'Three in a row, but pebbles drift.',
    modes: [{ id: 'classic', name: 'Classic', note: 'Three pebbles each: your 4th lifts your oldest away.' },
      { id: 'snatch', name: 'Snatch', note: 'Once per round you may drop onto the opponent\'s oldest pebble and take its spot.' ,
        rules: ['Take turns placing a pebble on the 3×3 grid.', 'Three of yours in a line wins the round.', 'Once per round you may drop onto the opponent\'s oldest pebble and take its spot.', 'You still only have 3 pebbles: your 4th lifts your oldest away.'] }],
    rules: ['Take turns placing a pebble on the 3×3 grid.', 'Three of yours in a line wins the round.', 'You only have 3 pebbles: your 4th lifts your oldest away (it glows first).', 'First to win 2 rounds wins.'],
    icon: function (g, s, o) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = s * .03; g.lineCap = 'round'; for (var i = 1; i < 3; i++) { g.beginPath(); g.moveTo(s * (.2 + i * .2), s * .2); g.lineTo(s * (.2 + i * .2), s * .8); g.stroke(); g.beginPath(); g.moveTo(s * .2, s * (.2 + i * .2)); g.lineTo(s * .8, s * (.2 + i * .2)); g.stroke(); }
      [[0, 1], [4, 1], [8, 2], [2, 2], [6, 1]].forEach(function (q) { U.piece(g, o.piece, s * (.3 + (q[0] % 3) * .2), s * (.3 + Math.floor(q[0] / 3) * .2), s * .07, q[1] === 1 ? U.P1 : U.P2); }); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var s = L.make(), turn = 1, starter = 1, wins = [0, 0], over = false, roundEnd = 0, line = null, think = 0, moves = 0, anim = {}, ghost = null;
      var size = Math.min(W - 60, H - api.safeTop - api.safeBottom - 300), cell = size / 3, bx = (W - size) / 2, by = Math.max(api.safeTop + 170, (H - size) / 2 + 20);
      var snatch = api.gmode === 'snatch'; s = L.make(snatch);
      function newRound() { s = L.make(snatch); starter = 3 - starter; turn = starter; line = null; moves = 0; anim = {}; if (!duo && turn === 2) think = .6; }
      function place(i) {
        var sc = L.snatchCell(s, turn), snatched = s.b[i] && i === sc;
        if (over || roundEnd > 0 || (s.b[i] && !snatched)) return; if (s.q[turn].length >= 3 && s.q[turn][0] === i) return;
        var gone = L.place(s, i, turn); anim[i] = 0; moves++; api.sfx('clack'); api.haptic('light'); api.shake(2, .1);
        if (snatched) { api.impact('medium'); api.popText('Snatch!', cx(i), cy(i) - cell * .45, { color: '#FFE39A', size: 28 }); api.sfx('whoosh'); }
        if (gone != null) { ghost = { i: gone, p: turn, t: 0 }; api.sfx('whoosh'); }
        var w = L.win(s.b);
        if (w) { line = w.line; wins[w.p - 1]++; api.P.burst(cx(line[1]), cy(line[1]), w.p === 1 ? U.P1 : U.P2, 24, 220); api.sfx('score');
          if (wins[w.p - 1] >= 2) { over = true; api.celebrate(W / 2, by + size / 2, w.p === 1 ? U.P1 : U.P2); api.end({ winner: w.p, detail: 'Rounds ' + wins[0] + ' – ' + wins[1], delay: 1200 }); }
          else roundEnd = 1.4; return; }
        if (moves >= 40) { roundEnd = 1.2; line = null; return; }
        turn = 3 - turn; if (!duo && turn === 2) think = .55;
      }
      function cx(i) { return bx + (i % 3 + .5) * cell; } function cy(i) { return by + (Math.floor(i / 3) + .5) * cell; }
      return {
        update: function (dt) {
          Object.keys(anim).forEach(function (k) { anim[k] += dt; }); if (ghost) { ghost.t += dt; if (ghost.t > .22) ghost = null; }
          if (roundEnd > 0) { roundEnd -= dt; if (roundEnd <= 0) newRound(); return; }
          if (!duo && turn === 2 && !over) { think -= dt; if (think <= 0) place(L.ai(s, 2, rnd, api.diff || 'medium')); }
        },
        debug: function () { return { bx: bx, by: by, cell: cell, turn: turn, q: s.q, b: s.b, sn: s.sn, over: over, roundEnd: roundEnd }; },   // read-only test hook
        down: function (id, x, y) { if (!duo && turn === 2) return; var c = Math.floor((x - bx) / cell), r = Math.floor((y - by) / cell); if (c < 0 || c > 2 || r < 0 || r > 2) return; place(r * 3 + c); },
        draw: function (g) {
          var t = api.theme, pc = turn === 1 ? U.P1 : U.P2;
          [1, 2].forEach(function (p) { var x = p === 1 ? W * .3 : W * .7, c = p === 1 ? U.P1 : U.P2, on = turn === p && !over && roundEnd <= 0;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - 70, api.safeTop + 30, 140, 70, 22); g.fill();
            U.text(g, duo ? 'Player ' + p : p === 1 ? 'You' : 'Computer', x, api.safeTop + 50, 15, on ? '#fff' : t.soft, 'center', 800);
            for (var k = 0; k < 2; k++) { U.circle(g, x - 14 + k * 28, api.safeTop + 78, 9); g.fillStyle = k < wins[p - 1] ? (on ? '#fff' : c) : 'rgba(255,255,255,.18)'; g.fill(); } });
          var msg = roundEnd > 0 ? (line ? 'Round to ' + (s.b[line[0]] === 1 ? (duo ? 'Player 1' : 'you') : (duo ? 'Player 2' : 'the computer')) + '!' : 'Round drawn') : over ? '' : duo ? 'Player ' + turn + "'s turn" : turn === 1 ? 'Your turn' : 'Computer…';
          U.text(g, 'Rounds won · first to 2', W / 2, api.safeTop + 112, 12, t.soft, 'center', 800);
          U.text(g, msg, W / 2, api.safeTop + 140, 22, roundEnd > 0 ? t.gold : pc, 'center', 900);
          g.fillStyle = 'rgba(0,0,0,.18)'; U.rr(g, bx - 14, by - 14, size + 28, size + 28, 28); g.fill();
          for (var i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,255,255,.07)'; U.rr(g, bx + (i % 3) * cell + 5, by + Math.floor(i / 3) * cell + 5, cell - 10, cell - 10, 18); g.fill(); }
          for (var j = 0; j < 9; j++) { var p = s.b[j]; if (!p) continue; var k2 = anim[j] != null ? U.easeBack(Math.min(1, anim[j] * 4)) : 1, oldest = s.q[p].length >= 3 && s.q[p][0] === j && turn === p && roundEnd <= 0 && !over;
            if (oldest) { g.globalAlpha = .38 + Math.sin(Date.now() / 140) * .22; }
            U.piece(g, api.piece, cx(j), cy(j), cell * .3 * k2, p === 1 ? U.P1 : U.P2); g.globalAlpha = 1;
            if (oldest) { g.strokeStyle = t.gold; g.lineWidth = 4; g.setLineDash([7, 6]); U.circle(g, cx(j), cy(j), cell * (.38 + Math.sin(Date.now() / 140) * .02)); g.stroke(); g.setLineDash([]); } }
          var scc = !over && roundEnd <= 0 ? L.snatchCell(s, turn) : -1;
          if (scc >= 0) { g.strokeStyle = turn === 1 ? U.P1 : U.P2; g.lineWidth = 3; g.setLineDash([3, 6]); U.circle(g, cx(scc), cy(scc), cell * .44); g.stroke(); g.setLineDash([]); U.text(g, 'snatch?', cx(scc), cy(scc) + cell * .4, 11, t.soft, 'center', 900); }
          if (snatch) U.text(g, (duo ? 'Snatches left: P1 ' : 'Snatches left: you ') + s.sn[1] + (duo ? ' · P2 ' : ' · computer ') + s.sn[2], W / 2, by + size + 68, 12, t.soft, 'center', 800);
          if (ghost) { g.globalAlpha = Math.max(0, 1 - ghost.t / .22); U.piece(g, api.piece, cx(ghost.i), cy(ghost.i) - ghost.t * 90, cell * .3 * (1 - ghost.t * 1.5), ghost.p === 1 ? U.P1 : U.P2); g.globalAlpha = 1; }
          if (line) { g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx(line[0]), cy(line[0])); g.lineTo(cx(line[2]), cy(line[2])); g.stroke(); }
          var warn = !over && roundEnd <= 0 && s.q[turn].length >= 3, hint = 'Only three pebbles each: a 4th pushes out the oldest';
          // whole sentences (never glue pieces together: every language orders the words differently)
          if (warn) hint = duo ? 'Player ' + turn + "'s next pebble removes the glowing one" : turn === 1 ? 'Your next pebble removes the glowing one' : "Computer's next pebble removes the glowing one";
          U.text(g, hint, W / 2, by + size + 44, 14, warn ? t.gold : t.soft, 'center', 800);
        }
      };
    }
  });
})();
