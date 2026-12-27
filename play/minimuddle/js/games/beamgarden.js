/* Beamgarden (original mirror-routing puzzle): a little sun sends a beam into a garden of mirror shards.
 * Tap a mirror shard to turn it. Mirrors bend the beam around corners. Light every flower, but do not wake the sleeping snails:
 * a beam that touches a snail spoils the garden. Undo is free and gives the turn back.
 * Solo: 6 gardens, turns add up, fewer turns earns more stars. Gardens are laid out from a solved garden by turning shards,
 * so every garden can be solved. Sun, beams, mirror shards, flowers and snails drawn in code. */
(function () {
  'use strict';
  var U = MG_U, GARDENS = 6;
  var DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];   // 0 right, 1 down, 2 left, 3 up
  var L = MG.logic.beam = {
    GARDENS: GARDENS,
    /** mirror m: 0 = '/' , 1 = '\'. Returns outgoing direction. */
    reflect: function (m, d) { return m === 0 ? [3, 2, 1, 0][d] : [1, 0, 3, 2][d]; },
    plan: function (k) { return [{ n: 5, flowers: 1, snails: 1, turns: 2 }, { n: 5, flowers: 2, snails: 1, turns: 3 }, { n: 6, flowers: 2, snails: 2, turns: 4 }, { n: 6, flowers: 3, snails: 2, turns: 5 }, { n: 6, flowers: 3, snails: 3, turns: 6 }, { n: 7, flowers: 4, snails: 3, turns: 7 }][k]; },
    /** trace the beam. G = {n, src:{x,y,d}, cells}. cells: null empty, {t:'m', m}, {t:'f'}, {t:'s'}, {t:'w'} wall/rock.
     * returns {path:[{x,y,in,out}], lit:{idx:1}, snail:bool, flowers:count} */
    trace: function (G) {
      var n = G.n, x = G.src.x, y = G.src.y, d = G.src.d, path = [], lit = {}, snail = false, seen = {}, steps = 0;
      while (x >= 0 && y >= 0 && x < n && y < n && steps++ < n * n * 4) {
        var key = (y * n + x) * 4 + d; if (seen[key]) break; seen[key] = 1;
        var c = G.cells[y * n + x], out = d;
        if (c && c.t === 'w') { path.push({ x: x, y: y, in: d, out: -1 }); break; }
        if (c && c.t === 'm') out = L.reflect(c.m, d);
        if (c && c.t === 'f') lit[y * n + x] = 1;
        if (c && c.t === 's') snail = true;
        path.push({ x: x, y: y, in: d, out: out });
        d = out; x += DX[d]; y += DY[d];
      }
      return { path: path, lit: lit, snail: snail };
    },
    flowers: function (G) { var f = []; G.cells.forEach(function (c, i) { if (c && c.t === 'f') f.push(i); }); return f; },
    solved: function (G) { var T = L.trace(G); if (T.snail) return false; return L.flowers(G).every(function (i) { return T.lit[i]; }); },
    mirrors: function (G) { var m = []; G.cells.forEach(function (c, i) { if (c && c.t === 'm') m.push(i); }); return m; },
    /** fewest shard turns from the current state to a solved garden (each turn flips one shard), or -1 */
    solve: function (G) {
      var ms = L.mirrors(G), best = -1, total = 1 << ms.length;
      for (var mask = 0; mask < total; mask++) {
        var flips = 0, save = ms.map(function (i) { return G.cells[i].m; });
        ms.forEach(function (i, b) { if (mask & (1 << b)) { G.cells[i].m ^= 1; flips++; } });
        if ((best < 0 || flips < best) && L.solved(G)) best = flips;
        ms.forEach(function (i, b) { G.cells[i].m = save[b]; });
      }
      return best;
    },
    key: function (G) { return G.cells.map(function (c) { return !c ? '.' : c.t === 'm' ? String(c.m) : c.t; }).join(''); },
    /** garden k from a seeded rng: {n, src, cells, par} */
    make: function (k, rnd) {
      var P = L.plan(k), n = P.n, best = null;
      for (var tries = 0; tries < 400; tries++) {
        var cells = []; for (var i = 0; i < n * n; i++) cells.push(null);
        // source on the left edge, shooting right
        var sy = 1 + Math.floor(rnd() * (n - 2)), src = { x: 0, y: sy, d: 0 };
        // walk a path from the source with turns, placing mirrors at turns
        var x = 0, y = sy, d = 0, turns = 0, visited = {}, pathCells = [], mirrors = [], ok = true, guard = 0;
        visited[y * n + x] = 1; pathCells.push(y * n + x);
        while (turns < P.turns && guard++ < 200) {
          var straight = 1 + Math.floor(rnd() * 2);
          for (var s = 0; s < straight; s++) {
            var nx = x + DX[d], ny = y + DY[d];
            if (nx < 0 || ny < 0 || nx >= n || ny >= n) { break; }
            if (visited[ny * n + nx]) { ok = false; break; }
            x = nx; y = ny; visited[y * n + x] = 1; pathCells.push(y * n + x);
          }
          if (!ok) break;
          if (turns === P.turns - 1 && rnd() < .5) break;
          // turn left or right if the next cell that way is free
          var opts = [(d + 1) % 4, (d + 3) % 4].filter(function (nd) { var ax = x + DX[nd], ay = y + DY[nd]; return ax >= 0 && ay >= 0 && ax < n && ay < n && !visited[ay * n + ax]; });
          if (!opts.length) break;
          var nd = opts[Math.floor(rnd() * opts.length)];
          // mirror that turns d into nd
          var m = L.reflect(0, d) === nd ? 0 : 1;
          cells[y * n + x] = { t: 'm', m: m }; mirrors.push(y * n + x);
          d = nd; turns++;
        }
        if (!ok || mirrors.length < Math.max(2, P.turns - 1)) continue;
        // flowers on path cells that are not mirrors, prefer later cells
        var free = pathCells.filter(function (j) { return !(cells[j] && cells[j].t === 'm') && j !== sy * n; });
        if (free.length < P.flowers) continue;
        for (var f = 0; f < P.flowers; f++) { var pick = free.splice(Math.floor(rnd() * free.length), 1)[0]; cells[pick] = { t: 'f' }; }
        var G = { n: n, src: src, cells: cells, par: 0 };
        if (!L.solved(G)) continue;
        // snails on cells the solved beam never visits
        var T = L.trace(G), onPath = {}; T.path.forEach(function (p) { onPath[p.y * n + p.x] = 1; });
        var spots = []; for (i = 0; i < n * n; i++) if (!cells[i] && !onPath[i]) spots.push(i);
        if (spots.length < P.snails) continue;
        for (f = 0; f < P.snails; f++) cells[spots.splice(Math.floor(rnd() * spots.length), 1)[0]] = { t: 's' };
        // a few decoy shards off the path
        var decoys = Math.min(spots.length, 1 + Math.floor(rnd() * 3));
        for (f = 0; f < decoys; f++) cells[spots.splice(Math.floor(rnd() * spots.length), 1)[0]] = { t: 'm', m: rnd() < .5 ? 0 : 1 };
        // scramble: turn some shards, keep at least one turn needed
        var ms = L.mirrors(G), want = Math.min(ms.length, 2 + Math.floor(k * .8) + Math.floor(rnd() * 2));
        var order = ms.slice(); for (var z = order.length - 1; z > 0; z--) { var q = Math.floor(rnd() * (z + 1)), tmp = order[z]; order[z] = order[q]; order[q] = tmp; }
        for (f = 0; f < want; f++) cells[order[f]].m ^= 1;
        if (L.solved(G)) continue;
        var par = L.solve(G);
        if (par < 1) continue;
        G.par = par;
        if (!best || par > best.par) best = G;
        if (par >= Math.min(want, 2 + Math.floor(k / 2))) return G;
      }
      return best;
    },
    stars: function (turns, par) { return turns <= par ? 3 : turns <= Math.ceil(par * 1.6) + 1 ? 2 : 1; }
  };
  function mirror(g, x, y, s, m, glow) {
    g.save(); g.translate(x, y); if (m === 1) g.scale(-1, 1);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = s * .2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-s * .32 + 2, s * .32 + 3); g.lineTo(s * .32 + 2, -s * .32 + 3); g.stroke();
    var gr = g.createLinearGradient(-s * .3, s * .3, s * .3, -s * .3); gr.addColorStop(0, '#BFE6F5'); gr.addColorStop(.5, '#F4FCFF'); gr.addColorStop(1, '#8FC6DE');
    g.strokeStyle = '#5E8CA3'; g.lineWidth = s * .2; g.beginPath(); g.moveTo(-s * .32, s * .32); g.lineTo(s * .32, -s * .32); g.stroke();
    g.strokeStyle = gr; g.lineWidth = s * .13; g.beginPath(); g.moveTo(-s * .32, s * .32); g.lineTo(s * .32, -s * .32); g.stroke();
    g.restore();
    if (glow) { g.strokeStyle = 'rgba(255,227,154,.8)'; g.lineWidth = 2; U.rr(g, x - s * .46, y - s * .46, s * .92, s * .92, 8); g.stroke(); }
  }
  function flower(g, x, y, s, lit, t) {
    var col = lit ? '#FF8FB8' : '#9A7F94';
    if (lit) { g.fillStyle = 'rgba(255,227,154,' + (.25 + .1 * Math.sin(t * 3)) + ')'; U.circle(g, x, y, s * .48); g.fill(); }
    g.strokeStyle = '#3E8A4E'; g.lineWidth = Math.max(2, s * .06); g.beginPath(); g.moveTo(x, y + s * .1); g.lineTo(x, y + s * .42); g.stroke();
    g.fillStyle = col; for (var k = 0; k < 6; k++) { var a = k * U.TAU / 6 - Math.PI / 2; g.beginPath(); g.ellipse(x + Math.cos(a) * s * .2, y + Math.sin(a) * s * .2, s * .16, s * .1, a, 0, U.TAU); g.fill(); }
    g.fillStyle = lit ? '#FFE39A' : '#C9B27A'; U.circle(g, x, y, s * .11); g.fill();
    if (!lit) { g.fillStyle = 'rgba(30,20,40,.25)'; U.circle(g, x, y, s * .36); g.fill(); }
  }
  function snail(g, x, y, s) {
    g.fillStyle = '#C8B48A'; g.beginPath(); g.ellipse(x, y + s * .2, s * .38, s * .1, 0, 0, U.TAU); g.fill();
    g.fillStyle = '#B98A5A'; U.circle(g, x - s * .04, y + s * .02, s * .24); g.fill();
    g.strokeStyle = '#7A5432'; g.lineWidth = Math.max(1.5, s * .04); g.beginPath(); for (var a = 0; a < 14; a++) { var rr = s * .22 * (1 - a / 16), an = a * .7; g.lineTo(x - s * .04 + Math.cos(an) * rr, y + s * .02 + Math.sin(an) * rr); } g.stroke();
    g.fillStyle = '#C8B48A'; g.beginPath(); g.ellipse(x + s * .26, y + s * .12, s * .1, s * .12, 0, 0, U.TAU); g.fill();
    g.strokeStyle = '#4A3520'; g.lineWidth = Math.max(1.2, s * .035); g.beginPath(); g.moveTo(x + s * .22, y + s * .08); g.lineTo(x + s * .28, y + s * .08); g.stroke();
    // sleeping z
    g.fillStyle = '#E6EEF5'; g.font = U.font(Math.max(9, s * .22), 900); g.textAlign = 'center'; g.fillText('z', x + s * .3, y - s * .22);
  }
  function sun(g, x, y, s, t) {
    g.save(); g.translate(x, y); g.rotate(t * .2);
    g.strokeStyle = '#FFC94A'; g.lineWidth = Math.max(2, s * .07); g.lineCap = 'round';
    for (var k = 0; k < 8; k++) { var a = k * U.TAU / 8; g.beginPath(); g.moveTo(Math.cos(a) * s * .36, Math.sin(a) * s * .36); g.lineTo(Math.cos(a) * s * .48, Math.sin(a) * s * .48); g.stroke(); }
    g.restore();
    g.fillStyle = '#FFD95E'; U.circle(g, x, y, s * .3); g.fill(); g.fillStyle = '#FFF1B0'; U.circle(g, x - s * .08, y - s * .08, s * .12); g.fill();
  }
  MG.register({
    id: 'beam', name: 'Beamgarden', color: '#BF360C', duo: null, solo: 'score', soloNote: 'fewest turns', countdown: false, lowerIsBetter: true, batch: 8,
    tagline: 'Turn the mirrors to light every flower.',
    rules: ['A little sun sends a beam into a garden of mirror shards.', 'Tap a mirror shard to turn it. Mirrors bend the beam around corners.', 'Light every flower with the beam.', 'Do not wake the sleeping snails: a beam that touches a snail spoils the garden.', 'Undo is free and gives the turn back.', 'Six gardens. Fewer turns earns more stars.'],
    bestFmt: function (v) { return U.pl(v, 'turn'); },
    icon: function (g, s) {
      g.fillStyle = '#2F4A33'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      sun(g, s * .24, s * .3, s * .3, 0);
      g.strokeStyle = '#FFE39A'; g.lineWidth = s * .035; g.beginPath(); g.moveTo(s * .32, s * .3); g.lineTo(s * .66, s * .3); g.lineTo(s * .66, s * .62); g.stroke();
      mirror(g, s * .66, s * .3, s * .3, 1);
      flower(g, s * .66, s * .68, s * .34, true, 0);
      snail(g, s * .3, s * .7, s * .34);
    },
    create: function (api) {
      var W = api.W, H = api.H, rnd = api.rng;
      var land = H < 520 && W > H * 1.3;
      var seeds = []; for (var i = 0; i < GARDENS; i++) seeds.push(Math.floor(rnd() * 1e9) + 1);
      var gardens = [];
      function garden(k) { if (!gardens[k]) gardens[k] = L.make(k, U.rng(seeds[k])); return gardens[k]; }
      var level = 0, G = garden(0), turns = 0, total = 0, parTotal = 0, hist = [], over = false, solvedNow = false, doneT = 0, t = 0, flash = {};
      var side = land ? Math.min(220, W * .28) : 0;
      function geo() {
        var n = G.n, short = !land && H < 640;
        // short phones: Undo sits lower (still above the first-play hint) and the garden uses the full width, so later gardens get bigger cells
        var top = land ? api.safeTop : api.safeTop + (short ? 90 : 104);
        var bottom = land ? H - api.safeBottom - 60 : H - api.safeBottom - (short ? 163 : 72 + 56);   // landscape: garden frame ends above the first-play hint; short phones: room under the garden for the solved banner
        var left = land ? side + 8 : short ? 1 : 8, wid = W - left - (land ? 8 : short ? 1 : 8);
        var fp = short ? 3 : 6;   // frame padding around the bed
        var f = .9;              // sun strip, in cells
        var avail = wid - 2 * fp;
        if (short && avail / (n + f) < 44) f = Math.max(.52, avail / 44 - n);   // narrow the sun strip only when the cells would otherwise be under 44 px
        var cell = Math.min(avail / (n + f), (bottom - top - (land ? 0 : 2 * fp)) / n, 96);
        var bw = cell * (n + f);
        return { n: n, cell: cell, x0: left + fp + (avail - bw) / 2 + cell * f, y0: top + (land ? 0 : fp) + (bottom - top - (land ? 0 : 2 * fp) - cell * n) / 2, top: top, bottom: bottom, sunPad: cell * f, fp: fp };
      }
      function undoBtn() {
        if (land) { var w = Math.min(side - 28, 160); return { x: side / 2 + 8 - w / 2, y: api.safeTop + 214, w: w, h: 46 }; }
        var w2 = Math.min(170, W * .44); return { x: W / 2 - w2 / 2, y: H - api.safeBottom - (H < 640 ? 96 : 72) - 46, w: w2, h: 46 };   // short phones: Undo sits slightly lower, still above the two-line first-play hint
      }
      function inRect(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
      function checkSolved() { if (L.solved(G)) { solvedNow = true; doneT = 0; api.sfx('perfect'); api.haptic('success'); var D = geo(); api.celebrate(D.x0 + D.cell * D.n / 2, D.y0 + D.cell * D.n / 2, ['#FFE39A', '#FF8FB8', '#BFE6F5', '#fff']); } }
      function nextAfterSolve() {
        total += turns; parTotal += G.par; level++;
        if (level >= GARDENS) { over = true; var st = L.stars(total, parTotal); api.end({ score: total, stars: st, title: U.pl(total, 'turn'), detail: '6 gardens lit', coins: [0, 12, 25, 40][st], delay: 700 }); return; }
        G = garden(level); turns = 0; hist = []; solvedNow = false; api.sfx('tap');
      }
      return {
        debug: function () { var D = geo(), T = L.trace(G); return { n: G.n, cells: G.cells.map(function (c) { return !c ? '.' : c.t === 'm' ? (c.m ? '\\' : '/') : c.t; }), src: G.src, turns: turns, total: total, level: level, par: G.par, over: over, solvedNow: solvedNow, cell: D.cell, x0: D.x0, y0: D.y0, undo: undoBtn(), land: land, lit: Object.keys(T.lit).length, snail: T.snail, solved: L.solved(G), hist: hist.length }; },
        update: function (dt) {
          t += dt; Object.keys(flash).forEach(function (k) { flash[k] -= dt * 3; if (flash[k] <= 0) delete flash[k]; });
          if (solvedNow && !over) { doneT += dt; if (doneT > 1.5) nextAfterSolve(); }
        },
        down: function (id, x, y) {
          if (over) return;
          if (inRect(undoBtn(), x, y)) {
            if (!hist.length || solvedNow) { api.sfx('soft'); return; }
            var j = hist.pop(); G.cells[j].m ^= 1; turns--; api.sfx('whoosh'); api.haptic('light'); return;
          }
          if (solvedNow) return;
          var D = geo(), c = Math.floor((x - D.x0) / D.cell), r = Math.floor((y - D.y0) / D.cell);
          if (c < 0 || r < 0 || c >= D.n || r >= D.n) return;
          var k = r * D.n + c, cell = G.cells[k];
          if (!cell || cell.t !== 'm') { api.sfx('soft'); return; }
          hist.push(k); cell.m ^= 1; turns++; flash[k] = 1; api.sfx('flip'); api.haptic('light');
          checkSolved();
        },
        draw: function (g) {
          var th = api.theme, D = geo(), n = D.n, T = L.trace(G), fl = L.flowers(G), litN = fl.filter(function (i) { return T.lit[i]; }).length;
          var shown = Math.min(level + 1, GARDENS);
          if (land) {
            var lx = side / 2 + 8;
            U.text(g, U.pl(turns, 'turn'), lx, api.safeTop + 84, 24, th.ink, 'center', 900);
            U.text(g, 'Garden {0} / {1}'.replace('{0}', shown).replace('{1}', GARDENS), lx, api.safeTop + 118, 17, th.soft, 'center', 800);
            U.text(g, 'Flowers lit {0} / {1}'.replace('{0}', litN).replace('{1}', fl.length), lx, api.safeTop + 150, 15, T.snail ? '#FFB3A0' : th.soft, 'center', 800);
            if (T.snail) U.text(g, 'A snail woke up!', lx, api.safeTop + 176, 14, '#FFB3A0', 'center', 800);
          } else {
            U.text(g, U.pl(turns, 'turn'), Math.max(W * .33, 118), api.safeTop + 44, 24, th.ink, 'center', 900);
            U.text(g, 'Garden {0} / {1}'.replace('{0}', shown).replace('{1}', GARDENS), W * .74, api.safeTop + 44, 17, th.soft, 'center', 800);
            U.text(g, T.snail ? 'A snail woke up!' : 'Flowers lit {0} / {1}'.replace('{0}', litN).replace('{1}', fl.length), W / 2, api.safeTop + 80, 15, T.snail ? '#FFB3A0' : th.soft, 'center', 800);
          }
          // garden bed
          var bx = D.x0 - D.sunPad, by = D.y0, fp = D.fp;
          g.fillStyle = 'rgba(0,0,0,.22)'; U.rr(g, bx - fp + 2, by - fp + 4, D.cell * n + D.sunPad + 2 * fp, D.cell * n + 2 * fp, 16); g.fill();
          g.fillStyle = '#2F4A33'; U.rr(g, bx - fp, by - fp, D.cell * n + D.sunPad + 2 * fp, D.cell * n + 2 * fp, 16); g.fill();
          for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
            g.fillStyle = (r + c) % 2 ? '#36563A' : '#325234'; U.rr(g, D.x0 + c * D.cell + 2, D.y0 + r * D.cell + 2, D.cell - 4, D.cell - 4, 7); g.fill();
          }
          // beam
          var col = T.snail ? 'rgba(255,150,130,.9)' : 'rgba(255,227,154,.95)';
          g.strokeStyle = col; g.lineWidth = Math.max(3, D.cell * .08); g.lineCap = 'round'; g.lineJoin = 'round';
          g.shadowColor = T.snail ? '#FF967F' : '#FFE39A'; g.shadowBlur = 8;
          g.beginPath();
          var sx0 = bx + D.sunPad * .5, sy0 = D.y0 + (G.src.y + .5) * D.cell;
          g.moveTo(sx0, sy0);
          T.path.forEach(function (p) { g.lineTo(D.x0 + (p.x + .5) * D.cell, D.y0 + (p.y + .5) * D.cell); });
          var last = T.path[T.path.length - 1];
          if (last && last.out >= 0) { var ex = last.x + DX[last.out], ey = last.y + DY[last.out]; if (ex < 0 || ey < 0 || ex >= n || ey >= n) g.lineTo(D.x0 + (last.x + .5 + DX[last.out] * .5) * D.cell, D.y0 + (last.y + .5 + DY[last.out] * .5) * D.cell); }
          g.stroke(); g.shadowBlur = 0;
          sun(g, sx0, sy0, D.sunPad * 1.05, api.reduced ? 0 : t);
          for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
            var j = r * n + c, cc = G.cells[j], x = D.x0 + (c + .5) * D.cell, y = D.y0 + (r + .5) * D.cell;
            if (!cc) continue;
            if (cc.t === 'm') mirror(g, x, y, D.cell * (flash[j] ? 1 + flash[j] * .12 : 1), cc.m, false);
            else if (cc.t === 'f') flower(g, x, y, D.cell * .9, !!T.lit[j], t);
            else if (cc.t === 's') { snail(g, x, y, D.cell * .9); if (T.path.some(function (p) { return p.x === c && p.y === r; })) { g.strokeStyle = '#FF967F'; g.lineWidth = 3; U.circle(g, x, y, D.cell * .42); g.stroke(); } }
          }
          var ub = undoBtn(), can = hist.length > 0 && !solvedNow;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, ub.x, ub.y + 3, ub.w, ub.h, 14); g.fill();
          g.fillStyle = can ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)'; U.rr(g, ub.x, ub.y, ub.w, ub.h, 14); g.fill();
          U.text(g, 'Undo', ub.x + ub.w / 2, ub.y + ub.h / 2, 18, can ? th.ink : th.soft, 'center', 900);
          if (solvedNow) {
            var frameBot = D.y0 + D.cell * n + D.fp, byy;
            if (land) byy = Math.min(H - api.safeBottom - 20, frameBot + 24);
            else { var room = ub.y - frameBot; byy = room >= 40 ? frameBot + 24 : frameBot + room * .5; }   // clear gap under the garden frame; centred in the gap above Undo when the garden is tall
            U.text(g, 'Every flower is lit!', land ? side + (W - side) / 2 : W / 2, byy, 16, '#FFE39A', 'center', 800);
          }
        }
      };
    }
  });
})();
