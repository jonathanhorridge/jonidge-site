/* Mossmill (original presentation of the public-domain fox-and-geese hunt game): a mossy millstone board, a cross of 33 spots.
 * One side is the fox, the other side is a flock of 17 geese. The fox starts in the middle, the geese fill the lower part of the board.
 * The fox and the geese step to any neighbouring empty spot along the lines, also diagonally. The fox may instead hop over a goose
 * into the empty spot just beyond, and that goose is caught. After a hop the fox may hop again if it can.
 * The geese win if the fox has nowhere to go. The fox wins when 12 geese are caught, because the rest cannot pen it in.
 * A match has two rounds and the sides swap for the second round. Most rounds won wins the match.
 * Pass-and-play, or vs the computer (Easy / Medium / Hard). Board, fox and geese drawn in code. */
(function () {
  'use strict';
  var U = MG_U, CATCH_WIN = 12, QUIET_DRAW = 60;
  var PTS = [], IDX = {};
  (function () {
    for (var y = 0; y < 7; y++) {
      var xs = (y < 2 || y > 4) ? [2, 3, 4] : [0, 1, 2, 3, 4, 5, 6];
      xs.forEach(function (x) { IDX[x + ',' + y] = PTS.length; PTS.push({ x: x, y: y }); });
    }
  })();
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function at(x, y) { var i = IDX[x + ',' + y]; return i == null ? -1 : i; }
  var NB = PTS.map(function (p) { return DIRS.map(function (d) { return at(p.x + d[0], p.y + d[1]); }); });
  var JUMP = PTS.map(function (p) { return DIRS.map(function (d) { return [at(p.x + d[0], p.y + d[1]), at(p.x + 2 * d[0], p.y + 2 * d[1])]; }); });

  var L = MG.logic.moss = {
    PTS: PTS, NB: NB, CATCH_WIN: CATCH_WIN,
    FOX: 1, GOOSE: 2,
    start: function (foxPlayer) {
      var b = new Array(PTS.length).fill(0), fox = at(3, 3);
      b[fox] = 1;
      PTS.forEach(function (p, i) {
        if (p.y >= 4 || (p.y === 3 && (p.x <= 1 || p.x >= 5))) b[i] = 2;
      });
      return { b: b, fox: fox, foxPlayer: foxPlayer || 1, turn: foxPlayer || 1, caught: 0, quiet: 0, moves: 0, over: 0, why: '', seen: {} };
    },
    clone: function (s) { return { b: s.b.slice(), fox: s.fox, foxPlayer: s.foxPlayer, turn: s.turn, caught: s.caught, quiet: s.quiet, moves: s.moves, over: s.over, why: s.why, seen: s.seen }; },
    geese: function (s) { var n = 0; for (var i = 0; i < s.b.length; i++) if (s.b[i] === 2) n++; return n; },
    foxToMove: function (s) { return s.turn === s.foxPlayer; },
    /** fox steps and hop chains. A chain is one move: {from, to, path:[...], caps:[...]} */
    foxMoves: function (s) {
      var out = [], f = s.fox;
      NB[f].forEach(function (j) { if (j >= 0 && !s.b[j]) out.push({ from: f, to: j, path: [f, j], caps: [] }); });
      (function chains(b, pos, path, caps) {
        var any = false;
        JUMP[pos].forEach(function (jp) {
          var mid = jp[0], land = jp[1];
          if (mid < 0 || land < 0 || b[mid] !== 2 || b[land]) return;
          any = true;
          var nb = b.slice(); nb[pos] = 0; nb[mid] = 0; nb[land] = 1;
          var np = path.concat([land]), nc = caps.concat([mid]);
          out.push({ from: f, to: land, path: np, caps: nc });
          chains(nb, land, np, nc);
        });
        return any;
      })(s.b, f, [f], []);
      return out;
    },
    gooseMoves: function (s) {
      var out = [];
      for (var i = 0; i < s.b.length; i++) if (s.b[i] === 2) NB[i].forEach(function (j) { if (j >= 0 && !s.b[j]) out.push({ from: i, to: j, path: [i, j], caps: [] }); });
      return out;
    },
    moves: function (s) { return L.foxToMove(s) ? L.foxMoves(s) : L.gooseMoves(s); },
    key: function (s) { return s.b.join('') + s.turn; },
    apply: function (s, m) {
      var c = L.clone(s);
      c.seen = {}; for (var k in s.seen) c.seen[k] = s.seen[k];
      if (s.b[m.from] === 1) {
        c.b[m.from] = 0;
        m.caps.forEach(function (i) { c.b[i] = 0; });
        c.b[m.to] = 1; c.fox = m.to;
        c.caught += m.caps.length;
        c.quiet = m.caps.length ? 0 : c.quiet + 1;
      } else {
        c.b[m.from] = 0; c.b[m.to] = 2; c.quiet++;
      }
      c.moves++;
      c.turn = 3 - c.turn;
      var kk = L.key(c); c.seen[kk] = (c.seen[kk] || 0) + 1;
      // result
      if (c.caught >= CATCH_WIN) { c.over = c.foxPlayer; c.why = 'fox'; }
      else if (L.foxToMove(c) && !L.foxMoves(c).length) { c.over = 3 - c.foxPlayer; c.why = 'trapped'; }
      else if (c.seen[kk] >= 3) { c.over = 3 - c.foxPlayer; c.why = 'repeat'; }
      else if (c.quiet >= QUIET_DRAW) { c.over = 3 - c.foxPlayer; c.why = 'quiet'; }
      return c;
    },
    /** value of a position for the fox: caught geese, room to move, chances to hop, and geese pressing around it */
    evaluate: function (s, me) {
      var fm = L.foxMoves(s), mob = fm.length, caps = 0;
      fm.forEach(function (m) { if (m.caps.length) caps++; });
      var adj = 0; NB[s.fox].forEach(function (j) { if (j >= 0 && s.b[j] === 2) adj++; });
      var support = 0;
      for (var i = 0; i < s.b.length; i++) if (s.b[i] === 2) { var fr = 0; NB[i].forEach(function (j) { if (j >= 0 && s.b[j] === 2) fr++; }); support += Math.min(fr, 3); }
      var v = s.caught * 20 + mob * 10 + caps * 14 - adj * 3 - support;
      return me === s.foxPlayer ? v : -v;
    },
    search: function (s, depth, alpha, beta, me) {
      if (s.over) return s.over === -1 ? 0 : s.over === me ? 10000 + depth : -10000 - depth;
      if (depth <= 0) return L.evaluate(s, me);
      var ms = L.moves(s), best = s.turn === me ? -Infinity : Infinity;
      // captures first
      ms.sort(function (a, b) { return b.caps.length - a.caps.length; });
      for (var i = 0; i < ms.length; i++) {
        var v = L.search(L.apply(s, ms[i]), depth - 1, alpha, beta, me);
        if (s.turn === me) { if (v > best) best = v; if (best > alpha) alpha = best; } else { if (v < best) best = v; if (best < beta) beta = best; }
        if (beta <= alpha) break;
      }
      return best;
    },
    ai: function (s, diff, rnd) {
      rnd = rnd || Math.random;
      var ms = L.moves(s); if (!ms.length) return null;
      var me = s.turn;
      if (diff === 'easy' && rnd() < .72) return ms[Math.floor(rnd() * ms.length)];
      if (diff === 'easy' || diff === 'medium') {
        var depth = diff === 'medium' ? 1 : 0;
        var scored = ms.map(function (m) { return { m: m, v: L.search(L.apply(s, m), depth, -Infinity, Infinity, me) + rnd() * (diff === 'medium' ? 5 : 24) }; });
        scored.sort(function (a, b) { return b.v - a.v; });
        if (diff === 'medium' && rnd() < .2 && scored.length > 1) return scored[Math.min(scored.length - 1, 1 + Math.floor(rnd() * 2))].m;
        return scored[0].m;
      }
      // geese: a one-reply search with no slips defends best; deeper search drifts into horizon traps
      var d = L.foxToMove(s) ? 3 : 2, bestV = -Infinity, best = [];
      ms.sort(function (a, b) { return b.caps.length - a.caps.length; });
      ms.forEach(function (m) { var v = L.search(L.apply(s, m), d - 1, -Infinity, Infinity, me) + rnd() * .4; if (v > bestV + 1e-6) { bestV = v; best = [m]; } else if (Math.abs(v - bestV) < 1e-6) best.push(m); });
      return best[Math.floor(rnd() * best.length)];
    }
  };

  function foxPic(g, x, y, s, col) {
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + 1.5, y + s * .42, s * .36, s * .1, 0, 0, U.TAU); g.fill();
    // tail
    g.fillStyle = '#E07A3A'; g.beginPath(); g.ellipse(x + s * .34, y + s * .16, s * .2, s * .1, -.5, 0, U.TAU); g.fill();
    g.fillStyle = '#FFF1DC'; g.beginPath(); g.ellipse(x + s * .46, y + s * .08, s * .08, s * .05, -.5, 0, U.TAU); g.fill();
    var gr = g.createRadialGradient(x - s * .1, y - s * .15, s * .05, x, y, s * .45); gr.addColorStop(0, '#F6A15E'); gr.addColorStop(1, col || '#D4622A');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y + s * .04, s * .32, s * .34, 0, 0, U.TAU); g.fill();
    // ears
    [-1, 1].forEach(function (k) { g.fillStyle = '#D4622A'; g.beginPath(); g.moveTo(x + k * s * .28, y - s * .12); g.lineTo(x + k * s * .2, y - s * .46); g.lineTo(x + k * s * .06, y - s * .2); g.closePath(); g.fill(); });
    g.fillStyle = '#FFF1DC'; g.beginPath(); g.ellipse(x, y + s * .14, s * .18, s * .13, 0, 0, U.TAU); g.fill();
    [-1, 1].forEach(function (k) { g.fillStyle = '#2A1A10'; U.circle(g, x + k * s * .11, y - s * .04, s * .04); g.fill(); });
    g.fillStyle = '#3A2218'; g.beginPath(); g.ellipse(x, y + s * .1, s * .045, s * .03, 0, 0, U.TAU); g.fill();
  }
  function goosePic(g, x, y, s) {
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x + 1.5, y + s * .38, s * .34, s * .09, 0, 0, U.TAU); g.fill();
    var gr = g.createRadialGradient(x - s * .1, y - s * .1, s * .05, x, y, s * .42); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, '#D5DCE6');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x - s * .02, y + s * .08, s * .34, s * .26, 0, 0, U.TAU); g.fill();
    // neck and head
    g.strokeStyle = '#EEF2F6'; g.lineWidth = s * .13; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + s * .12, y + s * .02); g.quadraticCurveTo(x + s * .26, y - s * .18, x + s * .16, y - s * .34); g.stroke();
    g.fillStyle = '#F7F9FB'; U.circle(g, x + s * .16, y - s * .36, s * .12); g.fill();
    g.fillStyle = '#F0A33A'; g.beginPath(); g.moveTo(x + s * .26, y - s * .38); g.lineTo(x + s * .42, y - s * .33); g.lineTo(x + s * .26, y - s * .29); g.closePath(); g.fill();
    g.fillStyle = '#2A1A10'; U.circle(g, x + s * .19, y - s * .39, s * .03); g.fill();
    g.strokeStyle = 'rgba(120,140,160,.5)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x - s * .06, y + s * .08, s * .18, s * .12, -.2, 0, U.TAU); g.stroke();
  }

  MG.register({
    id: 'moss', name: 'Mossmill', color: '#770088', duo: 'pass', duoNote: 'Take turns on the same screen, one move at a time.', solo: 'cpu', countdown: false, batch: 10,
    tagline: 'The fox hunts the geese, the geese pen in the fox.',
    rules: ['One side is the fox, the other side is a flock of 17 geese on a mossy millstone board. The fox starts in the middle.', 'The fox and the geese step to any neighbouring empty spot along the lines, also diagonally.', 'The fox may instead hop over a goose into the empty spot just beyond, and that goose is caught. After a hop the fox may hop again if it can.', 'The geese win if the fox has nowhere to go. The fox wins when 12 geese are caught.', 'If the same position comes back twice, or 60 moves pass with no goose caught, the geese win.'],
    icon: function (g, s) {
      g.fillStyle = '#5E6B4A'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      g.strokeStyle = 'rgba(230,240,210,.7)'; g.lineWidth = s * .018;
      g.strokeRect(s * .2, s * .2, s * .6, s * .6);
      g.beginPath(); g.moveTo(s * .5, s * .2); g.lineTo(s * .5, s * .8); g.moveTo(s * .2, s * .5); g.lineTo(s * .8, s * .5); g.stroke();
      goosePic(g, s * .3, s * .68, s * .34); goosePic(g, s * .7, s * .66, s * .32);
      foxPic(g, s * .5, s * .42, s * .42);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng, D = api.diff || 'medium';
      var land = H < 520 && W > H * 1.3, side = land ? Math.min(240, W * .3) : 0;
      var round = 1, wins = [0, 0], S = L.start(1), sel = -1, over = false, roundOver = 0, roundT = 0, think = 0, msg = '', msgT = 0, anim = null, chain = null, matchT = 0;
      // round 1: player 1 (you) is the fox. round 2: sides swap.
      function geo() {
        var short = !land && H < 640;
        // short phones: board higher (under the HUD) and ending above a 3-line first-play hint (DE), full width so spots are >= 44 px apart
        var top = land ? api.safeTop + 26 : api.safeTop + (short ? 160 : 184);
        var bot = H - api.safeBottom - (land ? 26 : short ? 92 : 78);
        var left = land ? side + 8 : short ? 4 : 10;
        var cell = Math.min((W - left - (short ? 4 : 10)) / 6.6, (bot - top) / 6.6, 84);
        var bw = cell * 6, bh = cell * 6;
        return { cell: cell, x0: left + (W - left - (short ? 4 : 10) - bw) / 2, y0: top + (bot - top - bh) / 2, top: top, bot: bot };
      }
      // keep the floating "Goose caught" text inside the screen, even on the rightmost column (pop text scales up to 1.08x)
      var mg = null;
      function popX(x, text, size) {
        try {
          if (!mg) mg = document.createElement('canvas').getContext('2d');
          mg.font = U.font(size, 900);
          var half = mg.measureText(root_tr(text)).width * 1.08 / 2 + 8;
          return Math.max(half, Math.min(x, W - half));
        } catch (e) { return Math.max(70, Math.min(x, W - 70)); }
      }
      function root_tr(t) { return window.MG_I18N ? MG_I18N.tr(t) : t; }
      function P(i) { var G = geo(), p = PTS[i]; return { x: G.x0 + p.x * G.cell, y: G.y0 + p.y * G.cell }; }
      function cpuTurn() { return !duo && S.turn === 2 && !over && !roundOver; }
      function roleOf(player) { return player === S.foxPlayer ? 'fox' : 'geese'; }
      function say(m, d) { msg = m; msgT = d || 1.4; }
      function finishMatch() {
        over = true;
        var w = wins[0] > wins[1] ? 1 : wins[1] > wins[0] ? 2 : 0;
        if (w === 1 || (duo && w)) api.celebrate(geo().x0 + geo().cell * 3, geo().y0 + geo().cell * 3, w === 1 ? U.P1 : U.P2);
        api.end({ winner: w, detail: '{0} – {1} rounds'.replace('{0}', wins[0]).replace('{1}', wins[1]), delay: 900 });
      }
      function endRound() {
        var w = S.over;
        if (w === 1) wins[0]++; else if (w === 2) wins[1]++;
        roundOver = w;
        roundT = 2.2;
        api.sfx(w === 1 || (duo && w > 0) ? 'perfect' : 'bad');
      }
      function nextRound() {
        if (round >= 2) { finishMatch(); return; }
        round++; roundOver = 0; S = L.start(2); sel = -1; chain = null; msg = '';
        if (cpuTurn()) think = .8;
      }
      function doMove(m) {
        var from = P(m.from), to = P(m.to);
        S = L.apply(S, m);
        anim = { from: from, to: to, t: 0, at: m.to, caps: m.caps.map(P) };
        sel = -1; chain = null;
        if (m.caps.length) { api.sfx('score'); api.haptic('medium'); var pt = m.caps.length > 1 ? '{0} geese caught'.replace('{0}', m.caps.length) : 'Goose caught'; api.popText(pt, popX(to.x, pt, 18), to.y - geo().cell * .6, { color: '#FFE39A', size: 18 }); }
        else { api.sfx('tap'); api.haptic('light'); }
        if (S.over) { endRound(); return; }
        if (cpuTurn()) think = .7;
      }
      function spotAt(x, y) {
        var G = geo(), best = -1, bd = Math.max(18, G.cell * .46);
        for (var i = 0; i < PTS.length; i++) { var q = P(i), d = U.dist(x, y, q.x, q.y); if (d < bd) { bd = d; best = i; } }
        return best;
      }
      /** moves available from the current selection, considering a hop chain in progress */
      function options() {
        if (chain) return chain.next;
        return L.moves(S);
      }
      function destsFrom(i) { return options().filter(function (m) { return m.from === i || (chain && m.path[0] === i); }); }
      if (cpuTurn()) think = .8;
      return {
        debug: function () { var pts = []; for (var i = 0; i < PTS.length; i++) pts.push(P(i)); return { b: S.b.slice(), fox: S.fox, turn: S.turn, foxPlayer: S.foxPlayer, caught: S.caught, geese: L.geese(S), round: round, wins: wins.slice(), over: over, roundOver: roundOver, sel: sel, pts: pts, cpu: cpuTurn(), moves: L.moves(S), chain: chain ? chain.next.length : 0, cell: geo().cell }; },
        update: function (dt) {
          if (anim) { anim.t += dt * 4; if (anim.t >= 1) anim = null; }
          if (msgT > 0) msgT -= dt;
          if (roundOver && !over) { roundT -= dt; if (roundT <= 0) nextRound(); return; }
          if (over) return;
          if (cpuTurn() && !anim) { think -= dt; if (think <= 0) { var m = L.ai(S, D, rnd); if (m) doMove(m); } }
        },
        down: function (id, x, y) {
          if (over || roundOver || cpuTurn() || anim) return;
          var i = spotAt(x, y); if (i < 0) { if (chain) { /* tap away ends the hop chain */ var c = chain; chain = null; S.turn = 3 - S.turn; if (cpuTurn()) think = .7; } return; }
          if (chain) {
            var nx = chain.next.filter(function (m) { return m.to === i; });
            if (nx.length) {
              var cm = nx[0], caps = cm.caps.slice(chain.done), longer = chain.next.filter(function (m) { return m.path.length > cm.path.length && cm.path.every(function (v, ix) { return m.path[ix] === v; }); });
              if (longer.length && S.caught + caps.length < CATCH_WIN) {
                var c3 = L.clone(S); c3.b[S.fox] = 0; caps.forEach(function (k) { c3.b[k] = 0; }); c3.b[cm.to] = 1; c3.fox = cm.to; c3.caught += caps.length;
                S = c3; chain = { next: longer, done: cm.caps.length }; sel = S.fox; api.sfx('score'); api.haptic('medium'); return;
              }
              doMove({ from: S.fox, to: cm.to, path: cm.path, caps: caps }); return;
            }
            if (i === S.fox) { chain = null; S.turn = 3 - S.turn; sel = -1; if (S.over) return; if (cpuTurn()) think = .7; api.sfx('soft'); return; }
            api.sfx('soft'); return;
          }
          var foxTurn = L.foxToMove(S);
          if (foxTurn) {
            if (i === S.fox) { sel = sel === i ? -1 : i; api.sfx('tap'); return; }
            if (sel !== S.fox) { api.sfx('soft'); return; }
            var fm = L.foxMoves(S).filter(function (m) { return m.path.length === 2 && m.to === i; });
            if (!fm.length) { api.sfx('soft'); return; }
            var mv = fm[0];
            if (mv.caps.length) {
              // after a hop, offer further hops if any
              var after = L.clone(S); after.b[mv.from] = 0; mv.caps.forEach(function (k) { after.b[k] = 0; }); after.b[mv.to] = 1; after.fox = mv.to;
              var more = [];
              L.foxMoves(after).forEach(function (m2) { if (m2.caps.length) more.push({ from: mv.from, to: m2.to, path: mv.path.concat(m2.path.slice(1)), caps: mv.caps.concat(m2.caps) }); });
              if (more.length) {
                S = L.applyPartial ? S : S;
                // apply the hop but keep the turn until the chain ends
                var c2 = L.clone(S); c2.b[mv.from] = 0; mv.caps.forEach(function (k) { c2.b[k] = 0; }); c2.b[mv.to] = 1; c2.fox = mv.to; c2.caught += mv.caps.length;
                S = c2; chain = { next: more, done: mv.caps.length }; sel = S.fox; api.sfx('score'); api.haptic('medium');
                if (S.caught >= CATCH_WIN) { S.over = S.foxPlayer; S.why = 'fox'; chain = null; endRound(); }
                return;
              }
            }
            doMove(mv); return;
          }
          // geese
          if (S.b[i] === 2) { sel = sel === i ? -1 : i; api.sfx('tap'); return; }
          if (sel < 0 || S.b[sel] !== 2) { api.sfx('soft'); return; }
          var gm = L.gooseMoves(S).filter(function (m) { return m.from === sel && m.to === i; });
          if (!gm.length) { api.sfx('soft'); return; }
          doMove(gm[0]);
        },
        draw: function (g) {
          var th = api.theme, G = geo(), p = S.turn, pc = p === 1 ? U.P1 : U.P2;
          var shownRound = Math.min(round, 2);
          // score cards
          var rowL = Math.max(62, W * .25 - 78), rowR = Math.min(W - 8, W * .75 + 78), cw = Math.min(156, (rowR - rowL - 10) / 2);
          [1, 2].forEach(function (q) {
            var x = land ? side / 2 + 8 : q === 1 ? rowL + cw / 2 : rowR - cw / 2, c = q === 1 ? U.P1 : U.P2, on = p === q && !over && !roundOver;
            var y0 = land ? api.safeTop + 60 + (q - 1) * 78 : api.safeTop + 24, hw = land ? Math.min(80, side / 2 - 12) : cw / 2;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - hw, y0, hw * 2, 64, 18); g.fill();
            U.text(g, duo ? 'Player ' + q : q === 1 ? 'You' : 'Computer', x, y0 + 17, 14, on ? '#fff' : th.soft, 'center', 800);
            var role = roleOf(q) === 'fox' ? 'Fox' : 'Geese';
            U.text(g, role + ' · ' + wins[q - 1], x, y0 + 42, 17, on ? '#fff' : c, 'center', 900);
          });
          var tx = land ? side / 2 + 8 : W / 2;
          var who = over ? '' : roundOver ? (roundOver === -1 ? 'Round drawn' : (duo ? 'Player ' + roundOver + ' wins the round' : roundOver === 1 ? 'You win the round' : 'Computer wins the round')) : cpuTurn() ? '' : duo ? 'Player ' + p + "'s turn" : 'Your turn';
          U.text(g, 'Round {0} / 2'.replace('{0}', shownRound), tx, land ? api.safeTop + 232 : api.safeTop + 108, 15, th.soft, 'center', 800);
          U.text(g, who, tx, land ? api.safeTop + 258 : api.safeTop + 132, 20, pc, 'center', 900);
          var info = 'Geese caught {0} / {1}'.replace('{0}', Math.min(S.caught, CATCH_WIN)).replace('{1}', CATCH_WIN);
          if (!land) U.text(g, info, W / 2, api.safeTop + 154, 14, th.soft, 'center', 700);
          else U.text(g, info, tx, api.safeTop + 286, 14, th.soft, 'center', 700);
          // millstone
          var pad = G.cell * .42, padT = (!land && H < 640) ? G.cell * .16 : pad;   // short phones: thinner top edge so the board clears the "Geese caught" line
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, G.x0 - pad + 3, G.y0 - padT + 7, G.cell * 6 + pad * 2, G.cell * 6 + padT + pad, 26); g.fill();
          var bg = g.createRadialGradient(G.x0 + G.cell * 2, G.y0 + G.cell * 2, G.cell, G.x0 + G.cell * 3, G.y0 + G.cell * 3, G.cell * 4.6);
          bg.addColorStop(0, '#8E9A72'); bg.addColorStop(1, '#5C6848');
          g.fillStyle = bg; U.rr(g, G.x0 - pad, G.y0 - padT, G.cell * 6 + pad * 2, G.cell * 6 + padT + pad, 26); g.fill();
          // moss speckles
          g.fillStyle = 'rgba(60,90,40,.25)';
          for (var k = 0; k < 26; k++) { var sx = G.x0 - pad + ((k * 97) % (G.cell * 6 + pad * 2)), sy = G.y0 - pad + ((k * 53) % (G.cell * 6 + pad * 2)); U.circle(g, sx, sy, 3 + k % 4); g.fill(); }
          // lines
          g.strokeStyle = 'rgba(245,240,215,.75)'; g.lineWidth = 2.2;
          function line(a, b) { var A = P(a), B = P(b); g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.stroke(); }
          for (var i = 0; i < PTS.length; i++) {
            DIRS.forEach(function (d, di) {
              if (di > 3 && !(d[0] > 0 || d[1] > 0)) return;
              var j = NB[i][di]; if (j < 0 || j < i) return;
              // draw orthogonal always; diagonals too
              line(i, j);
            });
          }
          // highlights
          var opts = [];
          if (!over && !roundOver && !cpuTurn()) {
            if (chain) opts = chain.next;
            else if (sel >= 0) opts = L.moves(S).filter(function (m) { return m.from === sel && m.path.length === 2; });
          }
          for (i = 0; i < PTS.length; i++) {
            var q = P(i);
            g.fillStyle = '#E9E2C8'; U.circle(g, q.x, q.y, Math.max(4, G.cell * .1)); g.fill();
          }
          opts.forEach(function (m) { var q = P(m.to); g.strokeStyle = m.caps.length ? '#FFE39A' : 'rgba(255,255,255,.9)'; g.lineWidth = 3; U.circle(g, q.x, q.y, G.cell * .28); g.stroke(); });
          var pr = G.cell * .36;
          for (i = 0; i < PTS.length; i++) {
            if (!S.b[i]) continue;
            if (anim && anim.at === i) continue;
            var q2 = P(i);
            if (S.b[i] === 1) foxPic(g, q2.x, q2.y, pr * 2.1); else goosePic(g, q2.x, q2.y, pr * 2.0);
            if (sel === i) { g.strokeStyle = '#FFE39A'; g.lineWidth = 3.5; U.circle(g, q2.x, q2.y, pr * 1.25); g.stroke(); }
          }
          if (anim) { var kk = U.easeOut(Math.min(1, anim.t)); var ax = U.lerp(anim.from.x, anim.to.x, kk), ay = U.lerp(anim.from.y, anim.to.y, kk) - Math.sin(kk * Math.PI) * 12; if (S.b[anim.at] === 1) foxPic(g, ax, ay, pr * 2.1); else goosePic(g, ax, ay, pr * 2); }
          if (chain && !roundOver) U.text(g, 'Hop again, or tap the fox to stop', land ? side + (W - side) / 2 : W / 2, Math.min(H - api.safeBottom - 22, G.y0 + G.cell * 6 + pad + 22), 15, '#FFE39A', 'center', 800);
          if (cpuTurn() && !over) U.thinking(g, land ? side / 2 + 8 : W / 2, land ? api.safeTop + 330 : Math.min(G.y0 + G.cell * 6 + pad + 26, H - api.safeBottom - 28), U.P2);
          if (msgT > 0 && msg) U.text(g, msg, W / 2, H - api.safeBottom - 24, 15, '#FFE39A', 'center', 800);
        }
      };
    }
  });
})();
