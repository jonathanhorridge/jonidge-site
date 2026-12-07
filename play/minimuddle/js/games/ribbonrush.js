/* Ribbon Rush (original): two ribbons glide across a quilt and leave a trail behind them. Tap the left or right side of
 * your own half to turn. Touch any ribbon (or the edge) and the round goes to the other player. First to 3 rounds.
 * Split screen with two thumbs, or vs the computer (Easy / Medium / Hard). */
(function () {
  'use strict';
  var U = MG_U, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];   // 0 up, 1 right, 2 down, 3 left (screen)
  var L = MG.logic.ribbon = {
    free: function (grid, C, R, x, y) { return x >= 0 && y >= 0 && x < C && y < R && !grid[y * C + x]; },
    /** flood-fill reachable free cells from (x,y), capped */
    room: function (grid, C, R, x, y, cap) { if (!L.free(grid, C, R, x, y)) return 0; var seen = {}, st = [[x, y]], n = 0; seen[y * C + x] = 1;
      while (st.length && n < cap) { var q = st.pop(); n++; for (var d = 0; d < 4; d++) { var nx = q[0] + DX[d], ny = q[1] + DY[d], k = ny * C + nx; if (!seen[k] && L.free(grid, C, R, nx, ny)) { seen[k] = 1; st.push([nx, ny]); } } } return n; },
    /** remaining space after occupying (x,y): the largest region a follow-up step can still reach.
     *  Room measured from (x,y) before occupying it over-counts, because a choke still connects both sides. */
    roomAfter: function (grid, C, R, x, y, cap) {
      if (!L.free(grid, C, R, x, y)) return 0;
      var k = y * C + x, best = 0, d;
      grid[k] = 9;
      for (d = 0; d < 4; d++) { var n = L.room(grid, C, R, x + DX[d], y + DY[d], cap); if (n > best) best = n; }
      grid[k] = 0;
      return best;
    },
    /** can we still reach a cell next to the foe from (x,y)? if not, the board is already cut and Hard should fill space, not hunt. */
    reaches: function (grid, C, R, x, y, foe, cap) {
      if (!foe) return false;
      var seen = {}, st = [[x, y]], n = 0, i;
      if (!L.free(grid, C, R, x, y)) return false;
      seen[y * C + x] = 1;
      while (st.length && n < cap) {
        var q = st.pop(); n++;
        for (i = 0; i < 4; i++) {
          var nx = q[0] + DX[i], ny = q[1] + DY[i];
          if (nx === foe.x && ny === foe.y) return true;
          var k = ny * C + nx;
          if (!seen[k] && L.free(grid, C, R, nx, ny)) { seen[k] = 1; st.push([nx, ny]); }
        }
      }
      return false;
    },
    /** true when a wall or trail is 1..look cells straight ahead (default 2): the CPU must decide on this tick (never skips) */
    danger: function (grid, C, R, me, look) { for (var k = 1; k <= (look || 2); k++) if (!L.free(grid, C, R, me.x + DX[me.d] * k, me.y + DY[me.d] * k)) return true; return false; },
    /** Per-level CPU model (GT M4.5, tuned against two independent look-ahead bots at 0.10-0.20 s, see tests/hard.test.js):
     *  look   how many cells ahead the computer notices a wall or trail (it never skips a decision when one is in view, except through `ignore`),
     *  skipN  away from danger it only decides on every Nth tick (Easy 3, Medium 2),
     *  ignore chance, on a tick with something in view, that it does not react: ONE such slip per round at most (a human's single mis-timed turn,
     *         never a run of crashes), and none until it could have crossed the board (rt > R) so an idle player never wins,
     *  vor    Hard picks the move with the best Voronoi territory (cells it reaches first), i.e. it cuts the player off; vcap bounds the search, wob = chance
     *         of the second-best safe move (so it is not a perfect machine),
     *  s0/s1  start / minimum tick step in seconds (the ribbon speeds up by RAMP per tick). */
    RAMP: .0004,
    LV: { easy: { look: 2, skipN: 3, ignore: .2, s0: .16, s1: .15 }, medium: { look: 2, skipN: 2, ignore: .08, s0: .15, s1: .14 },
      hard: { look: 2, skipN: 0, ignore: .05, vor: 1, vcap: 60, wob: .45, s0: .15, s1: .13 }, perfect: { look: 2, skipN: 0, ignore: 0, s0: .15, s1: .13 } },
    /** Voronoi territory: cells that (x,y) reaches before the foe head does, minus the cells the foe reaches first (breadth-first from both, depth <= cap).
     * A move that cuts the board so that more of it is "mine" scores high: this is how Hard cuts a player off instead of just wandering. */
    voronoi: function (grid, C, R, x, y, foe, cap) {
      var n = C * R, dm = new Int16Array(n).fill(-1), df = new Int16Array(n).fill(-1), q = [], i, h, k, d, nx, ny, c;
      function bfs(dist, sx, sy) { q.length = 0; q.push(sx + sy * C); dist[sx + sy * C] = 0; h = 0;
        while (h < q.length) { k = q[h++]; var cx = k % C, cy = (k / C) | 0; if (dist[k] >= cap) continue; for (d = 0; d < 4; d++) { nx = cx + DX[d]; ny = cy + DY[d]; c = nx + ny * C; if (nx >= 0 && ny >= 0 && nx < C && ny < R && !grid[c] && dist[c] < 0) { dist[c] = dist[k] + 1; q.push(c); } } } }
      bfs(dm, x, y); if (foe) bfs(df, foe.x, foe.y); var s = 0;
      for (i = 0; i < n; i++) { if (dm[i] < 0 && df[i] < 0) continue; if (dm[i] >= 0 && (df[i] < 0 || dm[i] < df[i])) s++; else if (df[i] >= 0 && (dm[i] < 0 || df[i] < dm[i])) s--; }
      return s; },
    /** CPU turn choice: -1 left, 0 straight, +1 right.
     * GT M3.1: a second-best move is only taken when it keeps at least half the free space of the best one, so a "mistake" never steers into a dead end. */
    ai: function (grid, C, R, me, foe, rnd, diff) {
      var opts = [0, -1, 1], r = rnd || Math.random, P_ = L.LV[diff || 'medium'] || L.LV.medium; diff = diff || 'medium';
      var deep = diff === 'hard' || diff === 'perfect', cap = diff === 'easy' ? 12 : deep ? 400 : 60, room = [];
      var score = opts.map(function (t, i) { var d = (me.d + t + 4) % 4, x = me.x + DX[d], y = me.y + DY[d]; room[i] = 0; if (!L.free(grid, C, R, x, y)) return -1000;
        var pre = L.room(grid, C, R, x, y, cap);
        room[i] = deep ? L.roomAfter(grid, C, R, x, y, cap) : pre;
        if (diff === 'easy') return Math.min(room[i], 12) + (t === 0 ? 3 : 0) + r() * 4;
        var cut = P_.vor && foe && L.reaches(grid, C, R, x, y, foe, C * R);
        var s = cut ? L.voronoi(grid, C, R, x, y, foe, P_.vcap || 60) + (t === 0 ? 1 : 0) + r() : room[i] + (t === 0 ? 2 : 0) + r() * (deep ? 1 : 6);
        if (cut && room[i] < pre * .6) s -= 80;                 // the cut sits on a choke and would seal off our own space
        if (deep && !cut) {                                     // already boxed off: fill from the edge, never dive through the middle
          var w = 0, k; for (k = 0; k < 4; k++) if (!L.free(grid, C, R, x + DX[k], y + DY[k])) w++;
          if (w > 0 && w < 3) s += w * 3;
        }
        if (deep && foe) { var fd = Math.abs(foe.x - x) + Math.abs(foe.y - y); s -= fd < 3 ? 15 : 0; } return s; });
      var order = [0, 1, 2].sort(function (a, b) { return score[b] - score[a]; }), best = order[0], second = order[1];
      // already cut off from the player: follow the right-hand wall so Hard fills its region instead of cutting through it and boxing itself in
      if (P_.vor) {
        var hunting = false, i;
        for (i = 0; i < 3; i++) if (score[i] > -500) {
          var hd = (me.d + opts[i] + 4) % 4;
          if (L.reaches(grid, C, R, me.x + DX[hd], me.y + DY[hd], foe, C * R)) hunting = true;
        }
        if (!hunting) {
          var mx = Math.max(room[0], room[1], room[2]), hand = [1, 0, -1], h;
          for (h = 0; h < 3; h++) { var hi = opts.indexOf(hand[h]); if (score[hi] > -500 && room[hi] >= mx * .5) return hand[h]; }
        }
      }
      // a Voronoi cut-off that leaves little reachable space after the move: take the roomiest legal move instead
      var roomy = [0, 1, 2].sort(function (a, b) { return room[b] - room[a] || score[b] - score[a]; })[0];
      if (P_.vor && (room[best] < 15 || (room[roomy] >= 20 && room[best] < .5 * room[roomy]))) return opts[roomy];
      var safe2 = score[second] > -500 && room[second] >= .5 * room[best] && !(P_.vor && room[second] < 15);
      if (diff === 'easy' && r() < .03 && safe2) return opts[second];    // the odd blunder
      if (diff === 'hard' && r() < (P_.wob == null ? .55 : P_.wob) && safe2) return opts[second];
      return opts[best];
    }
  };
  MG.register({
    id: 'ribbon', batch: 3, name: 'Ribbon Rush', color: '#D04472', duo: 'split', solo: 'cpu',
    tagline: "Steer your ribbon, don't touch a trail.",
    rules: ['Your ribbon never stops moving and leaves a trail.', 'Tap the left or right side of your half to turn that way.', 'Touch any trail or the edge and the other player takes the round.', 'First to 3 rounds wins.'],
    icon: function (g, s) { g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = s * .07; g.strokeStyle = U.P1; g.beginPath(); g.moveTo(s * .2, s * .85); g.lineTo(s * .2, s * .5); g.lineTo(s * .55, s * .5); g.lineTo(s * .55, s * .35); g.stroke(); g.strokeStyle = U.P2; g.beginPath(); g.moveTo(s * .8, s * .15); g.lineTo(s * .8, s * .3); g.lineTo(s * .4, s * .3); g.lineTo(s * .4, s * .2); g.stroke(); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, R0 = api.rng, D = api.diff || 'medium';
      var top = api.safeTop + 6, bot = H - api.safeBottom - 6, C = 26, cs = W / C, R = Math.floor((bot - top) / cs), oy = top + ((bot - top) - R * cs) / 2;
      var grid, pl, wins = [0, 0], step = .09, acc = 0, phase = 'go', pt = 0, roundMsg = '', over = false, crash = [], rounds = 0, cpuTick = 0, rt = 0, slip = false;   // rt: ticks since the round began (the computer makes no late reactions until it could have crossed the board)
      function reset() { grid = new Uint8Array(C * R); var mx = Math.floor(C / 2);
        pl = [{ x: mx - 3, y: R - 4, d: 0, q: [], alive: true, trail: [] }, { x: mx + 2, y: 3, d: 2, q: [], alive: true, trail: [] }];
        pl.forEach(function (p, i) { grid[p.y * C + p.x] = i + 1; p.trail.push([p.x, p.y]); }); step = (L.LV[D] || L.LV.medium).s0; acc = 0; phase = 'go'; crash = []; rt = 0; slip = false; }
      reset();
      function turnP(i, t) { var p = pl[i]; if (p.q.length < 2) p.q.push(t); api.sfx('tick'); }
      function tick() {
        rt++;
        pl.forEach(function (p, i) { if (!duo && i === 1) { cpuTick++; var P = L.LV[D] || L.LV.medium, dng = L.danger(grid, C, R, p, P.look), skip = (!dng && P.skipN && cpuTick % P.skipN) || (dng && P.ignore && !slip && rt > R && R0() < P.ignore); if (skip && dng) slip = true; if (!skip) { var t = L.ai(grid, C, R, p, pl[0], R0, D); if (t) p.q = [t]; } } if (p.q.length) p.d = (p.d + p.q.shift() + 4) % 4; p.nx = p.x + DX[p.d]; p.ny = p.y + DY[p.d]; });
        var dead = pl.map(function (p) { return !L.free(grid, C, R, p.nx, p.ny); });
        var headOn = pl[0].nx === pl[1].nx && pl[0].ny === pl[1].ny; if (headOn) dead = [true, true];
        pl.forEach(function (p, i) { if (!dead[i]) { p.x = p.nx; p.y = p.ny; grid[p.y * C + p.x] = i + 1; p.trail.push([p.x, p.y]); } else { p.alive = false; crash.push({ x: p.nx, y: p.ny, t: 0 }); } });
        if (dead[0] || dead[1]) { rounds++; var w = dead[0] && dead[1] ? 0 : dead[0] ? 2 : 1; if (w) wins[w - 1]++; api.sfx(w ? 'bad' : 'soft'); api.impact('heavy');
          pl.forEach(function (p, i) { if (dead[i]) api.P.burst(cs * (U.clamp(p.nx, 0, C - 1) + .5), oy + cs * (U.clamp(p.ny, 0, R - 1) + .5), i === 0 ? U.P1 : U.P2, 22, 200); });
          roundMsg = w ? (duo ? 'Round to Player ' + w : w === 1 ? 'Your round!' : 'Computer takes the round') : headOn ? 'Head-on – no point' : 'Both crashed'; phase = 'pause'; pt = 0;
          if (wins[0] >= 3 || wins[1] >= 3) { over = true; var W1 = wins[0] >= 3 ? 1 : 2; api.end({ winner: W1, detail: duo ? wins[0] + ' – ' + wins[1] + ' rounds' : 'You ' + wins[0] + ' – ' + wins[1] + ' Computer', delay: 900 }); } }
        step = Math.max((L.LV[D] || L.LV.medium).s1, step - L.RAMP);
      }
      return {
        tension: function () { return MG_JUICE.tension({ scores: wins, goal: 3 }); },
        debug: function () { return { plRef: pl, pl: pl.map(function (p) { return { x: p.x, y: p.y, d: p.d, alive: p.alive, q: p.q.slice() }; }), wins: wins, phase: phase, C: C, R: R, cs: cs, oy: oy, grid: grid, cpuTick: cpuTick }; },
        update: function (dt) {
          crash.forEach(function (c) { c.t += dt; });
          if (over) return;
          if (phase === 'pause') { pt += dt; if (pt > 1.5) reset(); return; }
          acc += dt; while (acc >= step && phase === 'go') { acc -= step; tick(); }
        },
        down: function (id, x, y) {
          if (over || phase !== 'go') return;
          if (duo) { var loc = U.half.local(x, y, W, H); if (!pl[loc.p - 1].alive) return; turnP(loc.p - 1, loc.x < W / 2 ? -1 : 1); }
          else turnP(0, x < W / 2 ? -1 : 1);
        },
        draw: function (g) {
          var t = api.theme;
          g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, oy, W, R * cs);
          g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; for (var gx = 0; gx <= C; gx++) { g.beginPath(); g.moveTo(gx * cs, oy); g.lineTo(gx * cs, oy + R * cs); g.stroke(); } for (var gy = 0; gy <= R; gy++) { g.beginPath(); g.moveTo(0, oy + gy * cs); g.lineTo(W, oy + gy * cs); g.stroke(); }
          if (duo) { g.fillStyle = 'rgba(53,198,192,.05)'; g.fillRect(0, 0, W, H / 2); g.fillStyle = 'rgba(255,111,97,.05)'; g.fillRect(0, H / 2, W, H / 2); }
          pl.forEach(function (p, i) { var c = i === 0 ? U.P1 : U.P2; g.strokeStyle = c; g.lineWidth = cs * .62; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
            p.trail.forEach(function (q, k) { var X = cs * (q[0] + .5), Y = oy + cs * (q[1] + .5); if (k) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke();
            g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = cs * .16; g.stroke();
            var hx = cs * (p.x + .5), hy = oy + cs * (p.y + .5); g.fillStyle = p.alive ? '#fff' : '#333'; U.circle(g, hx, hy, cs * .42); g.fill(); g.fillStyle = c; U.circle(g, hx + DX[p.d] * cs * .14, hy + DY[p.d] * cs * .14, cs * .22); g.fill(); });
          crash.forEach(function (c) { if (c.t < .8) { g.strokeStyle = 'rgba(255,255,255,' + (1 - c.t / .8) + ')'; g.lineWidth = 3; U.circle(g, cs * (c.x + .5), oy + cs * (c.y + .5), cs * (1 + c.t * 4)); g.stroke(); } });
          // HUD: each player's score faces them
          for (var p = 1; p <= (duo ? 2 : 1); p++) { U.half.begin(g, p, W, H); var hh = H / 2, me = p === 1 ? U.P1 : U.P2;
            for (var k = 0; k < 3; k++) { U.circle(g, W / 2 - 22 + k * 22, hh - 22, 7); g.fillStyle = k < wins[p - 1] ? me : 'rgba(255,255,255,.18)'; g.fill(); }
            g.globalAlpha = .28; U.text(g, '‹ turn left', W * .2, hh - 22, 13, '#fff', 'center', 800); U.text(g, 'turn right ›', W * .8, hh - 22, 13, '#fff', 'center', 800); g.globalAlpha = 1;
            if (duo && phase === 'pause' && !over) U.text(g, roundMsg, W / 2, hh * .45, 22, t.gold, 'center', 900);   // GT polish 6: the per-half banner is for 2P only
            U.half.end(g); }
          if (!duo) { U.text(g, 'You ' + wins[0] + ' – ' + wins[1] + ' Computer', W / 2, api.safeTop + 22, 15, t.ink, 'center', 900); if (phase === 'pause' && !over) U.text(g, roundMsg, W / 2, H * .3, 22, t.gold, 'center', 900); }
          else U.divider(g, W, H, t);
        }
      };
    }
  });
})();
