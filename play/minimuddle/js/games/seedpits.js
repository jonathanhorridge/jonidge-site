/* Seedpits (original presentation of the Kalah/mancala sowing family, centuries-old public domain): scoop a pit and sow
 * its seeds one by one anticlockwise. Last seed in your store = go again; last seed in your own empty pit captures the
 * pit opposite. When one side runs dry, the rest go to their owner's store. Most seeds wins. Pass-and-play or vs CPU.
 * M2 twist: Harvest mode adds the old West African sowing-game capture: if your last seed makes a pit on the OTHER side
 * hold exactly 2 or 3 seeds you take them, and keep taking backwards while the pits before it hold 2 or 3 too. */
(function () {
  'use strict';
  var U = MG_U, P1S = 6, P2S = 13;
  var L = MG.logic.seed = {
    make: function (n) { var b = []; for (var i = 0; i < 14; i++) b.push(i === P1S || i === P2S ? 0 : (n == null ? 4 : n)); return b; },
    store: function (p) { return p === 1 ? P1S : P2S; },
    pits: function (p) { var o = []; for (var i = 0; i < 6; i++) o.push(p === 1 ? i : 7 + i); return o; },
    legal: function (b, p) { return L.pits(p).filter(function (i) { return b[i] > 0; }); },
    /** sow from pit i for player p; returns { b, path, extra, cap, over } (b is a new array) */
    move: function (b0, p, i, harvest) {
      var b = b0.slice(), n = b[i], at = i, path = [], skip = p === 1 ? P2S : P1S, cap = 0; b[i] = 0;
      while (n > 0) { at = (at + 1) % 14; if (at === skip) continue; b[at]++; n--; path.push(at); }
      var own = p === 1 ? at >= 0 && at <= 5 : at >= 7 && at <= 12, opp = 12 - at;
      if (own && b[at] === 1 && b[opp] > 0) { cap = b[opp] + 1; b[L.store(p)] += cap; b[at] = 0; b[opp] = 0; }
      var hv = 0; if (harvest && L.pits(3 - p).indexOf(at) >= 0) { var k = at; while (L.pits(3 - p).indexOf(k) >= 0 && (b[k] === 2 || b[k] === 3)) { hv += b[k]; b[k] = 0; k = (k + 13) % 14; } b[L.store(p)] += hv; cap += hv; }
      var extra = at === L.store(p), over = false;
      var s1 = L.pits(1).reduce(function (a, k) { return a + b[k]; }, 0), s2 = L.pits(2).reduce(function (a, k) { return a + b[k]; }, 0);
      if (s1 === 0 || s2 === 0) { over = true; L.pits(1).forEach(function (k) { b[P1S] += b[k]; b[k] = 0; }); L.pits(2).forEach(function (k) { b[P2S] += b[k]; b[k] = 0; }); }
      return { b: b, path: path, extra: extra && !over, cap: cap, over: over, last: at, harvest: hv };
    },
    evalB: function (b, p) { return b[L.store(p)] - b[L.store(3 - p)]; },
    search: function (b, p, me, depth, al, be, h) {
      var mv = L.legal(b, p); if (depth === 0 || !mv.length) return L.evalB(b, me);
      var best = p === me ? -1e9 : 1e9;
      for (var k = 0; k < mv.length; k++) { var r = L.move(b, p, mv[k], h), np = r.over ? p : r.extra ? p : 3 - p;
        var v = r.over ? L.evalB(r.b, me) * 10 : L.search(r.b, np, me, depth - 1, al, be, h);
        if (p === me) { if (v > best) best = v; if (best > al) al = best; } else { if (v < best) best = v; if (best < be) be = best; } if (be <= al) break; }
      return best;
    },
    /** CPU: easy = mostly random, medium = shallow look-ahead with slips, hard = deeper alpha-beta */
    ai: function (b, p, rnd, diff, h) {
      var mv = L.legal(b, p), r = rnd || Math.random; diff = diff || 'medium'; if (!mv.length) return -1;
      if (diff === 'easy' && r() < .55) return mv[Math.floor(r() * mv.length)];
      if (diff === 'medium' && r() < .15) return mv[Math.floor(r() * mv.length)];
      var depth = diff === 'hard' ? 6 : diff === 'medium' ? 3 : 1, best = null, bv = -1e9;
      U.shuffle(mv.slice(), r).forEach(function (i) { var m = L.move(b, p, i, h), v = m.over ? L.evalB(m.b, p) * 10 : L.search(m.b, m.extra ? p : 3 - p, p, depth - 1, -1e9, 1e9, h) + (m.extra ? .5 : 0); if (v > bv) { bv = v; best = i; } });
      return best;
    }
  };
  MG.register({
    id: 'seed', batch: 3, name: 'Seedpits', color: '#A0703C', duo: 'pass', duoNote: 'Take turns on the same screen, one move at a time.', solo: 'cpu', countdown: false,
    tagline: 'Sow seeds, fill your store.',
    modes: [{ id: 'classic', name: 'Classic', note: 'Store = go again; an empty pit of yours captures across.' },
      { id: 'harvest', name: 'Harvest', note: 'Also: end in a pit on THEIR side that then holds 2 or 3 seeds to take them, plus any 2s and 3s just before it.' ,
        rules: ['Tap one of your pits to scoop its seeds and sow them one by one, anticlockwise.', 'Last seed in your store? Go again.', 'Last seed in an empty pit on your side still captures across.', 'Also: end in a pit on their side that then holds 2 or 3 seeds to take them, plus any 2s and 3s just before it.'] }],
    rules: ['Tap one of your pits to scoop its seeds and sow them one by one, anticlockwise.', 'Last seed in your store? Go again.', 'Last seed in an empty pit on your side captures the seeds across from it.', 'When a side runs dry, the game ends. Most seeds in your store wins.'],
    icon: function (g, s) { g.fillStyle = '#C98A4B'; U.rr(g, s * .08, s * .3, s * .84, s * .4, s * .18); g.fill(); g.fillStyle = '#6E4423'; for (var i = 0; i < 3; i++) { g.beginPath(); g.ellipse(s * (.3 + i * .2), s * .5, s * .07, s * .1, 0, 0, Math.PI * 2); g.fill(); } ['#FFC94A', '#8FD16A', '#FF8FA3', '#9B8CFF'].forEach(function (c, k) { g.fillStyle = c; U.circle(g, s * (.27 + k * .03 + (k % 2) * .2), s * (.47 + (k % 2) * .05), s * .025); g.fill(); }); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var harvest = api.gmode === 'harvest', b = L.make(4), shown = b.slice(), turn = 1, over = false, think = 0, anim = null, msg = '', msgT = 0, lastPit = -1, cpuPick = -1;
      var colW = (W - 20) / 8, bx = 10, bh = Math.min(330, H * .42), byTop = Math.max(api.safeTop + 150, (H - bh) / 2), pr = Math.min(colW * .44, 30);
      var rowY = [byTop + bh * .73, byTop + bh * .27];
      function pos(i) {
        if (i === P1S) return { x: bx + colW * 7.5, y: byTop + bh / 2, store: true };
        if (i === P2S) return { x: bx + colW * .5, y: byTop + bh / 2, store: true };
        if (i < 6) return { x: bx + colW * (1.5 + i), y: rowY[0] };
        return { x: bx + colW * (1.5 + (12 - i)), y: rowY[1] };
      }
      var seedCol = ['#FFC94A', '#8FD16A', '#FF8FA3', '#9B8CFF', '#7FD1E8', '#F7A541'];
      function play(i) {
        var r = L.move(b, turn, i, harvest); lastPit = i; cpuPick = -1;
        anim = { path: r.path, k: 0, t: 0, from: b.slice(), res: r, p: turn }; anim.from[i] = 0; shown = anim.from.slice(); api.sfx('tap');
      }
      function settle() {
        var r = anim.res, p = anim.p; b = r.b; shown = b.slice(); anim = null;
        if (r.cap) { msg = (duo ? 'Player ' + p : p === 1 ? 'You' : 'Computer') + (r.harvest ? ' harvested ' : ' captured ') + r.cap + '!'; msgT = 1.6; api.sfx('score'); api.haptic('medium'); api.shake(3, .15); var q = pos(r.harvest ? r.last : 12 - r.last); api.popText('+' + r.cap, q.x, q.y - 30, { color: '#FFE39A' }); api.P.burst(q.x, q.y, seedCol, 14, 160); }
        if (r.over) { over = true; var a = b[P1S], c = b[P2S], w = a > c ? 1 : c > a ? 2 : 0; if (w) api.celebrate(W / 2, byTop + bh / 2, w === 1 ? U.P1 : U.P2);
          api.end({ winner: w, detail: duo ? a + ' – ' + c + ' seeds' : 'You ' + a + ' – ' + c + ' Computer', delay: 900 }); return; }
        if (r.extra) { msg = 'Last seed in the store – go again!'; msgT = 1.4; api.sfx('perfect'); } else turn = 3 - turn;
        if (!L.legal(b, turn).length) turn = 3 - turn;
        if (!duo && turn === 2) think = .7 + rnd() * .4;
      }
      return {
        debug: function () { var ps = []; for (var i = 0; i < 14; i++) ps.push(pos(i)); return { b: b, turn: turn, anim: !!anim, over: over, pos: ps }; },
        update: function (dt) {
          msgT = Math.max(0, msgT - dt);
          if (anim) { anim.t += dt; while (anim.t > .1 && anim.k < anim.path.length) { anim.t -= .1; shown[anim.path[anim.k]]++; anim.k++; api.sfx('clack'); } if (anim.k >= anim.path.length && anim.t > .25) settle(); return; }
          if (!duo && turn === 2 && !over) { think -= dt; if (think <= 0 && cpuPick < 0) { cpuPick = L.ai(b, 2, rnd, api.diff || 'medium', harvest); think = .35; } else if (think <= 0) play(cpuPick); }
        },
        down: function (id, x, y) {
          if (over || anim || (!duo && turn === 2)) return;
          var mine = L.legal(b, turn);
          for (var k = 0; k < mine.length; k++) { var q = pos(mine[k]); if (Math.abs(x - q.x) < colW / 2 && Math.abs(y - q.y) < bh * .23) { play(mine[k]); return; } }
        },
        draw: function (g) {
          var t = api.theme;
          [1, 2].forEach(function (p) { var x = p === 1 ? W * .3 : W * .7, on = turn === p && !over, c = p === 1 ? U.P1 : U.P2;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - 70, api.safeTop + 30, 140, 60, 22); g.fill();
            U.text(g, duo ? 'Player ' + p : p === 1 ? 'You' : 'Computer', x, api.safeTop + 48, 14, on ? '#fff' : t.soft, 'center', 800);
            U.text(g, U.pl(Math.round(shown[L.store(p)]), 'seed'), x, api.safeTop + 72, 18, on ? '#fff' : c, 'center', 900); });
          var who = over ? '' : msgT > 0 ? msg : duo ? 'Player ' + turn + ': tap one of your pits' + (turn === 2 ? ' (top row)' : ' (bottom row)') : turn === 1 ? 'Your turn – tap a pit in the bottom row' : '';
          U.text(g, who, W / 2, api.safeTop + 116, 15, msgT > 0 ? t.gold : turn === 1 ? U.P1 : U.P2, 'center', 800);
          // board
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, bx, byTop + 6, W - 20, bh, 34); g.fill();
          var wood = g.createLinearGradient(0, byTop, 0, byTop + bh); wood.addColorStop(0, '#C98A4B'); wood.addColorStop(1, '#A86A33'); g.fillStyle = wood; U.rr(g, bx, byTop, W - 20, bh, 34); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; for (var gy = 0; gy < 5; gy++) { g.beginPath(); g.moveTo(bx + 30, byTop + 20 + gy * bh / 5); g.bezierCurveTo(W * .4, byTop + 10 + gy * bh / 5, W * .6, byTop + 34 + gy * bh / 5, W - 40, byTop + 22 + gy * bh / 5); g.stroke(); }
          // row tint for the side to move
          if (!over) { g.fillStyle = turn === 1 ? 'rgba(255,111,97,.16)' : 'rgba(53,198,192,.16)'; U.rr(g, bx + colW, turn === 1 ? byTop + bh * .5 : byTop + 8, colW * 6, bh * .5 - 8, 20); g.fill(); }
          var legal = !over && !anim && (duo || turn === 1) ? L.legal(b, turn) : [];
          for (var i = 0; i < 14; i++) {
            var q = pos(i), n = shown[i], rx = q.store ? colW * .4 : pr, ry = q.store ? bh * .4 : pr * 1.05, hl = anim && anim.k > 0 && anim.path[anim.k - 1] === i;
            g.fillStyle = '#5A3518'; g.beginPath(); g.ellipse(q.x, q.y, rx, ry, 0, 0, Math.PI * 2); g.fill();
            g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(q.x, q.y - ry * .12, rx * .9, ry * .82, 0, 0, Math.PI * 2); g.fill();
            if (legal.indexOf(i) >= 0) { g.strokeStyle = turn === 1 ? U.P1 : U.P2; g.lineWidth = 3; g.beginPath(); g.ellipse(q.x, q.y, rx + 3, ry + 3, 0, 0, Math.PI * 2); g.stroke(); }
            if (hl || i === cpuPick) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.ellipse(q.x, q.y, rx + 4, ry + 4, 0, 0, Math.PI * 2); g.stroke(); }
            for (var k = 0; k < Math.min(n, 24); k++) { var a = k * 2.399 + i, rr2 = Math.sqrt(k / Math.max(1, Math.min(n, 24))) * .7; g.fillStyle = seedCol[(k + i) % seedCol.length]; U.circle(g, q.x + Math.cos(a) * rx * rr2, q.y + Math.sin(a) * ry * rr2, Math.max(3, pr * .17)); g.fill(); }
            var ly = q.store ? q.y + ry + 16 : i < 6 ? q.y + ry + 13 : q.y - ry - 13;
            if (q.store) ly = q.y; 
            U.text(g, n, q.store ? q.x : q.x, q.store ? byTop + bh + 22 : ly, q.store ? 18 : 14, q.store ? (i === P1S ? U.P1 : U.P2) : '#FFF6E9', 'center', 900);
          }
          U.text(g, duo ? 'P2 store' : 'CPU store', pos(P2S).x + 8, byTop - 14, 11, U.P2, 'center', 800); U.text(g, duo ? 'P1 store' : 'Your store', pos(P1S).x - 8, byTop - 14, 11, U.P1, 'center', 800);
          if (!duo && turn === 2 && !over) { U.dim(g, bx, byTop, W - 20, bh, 34); U.thinking(g, W / 2, byTop + bh + 56, U.P2); }
        }
      };
    }
  });
})();
