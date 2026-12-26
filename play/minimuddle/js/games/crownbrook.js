/* Crownbrook (original presentation of the ancient public-domain draughts game): an 8 x 8 brook board of mossy and sandy squares,
 * 12 pebbles each. Pebbles step diagonally forward to an empty square, or jump over a neighbouring rival pebble into the empty square
 * beyond. A jump must be taken when one is there, and a pebble that can jump again keeps jumping. Reach the far bank and the pebble is
 * crowned. Twist: only a crowned pebble may step or jump backwards, and crowned pebbles glide any distance along a diagonal (they may
 * land on any empty square past the rival they jump). A side with no pebble or no move left loses; 40 moves each with no jump and no
 * crowning is a draw. Pass-and-play, or vs the computer (Easy / Medium / Hard). Board, pebbles and crowns drawn in code. */
(function () {
  'use strict';
  var U = MG_U, N = 8;
  var DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  function owner(v) { return v ? ((v - 1) % 2) + 1 : 0; }
  function king(v) { return v > 2; }
  function play(r, c) { return (r + c) % 2 === 1; }
  var L = MG.logic.crown = {
    owner: owner, king: king,
    start: function () {
      var b = new Array(64).fill(0);
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { if (!play(r, c)) continue; if (r < 3) b[r * N + c] = 2; else if (r > 4) b[r * N + c] = 1; }
      return { b: b, turn: 1, quiet: 0, moves: 0 };
    },
    clone: function (s) { return { b: s.b.slice(), turn: s.turn, quiet: s.quiet, moves: s.moves }; },
    count: function (b, p) { var n = 0; for (var i = 0; i < 64; i++) if (owner(b[i]) === p) n++; return n; },
    dirsFor: function (v) { var f = owner(v) === 1 ? -1 : 1; return king(v) ? DIRS : DIRS.filter(function (d) { return d[0] === f; }); },
    /** all jump sequences for the piece at i on board b (b is mutated during the search and restored) */
    jumpsFrom: function (b, i, out) {
      var v = b[i], p = owner(v), r0 = Math.floor(i / N), c0 = i % N, k = king(v), found = false;
      L.dirsFor(v).forEach(function (d) {
        var r = r0 + d[0], c = c0 + d[1];
        if (k) { while (r >= 0 && r < N && c >= 0 && c < N && !b[r * N + c]) { r += d[0]; c += d[1]; } }
        if (r < 0 || r >= N || c < 0 || c >= N) return;
        var j = r * N + c; if (!b[j] || owner(b[j]) === p) return;
        var lr = r + d[0], lc = c + d[1];
        while (lr >= 0 && lr < N && lc >= 0 && lc < N && !b[lr * N + lc]) {
          found = true;
          var to = lr * N + lc, cap = b[j], moved = v, crowned = false;
          if (!k && ((p === 1 && lr === 0) || (p === 2 && lr === N - 1))) { moved = p + 2; crowned = true; }
          b[i] = 0; b[j] = 0; b[to] = moved;
          var sub = [];
          if (!crowned) L.jumpsFrom(b, to, sub);
          if (sub.length) sub.forEach(function (s) { out.push({ from: i, path: [to].concat(s.path), caps: [j].concat(s.caps), crown: s.crown }); });
          else out.push({ from: i, path: [to], caps: [j], crown: crowned });
          b[i] = v; b[j] = cap; b[to] = 0;
          if (!k) break;
          lr += d[0]; lc += d[1];
        }
      });
      return found;
    },
    /** legal moves for the side to move: {from, path:[..landings], caps:[..], crown}. Jumps are compulsory. */
    moves: function (s) {
      var b = s.b, p = s.turn, jumps = [], steps = [], i;
      for (i = 0; i < 64; i++) if (owner(b[i]) === p) L.jumpsFrom(b, i, jumps);
      if (jumps.length) return jumps;
      for (i = 0; i < 64; i++) {
        var v = b[i]; if (owner(v) !== p) continue;
        var r0 = Math.floor(i / N), c0 = i % N, k = king(v);
        L.dirsFor(v).forEach(function (d) {
          var r = r0 + d[0], c = c0 + d[1];
          while (r >= 0 && r < N && c >= 0 && c < N && !b[r * N + c]) {
            var to = r * N + c, cr = !k && ((p === 1 && r === 0) || (p === 2 && r === N - 1));
            steps.push({ from: i, path: [to], caps: [], crown: cr });
            if (!k) break; r += d[0]; c += d[1];
          }
        });
      }
      return steps;
    },
    apply: function (s, m) {
      var c = L.clone(s), b = c.b, v = b[m.from], p = owner(v), to = m.path[m.path.length - 1];
      b[m.from] = 0; m.caps.forEach(function (j) { b[j] = 0; });
      if (m.crown) v = p + 2;
      b[to] = v;
      c.quiet = m.caps.length || m.crown ? 0 : c.quiet + 1;
      c.moves++; c.turn = 3 - p; return c;
    },
    /** 0 = play on, 1 / 2 = winner, -1 = draw */
    winner: function (s) {
      if (s.quiet >= 80) { var a = L.material(s.b, 1), b2 = L.material(s.b, 2); return a > b2 + .5 ? 1 : b2 > a + .5 ? 2 : -1; }
      if (!L.moves(s).length) return 3 - s.turn;
      return 0;
    },
    material: function (b, p) { var v = 0; for (var i = 0; i < 64; i++) if (owner(b[i]) === p) v += king(b[i]) ? 1.6 : 1; return v; },
    evaluate: function (s, me) {
      var b = s.b, v = 0, op = 3 - me;
      for (var i = 0; i < 64; i++) {
        var x = b[i]; if (!x) continue;
        var p = owner(x), r = Math.floor(i / N), c = i % N, val;
        if (king(x)) val = 175 + (r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 6 : 0);
        else { var adv = p === 1 ? 7 - r : r; val = 100 + adv * 3 + (adv === 0 ? 8 : 0); if (c === 0 || c === 7) val += 4; }
        v += p === me ? val : -val;
      }
      return v;
    },
    search: function (s, depth, alpha, beta, me, ply) {
      var w = L.winner(s); if (w) return w === -1 ? 0 : w === me ? 10000 - ply : -10000 + ply;
      if (depth <= 0) return L.evaluate(s, me);
      var ms = L.moves(s), best = s.turn === me ? -Infinity : Infinity;
      for (var i = 0; i < ms.length; i++) {
        var v = L.search(L.apply(s, ms[i]), depth - 1, alpha, beta, me, ply + 1);
        if (s.turn === me) { if (v > best) best = v; if (best > alpha) alpha = best; } else { if (v < best) best = v; if (best < beta) beta = best; }
        if (beta <= alpha) break;
      }
      return best;
    },
    /** ranked root moves: [{m, v}] best first for the side to move */
    rank: function (s, depth, rnd) {
      var me = s.turn, ms = L.moves(s);
      var out = ms.map(function (m) { return { m: m, v: L.search(L.apply(s, m), depth - 1, -Infinity, Infinity, me, 1) + (rnd ? rnd() * .01 : 0) }; });
      out.sort(function (a, b) { return b.v - a.v; });
      return out;
    },
    ai: function (s, diff, rnd) {
      rnd = rnd || Math.random;
      var ms = L.moves(s); if (!ms.length) return null;
      if (diff === 'easy') {
        if (rnd() < .55) return ms[Math.floor(rnd() * ms.length)];
        var r1 = L.rank(s, 1, rnd); return r1[Math.min(r1.length - 1, Math.floor(rnd() * 2))].m;
      }
      if (diff === 'medium') {
        // looks two moves ahead, and now and then picks another reasonable move
        var r2 = L.rank(s, 2, rnd);
        if (rnd() < .15 && r2.length > 1) return r2[Math.min(r2.length - 1, 1 + Math.floor(rnd() * 2))].m;
        return r2[0].m;
      }
      return L.rank(s, 4, rnd)[0].m;
    }
  };

  function pebble(g, x, y, r, v, lift) {
    var p = owner(v), c = p === 1 ? U.P1 : U.P2, yy = y - (lift || 0);
    g.fillStyle = 'rgba(0,0,0,.3)'; U.circle(g, x + 2, y + 4, r); g.fill();
    if (king(v)) { g.fillStyle = U.shade(c, -45); U.circle(g, x + 1, yy + r * .22 + 3, r); g.fill(); }
    var gr = g.createRadialGradient(x - r * .35, yy - r * .4, r * .1, x, yy, r * 1.05); gr.addColorStop(0, U.shade(c, 55)); gr.addColorStop(1, U.shade(c, -25));
    g.fillStyle = gr; U.circle(g, x, yy, r); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1.5; g.stroke();
    U.mark(g, c, x, yy, r * 1.05);
    if (king(v)) crownShape(g, x, yy - r * .05, r * 1.05);
  }
  function crownShape(g, x, y, w) {
    g.fillStyle = '#FFD45A'; g.strokeStyle = '#9A6A10'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x - w * .5, y + w * .28); g.lineTo(x - w * .55, y - w * .3); g.lineTo(x - w * .25, y - w * .02); g.lineTo(x, y - w * .42); g.lineTo(x + w * .25, y - w * .02); g.lineTo(x + w * .55, y - w * .3); g.lineTo(x + w * .5, y + w * .28); g.closePath(); g.fill(); g.stroke();
  }
  MG.register({
    id: 'crown', name: 'Crownbrook', color: '#FF5A1F', duo: 'pass', duoNote: 'Take turns on the same screen, one move at a time.', solo: 'cpu', countdown: false, batch: 6,
    tagline: 'Jump rival pebbles and crown yours.',
    rules: ['Take turns moving a pebble one square diagonally forward. Tap a pebble, then a glowing square.', 'Jump over a neighbouring rival pebble into the empty square beyond. A jump must be taken when one is there, and a pebble that can jump again keeps jumping.', 'Reach the far bank and your pebble is crowned. Only a crowned pebble may step or jump backwards, and it glides any distance along a diagonal.', 'Leave the rival with no pebble or no move to win. 40 moves each with no jump and no crowning is a draw.'],
    icon: function (g, s) {
      for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) { g.fillStyle = (r + c) % 2 ? '#3F7F6A' : '#E9D7A8'; g.fillRect(s * (.1 + c * .2), s * (.1 + r * .2), s * .2, s * .2); }
      pebble(g, s * .3, s * .7, s * .075, 1, 0); pebble(g, s * .7, s * .3, s * .075, 2, 0); pebble(g, s * .7, s * .7, s * .08, 3, 0);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng, D = api.diff || 'medium';
      var S = L.start(), sel = -1, over = false, think = 0, anim = null, gone = [], last = null, crowns = [0, 0];
      // short landscape: score cards and turn text in a left column, board sized from the height (kept above the first-play hint)
      var land = H < 520 && W > H * 1.3, side = land ? Math.min(250, W * .3) : 0;
      var size = land ? Math.min(H - api.safeTop - api.safeBottom - 20 - 50, W - side - 40) : Math.min(W - 24, H - api.safeTop - api.safeBottom - 176 - 70);
      var cell = size / N, bx = land ? side + (W - side - size) / 2 : (W - size) / 2;
      var by = land ? api.safeTop + 8 + Math.max(0, (H - api.safeTop - api.safeBottom - 50 - size) / 2) : api.safeTop + 156 + Math.max(0, (H - api.safeTop - api.safeBottom - 176 - 70 - size) / 2);
      var PR = cell * .38;
      function XY(i) { return { x: bx + (i % N) * cell + cell / 2, y: by + Math.floor(i / N) * cell + cell / 2 }; }
      function cpuTurn() { return !duo && S.turn === 2 && !over; }
      function legal() { return L.moves(S); }
      function finish(w) {
        over = true; var winner = w === -1 ? 0 : w;
        if (winner === 1 || (duo && winner)) api.celebrate(W / 2, by + size / 2, winner === 1 ? U.P1 : U.P2);
        var why = w === -1 ? 'Draw' : S.quiet >= 80 ? (L.material(S.b, 1) > L.material(S.b, 2) ? 'More pebbles after 40 quiet moves' : 'More pebbles after 40 quiet moves') : L.count(S.b, S.turn) === 0 ? 'No pebbles left' : 'No move left';
        api.end({ winner: winner, detail: why + ' · {0} – {1} pebbles'.replace('{0}', L.count(S.b, 1)).replace('{1}', L.count(S.b, 2)), delay: 1000 });
      }
      function doMove(m) {
        var p = S.turn, pts = [XY(m.from)].concat(m.path.map(XY));
        S = L.apply(S, m); last = { from: m.from, to: m.path[m.path.length - 1] };
        anim = { pts: pts, v: S.b[m.path[m.path.length - 1]], t: 0, caps: m.caps.slice() };
        m.caps.forEach(function (j) { var q = XY(j); gone.push({ x: q.x, y: q.y, p: 3 - p, t: 0 }); });
        if (m.caps.length) { api.sfx('score'); api.impact('medium'); api.popText(m.caps.length > 1 ? '{0} jumps!'.replace('{0}', m.caps.length) : 'Jump!', pts[pts.length - 1].x, pts[pts.length - 1].y - PR * 2, { color: '#FFE39A', size: 24 }); }
        else { api.sfx('clack'); api.haptic('light'); }
        if (m.crown) { crowns[p - 1]++; api.sfx('perfect'); api.haptic('success'); api.popText('Crowned!', pts[pts.length - 1].x, pts[pts.length - 1].y - PR * 2.6, { color: '#FFD45A', size: 24 }); }
        sel = -1;
        var w = L.winner(S);
        if (w) { finish(w); return; }
        if (cpuTurn()) think = .6;
      }
      function cellAt(x, y) { var c = Math.floor((x - bx) / cell), r = Math.floor((y - by) / cell); if (c < 0 || r < 0 || c >= N || r >= N) return -1; return r * N + c; }
      if (cpuTurn()) think = .6;
      return {
        debug: function () { var pts = []; for (var i = 0; i < 64; i++) pts.push(XY(i)); return { b: S.b.slice(), turn: S.turn, over: over, sel: sel, pts: pts, cpu: cpuTurn(), moves: legal(), busy: !!anim }; },
        update: function (dt) {
          if (anim) { anim.t += dt * (anim.pts.length > 2 ? 2.2 : 4.5); if (anim.t >= anim.pts.length - 1) anim = null; }
          gone.forEach(function (q) { q.t += dt; }); gone = gone.filter(function (q) { return q.t < .7; });
          if (over) return;
          if (cpuTurn() && !anim) { think -= dt; if (think <= 0) { var m = L.ai(S, D, rnd); if (m) doMove(m); else finish(1); } }
        },
        down: function (id, x, y) {
          if (over || cpuTurn() || anim) return;
          var i = cellAt(x, y); if (i < 0) return;
          var ms = legal(), p = S.turn;
          if (sel >= 0 && i !== sel) {
            var mine = ms.filter(function (m) { return m.from === sel; }), pick = null;
            var ends = mine.filter(function (m) { return m.path[m.path.length - 1] === i; });
            if (ends.length) pick = ends;
            else {
              // a landing square on the way: fine when every jump through it ends the same way
              var thru = mine.filter(function (m) { return m.path.indexOf(i) >= 0; });
              if (thru.length && thru.every(function (m) { return m.path[m.path.length - 1] === thru[0].path[thru[0].path.length - 1]; })) pick = thru;
              else if (thru.length) { api.sfx('soft'); api.popText('Tap the square where the jump ends', W / 2, by - 14, { color: '#FFE39A', size: 18 }); return; }
            }
            if (pick) { pick.sort(function (a, b) { return b.caps.length - a.caps.length; }); doMove(pick[0]); return; }
          }
          if (owner(S.b[i]) === p) {
            if (!ms.some(function (m) { return m.from === i; })) { api.sfx('bad'); api.popText(ms[0].caps.length ? 'You must jump' : 'That pebble cannot move', W / 2, by - 14, { color: '#FFB3A0', size: 18 }); return; }
            sel = sel === i ? -1 : i; api.sfx('tap'); return;
          }
          api.sfx('soft');
        },
        draw: function (g) {
          var t = api.theme, p = S.turn, pc = p === 1 ? U.P1 : U.P2, ms = over ? [] : legal();
          // the score row starts right of the pause button (left 12, 42 wide)
          var rowL = Math.max(62, W * .25 - 78), rowR = Math.min(W - 8, W * .75 + 78), cw = Math.min(156, (rowR - rowL - 10) / 2);
          [1, 2].forEach(function (q) { var x = land ? side / 2 + 8 : q === 1 ? rowL + cw / 2 : rowR - cw / 2, c = q === 1 ? U.P1 : U.P2, on = p === q && !over;
            var y0 = land ? api.safeTop + 64 + (q - 1) * 76 : api.safeTop + 26, hw = land ? Math.min(78, side / 2 - 12) : cw / 2;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - hw, y0, hw * 2, 62, 20); g.fill();
            U.text(g, duo ? 'Player ' + q : q === 1 ? 'You' : 'Computer', x, y0 + 18, 14, on ? '#fff' : t.soft, 'center', 800);
            U.text(g, U.pl(L.count(S.b, q), 'pebble'), x, y0 + 42, 17, on ? '#fff' : c, 'center', 900); });
          var who = over ? '' : cpuTurn() ? '' : duo ? 'Player ' + p + "'s turn" : 'Your turn';
          var mustJump = ms.length && ms[0].caps.length;
          var hint = mustJump ? 'A jump is waiting: take it' : sel >= 0 ? 'Tap a glowing square to move there' : 'Tap one of your pebbles';
          var tx = land ? side / 2 + 8 : W / 2;
          U.text(g, who, tx, land ? api.safeTop + 240 : api.safeTop + 108, 21, pc, 'center', 900);
          U.text(g, over ? '' : hint, tx, land ? api.safeTop + 270 : api.safeTop + 132, 14, mustJump && !cpuTurn() ? t.gold : t.soft, 'center', 700);
          // brook board: sandy frame, moss and sand squares
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, bx - 8, by - 4, size + 16, size + 16, 14); g.fill();
          g.fillStyle = '#6E8FA8'; U.rr(g, bx - 10, by - 10, size + 20, size + 20, 14); g.fill();
          for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { g.fillStyle = play(r, c) ? '#3E7C68' : '#EBD9AC'; g.fillRect(bx + c * cell, by + r * cell, cell + .5, cell + .5); }
          if (last) [last.from, last.to].forEach(function (i) { g.fillStyle = 'rgba(255,227,154,.22)'; g.fillRect(bx + (i % N) * cell, by + Math.floor(i / N) * cell, cell, cell); });
          // far banks marked with a thin ripple line
          g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by + 3); g.lineTo(bx + size, by + 3); g.moveTo(bx, by + size - 3); g.lineTo(bx + size, by + size - 3); g.stroke();
          if (!over && !cpuTurn()) {
            var movers = []; ms.forEach(function (m) { if (movers.indexOf(m.from) < 0) movers.push(m.from); });
            movers.forEach(function (i) { var q = XY(i); g.strokeStyle = mustJump ? '#FFE39A' : 'rgba(255,255,255,.55)'; g.lineWidth = 2.5; U.circle(g, q.x, q.y, PR + 4); g.stroke(); });
            if (sel >= 0) { var mine = ms.filter(function (m) { return m.from === sel; }), shown = [];
              mine.forEach(function (m) { var e = m.path[m.path.length - 1]; if (shown.indexOf(e) < 0) { shown.push(e); var q = XY(e); g.fillStyle = 'rgba(255,255,255,.75)'; U.circle(g, q.x, q.y, PR * .42); g.fill(); }
                if (m.path.length > 1) m.path.slice(0, -1).forEach(function (j) { if (shown.indexOf(j) >= 0) return; shown.push(j); var q2 = XY(j); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2.5; U.circle(g, q2.x, q2.y, PR * .34); g.stroke(); }); }); }
          }
          var animTo = anim ? null : -1;
          for (var i = 0; i < 64; i++) { if (!S.b[i]) continue; if (false) continue; var q2 = XY(i);
            if (anim && anim.pts.length && Math.abs(q2.x - anim.pts[anim.pts.length - 1].x) < 1 && Math.abs(q2.y - anim.pts[anim.pts.length - 1].y) < 1) continue;
            pebble(g, q2.x, q2.y, PR, S.b[i], 0);
            if (sel === i) { g.strokeStyle = '#FFE39A'; g.lineWidth = 4; U.circle(g, q2.x, q2.y, PR + 5); g.stroke(); } }
          if (anim) { var k = Math.min(anim.pts.length - 1, anim.t), a = Math.floor(k), f = k - a, A = anim.pts[a], B = anim.pts[Math.min(anim.pts.length - 1, a + 1)];
            pebble(g, U.lerp(A.x, B.x, f), U.lerp(A.y, B.y, f), PR, anim.v, Math.sin(f * Math.PI) * 12); }
          gone.forEach(function (q) { g.save(); g.globalAlpha = Math.max(0, 1 - q.t / .7); pebble(g, q.x, q.y + q.t * 30, PR * (1 - q.t * .7), q.p, 0); g.restore(); });
          if (cpuTurn() && !over) U.thinking(g, land ? side / 2 + 8 : W / 2, land ? api.safeTop + 320 : Math.min(by + size + 40, H - api.safeBottom - 26), U.P2);
        }
      };
    }
  });
})();
