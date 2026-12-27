/* Lanternstack (original presentation of the public-domain tower-moving puzzle): a stack of lanterns stands on the left peg.
 * Move the whole stack to the glowing far peg. Tap a peg to lift its top lantern, then tap another peg to set it down.
 * You move one lantern at a time, and a bigger lantern may never rest on a smaller one. Undo is free and gives the move back.
 * Solo: three stacks (3, 4 and 5 lanterns), moves add up, fewest moves. 2 players: pass the phone, the same stack of 4 for each; fewer moves wins.
 * Pegs, posts and paper lanterns drawn in code. */
(function () {
  'use strict';
  var U = MG_U, LEVELS = [3, 4, 5];
  var L = MG.logic.lantern = {
    LEVELS: LEVELS,
    start: function (n) { var s = []; for (var i = n; i >= 1; i--) s.push(i); return [s, [], []]; },
    /** top lantern size of a peg (0 if empty) */
    top: function (st, p) { var s = st[p]; return s.length ? s[s.length - 1] : 0; },
    legal: function (st, a, b) { if (a === b || !st[a].length) return false; var t = L.top(st, b); return !t || t > L.top(st, a); },
    move: function (st, a, b) { if (!L.legal(st, a, b)) return false; st[b].push(st[a].pop()); return true; },
    solved: function (st, n) { return st[2].length === n; },
    optimal: function (n) { return Math.pow(2, n) - 1; },
    /** the classic recursive solution as a list of [from, to] */
    solution: function (n, from, to, aux, out) {
      out = out || []; if (from == null) { from = 0; to = 2; aux = 1; }
      if (n <= 0) return out;
      L.solution(n - 1, from, aux, to, out); out.push([from, to]); L.solution(n - 1, aux, to, from, out); return out;
    }
  };
  var COLS = ['#FF7A6B', '#FFC14D', '#7ED68A', '#5FB8F0', '#C79BFF'];
  function lantern(g, x, y, w, h, size, lift) {
    var col = COLS[(size - 1) % COLS.length];
    g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, x - w / 2 + 2, y - h + 3, w, h, h * .45); g.fill();
    var gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, U.shade(col, -25)); gr.addColorStop(.45, U.shade(col, 30)); gr.addColorStop(1, U.shade(col, -15));
    g.fillStyle = gr; U.rr(g, x - w / 2, y - h, w, h, h * .45); g.fill();
    g.strokeStyle = 'rgba(60,30,10,.35)'; g.lineWidth = 1.2;
    for (var k = 1; k < 4; k++) { var xx = x - w / 2 + w * k / 4; g.beginPath(); g.moveTo(xx, y - h + 3); g.lineTo(xx, y - 3); g.stroke(); }
    g.fillStyle = '#4A3322'; U.rr(g, x - w * .2, y - h - 3, w * .4, 4, 2); g.fill(); U.rr(g, x - w * .2, y - 1, w * .4, 4, 2); g.fill();
    if (lift) { g.strokeStyle = '#FFE39A'; g.lineWidth = 3; U.rr(g, x - w / 2 - 2, y - h - 2, w + 4, h + 4, h * .5); g.stroke(); }
  }
  MG.register({
    id: 'lantern', name: 'Lanternstack', color: '#F8A898', duo: 'pass', duoNote: 'Pass the phone: the same stack for each player, fewer moves wins.', solo: 'score', soloNote: 'fewest moves', countdown: false, lowerIsBetter: true, batch: 7,
    tagline: 'Move the lantern stack to the far peg.',
    rules: ['A stack of lanterns stands on the left peg. Move the whole stack to the glowing far peg.', 'Tap a peg to lift its top lantern, then tap another peg to set it down.', 'A bigger lantern may never rest on a smaller one.', 'Undo is free and gives the move back.', 'Solo: three stacks of 3, 4 and 5 lanterns; fewer moves earns more stars.', '2 players: pass the phone and solve the same stack of 4; fewer moves wins.'],
    bestFmt: function (v) { return U.pl(v, 'move'); },
    icon: function (g, s) {
      g.fillStyle = '#3B2A4A'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      g.fillStyle = '#8A6444'; U.rr(g, s * .12, s * .74, s * .76, s * .07, s * .03); g.fill();
      [.27, .5, .73].forEach(function (x) { g.fillStyle = '#A67C52'; U.rr(g, s * x - s * .02, s * .3, s * .04, s * .46, s * .02); g.fill(); });
      lantern(g, s * .27, s * .74, s * .3, s * .1, 3); lantern(g, s * .27, s * .63, s * .22, s * .1, 2); lantern(g, s * .27, s * .52, s * .14, s * .1, 1);
      lantern(g, s * .73, s * .74, s * .2, s * .1, 4);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo;
      var land = H < 520 && W > H * 1.3;
      var level = 0, n = duo ? 4 : LEVELS[0], st = L.start(n), moves = 0, total = 0, hist = [], sel = -1, over = false, solvedNow = false, doneT = 0;
      var player = 1, phase = 'play', res = [], shake = 0, shakePeg = -1, anim = null, msg = '', msgT = 0, t = 0;
      var side = land ? Math.min(230, W * .3) : 0;
      function geo() {
        var top = land ? api.safeTop + 10 : api.safeTop + 104, bottom = H - api.safeBottom - (land ? 50 : (H < 640 ? 104 : 72) + 56);
        var left = land ? side + 10 : 10, wid = W - left - 10;
        var base = Math.min(bottom - 30, top + (bottom - top) * .5 + Math.min(150, (bottom - top) * .32));
        var lh = Math.min(34, (base - top - 60) / (n + 1.2));
        return { top: top, bottom: bottom, left: left, wid: wid, base: base, lh: Math.max(16, lh), pw: wid / 3 };
      }
      function pegX(G, p) { return G.left + G.pw * (p + .5); }
      function undoBtn() {
        if (land) { var w = Math.min(side - 28, 170); return { x: side / 2 + 8 - w / 2, y: api.safeTop + 214, w: w, h: 46 }; }
        var w2 = Math.min(170, W * .44); return { x: W / 2 - w2 / 2, y: H - api.safeBottom - (H < 640 ? 104 : 72) - 46, w: w2, h: 46 };   // short phones: Undo stays above the first-play hint
      }
      function inRect(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
      function load(nn) { n = nn; st = L.start(n); moves = 0; hist = []; sel = -1; solvedNow = false; anim = null; }
      function finishStack() { solvedNow = true; doneT = 0; sel = -1; api.sfx('perfect'); api.haptic('success'); var G = geo(); api.celebrate(pegX(G, 2), G.base - 60, COLS.concat(['#FFE39A'])); }
      function nextAfterSolve() {
        if (!duo) {
          total += moves; level++;
          if (level >= LEVELS.length) { over = true; api.end({ score: total, title: U.pl(total, 'move'), detail: '3 stacks moved', coins: U.clamp(46 - (total - 53) * .6, 8, 42), delay: 700 }); return; }
          load(LEVELS[level]); api.sfx('tap'); return;
        }
        res.push(moves);
        if (player === 1) { player = 2; phase = 'pass'; load(4); return; }
        over = true; var a = res[0], b = res[1];
        api.end({ winner: a < b ? 1 : b < a ? 2 : 0, detail: '{0} – {1} moves'.replace('{0}', a).replace('{1}', b), delay: 700 });
      }
      function tapPeg(p) {
        if (sel < 0) {
          if (!st[p].length) { api.sfx('soft'); return; }
          sel = p; api.sfx('blip', st[p].length); api.haptic('light'); return;
        }
        if (sel === p) { sel = -1; api.sfx('soft'); return; }
        var a = sel;
        if (!L.legal(st, a, p)) { shake = .35; shakePeg = p; sel = -1; api.sfx('bad'); api.haptic('medium'); msg = 'A bigger lantern cannot rest on a smaller one'; msgT = 1.6; return; }
        var size = L.top(st, a); L.move(st, a, p); hist.push([a, p]); moves++; sel = -1;
        anim = { p: p, t: 1 }; api.sfx('clack'); api.haptic('light');
        if (L.solved(st, n)) finishStack();
      }
      return {
        debug: function () { var G = geo(); return { n: n, st: st.map(function (s) { return s.slice(); }), moves: moves, total: total, level: level, sel: sel, over: over, solvedNow: solvedNow, phase: phase, player: player, pegX: [0, 1, 2].map(function (p) { return pegX(G, p); }), base: G.base, top: G.top, undo: undoBtn(), land: land, optimal: L.optimal(n) }; },
        update: function (dt) {
          t += dt; shake = Math.max(0, shake - dt); if (msgT > 0) msgT -= dt;
          if (anim) { anim.t -= dt * 5; if (anim.t <= 0) anim = null; }
          if (solvedNow && !over && phase !== 'pass') { doneT += dt; if (doneT > 1.4) nextAfterSolve(); }
        },
        down: function (id, x, y) {
          if (over) return;
          if (phase === 'pass') { phase = 'play'; api.sfx('tap'); return; }
          if (solvedNow) return;
          if (inRect(undoBtn(), x, y)) {
            if (!hist.length) { api.sfx('soft'); return; }
            var m = hist.pop(); st[m[0]].push(st[m[1]].pop()); moves--; sel = -1; api.sfx('whoosh'); api.haptic('light'); return;
          }
          var G = geo();
          if (y < G.top - 10 || y > G.base + 40) return;
          var p = Math.floor((x - G.left) / G.pw); if (p < 0 || p > 2) return;
          tapPeg(p);
        },
        draw: function (g) {
          var th = api.theme, G = geo();
          if (land) {
            var lx = side / 2 + 8;
            U.text(g, 'Moves ' + moves, lx, api.safeTop + 84, 24, th.ink, 'center', 900);
            if (!duo) U.text(g, 'Stack {0} / 3'.replace('{0}', Math.min(level + 1, 3)), lx, api.safeTop + 118, 17, th.soft, 'center', 800);
            else U.text(g, 'Player ' + player, lx, api.safeTop + 118, 17, player === 1 ? U.P1 : U.P2, 'center', 800);
            U.text(g, '{0} lanterns · best possible {1}'.replace('{0}', n).replace('{1}', L.optimal(n)), lx, api.safeTop + 150, 14, th.soft, 'center', 800);
          } else {
            U.text(g, 'Moves ' + moves, Math.max(W * .33, 118), api.safeTop + 44, 24, th.ink, 'center', 900);
            if (!duo) U.text(g, 'Stack {0} / 3'.replace('{0}', Math.min(level + 1, 3)), W * .74, api.safeTop + 44, 17, th.soft, 'center', 800);
            else U.text(g, 'Player ' + player, W * .74, api.safeTop + 44, 17, player === 1 ? U.P1 : U.P2, 'center', 800);
            U.text(g, '{0} lanterns · best possible {1}'.replace('{0}', n).replace('{1}', L.optimal(n)), W / 2, api.safeTop + 80, 15, th.soft, 'center', 800);
          }
          // night platform
          g.fillStyle = 'rgba(0,0,0,.22)'; U.rr(g, G.left, G.base + 12, G.wid, 10, 5); g.fill();
          g.fillStyle = '#6E4E36'; U.rr(g, G.left, G.base, G.wid, 16, 7); g.fill();
          for (var p = 0; p < 3; p++) {
            var x = pegX(G, p) + (shake > 0 && shakePeg === p ? Math.sin(t * 60) * 5 : 0), goal = p === 2;
            if (goal) { g.fillStyle = 'rgba(255,227,154,' + (.12 + .06 * Math.sin(t * 2)) + ')'; U.rr(g, x - G.pw * .42, G.top, G.pw * .84, G.base - G.top, 18); g.fill(); }
            var postH = G.lh * (n + 1) + 14;
            g.fillStyle = sel === p ? '#D8B27A' : '#A67C52'; U.rr(g, x - 5, G.base - postH, 10, postH, 5); g.fill();
            g.fillStyle = '#C9A36A'; U.circle(g, x, G.base - postH, 7); g.fill();
            var s = st[p];
            for (var k = 0; k < s.length; k++) {
              var size = s[k], w = G.pw * (.34 + .6 * size / Math.max(3, n)), yy = G.base - k * (G.lh + 2);
              var lifted = sel === p && k === s.length - 1;
              if (lifted) yy -= G.lh * .9;
              var pop = anim && anim.p === p && k === s.length - 1 ? 1 + anim.t * .08 : 1;
              lantern(g, x, yy, w * pop, G.lh * pop, size, lifted);
            }
            if (goal) U.text(g, 'Far peg', x, G.base + 34, 13, '#FFE39A', 'center', 800);
          }
          var ub = undoBtn(), can = hist.length > 0 && !solvedNow;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, ub.x, ub.y + 3, ub.w, ub.h, 14); g.fill();
          g.fillStyle = can ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)'; U.rr(g, ub.x, ub.y, ub.w, ub.h, 14); g.fill();
          U.text(g, 'Undo', ub.x + ub.w / 2, ub.y + ub.h / 2, 18, can ? th.ink : th.soft, 'center', 900);
          var line = solvedNow ? 'Stack moved!' : msgT > 0 ? msg : sel >= 0 ? 'Now tap another peg' : '';
          if (line) U.text(g, line, land ? side + (W - side) / 2 : W / 2, land ? Math.min(H - api.safeBottom - 20, G.base + 36) : ub.y - 18, 16, solvedNow ? '#FFE39A' : msgT > 0 ? '#FFB3A0' : th.soft, 'center', 800);
          if (phase === 'pass') { g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, 0, W, H); U.text(g, 'Player 2 · your stack', W / 2, H / 2 - 24, 30, U.P2, 'center', 900); U.text(g, 'Same stack · tap when ready', W / 2, H / 2 + 18, 16, '#fff', 'center', 700); }
        }
      };
    }
  });
})();
