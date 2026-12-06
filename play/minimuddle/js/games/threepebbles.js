/* Three Pebbles (original twist on ancient noughts-and-crosses): three in a row wins, but each player only owns
 * three pebbles; placing a fourth lifts your oldest one away. No board ever fills up. First to 2 rounds. */
(function () {
  'use strict';
  var U = MG_U, LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  var L = MG.logic.pebbles = {
    LINES: LINES,
    /** state: { b:[9], q:{1:[cells oldest first],2:[...]} } */
    make: function () { return { b: [0, 0, 0, 0, 0, 0, 0, 0, 0], q: { 1: [], 2: [] } }; },
    place: function (s, i, p) { var gone = null; if (s.q[p].length >= 3) { gone = s.q[p].shift(); s.b[gone] = 0; } s.b[i] = p; s.q[p].push(i); return gone; },
    win: function (b) { for (var k = 0; k < 8; k++) { var l = LINES[k]; if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { p: b[l[0]], line: l }; } return null; },
    clone: function (s) { return { b: s.b.slice(), q: { 1: s.q[1].slice(), 2: s.q[2].slice() } }; },
    legal: function (s, p) { var out = [], old = s.q[p].length >= 3 ? s.q[p][0] : -1; for (var i = 0; i < 9; i++) if (!s.b[i] && i !== old) out.push(i); return out; },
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
    id: 'pebbles', name: 'Three Pebbles', color: '#B0577F', duo: 'pass', duoNote: 'Take turns on the same screen, one move at a time.', solo: 'cpu', countdown: false,
    tagline: 'Three in a row, but pebbles drift.',
    rules: ['Take turns placing a pebble on the 3×3 grid.', 'Three of yours in a line wins the round.', 'You only have 3 pebbles: your 4th lifts your oldest away (it glows first).', 'First to win 2 rounds wins.'],
    icon: function (g, s, o) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = s * .03; g.lineCap = 'round'; for (var i = 1; i < 3; i++) { g.beginPath(); g.moveTo(s * (.2 + i * .2), s * .2); g.lineTo(s * (.2 + i * .2), s * .8); g.stroke(); g.beginPath(); g.moveTo(s * .2, s * (.2 + i * .2)); g.lineTo(s * .8, s * (.2 + i * .2)); g.stroke(); }
      [[0, 1], [4, 1], [8, 2], [2, 2], [6, 1]].forEach(function (q) { U.piece(g, o.piece, s * (.3 + (q[0] % 3) * .2), s * (.3 + Math.floor(q[0] / 3) * .2), s * .07, q[1] === 1 ? U.P1 : U.P2); }); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var s = L.make(), turn = 1, starter = 1, wins = [0, 0], over = false, roundEnd = 0, line = null, think = 0, moves = 0, anim = {}, ghost = null;
      var size = Math.min(W - 60, H - api.safeTop - api.safeBottom - 300), cell = size / 3, bx = (W - size) / 2, by = Math.max(api.safeTop + 170, (H - size) / 2 + 20);
      function newRound() { s = L.make(); starter = 3 - starter; turn = starter; line = null; moves = 0; anim = {}; if (!duo && turn === 2) think = .6; }
      function place(i) {
        if (over || roundEnd > 0 || s.b[i]) return; if (s.q[turn].length >= 3 && s.q[turn][0] === i) return;
        var gone = L.place(s, i, turn); anim[i] = 0; moves++; api.sfx('clack'); api.buzz(8);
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
        debug: function () { return { bx: bx, by: by, cell: cell, turn: turn, q: s.q, over: over, roundEnd: roundEnd }; },   // read-only test hook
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
          if (ghost) { g.globalAlpha = Math.max(0, 1 - ghost.t / .22); U.piece(g, api.piece, cx(ghost.i), cy(ghost.i) - ghost.t * 90, cell * .3 * (1 - ghost.t * 1.5), ghost.p === 1 ? U.P1 : U.P2); g.globalAlpha = 1; }
          if (line) { g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx(line[0]), cy(line[0])); g.lineTo(cx(line[2]), cy(line[2])); g.stroke(); }
          var warn = !over && roundEnd <= 0 && s.q[turn].length >= 3, who = duo ? 'Player ' + turn + "'s" : turn === 1 ? 'Your' : "Computer's";
          U.text(g, over || roundEnd > 0 ? 'Only three pebbles each: a 4th pushes out the oldest' : warn ? who + ' next pebble removes the glowing one' : 'Only three pebbles each: a 4th pushes out the oldest', W / 2, by + size + 44, 14, warn ? t.gold : t.soft, 'center', 800);
        }
      };
    }
  });
})();
