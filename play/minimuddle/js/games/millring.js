/* Millring (original presentation of the ancient public-domain mill game): three nested rings joined by four bridges, 24 spots.
 * Players place 9 pebbles each, then slide them along the lines. Three of your pebbles in a line make a mill: sink one rival pebble.
 * With three pebbles left you may hop to any empty spot. A player with only two pebbles, or with no move, loses.
 * Twist: a mill only counts once it is newly formed, and a pebble that just left a mill cannot step straight back into it on the next turn
 * (no rocking back and forth). Pass-and-play, or vs the computer (Easy / Medium / Hard). Board, pebbles and rings drawn in code. */
(function () {
  'use strict';
  var U = MG_U;
  var ADJ = [], MILLS = [], IN = [];
  (function () {
    var i, k, r;
    for (i = 0; i < 24; i++) { ADJ.push([]); IN.push([]); }
    function id(r, k) { return r * 8 + k; }
    for (r = 0; r < 3; r++) for (k = 0; k < 8; k++) {
      ADJ[id(r, k)].push(id(r, (k + 1) % 8)); ADJ[id(r, k)].push(id(r, (k + 7) % 8));
      if (k % 2 === 0) { if (r > 0) ADJ[id(r, k)].push(id(r - 1, k)); if (r < 2) ADJ[id(r, k)].push(id(r + 1, k)); }
    }
    for (r = 0; r < 3; r++) for (k = 0; k < 4; k++) MILLS.push([id(r, (2 * k + 7) % 8), id(r, 2 * k), id(r, (2 * k + 1) % 8)]);
    for (k = 0; k < 8; k += 2) MILLS.push([id(0, k), id(1, k), id(2, k)]);
    MILLS.forEach(function (m, j) { m.forEach(function (p) { IN[p].push(j); }); });
  })();
  var L = MG.logic.mill = {
    ADJ: ADJ, MILLS: MILLS,
    start: function () { return { b: new Array(24).fill(0), hand: [9, 9], turn: 1, last: [null, null], moves: 0, quiet: 0 }; },
    clone: function (s) { return { b: s.b.slice(), hand: s.hand.slice(), turn: s.turn, last: s.last.slice(), moves: s.moves, quiet: s.quiet }; },
    count: function (b, p) { var n = 0; for (var i = 0; i < 24; i++) if (b[i] === p) n++; return n; },
    placing: function (s) { return s.hand[0] > 0 || s.hand[1] > 0; },
    inMill: function (b, i) { var p = b[i]; if (!p) return false; return IN[i].some(function (j) { var m = MILLS[j]; return b[m[0]] === p && b[m[1]] === p && b[m[2]] === p; }); },
    /** mills of player p that pass through spot i */
    millsAt: function (b, i, p) { return IN[i].filter(function (j) { var m = MILLS[j]; return b[m[0]] === p && b[m[1]] === p && b[m[2]] === p; }); },
    /** spots the current player may move pebble i to (moving phase) */
    dests: function (s, i) {
      var p = s.turn, out = []; if (s.b[i] !== p) return out;
      if (L.count(s.b, p) === 3) { for (var j = 0; j < 24; j++) if (!s.b[j]) out.push(j); }
      else ADJ[i].forEach(function (j) { if (!s.b[j]) out.push(j); });
      var lm = s.last[p - 1];   // twist: no stepping straight back into the mill you just left
      if (lm && lm[1] === i) out = out.filter(function (j) { return j !== lm[0]; });
      return out;
    },
    /** all moves for the side to move: {from:-1|i, to, remove:-1|j}. A mill adds one entry per removable pebble. */
    moves: function (s) {
      var p = s.turn, base = [], out = [];
      if (s.hand[p - 1] > 0) { for (var j = 0; j < 24; j++) if (!s.b[j]) base.push({ from: -1, to: j }); }
      else for (var i = 0; i < 24; i++) if (s.b[i] === p) L.dests(s, i).forEach(function (d) { base.push({ from: i, to: d }); });
      base.forEach(function (m) {
        var c = L.clone(s); L.put(c, m);
        var made = L.millsAt(c.b, m.to, p).length > 0, rem = [];
        if (made) { var opp = 3 - p, all = []; for (var k = 0; k < 24; k++) if (c.b[k] === opp) all.push(k);
          rem = all.filter(function (k) { return !L.inMill(c.b, k); }); if (!rem.length) rem = all; }
        if (!rem.length) out.push({ from: m.from, to: m.to, remove: -1 });
        else rem.forEach(function (k) { out.push({ from: m.from, to: m.to, remove: k }); });
      });
      return out;
    },
    /** put the pebble down (no removal, no turn change) */
    put: function (s, m) { var p = s.turn; if (m.from >= 0) s.b[m.from] = 0; else s.hand[p - 1]--; s.b[m.to] = p; },
    apply: function (s, m) {
      var p = s.turn, c = L.clone(s); L.put(c, m);
      c.last[p - 1] = m.from >= 0 ? [m.from, m.to] : null;
      if (m.remove >= 0) c.b[m.remove] = 0;
      c.quiet = m.remove >= 0 || m.from < 0 ? 0 : c.quiet + 1;
      c.moves++; c.turn = 3 - p; return c;
    },
    /** winner for the side to move now: 0 = game goes on, else the winner (or -1 draw) */
    winner: function (s) {
      if (L.placing(s)) return 0;
      var p = s.turn;
      if (L.count(s.b, p) < 3) return 3 - p;
      if (!L.moves(s).length) return 3 - p;
      if (s.quiet >= 50) { var a = L.count(s.b, 1), b = L.count(s.b, 2); return a > b ? 1 : b > a ? 2 : -1; }
      return 0;
    },
    evaluate: function (s, me) {
      var op = 3 - me, b = s.b, v = (L.count(b, me) - L.count(b, op)) * 100 + (s.hand[me - 1] - s.hand[op - 1]) * 10;
      var mills = [0, 0], two = [0, 0], mob = [0, 0];
      MILLS.forEach(function (m) { [1, 2].forEach(function (p) { var n = 0, e = 0; m.forEach(function (i) { if (b[i] === p) n++; else if (!b[i]) e++; }); if (n === 3) mills[p - 1]++; else if (n === 2 && e === 1) two[p - 1]++; }); });
      if (!L.placing(s)) for (var i = 0; i < 24; i++) { if (!b[i]) continue; var p = b[i]; if (L.count(b, p) === 3) continue; ADJ[i].forEach(function (j) { if (!b[j]) mob[p - 1]++; }); }
      v += (mills[me - 1] - mills[op - 1]) * 18 + (two[me - 1] - two[op - 1]) * 7 + (mob[me - 1] - mob[op - 1]) * 3;
      return v;
    },
    search: function (s, depth, alpha, beta, me) {
      var w = L.winner(s); if (w) return w === -1 ? 0 : w === me ? 10000 + depth : -10000 - depth;
      if (depth <= 0) return L.evaluate(s, me);
      var ms = L.moves(s), best = s.turn === me ? -Infinity : Infinity;
      for (var i = 0; i < ms.length; i++) {
        var v = L.search(L.apply(s, ms[i]), depth - 1, alpha, beta, me);
        if (s.turn === me) { if (v > best) best = v; if (best > alpha) alpha = best; } else { if (v < best) best = v; if (best < beta) beta = best; }
        if (beta <= alpha) break;
      }
      return best;
    },
    /** CPU move for difficulty diff. rnd: seeded rng. */
    ai: function (s, diff, rnd) {
      rnd = rnd || Math.random;
      var ms = L.moves(s); if (!ms.length) return null;
      var me = s.turn;
      if (diff === 'easy' && rnd() < .7) return ms[Math.floor(rnd() * ms.length)];
      if (diff === 'easy' || diff === 'medium') {
        // one-ply: score the position after the move, Medium also checks the rival's best reply; both slip sometimes
        var scored = ms.map(function (m) { var n = L.apply(s, m), v = L.search(n, diff === 'medium' ? 1 : 0, -Infinity, Infinity, me); return { m: m, v: v + rnd() * (diff === 'medium' ? 6 : 30) }; });
        scored.sort(function (a, b) { return b.v - a.v; });
        if (diff === 'medium' && rnd() < .18) return scored[Math.min(scored.length - 1, 1 + Math.floor(rnd() * 2))].m;
        return scored[0].m;
      }
      var depth = L.placing(s) ? 3 : 3, bestV = -Infinity, best = [];
      ms.forEach(function (m) { var v = L.search(L.apply(s, m), depth - 1, -Infinity, Infinity, me) + rnd() * .5; if (v > bestV + 1e-6) { bestV = v; best = [m]; } else if (Math.abs(v - bestV) < 1e-6) best.push(m); });
      return best[Math.floor(rnd() * best.length)];
    }
  };
  function spotXY(i, cx, cy, R) { var r = Math.floor(i / 8), k = i % 8, rad = R * (1 - r * .31), a = -Math.PI / 2 + k * Math.PI / 4; return { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad }; }
  function pebble(g, x, y, r, p, api, lift) {
    var c = p === 1 ? U.P1 : U.P2;
    g.fillStyle = 'rgba(0,0,0,.28)'; U.circle(g, x + 2, y + 4 + (lift || 0), r); g.fill();
    var gr = g.createRadialGradient(x - r * .35, y - r * .4 - (lift || 0), r * .1, x, y - (lift || 0), r * 1.05); gr.addColorStop(0, U.shade(c, 50)); gr.addColorStop(1, U.shade(c, -25));
    g.fillStyle = gr; U.circle(g, x, y - (lift || 0), r); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; g.stroke();
    U.mark(g, c, x, y - (lift || 0), r * 1.1);
  }
  MG.register({
    id: 'mill', name: 'Millring', color: '#99CC00', duo: 'pass', duoNote: 'Take turns on the same screen, one move at a time.', solo: 'cpu', countdown: false, batch: 5,
    tagline: 'Line up three pebbles on the rings.',
    rules: ['Take turns placing your 9 pebbles on the spots, then slide a pebble along a line to a neighbouring empty spot.', 'Three of your pebbles in a line make a mill: sink one rival pebble that is not in a mill.', 'With three pebbles left you may hop to any empty spot.', 'A pebble that just left a mill cannot step straight back into it next turn.', 'Leave the rival with two pebbles, or with no move, to win.'],
    icon: function (g, s) {
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = s * .025;
      [.4, .27, .14].forEach(function (r) { U.circle(g, s * .5, s * .5, s * r); g.stroke(); });
      g.beginPath(); g.moveTo(s * .1, s * .5); g.lineTo(s * .9, s * .5); g.moveTo(s * .5, s * .1); g.lineTo(s * .5, s * .9); g.stroke();
      [[.5, .1, 1], [.9, .5, 1], [.1, .5, 1], [.5, .23, 2], [.77, .5, 2], [.5, .64, 2]].forEach(function (q) { g.fillStyle = q[2] === 1 ? U.P1 : U.P2; U.circle(g, s * q[0], s * q[1], s * .06); g.fill(); });
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng, D = api.diff || 'medium';
      var S = L.start(), sel = -1, over = false, pending = null, think = 0, cpuPlan = null, anim = null, sink = [], msg = '', msgT = 0, millsMade = [0, 0];
      // GT Batch 5 M1: short landscape puts the score cards and turn text in a left column, and the board takes the full height.
      // P3: portrait keeps room under the board for the first-play hint (three lines in German).
      var land = H < 520 && W > H * 1.3, side = land ? Math.min(250, W * .3) : 0;
      var R = land ? Math.min((H - api.safeTop - api.safeBottom - 24 - 50) / 2 - 26, (W - side - 30) / 2 - 26)
        : Math.min(W * .44, (H - api.safeTop - api.safeBottom - 258) / 2 - 26 + 14, (H - api.safeTop - api.safeBottom - 150 - 96) / 2 - 26);
      var cx = land ? side + (W - side) / 2 : W / 2, cy = land ? api.safeTop + (H - api.safeTop - api.safeBottom - 50) / 2 + 4 : api.safeTop + 150 + R + 26;
      var SR = Math.max(13, R * .105);
      function P(i) { return spotXY(i, cx, cy, R); }
      function cpuTurn() { return !duo && S.turn === 2 && !over; }
      function finish(w, why) {
        over = true; var winner = w === -1 ? 0 : w;
        if (winner === 1 || (duo && winner)) api.celebrate(cx, cy, winner === 1 ? U.P1 : U.P2);
        api.end({ winner: winner, detail: why || '{0} – {1} pebbles'.replace('{0}', L.count(S.b, 1)).replace('{1}', L.count(S.b, 2)), delay: 1000 });
      }
      function doMove(m) {
        var p = S.turn, from = m.from >= 0 ? P(m.from) : null, to = P(m.to);
        var before = L.count(S.b, 3 - p);
        S = L.apply(S, m); anim = { from: from, to: to, p: p, t: 0, at: m.to };
        api.sfx(m.from < 0 ? 'tap' : 'clack'); api.haptic('light');
        if (m.remove >= 0) { var q = P(m.remove); sink.push({ x: q.x, y: q.y, p: 3 - p, t: 0 }); millsMade[p - 1]++; api.sfx('score'); api.impact('medium'); api.popText('Mill!', to.x, to.y - SR * 2, { color: '#FFE39A', size: 26 }); }
        sel = -1; msg = '';
        var w = L.winner(S);
        if (w) { finish(w, w === -1 ? 'No mill for 50 moves · {0} – {1} pebbles'.replace('{0}', L.count(S.b, 1)).replace('{1}', L.count(S.b, 2)) : (S.quiet >= 50 ? '{0} – {1} pebbles'.replace('{0}', L.count(S.b, 1)).replace('{1}', L.count(S.b, 2)) : L.count(S.b, S.turn) < 3 ? 'Only two pebbles left' : 'No move left')); return; }
        if (cpuTurn()) think = .7;
      }
      function spotAt(x, y) { var best = -1, bd = SR * 1.7; for (var i = 0; i < 24; i++) { var q = P(i), d = U.dist(x, y, q.x, q.y); if (d < bd) { bd = d; best = i; } } return best; }
      function legalTo(i) {
        var ms = L.moves(S).filter(function (m) { return m.remove < 0 || true; });
        if (S.hand[S.turn - 1] > 0) return S.b[i] === 0;
        return sel >= 0 && L.dests(S, sel).indexOf(i) >= 0;
      }
      return {
        debug: function () { var pts = []; for (var i = 0; i < 24; i++) pts.push(P(i)); return { b: S.b.slice(), hand: S.hand.slice(), turn: S.turn, over: over, pending: pending, sel: sel, pts: pts, cpu: cpuTurn(), moves: L.moves(S), placing: L.placing(S) }; },
        update: function (dt) {
          if (anim) { anim.t += dt * 4; if (anim.t >= 1) anim = null; }
          sink.forEach(function (q) { q.t += dt; }); sink = sink.filter(function (q) { return q.t < .8; });
          if (msgT > 0) msgT -= dt;
          if (over || pending) return;
          if (cpuTurn() && !anim) { think -= dt; if (think <= 0) { var m = L.ai(S, D, rnd); if (m) doMove(m); else finish(1); } }
        },
        down: function (id, x, y) {
          if (over || cpuTurn() || anim) return;
          var i = spotAt(x, y); if (i < 0) return;
          var p = S.turn;
          if (pending) {   // choose a rival pebble to sink
            if (pending.rem.indexOf(i) < 0) { api.sfx('bad'); msg = 'Pick a glowing rival pebble'; msgT = 1.5; return; }
            var m = { from: pending.from, to: pending.to, remove: i }; pending = null; doMove(m); return;
          }
          var from = -1;
          if (S.hand[p - 1] > 0) { if (S.b[i]) { api.sfx('bad'); return; } }
          else {
            if (S.b[i] === p) { sel = sel === i ? -1 : i; api.sfx('tap'); return; }
            if (sel < 0 || L.dests(S, sel).indexOf(i) < 0) { api.sfx('soft'); return; }
            from = sel;
          }
          var c = L.clone(S); L.put(c, { from: from, to: i });
          if (L.millsAt(c.b, i, p).length) {
            var opp = 3 - p, all = []; for (var k = 0; k < 24; k++) if (c.b[k] === opp) all.push(k);
            var rem = all.filter(function (k) { return !L.inMill(c.b, k); }); if (!rem.length) rem = all;
            if (rem.length === 1) { doMove({ from: from, to: i, remove: rem[0] }); return; }
            if (rem.length > 1) { pending = { from: from, to: i, rem: rem }; api.sfx('perfect'); msg = 'Mill! Tap a rival pebble to sink it'; return; }
          }
          doMove({ from: from, to: i, remove: -1 });
        },
        draw: function (g) {
          var t = api.theme, p = S.turn, pc = p === 1 ? U.P1 : U.P2;
          // P2: the score row starts right of the pause button (left 12, 42 wide)
          var rowL = Math.max(62, W * .25 - 78), rowR = Math.min(W - 8, W * .75 + 78), cw = Math.min(156, (rowR - rowL - 10) / 2);
          [1, 2].forEach(function (q) { var x = land ? side / 2 + 8 : q === 1 ? rowL + cw / 2 : rowR - cw / 2, c = q === 1 ? U.P1 : U.P2, on = p === q && !over;
            var y0 = land ? api.safeTop + 64 + (q - 1) * 76 : api.safeTop + 26, hw = land ? Math.min(78, side / 2 - 12) : cw / 2;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - hw, y0, hw * 2, 62, 20); g.fill();
            U.text(g, duo ? 'Player ' + q : q === 1 ? 'You' : 'Computer', x, y0 + 18, 14, on ? '#fff' : t.soft, 'center', 800);
            var lab = S.hand[q - 1] > 0 ? '{0} to place'.replace('{0}', S.hand[q - 1]) : U.pl(L.count(S.b, q), 'pebble');
            U.text(g, lab, x, y0 + 42, 17, on ? '#fff' : c, 'center', 900); });
          var who = over ? '' : pending ? msg : cpuTurn() ? '' : duo ? 'Player ' + p + "'s turn" : 'Your turn';
          var hint = pending ? '' : S.hand[p - 1] > 0 ? 'Place a pebble on an empty spot' : L.count(S.b, p) === 3 ? 'Three pebbles: hop to any empty spot' : sel >= 0 ? 'Tap a glowing spot to move there' : 'Tap one of your pebbles';
          var tx = land ? side / 2 + 8 : W / 2, tw = land ? side - 16 : W - 20;
          U.text(g, who, tx, land ? api.safeTop + 240 : api.safeTop + 108, 21, pending ? t.gold : pc, 'center', 900);
          U.text(g, over ? '' : hint, tx, land ? api.safeTop + 270 : api.safeTop + 132, 14, t.soft, 'center', 700);
          // board: wooden disc with three rings and four bridges
          g.fillStyle = 'rgba(0,0,0,.25)'; U.circle(g, cx + 3, cy + 8, R + 26); g.fill();
          var bg = g.createRadialGradient(cx - R * .3, cy - R * .3, R * .2, cx, cy, R + 26); bg.addColorStop(0, '#A9774A'); bg.addColorStop(1, '#7A5230');
          g.fillStyle = bg; U.circle(g, cx, cy, R + 26); g.fill();
          g.strokeStyle = 'rgba(255,236,200,.8)'; g.lineWidth = 3;
          [1, .69, .38].forEach(function (k) { U.circle(g, cx, cy, R * k); g.stroke(); });
          [0, 2, 4, 6].forEach(function (k) { var a = spotXY(k, cx, cy, R), b = spotXY(16 + k, cx, cy, R); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); });
          // highlights
          var dests = [];
          if (!over && !cpuTurn()) {
            if (pending) dests = pending.rem;
            else if (S.hand[p - 1] > 0) { for (var j = 0; j < 24; j++) if (!S.b[j]) dests.push(j); }
            else if (sel >= 0) dests = L.dests(S, sel);
          }
          for (var i = 0; i < 24; i++) { var q = P(i);
            if (!S.b[i]) { g.fillStyle = '#F3E1B6'; U.circle(g, q.x, q.y, SR * .38); g.fill(); }
            if (dests.indexOf(i) >= 0) { g.strokeStyle = pending ? '#FFE39A' : 'rgba(255,255,255,.85)'; g.lineWidth = 3; U.circle(g, q.x, q.y, SR * (pending ? 1.35 : .8)); g.stroke(); if (!pending && !S.b[i]) { g.fillStyle = 'rgba(255,255,255,.55)'; U.circle(g, q.x, q.y, SR * .45); g.fill(); } }
          }
          for (i = 0; i < 24; i++) { if (!S.b[i]) continue; if (anim && anim.at === i) continue; var q2 = P(i); pebble(g, q2.x, q2.y, SR, S.b[i], api, 0);
            if (sel === i) { g.strokeStyle = '#FFE39A'; g.lineWidth = 4; U.circle(g, q2.x, q2.y, SR + 5); g.stroke(); }
            if (L.inMill(S.b, i)) { g.strokeStyle = 'rgba(255,227,154,.7)'; g.lineWidth = 2; U.circle(g, q2.x, q2.y, SR + 2); g.stroke(); } }
          if (anim) { var k2 = U.easeOut(Math.min(1, anim.t)), fx = anim.from ? anim.from.x : anim.to.x, fy = anim.from ? anim.from.y : anim.to.y - 60; pebble(g, U.lerp(fx, anim.to.x, k2), U.lerp(fy, anim.to.y, k2), SR, anim.p, api, Math.sin(k2 * Math.PI) * 10); }
          sink.forEach(function (q) { g.save(); g.globalAlpha = Math.max(0, 1 - q.t / .8); pebble(g, q.x, q.y + q.t * 40, SR * (1 - q.t * .6), q.p, api, 0); g.restore(); });
          if (cpuTurn() && !over) U.thinking(g, land ? side / 2 + 8 : W / 2, land ? api.safeTop + 320 : Math.min(cy + R + 58, H - api.safeBottom - 30), U.P2);
        }
      };
    }
  });
})();
