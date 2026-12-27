/* Fogquay (original presentation of the public-domain hidden-fleet logic puzzle): little paper boats hide in the fog on a harbour grid.
 * The numbers on the rim tell how many boat parts sit in each row and each column. Boats are straight lines of 1 to 4 squares,
 * and boats never touch each other, not even at a corner. Some squares are already lit by the harbour lanterns.
 * Pick the Boat or the Wave brush, then tap squares to mark them (tap again to clear). Every harbour has exactly one answer,
 * so careful deduction always finds it. Marking a boat on a square that turns out to be open water counts as a mistake.
 * Solo: 4 harbours, fewest mistakes. 2 players: pass the phone, the same harbour for each; fewer mistakes wins (fewer marks breaks a tie).
 * Harbour, fog, paper boats and waves drawn in code. */
(function () {
  'use strict';
  var U = MG_U, HARBOURS = 4;
  function placements(n, len) {
    var out = [], r, c, k;
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
      if (len === 1) { out.push([r * n + c]); continue; }
      if (c + len <= n) { var a = []; for (k = 0; k < len; k++) a.push(r * n + c + k); out.push(a); }
      if (r + len <= n) { var b = []; for (k = 0; k < len; k++) b.push((r + k) * n + c); out.push(b); }
    }
    return out;
  }
  function touches(n, a, b) {
    for (var i = 0; i < a.length; i++) for (var j = 0; j < b.length; j++) { var dr = Math.abs(Math.floor(a[i] / n) - Math.floor(b[j] / n)), dc = Math.abs(a[i] % n - b[j] % n); if (dr <= 1 && dc <= 1) return true; }
    return false;
  }
  var L = MG.logic.fog = {
    placements: placements, touches: touches,
    plan: function (k) { return k < 1 ? { n: 5, fleet: [3, 2, 1] } : k < 3 ? { n: 6, fleet: [3, 2, 2, 1] } : { n: 6, fleet: [4, 3, 2, 1] }; },
    counts: function (n, occ) { var rows = [], cols = [], i; for (i = 0; i < n; i++) { rows.push(0); cols.push(0); } occ.forEach(function (v, j) { if (v) { rows[Math.floor(j / n)]++; cols[j % n]++; } }); return { rows: rows, cols: cols }; },
    /** solutions (occupancy arrays) consistent with rim counts, lantern clues (-1 unknown, 0 water, 1 boat) and the no-touch rule; stops at limit */
    solve: function (n, fleet, rows, cols, clues, limit) {
      limit = limit || 2;
      var P = {}; fleet.forEach(function (l) { P[l] = P[l] || placements(n, l); });
      var occ = new Array(n * n).fill(0), placed = [], found = [];
      var rc = new Array(n).fill(0), cc = new Array(n).fill(0);
      function ok(cells) {
        for (var i = 0; i < cells.length; i++) { if (occ[cells[i]] || (clues && clues[cells[i]] === 0)) return false; }
        for (var p = 0; p < placed.length; p++) if (touches(n, placed[p], cells)) return false;
        return true;
      }
      function rec(fi, prev) {
        if (found.length >= limit) return;
        if (fi === fleet.length) {
          var i;
          for (i = 0; i < n; i++) if (rc[i] !== rows[i] || cc[i] !== cols[i]) return;
          if (clues) for (i = 0; i < n * n; i++) if (clues[i] === 1 && !occ[i]) return;
          found.push(occ.slice()); return;
        }
        var len = fleet[fi], list = P[len], same = fi > 0 && fleet[fi - 1] === len;
        for (var k = same ? prev + 1 : 0; k < list.length; k++) {
          var cells = list[k]; if (!ok(cells)) continue;
          var good = true;
          cells.forEach(function (i) { if (rc[Math.floor(i / n)] + 1 > rows[Math.floor(i / n)] || cc[i % n] + 1 > cols[i % n]) good = false; });
          if (!good) continue;
          cells.forEach(function (i) { occ[i] = 1; rc[Math.floor(i / n)]++; cc[i % n]++; }); placed.push(cells);
          rec(fi + 1, k);
          placed.pop(); cells.forEach(function (i) { occ[i] = 0; rc[Math.floor(i / n)]--; cc[i % n]--; });
          if (found.length >= limit) return;
        }
      }
      rec(0, -1);
      return found;
    },
    placeFleet: function (n, fleet, r) {
      for (var tries = 0; tries < 500; tries++) {
        var occ = new Array(n * n).fill(0), placed = [], okAll = true;
        for (var f = 0; f < fleet.length; f++) {
          var list = placements(n, fleet[f]).filter(function (cells) { return cells.every(function (i) { return !occ[i]; }) && placed.every(function (p) { return !touches(n, p, cells); }); });
          if (!list.length) { okAll = false; break; }
          var pick = list[Math.floor(r() * list.length)]; pick.forEach(function (i) { occ[i] = 1; }); placed.push(pick);
        }
        if (okAll) return occ;
      }
      return null;
    },
    /** harbour k: {n, fleet, occ, rows, cols, clues}; lantern clues are added until only one answer remains */
    make: function (k, rnd) {
      var P = L.plan(k), n = P.n, fleet = P.fleet.slice().sort(function (a, b) { return b - a; });
      var occ = L.placeFleet(n, fleet, rnd), C = L.counts(n, occ), clues = new Array(n * n).fill(-1), guard = 0;
      var sols = L.solve(n, fleet, C.rows, C.cols, clues, 60);
      while (sols.length > 1 && guard++ < 40) {
        var diff = [];
        for (var i = 0; i < n * n; i++) if (clues[i] === -1 && sols.some(function (s) { return s[i] !== occ[i]; })) diff.push(i);
        if (!diff.length) break;
        var j = diff[Math.floor(rnd() * diff.length)]; clues[j] = occ[j];
        sols = L.solve(n, fleet, C.rows, C.cols, clues, 60);
      }
      return { n: n, fleet: fleet, occ: occ, rows: C.rows, cols: C.cols, clues: clues };
    },
    /** the player's boat marks (plus lantern boats) exactly match the hidden boats */
    solved: function (G, marks) {
      for (var i = 0; i < G.n * G.n; i++) { var boat = G.clues[i] === 1 || marks[i] === 1; if (boat !== !!G.occ[i]) return false; }
      return true;
    }
  };

  function boat(g, x, y, s, lit) {
    // paper boat: a folded hull with a small sail
    g.fillStyle = lit ? '#FFF4DC' : '#F2E3C6';
    g.beginPath(); g.moveTo(x - s * .36, y + s * .04); g.lineTo(x + s * .36, y + s * .04); g.lineTo(x + s * .22, y + s * .26); g.lineTo(x - s * .22, y + s * .26); g.closePath(); g.fill();
    g.fillStyle = lit ? '#FFD27A' : '#E8B86A';
    g.beginPath(); g.moveTo(x - s * .02, y - s * .32); g.lineTo(x - s * .02, y + s * .02); g.lineTo(x - s * .26, y + s * .02); g.closePath(); g.fill();
    g.fillStyle = '#FFF9EE';
    g.beginPath(); g.moveTo(x + s * .02, y - s * .26); g.lineTo(x + s * .02, y + s * .02); g.lineTo(x + s * .22, y + s * .02); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(70,45,20,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - s * .36, y + s * .04); g.lineTo(x + s * .36, y + s * .04); g.stroke();
  }
  function wave(g, x, y, s, col) {
    g.strokeStyle = col || 'rgba(190,225,245,.85)'; g.lineWidth = Math.max(2, s * .06); g.lineCap = 'round';
    for (var k = 0; k < 2; k++) { var yy = y - s * .06 + k * s * .16; g.beginPath(); g.moveTo(x - s * .26, yy); g.quadraticCurveTo(x - s * .13, yy - s * .1, x, yy); g.quadraticCurveTo(x + s * .13, yy + s * .1, x + s * .26, yy); g.stroke(); }
  }
  MG.register({
    id: 'fog', name: 'Fogquay', color: '#00E8F0', duo: 'pass', duoNote: 'Pass the phone: the same harbour for each player, fewer mistakes wins.', solo: 'score', soloNote: 'fewest mistakes', countdown: false, lowerIsBetter: true, batch: 7,
    tagline: 'Find the paper boats hidden in the fog.',
    rules: ['Little paper boats hide in the fog on a harbour grid.', 'The numbers on the rim tell how many boat parts sit in each row and each column.', 'Boats are straight lines, and boats never touch each other, not even at a corner.', 'Pick the Boat or the Wave brush, then tap squares to mark them. Tap a marked square again to clear it.', 'Squares lit by the harbour lanterns are already known.', 'Mark every boat square to clear the harbour. A boat mark on open water counts as a mistake.', '2 players: pass the phone and solve the same harbour; fewer mistakes wins.'],
    bestFmt: function (v) { return U.pl(v, 'mistake'); },
    icon: function (g, s) {
      g.fillStyle = '#1E3A52'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) { g.fillStyle = (r + c) % 2 ? '#2C5270' : '#274A66'; U.rr(g, s * (.14 + c * .245), s * (.14 + r * .245), s * .22, s * .22, s * .04); g.fill(); }
      boat(g, s * .37, s * .36, s * .24, true); boat(g, s * .615, s * .36, s * .24, true);
      wave(g, s * .25, s * .64, s * .24); wave(g, s * .74, s * .64, s * .24);
      g.fillStyle = 'rgba(220,230,240,.28)'; U.circle(g, s * .62, s * .7, s * .26); g.fill();
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var land = H < 520 && W > H * 1.3;
      var seeds = []; for (var i = 0; i < 12; i++) seeds.push(Math.floor(rnd() * 1e9) + 1);
      var harbours = [];
      function harbour(k) { if (!harbours[k]) harbours[k] = L.make(k, U.rng(seeds[k])); return harbours[k]; }
      var level = 0, G = harbour(0), marks = [], mistakes = 0, totalMist = 0, markCount = 0, brush = 1, over = false, solvedNow = false, doneT = 0;
      var player = 1, phase = 'play', res = [], anim = {}, msg = '', msgT = 0;
      function resetMarks() { marks = G.clues.map(function () { return 0; }); }
      resetMarks();
      // layout
      var side = land ? Math.min(230, W * .3) : 0;
      function layout() {
        var n = G.n; rim = 0;
        var top, bottom, availW;
        if (land) {
          top = api.safeTop + 10; bottom = H - api.safeBottom - 64;   // room under the harbour for the first-play hint (landscape hint sits below the board frame)
          availW = W - side - 24;
          var lrf = .72;   // landscape: a slightly narrower count rim keeps 6x6 cells >= 44 px while the board ends above the hint
          var unit = Math.min(availW / (n + lrf), (bottom - top) / (n + lrf));
          cell = unit; rim = unit * lrf;
          bx = side + 12 + (availW - rim - cell * n) / 2 + rim; by = top + (bottom - top - rim - cell * n) / 2 + rim;
        } else {
          var short = H < 640;
          top = api.safeTop + (short ? 96 : 104); bottom = H - api.safeBottom - (short ? 108 : 70) - 58;   // brushes, then room for the first-play hint
          availW = W - 20;
          // short phones: the count rim is a bit narrower than a cell and the board starts higher, so 6x6 cells reach 44 px at 320x568
          var rf = short ? .55 : 1;
          cell = Math.min(availW / (n + rf), (bottom - top) / (n + rf)); rim = cell * rf;
          bx = 10 + (availW - rim - cell * n) / 2 + rim; by = top + (bottom - top - rim - cell * n) / 2 + rim;
        }
        size = cell * n;
      }
      var cell, rim, bx, by, size;
      layout();
      function brushes() {
        if (land) { var cx = side / 2 + 8, w = Math.min(side - 28, 170); return [{ x: cx - w / 2, y: api.safeTop + 196, w: w, h: 46, v: 1 }, { x: cx - w / 2, y: api.safeTop + 250, w: w, h: 46, v: 2 }]; }
        var w2 = Math.min(150, W * .4), y = H - api.safeBottom - (H < 640 ? 108 : 70) - 48;   // short phones: keep the brushes above the first-play hint
        return [{ x: W / 2 - w2 - 8, y: y, w: w2, h: 48, v: 1 }, { x: W / 2 + 8, y: y, w: w2, h: 48, v: 2 }];
      }
      function inRect(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
      function finishHarbour() {
        solvedNow = true; doneT = 0; api.sfx('perfect'); api.haptic('success'); api.celebrate(bx + size / 2, by + size / 2, ['#FFF4DC', '#A9C4D6', '#FFD27A']);
      }
      function nextAfterSolve() {
        if (!duo) {
          totalMist += mistakes; level++;
          if (level >= HARBOURS) { over = true; api.end({ score: totalMist, title: U.pl(totalMist, 'mistake'), detail: '4 harbours cleared', coins: U.clamp(40 - totalMist * 3, 8, 40), delay: 700 }); return; }
          G = harbour(level); resetMarks(); mistakes = 0; markCount = 0; solvedNow = false; layout(); api.sfx('tap'); return;
        }
        res.push({ m: mistakes, k: markCount });
        if (player === 1) { player = 2; phase = 'pass'; G = harbour(0); resetMarks(); mistakes = 0; markCount = 0; solvedNow = false; return; }
        over = true; var a = res[0], b = res[1], w = a.m < b.m ? 1 : b.m < a.m ? 2 : a.k < b.k ? 1 : b.k < a.k ? 2 : 0;
        api.end({ winner: w, detail: '{0} – {1} mistakes'.replace('{0}', a.m).replace('{1}', b.m), delay: 700 });
      }
      return {
        debug: function () { return { n: G.n, occ: G.occ.slice(), clues: G.clues.slice(), rows: G.rows, cols: G.cols, marks: marks.slice(), mistakes: mistakes, totalMist: totalMist, level: level, bx: bx, by: by, cell: cell, brush: brush, brushes: brushes(), over: over, phase: phase, player: player, solvedNow: solvedNow, land: land }; },
        update: function (dt) {
          Object.keys(anim).forEach(function (k) { anim[k] = Math.max(0, anim[k] - dt * 4); if (!anim[k]) delete anim[k]; });
          if (msgT > 0) msgT -= dt;
          if (solvedNow && !over && phase !== 'pass') { doneT += dt; if (doneT > 1.4) nextAfterSolve(); }
        },
        down: function (id, x, y) {
          if (over) return;
          if (phase === 'pass') { phase = 'play'; api.sfx('tap'); return; }
          if (solvedNow) return;
          var B = brushes();
          for (var b = 0; b < 2; b++) if (inRect(B[b], x, y)) { brush = B[b].v; api.sfx('tap'); api.haptic('light'); return; }
          var c = Math.floor((x - bx) / cell), r = Math.floor((y - by) / cell);
          if (c < 0 || r < 0 || c >= G.n || r >= G.n) return;
          var j = r * G.n + c;
          if (G.clues[j] >= 0) { api.sfx('soft'); msg = 'The lanterns already lit this square'; msgT = 1.4; return; }
          markCount++; anim[j] = 1;
          if (marks[j] === brush) { marks[j] = 0; api.sfx('soft'); }
          else { marks[j] = brush; if (brush === 1) { api.sfx('drop'); if (!G.occ[j]) mistakes++; } else api.sfx('blip', 2); }
          api.haptic('light');
          if (L.solved(G, marks)) finishHarbour();
        },
        draw: function (g) {
          var t = api.theme, n = G.n;
          var mist = duo ? 'Mistakes ' + mistakes : 'Mistakes ' + mistakes;
          if (land) {
            var lx = side / 2 + 8, lw = side - 16;
            U.text(g, mist, lx, api.safeTop + 84, 22, t.ink, 'center', 900);
            if (!duo) U.text(g, 'Harbour {0} / {1}'.replace('{0}', Math.min(level + 1, HARBOURS)).replace('{1}', HARBOURS), lx, api.safeTop + 116, 17, t.soft, 'center', 800);
            else U.text(g, 'Player ' + player, lx, api.safeTop + 116, 17, player === 1 ? U.P1 : U.P2, 'center', 800);
            U.text(g, 'Boats', lx, api.safeTop + 146, 14, t.soft, 'center', 800);
            var fl = G.fleet, fw = Math.min(lw / fl.length, 44);
            fl.forEach(function (len, q) { var x0 = lx - fw * fl.length / 2 + fw * q + 3; g.fillStyle = '#FFF4DC'; for (var s = 0; s < len; s++) { U.rr(g, x0 + s * ((fw - 6) / len), api.safeTop + 160, (fw - 6) / len - 1.5, 9, 2); g.fill(); } });
          } else {
            U.text(g, mist, Math.max(W * .33, 118), api.safeTop + 44, 22, t.ink, 'center', 900);
            if (!duo) U.text(g, 'Harbour {0} / {1}'.replace('{0}', Math.min(level + 1, HARBOURS)).replace('{1}', HARBOURS), W * .74, api.safeTop + 44, 17, t.soft, 'center', 800);
            else U.text(g, 'Player ' + player, W * .74, api.safeTop + 44, 17, player === 1 ? U.P1 : U.P2, 'center', 800);
            var fl2 = G.fleet, fw2 = 40, sx = W / 2 - fw2 * fl2.length / 2;
            U.text(g, 'Boats', sx - 30, api.safeTop + 78, 14, t.soft, 'center', 800);
            fl2.forEach(function (len, q) { var x0 = sx + fw2 * q + 3; g.fillStyle = '#FFF4DC'; for (var s = 0; s < len; s++) { U.rr(g, x0 + s * ((fw2 - 8) / len), api.safeTop + 74, (fw2 - 8) / len - 1.5, 9, 2); g.fill(); } });
          }
          // harbour board
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, bx - rim - 6, by - rim - 2, size + rim + 16, size + rim + 16, 16); g.fill();
          g.fillStyle = '#1E3A52'; U.rr(g, bx - rim - 8, by - rim - 8, size + rim + 16, size + rim + 16, 16); g.fill();
          g.fillStyle = '#2A4C68'; U.rr(g, bx - rim - 2, by - rim - 2, rim - 2, rim - 2, 8); g.fill();
          for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
            var j = r * n + c, x = bx + c * cell, y = by + r * cell, k = anim[j] || 0;
            var known = G.clues[j] >= 0;
            g.fillStyle = known ? '#3E6A86' : (r + c) % 2 ? '#33597A' : '#2F5373';
            U.rr(g, x + 2, y + 2, cell - 4, cell - 4, 6); g.fill();
            if (known) { g.strokeStyle = 'rgba(255,226,150,.55)'; g.lineWidth = 2; U.rr(g, x + 3, y + 3, cell - 6, cell - 6, 6); g.stroke(); }
            g.save(); g.translate(x + cell / 2, y + cell / 2); var sc = 1 + k * .12; g.scale(sc, sc);
            if (known ? G.clues[j] === 1 : marks[j] === 1) boat(g, 0, 0, cell * .9, known);
            else if (known ? G.clues[j] === 0 : marks[j] === 2) wave(g, 0, 0, cell * .9, known ? 'rgba(230,245,255,.95)' : 'rgba(170,215,240,.8)');
            else { g.fillStyle = 'rgba(215,225,235,.16)'; U.circle(g, -cell * .12, cell * .05, cell * .2); g.fill(); U.circle(g, cell * .12, -cell * .04, cell * .24); g.fill(); }
            g.restore();
          }
          // rim counts: columns on top, rows on the left; glow gold when the marked boats already match the count
          for (c = 0; c < n; c++) {
            var mb = 0; for (r = 0; r < n; r++) { var jj = r * n + c; if (G.clues[jj] === 1 || marks[jj] === 1) mb++; }
            U.text(g, G.cols[c], bx + c * cell + cell / 2, by - rim / 2, Math.min(22, cell * .46), mb === G.cols[c] && mb > 0 ? '#FFE39A' : mb > G.cols[c] ? '#FF9A8A' : '#E6EEF5', 'center', 900);
          }
          for (r = 0; r < n; r++) {
            var mr = 0; for (c = 0; c < n; c++) { var j2 = r * n + c; if (G.clues[j2] === 1 || marks[j2] === 1) mr++; }
            U.text(g, G.rows[r], bx - rim / 2, by + r * cell + cell / 2, Math.min(22, cell * .46), mr === G.rows[r] && mr > 0 ? '#FFE39A' : mr > G.rows[r] ? '#FF9A8A' : '#E6EEF5', 'center', 900);
          }
          // brushes
          brushes().forEach(function (b) {
            var on = brush === b.v && !solvedNow;
            g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, b.x, b.y + 3, b.w, b.h, 14); g.fill();
            g.fillStyle = on ? '#FFE2A0' : 'rgba(255,255,255,.12)'; U.rr(g, b.x, b.y, b.w, b.h, 14); g.fill();
            if (b.v === 1) boat(g, b.x + 26, b.y + b.h / 2 - 2, 40, true); else wave(g, b.x + 26, b.y + b.h / 2, 44, on ? '#2F6F95' : 'rgba(190,225,245,.9)');
            U.text(g, b.v === 1 ? 'Boat' : 'Wave', b.x + b.w / 2 + 16, b.y + b.h / 2, 18, on ? '#3A2A10' : t.ink, 'center', 900);
          });
          var line = solvedNow ? 'Harbour cleared!' : msgT > 0 ? msg : '';
          if (line) {
            var ly = land ? Math.min(H - api.safeBottom - 20, by + size + 26) : brushes()[0].y - 16;
            U.text(g, line, land ? side + (W - side) / 2 : W / 2, ly, 18, solvedNow ? '#FFE39A' : t.soft, 'center', 900);
          }
          if (phase === 'pass') { g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, 0, W, H); U.text(g, 'Player 2 · your harbour', W / 2, H / 2 - 24, 30, U.P2, 'center', 900); U.text(g, 'Same harbour · tap when ready', W / 2, H / 2 + 18, 16, '#fff', 'center', 700); }
        }
      };
    }
  });
})();
