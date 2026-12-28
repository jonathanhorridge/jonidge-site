/* Piptrail (original presentation of the public-domain dotted-tile laying game): pebble tiles, each with two halves of 0 to 6 dots.
 * A twin tile in the middle starts the trail. Take turns laying a tile from your hand onto an open end of the trail, matching dots.
 * After you lay, add up the dots on the two open ends of the trail. If the total is 5, 10 or 15, you score that many points.
 * If you cannot lay a tile, you pick one from the pouch; if the pouch is empty, you pass. The round ends when a player lays the last
 * tile of their hand, or when nobody can lay and the pouch is empty. The dots left in the other hand are added to the winner's score,
 * rounded down to a multiple of five. Most points wins. Pass-and-play (hands stay hidden behind a curtain), or vs the computer
 * (Easy / Medium / Hard). Tiles, dots and the mossy table drawn in code. */
(function () {
  'use strict';
  var U = MG_U;
  var L = MG.logic.pip = {
    /** all 28 tiles [a, b] with a <= b, id = index */
    TILES: (function () { var t = []; for (var a = 0; a <= 6; a++) for (var b = a; b <= 6; b++) t.push([a, b]); return t; })(),
    pips: function (id) { var t = L.TILES[id]; return t[0] + t[1]; },
    twin: function (id) { return L.TILES[id][0] === L.TILES[id][1]; },
    startId: function () { return L.TILES.indexOf(L.TILES.filter(function (t) { return t[0] === 6 && t[1] === 6; })[0]); },
    /** deal: the twin six starts the trail; 7 tiles each, the rest in the pouch */
    start: function (rnd) {
      rnd = rnd || Math.random;
      var ids = [], i, s0 = L.startId();
      for (i = 0; i < 28; i++) if (i !== s0) ids.push(i);
      for (i = ids.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp; }
      return { chain: [{ id: s0, l: 6, r: 6 }], hands: [ids.slice(0, 7), ids.slice(7, 14)], pouch: ids.slice(14), score: [0, 0], turn: 1, passes: 0, over: 0, why: '', bonus: 0, laid: 0 };
    },
    clone: function (s) { return { chain: s.chain.map(function (c) { return { id: c.id, l: c.l, r: c.r }; }), hands: [s.hands[0].slice(), s.hands[1].slice()], pouch: s.pouch.slice(), score: s.score.slice(), turn: s.turn, passes: s.passes, over: s.over, why: s.why, bonus: s.bonus, laid: s.laid }; },
    openL: function (s) { return s.chain[0].l; },
    openR: function (s) { return s.chain[s.chain.length - 1].r; },
    fits: function (id, v) { var t = L.TILES[id]; return t[0] === v || t[1] === v; },
    /** legal lays for player p: [{i: index in hand, end: 'L'|'R'}] */
    moves: function (s, p) {
      p = p || s.turn; var out = [], h = s.hands[p - 1], a = L.openL(s), b = L.openR(s);
      for (var i = 0; i < h.length; i++) { if (L.fits(h[i], a)) out.push({ i: i, end: 'L' }); if (L.fits(h[i], b) && !(a === b)) out.push({ i: i, end: 'R' }); else if (L.fits(h[i], b) && a === b && s.chain.length > 1) out.push({ i: i, end: 'R' }); }
      return out;
    },
    endsFor: function (s, i, p) { return L.moves(s, p).filter(function (m) { return m.i === i; }).map(function (m) { return m.end; }); },
    handPips: function (s, p) { return s.hands[p - 1].reduce(function (a, id) { return a + L.pips(id); }, 0); },
    scoreOf: function (s) { var v = L.openL(s) + L.openR(s); return v > 0 && v % 5 === 0 ? v : 0; },
    finish: function (c, winner, why) {
      var bonus = 0;
      if (why === 'out') bonus = Math.floor(L.handPips(c, 3 - winner) / 5) * 5;
      else { var a = L.handPips(c, 1), b = L.handPips(c, 2); if (a !== b) { winner = a < b ? 1 : 2; bonus = Math.floor(Math.abs(a - b) / 5) * 5; } else winner = 0; }
      if (winner) c.score[winner - 1] += bonus;
      c.bonus = bonus; c.why = why; c.over = c.score[0] > c.score[1] ? 1 : c.score[1] > c.score[0] ? 2 : -1;
      return c;
    },
    /** lay hand tile m.i of the side to move on end m.end */
    play: function (s, m) {
      var c = L.clone(s), p = c.turn, id = c.hands[p - 1][m.i];
      c.hands[p - 1].splice(m.i, 1);
      var t = L.TILES[id];
      if (m.end === 'L') { var o = L.openL(c); c.chain.unshift(t[1] === o ? { id: id, l: t[0], r: t[1] } : { id: id, l: t[1], r: t[0] }); }
      else { var o2 = L.openR(c); c.chain.push(t[0] === o2 ? { id: id, l: t[0], r: t[1] } : { id: id, l: t[1], r: t[0] }); }
      c.laid++; c.passes = 0;
      var sc = L.scoreOf(c); c.score[p - 1] += sc; c.lastScore = sc;
      if (!c.hands[p - 1].length) return L.finish(c, p, 'out');
      c.turn = 3 - p; return c;
    },
    draw: function (s, p) { var c = L.clone(s); p = p || c.turn; if (c.pouch.length) c.hands[p - 1].push(c.pouch.pop()); return c; },
    pass: function (s) {
      var c = L.clone(s); c.passes++;
      if (c.passes >= 2) return L.finish(c, 0, 'blocked');
      c.turn = 3 - c.turn; return c;
    },
    /** tiles not in player p's hand and not on the trail (opponent hand + pouch), for guessing */
    unseen: function (s, p) {
      var seen = {}; s.hands[p - 1].forEach(function (id) { seen[id] = 1; }); s.chain.forEach(function (c) { seen[c.id] = 1; });
      var out = []; for (var i = 0; i < 28; i++) if (!seen[i]) out.push(i); return out;
    },
    /** heuristic value of a position for player me */
    evaluate: function (s, me) {
      var op = 3 - me, v = (s.score[me - 1] - s.score[op - 1]) * 3;
      v -= s.hands[me - 1].length * 1.2; v += s.hands[op - 1].length * .6;
      v -= L.handPips(s, me) * .08;
      // flexibility: how many of my tiles can be laid on the current ends
      v += L.moves(s, me).length * .35;
      // danger: an end total that lets the opponent score soon
      return v;
    },
    /** best reply value for the opponent, estimated from the tiles it could hold (average over unseen tiles) */
    threat: function (s, me) {
      var op = 3 - me, best = 0, un = L.unseen(s, me), a = L.openL(s), b = L.openR(s);
      un.forEach(function (id) {
        var t = L.TILES[id], ends = [];
        if (t[0] === a || t[1] === a) ends.push(['L', t[0] === a ? t[1] : t[0]]);
        if ((t[0] === b || t[1] === b) && !(a === b && s.chain.length === 1)) ends.push(['R', t[0] === b ? t[1] : t[0]]);
        ends.forEach(function (e) { var sum = e[0] === 'L' ? e[1] + b : a + e[1]; if (sum > 0 && sum % 5 === 0) best = Math.max(best, sum); });
      });
      var share = un.length ? Math.min(1, s.hands[op - 1].length / un.length) : 0;
      return best * share;
    },
    rank: function (s, level, rnd) {
      var me = s.turn, ms = L.moves(s);
      var out = ms.map(function (m) {
        var n = L.play(s, m), v = (n.score[me - 1] - s.score[me - 1]) * 3;
        if (n.over) v += n.over === me ? 60 : n.over === -1 ? 0 : -60;
        v += L.evaluate(n, me) * .3;
        if (level >= 2 && !n.over) v -= L.threat(n, me) * (level >= 3 ? 1.6 : .8);
        if (level >= 3 && !n.over) {
          // keep tiles that fit many numbers: count distinct values in hand
          var vals = {}; n.hands[me - 1].forEach(function (id) { vals[L.TILES[id][0]] = 1; vals[L.TILES[id][1]] = 1; });
          v += Object.keys(vals).length * .5;
        }
        return { m: m, v: v + (rnd ? rnd() * .01 : 0) };
      });
      out.sort(function (a, b) { return b.v - a.v; });
      return out;
    },
    ai: function (s, diff, rnd) {
      rnd = rnd || Math.random;
      var ms = L.moves(s); if (!ms.length) return null;
      if (diff === 'easy') {
        if (rnd() < .6) return ms[Math.floor(rnd() * ms.length)];
        var r1 = L.rank(s, 1, rnd); return r1[Math.min(r1.length - 1, Math.floor(rnd() * 2))].m;
      }
      if (diff === 'medium') {
        var r2 = L.rank(s, 2, rnd);
        if (rnd() < .2 && r2.length > 1) return r2[1].m;
        return r2[0].m;
      }
      return L.rank(s, 3, rnd)[0].m;
    }
  };

  var PIPS = { 0: [], 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  /** a pebble tile: w wide, 2w long, vertical if vert. v1 is the top/left half, v2 the bottom/right half */
  function tile(g, x, y, w, vert, v1, v2, opt) {
    opt = opt || {};
    var tw = vert ? w : w * 2, th = vert ? w * 2 : w;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,.28)'; U.rr(g, -tw / 2 + 1.5, -th / 2 + 3, tw, th, w * .18); g.fill();
    var gr = g.createLinearGradient(0, -th / 2, 0, th / 2); gr.addColorStop(0, opt.back ? '#7C6A8E' : '#F6EBD3'); gr.addColorStop(1, opt.back ? '#5B4C6C' : '#DCC9A4');
    g.fillStyle = gr; U.rr(g, -tw / 2, -th / 2, tw, th, w * .18); g.fill();
    g.strokeStyle = opt.sel ? '#FFE39A' : opt.glow ? '#B9F5C8' : 'rgba(90,60,30,.55)'; g.lineWidth = opt.sel || opt.glow ? 3 : 1.5; g.stroke();
    if (opt.back) {
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, w * .22, 0, U.TAU); g.stroke();
      g.restore(); return;
    }
    g.strokeStyle = 'rgba(90,60,30,.5)'; g.lineWidth = 1.5; g.beginPath();
    if (vert) { g.moveTo(-tw / 2 + w * .12, 0); g.lineTo(tw / 2 - w * .12, 0); } else { g.moveTo(0, -th / 2 + w * .12); g.lineTo(0, th / 2 - w * .12); }
    g.stroke();
    half(g, vert ? 0 : -w / 2, vert ? -w / 2 : 0, w, v1);
    half(g, vert ? 0 : w / 2, vert ? w / 2 : 0, w, v2);
    g.restore();
  }
  function half(g, cx, cy, w, v) {
    g.fillStyle = '#4A3322';
    (PIPS[v] || []).forEach(function (p) { U.circle(g, cx + p[0] * w * .26, cy + p[1] * w * .26, w * .085); g.fill(); });
  }
  MG.register({
    id: 'pip', name: 'Piptrail', color: '#553333', duo: 'pass', duoNote: 'Pass the phone: each player sees only their own tiles.', solo: 'cpu', countdown: false, batch: 9,
    tagline: 'Lay dotted tiles and score on fives.',
    rules: ['A twin tile with six dots on each half starts the trail. Each player holds seven pebble tiles, and the rest wait in the pouch.', 'On your turn, tap one of your tiles, then tap a glowing open end of the trail. The touching halves must show the same number of dots.', 'After you lay, add up the dots on the two open ends of the trail. If the total is 5, 10 or 15, you score that many points.', 'If you cannot lay a tile, you pick from the pouch until you can. If the pouch is empty, you pass.', 'The round ends when a player lays the last tile of their hand, or when nobody can lay and the pouch is empty.', 'The dots left in the other hand are added to the winner\'s score, rounded down to a multiple of five. Most points wins.'],
    icon: function (g, s) {
      g.fillStyle = '#2F5A45'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      tile(g, s * .36, s * .38, s * .2, false, 3, 2);
      tile(g, s * .66, s * .58, s * .2, true, 2, 5);
      g.fillStyle = '#FFE39A'; U.circle(g, s * .3, s * .74, s * .06); g.fill();
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng, D = api.diff || 'medium';
      var S = L.start(rnd), sel = -1, over = false, t = 0, think = 0, curtain = false, msg = '', msgT = 0, anim = null, pending = null, endT = 0, lastLay = null;
      var land = H < 520 && W > H * 1.3, side = land ? Math.min(230, W * .3) : 0;
      function cpuTurn() { return !duo && S.turn === 2 && !over; }
      function say(m, d) { msg = m; msgT = d || 1.4; }
      /** hand geometry: tiles in up to two rows */
      function handGeo() {
        var n = Math.max(1, S.hands[viewP() - 1].length), per = n > 7 ? Math.ceil(n / 2) : Math.min(n, 7);
        var short = !land && H < 640;
        var gap = short ? 2 : 6;   // short phones: narrower gaps and the full width so the hand tiles are >= 44 px wide
        var availW = land ? W - side - 16 : short ? W : W - 12;
        var w = Math.min(46, (availW - (per - 1) * gap) / per);
        var rows = Math.ceil(n / per);
        var bottom = H - api.safeBottom - (land ? 62 : short ? 94 : 70);   // room under the hand for the first-play hint; short phones keep room for a 3-line hint (DE, IT)
        var th = w * 2;
        return { n: n, per: per, w: w, rows: rows, bottom: bottom, top: bottom - rows * (th + gap) + gap, th: th, gap: gap };
      }
      function viewP() { return duo ? S.turn : 1; }
      function handRect(G, k) {
        var row = Math.floor(k / G.per), col = k % G.per, cnt = Math.min(G.per, G.n - row * G.per);
        var total = cnt * G.w + (cnt - 1) * G.gap, left = (land ? side + (W - side) / 2 : W / 2) - total / 2;
        return { x: left + col * (G.w + G.gap), y: G.top + row * (G.th + G.gap), w: G.w, h: G.th };
      }
      /** portrait: centre of the "Computer thinking…" pill (44 px tall) in the open band between the table and the status line */
      function pillY(A, G) { var top = A.y + A.h, bot = G.top - 24; return (top + bot) / 2; }   // status line (13 px) is centred at G.top - 14
      function boardArea() {
        var G = handGeo();
        var top = land ? api.safeTop + 8 : api.safeTop + 118;
        var bottom = G.top - (land ? 30 : 76);   // portrait: room under the table for the status line and the "Computer thinking…" pill
        var left = land ? side + 8 : 8;
        return { x: left, y: top, w: W - left - 8, h: bottom - top };
      }
      /** snake layout of the chain in tile units; returns per-tile {x, y, vert, flip} and bounds */
      function layout() {
        var A = boardArea(), n = S.chain.length;
        var best = null;
        for (var u = 40; u >= 9; u -= 1) {
          var cols = Math.max(4, Math.floor(A.w / u) - 3), rows = Math.max(2, Math.floor(A.h / u) - 1);   // 3 units kept free for the open-end markers
          var lay = snake(n, cols);
          if (lay.rows <= rows && (lay.cols + 2.6) * u <= A.w) { best = { u: u, lay: lay }; break; }
        }
        if (!best) best = { u: 9, lay: snake(n, Math.max(4, Math.floor(A.w / 9) - 3)) };
        var u = best.u, lay = best.lay;
        var bw = lay.cols * u, bh = lay.rows * u;
        var ox = A.x + (A.w - bw) / 2, oy = A.y + (A.h - bh) / 2;
        return { u: u, items: lay.items.map(function (it) { return { x: ox + (it.x + it.w / 2) * u, y: oy + (it.y + it.h / 2) * u, vert: it.vert, w: it.w, h: it.h, dirx: it.dx, diry: it.dy, top: it.top, bot: it.bot, dy0: it.dy === 1 }; }), ox: ox, oy: oy };
      }
      /* Lay tiles in rows of at most `cols` units: each tile takes 2 units along its direction (a twin takes 1 and lies across the trail).
       * When the next tile would not fit, the trail turns down with a vertical tile and runs back the other way. */
      function snake(n, cols) {
        var items = [], x = 0, y = 0, dir = 1, turn = false, used = 0;
        for (var k = 0; k < n; k++) {
          var c = S.chain[k], tw = L.twin(c.id);
          if (turn) {
            // vertical connector: its top half touches the earlier tile (chain side l)
            items.push({ x: dir === 1 ? x : x - 1, y: y, w: 1, h: 2, vert: true, dx: 0, dy: 1, top: c.l, bot: c.r });
            y += 2; turn = false; x = dir === 1 ? x + 1 : x - 1; dir = -dir; used = 1; continue;
          }
          var len = tw ? 1 : 2;
          if (dir === 1) { items.push({ x: x, y: y + (tw ? -.5 : 0), w: len, h: tw ? 2 : 1, vert: tw, dx: 1, dy: 0 }); x += len; used += len; }
          else { items.push({ x: x - len, y: y + (tw ? -.5 : 0), w: len, h: tw ? 2 : 1, vert: tw, dx: -1, dy: 0 }); x -= len; used += len; }
          if (k + 1 < n) {
            var nl = L.twin(S.chain[k + 1].id) ? 1 : 2;
            if (k + 2 < n && used + nl > cols) { turn = true; }
            else if (used + nl > cols + 1) { turn = true; }
          }
        }
        var mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity;
        items.forEach(function (it) { mnx = Math.min(mnx, it.x); mny = Math.min(mny, it.y); mxx = Math.max(mxx, it.x + it.w); mxy = Math.max(mxy, it.y + it.h); });
        items.forEach(function (it) { it.x -= mnx; it.y -= mny; });
        return { items: items, cols: mxx - mnx, rows: mxy - mny };
      }
      function endSpots() {
        var LY = layout(), n = S.chain.length, out = [];
        if (!n) return out;
        var a = LY.items[0], b = LY.items[n - 1];
        function spot(it, first) {
          // outward direction
          var dx = it.dirx, dy = it.diry;
          if (first) { dx = -dx; dy = -dy; }
          var ex = it.x + dx * (it.vert ? it.h : it.w) * LY.u / 2, ey = it.y + dy * (it.vert ? it.h : it.w) * LY.u / 2;
          return { x: ex + dx * LY.u * .55, y: ey + dy * LY.u * .55, ex: ex, ey: ey };
        }
        out.push(Object.assign({ end: 'L', v: L.openL(S) }, spot(a, true)));
        if (n === 1) out.push(Object.assign({ end: 'R', v: L.openR(S) }, spot(b, false)));
        else out.push(Object.assign({ end: 'R', v: L.openR(S) }, spot(b, false)));
        return out;
      }
      function inRect(q, x, y) { return x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h; }
      function finish() {
        over = true;
        var w = S.over === -1 ? 0 : S.over;
        if (w === 1 || (duo && w)) api.celebrate(W / 2, H / 2, w === 1 ? U.P1 : U.P2);
        var why = S.why === 'out' ? 'Last tile laid' : 'Trail blocked';
        var bonus = S.bonus ? ' · +' + S.bonus + ' from leftover dots' : '';
        api.end({ winner: w, detail: why + bonus + ' · {0} – {1} points'.replace('{0}', S.score[0]).replace('{1}', S.score[1]), delay: 1100 });
      }
      function afterMove() {
        if (S.over) { endT = 1.0; return; }
        if (duo) { curtain = true; return; }
        if (cpuTurn()) think = .7;
        else pending = 'settle';
      }
      function doPlay(m, p) {
        var before = S.score[p - 1];
        S = L.play(S, m); sel = -1; lastLay = { end: m.end };
        var got = S.score[p - 1] - before;
        if (got > 0 && !S.over) { api.sfx('score'); api.haptic('success'); api.popText('+' + got, W / 2, boardArea().y + 16, { color: '#FFE39A', size: 26 }); }
        else { api.sfx('clack'); api.haptic('light'); }
        afterMove();
      }
      /** draw / pass for the side to move if it cannot lay */
      function settle(p) {
        if (S.over || S.turn !== p) return false;
        if (L.moves(S, p).length) return false;
        if (S.pouch.length) {
          S = L.draw(S, p); api.sfx('flip');
          if (!duo || p === viewP()) say('No tile fits · picked from the pouch', 1.2);
          return true;
        }
        S = L.pass(S); say(duo ? 'Player {0} passes'.replace('{0}', p) : p === 1 ? 'No tile fits · you pass' : 'No tile fits · the computer passes', 1.4); api.sfx('soft');
        if (S.over) { endT = 1.0; return true; }
        if (duo) curtain = true; else if (cpuTurn()) think = .7; else pending = 'settle';
        return true;
      }
      pending = 'settle';
      return {
        debug: function () { var LY = layout(), G = handGeo(); return { chain: S.chain.map(function (c) { return [c.l, c.r]; }), hands: [S.hands[0].slice(), S.hands[1].slice()], pouch: S.pouch.length, score: S.score.slice(), turn: S.turn, over: over, result: S.over, sel: sel, curtain: curtain, cpu: cpuTurn(), moves: L.moves(S), ends: endSpots(), hand: S.hands[viewP() - 1].map(function (_, k) { return handRect(G, k); }), u: LY.u, land: land, busy: !!pending || think > 0 }; },
        update: function (dt) {
          t += dt; if (msgT > 0) msgT -= dt;
          if (endT > 0) { endT -= dt; if (endT <= 0 && !over) finish(); return; }
          if (over || curtain) return;
          if (pending === 'settle') { pending = null; settle(S.turn); if (!S.over && !curtain && !cpuTurn() && S.turn === viewP() && !L.moves(S).length && S.pouch.length) pending = 'drawwait'; if (pending === 'drawwait') drawT = .45; return; }
          if (pending === 'drawwait') { drawT -= dt; if (drawT <= 0) { pending = null; settle(S.turn); if (!L.moves(S).length && S.pouch.length && !S.over) { pending = 'drawwait'; drawT = .45; } } return; }
          if (cpuTurn()) {
            think -= dt;
            if (think <= 0) {
              if (settle(2)) { if (!S.over && cpuTurn() && !L.moves(S).length) think = .5; return; }
              var m = L.ai(S, D, rnd); if (m) doPlay(m, 2); else settle(2);
            }
          }
        },
        down: function (id, x, y) {
          if (over || endT > 0) return;
          if (curtain) { curtain = false; pending = 'settle'; api.sfx('tap'); return; }
          if (cpuTurn() || pending) return;
          var p = S.turn, G = handGeo(), h = S.hands[p - 1];
          for (var k = 0; k < h.length; k++) {
            var r = handRect(G, k);
            var hp = Math.min(3, G.gap / 2);   // hit padding never crosses into the neighbouring tile
            if (x >= r.x - hp && x <= r.x + r.w + hp && y >= r.y - 4 && y <= r.y + r.h + 4) {
              if (!L.endsFor(S, k, p).length) { api.sfx('bad'); say('That tile does not fit either end', 1.3); sel = -1; return; }
              sel = sel === k ? -1 : k; api.sfx('tap'); api.haptic('light'); return;
            }
          }
          if (sel >= 0) {
            var ends = L.endsFor(S, sel, p), spots = endSpots(), hit = null;
            spots.forEach(function (s) { if (ends.indexOf(s.end) >= 0 && Math.hypot(x - s.x, y - s.y) < Math.max(26, 0)) hit = s; if (ends.indexOf(s.end) >= 0 && Math.abs(x - s.ex) < 30 && Math.abs(y - s.ey) < 30) hit = hit || s; });
            if (!hit && ends.length === 1) {
              // tapping the trail itself lays on the only end that fits
              var A = boardArea(); if (x >= A.x && x <= A.x + A.w && y >= A.y && y <= A.y + A.h) hit = { end: ends[0] };
            }
            if (hit) { doPlay({ i: sel, end: hit.end }, p); return; }
            say(ends.length > 1 ? 'Tap the glowing end where it goes' : 'Tap the glowing end', 1.3); api.sfx('soft');
          }
        },
        draw: function (g) {
          var th = api.theme, p = S.turn, pc = p === 1 ? U.P1 : U.P2;
          // score cards, clear of the pause button (ends at x = 56)
          var rowL = Math.max(62, W * .25 - 78), rowR = Math.min(W - 8, W * .75 + 78), cw = Math.min(156, (rowR - rowL - 10) / 2);
          [1, 2].forEach(function (q) {
            var x = land ? side / 2 + 8 : q === 1 ? rowL + cw / 2 : rowR - cw / 2, c = q === 1 ? U.P1 : U.P2, on = p === q && !over;
            var y0 = land ? api.safeTop + 64 + (q - 1) * 76 : api.safeTop + 22, hw = land ? Math.min(78, side / 2 - 12) : cw / 2;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - hw, y0, hw * 2, 58, 18); g.fill();
            U.text(g, duo ? 'Player ' + q : q === 1 ? 'You' : 'Computer', x, y0 + 17, 14, on ? '#fff' : th.soft, 'center', 800);
            U.text(g, U.pl(S.score[q - 1], 'point'), x, y0 + 40, 16, on ? '#fff' : c, 'center', 900);
          });
          var tx = land ? side / 2 + 8 : W / 2;
          var who = over ? '' : cpuTurn() ? '' : duo ? 'Player ' + p + "'s turn" : 'Your turn';
          U.text(g, who, tx, land ? api.safeTop + 236 : api.safeTop + 100, 20, pc, 'center', 900);
          var info = 'Pouch {0}'.replace('{0}', S.pouch.length) + ' · ' + (duo ? 'Player {0}: {1}'.replace('{0}', 3 - p).replace('{1}', S.hands[2 - p].length) : 'Computer: {0}'.replace('{0}', S.hands[2 - p].length));
          if (land) { U.text(g, 'Pouch {0}'.replace('{0}', S.pouch.length), tx, api.safeTop + 266, 14, th.soft, 'center', 700); U.text(g, (duo ? 'Other player: {0}' : 'Computer: {0}').replace('{0}', S.hands[2 - p].length), tx, api.safeTop + 286, 14, th.soft, 'center', 700); }
          // table
          var A = boardArea();
          g.fillStyle = 'rgba(0,0,0,.22)'; U.rr(g, A.x + 2, A.y + 5, A.w, A.h, 18); g.fill();
          var tg = g.createLinearGradient(0, A.y, 0, A.y + A.h); tg.addColorStop(0, '#35684F'); tg.addColorStop(1, '#274E3B');
          g.fillStyle = tg; U.rr(g, A.x, A.y, A.w, A.h, 18); g.fill();
          if (!land) U.text(g, info, W / 2, handGeo().top - 14, 13, th.soft, 'center', 700);   // status line stays just above the hand, below the "Computer thinking…" pill
          var LY = layout();
          S.chain.forEach(function (c, k) {
            var it = LY.items[k]; if (!it) return;
            var w = LY.u * .92;
            // halves: for vertical tiles top half is l? chain stores l = left/outward side in chain order: l faces the left end side.
            var v1, v2;
            if (it.vert) { if (it.dy0) { v1 = it.top; v2 = it.bot; } else { v1 = c.l; v2 = c.r; } }
            else { v1 = it.dirx >= 0 ? c.l : c.r; v2 = it.dirx >= 0 ? c.r : c.l; }
            tile(g, it.x, it.y, w, it.vert, v1, v2, {});
          });
          // open ends
          var canSel = sel >= 0 && !cpuTurn() && !curtain;
          var ends = canSel ? L.endsFor(S, sel, p) : [];
          endSpots().forEach(function (s) {
            var on = ends.indexOf(s.end) >= 0;
            g.fillStyle = on ? 'rgba(185,245,200,.95)' : 'rgba(255,255,255,.16)'; U.circle(g, s.x, s.y, Math.max(11, LY.u * .42)); g.fill();
            U.text(g, String(s.v), s.x, s.y, Math.max(12, LY.u * .5), on ? '#1E3B2A' : th.soft, 'center', 900);
          });
          // hand
          var G = handGeo(), h = S.hands[viewP() - 1], mine = !cpuTurn() && !curtain && !over;
          h.forEach(function (id, k) {
            var r = handRect(G, k), tt = L.TILES[id], fits = mine && L.endsFor(S, k, p).length;
            g.save(); if (!fits && mine) g.globalAlpha = .55;
            tile(g, r.x + r.w / 2, r.y + r.h / 2 - (sel === k ? 8 : 0), G.w * .94, true, tt[0], tt[1], { sel: sel === k, glow: fits && sel !== k });
            g.restore();
          });
          if (msgT > 0 && land) { var ml = msg.split(' · '); ml.forEach(function (q, i) { U.text(g, q, side / 2 + 8, api.safeTop + 318 + i * 20, 13, '#FFD9A0', 'center', 800); }); }
          else if (msgT > 0) U.text(g, msg, W / 2, G.top - 14, 15, '#FFD9A0', 'center', 800);
          if (cpuTurn() && !over) U.thinking(g, land ? side / 2 + 8 : W / 2, land ? api.safeTop + 320 : pillY(A, G), U.P2);   // portrait: pill sits between the table and the status line
          if (curtain && !over) {
            g.fillStyle = 'rgba(12,8,30,.94)'; g.fillRect(0, 0, W, H);
            U.text(g, 'Player ' + S.turn + "'s turn", W / 2, H / 2 - 20, 30, S.turn === 1 ? U.P1 : U.P2, 'center', 900);
            U.text(g, 'Pass the phone · tap when ready', W / 2, H / 2 + 22, 16, '#fff', 'center', 700);
          }
        }
      };
      var drawT = 0;
    }
  });
})();
