/* Rowdrop (original presentation of the public-domain "four in a line" gravity game): drop pebbles into a 7x6 rack,
 * first to line up four in any direction wins. Pass-and-play or vs computer (alpha-beta search).
 * M2 twist: Topsy-turvy mode - after every 6th pebble the rack turns upside down and everything falls the other way. */
(function () {
  'use strict';
  var U = MG_U, C = 7, R = 6;
  var L = MG.logic.rowdrop = {
    empty: function () { var b = []; for (var c = 0; c < C; c++) { b.push([]); for (var r = 0; r < R; r++) b[c].push(0); } return b; },
    row: function (b, c) { for (var r = 0; r < R; r++) if (!b[c][r]) return r; return -1; },  // r=0 is the bottom
    drop: function (b, c, p) { var r = L.row(b, c); if (r < 0) return -1; b[c][r] = p; return r; },
    win: function (b) {
      var D = [[1, 0], [0, 1], [1, 1], [1, -1]];
      for (var c = 0; c < C; c++) for (var r = 0; r < R; r++) { var p = b[c][r]; if (!p) continue;
        for (var k = 0; k < 4; k++) { var cells = [[c, r]], ok = true; for (var i = 1; i < 4; i++) { var cc = c + D[k][0] * i, rr = r + D[k][1] * i; if (cc < 0 || cc >= C || rr < 0 || rr >= R || b[cc][rr] !== p) { ok = false; break; } cells.push([cc, rr]); } if (ok) return { p: p, cells: cells }; } }
      return null;
    },
    /** Topsy-turvy: turn the rack over; each column's pebbles fall to the new bottom in reverse order */
    flip: function (b) { for (var c = 0; c < C; c++) { var col = b[c].filter(function (x) { return x; }).reverse(); for (var r = 0; r < R; r++) b[c][r] = col[r] || 0; } return b; },
    /** after a flip both players can have a line: returns [p1 has four, p2 has four] */
    lines: function (b) { return [1, 2].map(function (p) { var m = b.map(function (col) { return col.map(function (x) { return x === p ? p : 0; }); }); return L.win(m); }); },
    FLIP_EVERY: 6,
    full: function (b) { for (var c = 0; c < C; c++) if (L.row(b, c) >= 0) return false; return true; },
    score: function (b, p) {
      var s = 0, o = 3 - p, D = [[1, 0], [0, 1], [1, 1], [1, -1]];
      for (var r = 0; r < R; r++) if (b[3][r] === p) s += 3;
      for (var c = 0; c < C; c++) for (var r2 = 0; r2 < R; r2++) for (var k = 0; k < 4; k++) {
        var mine = 0, theirs = 0, ok = true;
        for (var i = 0; i < 4; i++) { var cc = c + D[k][0] * i, rr = r2 + D[k][1] * i; if (cc < 0 || cc >= C || rr < 0 || rr >= R) { ok = false; break; } if (b[cc][rr] === p) mine++; else if (b[cc][rr] === o) theirs++; }
        if (!ok || (mine && theirs)) continue;
        s += mine === 3 ? 6 : mine === 2 ? 2 : 0; s -= theirs === 3 ? 8 : theirs === 2 ? 2 : 0;
      }
      return s;
    },
    best: function (b, p, depth, rnd) {
      var order = [3, 2, 4, 1, 5, 0, 6];
      function neg(bd, who, d, a, be) {
        var w = L.win(bd); if (w) return w.p === p ? 10000 + d : -10000 - d;
        if (d === 0 || L.full(bd)) return L.score(bd, p);
        var maxi = who === p, v = maxi ? -1e9 : 1e9;
        for (var i = 0; i < 7; i++) { var c = order[i], r = L.row(bd, c); if (r < 0) continue; bd[c][r] = who; var x = neg(bd, 3 - who, d - 1, a, be); bd[c][r] = 0;
          if (maxi) { if (x > v) v = x; if (v > a) a = v; } else { if (x < v) v = x; if (v < be) be = v; } if (a >= be) break; }
        return v;
      }
      var bestV = -1e9, pick = [];
      for (var i = 0; i < 7; i++) { var c = order[i], r = L.row(b, c); if (r < 0) continue; b[c][r] = p; var v = neg(b, 3 - p, depth - 1, -1e9, 1e9); b[c][r] = 0;
        if (v > bestV + 1e-9) { bestV = v; pick = [c]; } else if (Math.abs(v - bestV) < 1e-9) pick.push(c); }
      return pick[Math.floor((rnd || Math.random)() * pick.length)];
    },
    /** difficulty-aware CPU: Easy is beatable (misses wins, shallow look), Hard takes wins, blocks and searches deeper. */
    cpu: function (b, p, diff, rnd) {
      var r = rnd || Math.random, legal = [], c;
      for (c = 0; c < C; c++) if (L.row(b, c) >= 0) legal.push(c);
      function wins(who) { var out = []; for (var i = 0; i < legal.length; i++) { var col = legal[i], rr = L.row(b, col); b[col][rr] = who; if (L.win(b) && L.win(b).p === who) out.push(col); b[col][rr] = 0; } return out; }
      var w = wins(p);
      if (w.length && (diff === 'hard' || diff === 'medium' || r() > .45)) return w[Math.floor(r() * w.length)];
      var bl = wins(3 - p);
      if (diff === 'hard' && bl.length) return bl[0];
      if (diff === 'medium' && bl.length && r() > .12) return bl[0];
      if (diff === 'easy' && bl.length && r() > .6) return bl[0];
      if (diff === 'easy' && r() < .45) return legal[Math.floor(r() * legal.length)];
      if (diff === 'medium' && r() < .1) return legal[Math.floor(r() * legal.length)];
      return L.best(b, p, diff === 'hard' ? 6 : diff === 'easy' ? 1 : 3, rnd);
    }
  };
  MG.register({
    id: 'rowdrop', name: 'Rowdrop', color: '#2F7FC1', duo: 'pass', duoNote: 'Take turns on the same screen, one move at a time.', solo: 'cpu', countdown: false,
    tagline: 'Drop pebbles, line up four.',
    rules: ['Tap a column to drop your pebble to the lowest free slot.', 'Take turns.', 'Four of your pebbles in a row wins: across, up or diagonal.', 'A full rack with no line is a draw.'],
    modes: [{ id: 'classic', name: 'Classic', note: 'Line up four across, up or diagonal.' },
      { id: 'flip', name: 'Topsy-turvy', note: 'After every 6th pebble the rack turns over and everything falls the other way. Two lines at once = draw.' ,
        rules: ['Tap a column to drop your pebble. Make four in a line.', 'After every 6th pebble the rack turns over and everything falls the other way.', 'Two lines at once is a draw.', 'Take turns. First to make a line wins.'] }],
    icon: function (g, s, o) { g.fillStyle = '#1D3C78'; U.rr(g, s * .12, s * .2, s * .76, s * .66, s * .08); g.fill(); for (var c = 0; c < 4; c++) for (var r = 0; r < 3; r++) { var x = s * (.24 + c * .17), y = s * (.34 + r * .19), v = (c + r * 3) % 5; if (v === 1 || v === 3) U.piece(g, o.piece, x, y, s * .065, v === 1 ? U.P1 : U.P2); else { g.fillStyle = 'rgba(0,0,0,.35)'; U.circle(g, x, y, s * .065); g.fill(); } } },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var b = L.empty(), turn = 1, falling = null, winner = null, hoverC = -1, think = 0, over = false, moves = 0;
      var cell = Math.min((W - 28) / C, (H - api.safeTop - api.safeBottom - 190) / R), bw = cell * C, bh = cell * R, bx = (W - bw) / 2, by = Math.max(api.safeTop + 130, (H - bh) / 2 + 20);
      var topsy = api.gmode === 'flip', flipT = 0;
      function cx(c) { return bx + cell * (c + .5); } function cy(r) { return by + bh - cell * (r + .5); }
      function play(c) {
        if (falling || over) return; var r = L.row(b, c); if (r < 0) { api.sfx('bad'); return; }
        falling = { c: c, r: r, p: turn, y: by - cell * .6, v: 200, bounce: 0 }; hoverC = -1; api.sfx('drop');
      }
      function land() {
        var f = falling; b[f.c][f.r] = f.p; falling = null; moves++; api.sfx('clack'); api.haptic('light'); api.shake(2.5, .12);
        var w = L.win(b);
        if (!w && topsy && moves % L.FLIP_EVERY === 0 && !L.full(b)) { flipT = .7; api.sfx('whoosh'); api.impact('medium'); api.popText('Topsy-turvy!', W / 2, by - 24, { color: '#FFE39A', size: 30 }); return; }
        if (w) { winner = w; over = true; var m = w.cells[1]; api.celebrate(cx(m[0]), cy(m[1]), w.p === 1 ? U.P1 : U.P2);
          api.end({ winner: duo ? w.p : (w.p === 1 ? 1 : 2), detail: 'Four in a line in ' + U.pl(moves, 'move'), delay: 1300, coins: duo ? 20 : w.p === 1 ? 35 : 10 }); return; }
        if (L.full(b)) { over = true; api.end({ winner: 0, detail: 'The rack is full', delay: 900 }); return; }
        turn = 3 - turn; if (!duo && turn === 2) think = .55;
      }
      return {
        debug: function () { return { b: b, falling: falling, turn: turn, cell: cell, bx: bx, by: by, bh: bh, topsy: topsy, flipT: flipT, moves: moves }; },   // read-only test hook (headless checks)
        update: function (dt) {
          if (flipT > 0) { flipT -= dt; if (flipT <= 0) { flipT = 0; L.flip(b); api.sfx('clack'); api.shake(5, .2); var ln = L.lines(b);
              if (ln[0] && ln[1]) { over = true; winner = ln[0]; api.end({ winner: 0, detail: 'The flip made a line for both!', delay: 1300 }); return; }
              var ww = ln[0] || ln[1]; if (ww) { winner = ww; over = true; api.celebrate(cx(ww.cells[1][0]), cy(ww.cells[1][1]), ww.p === 1 ? U.P1 : U.P2); api.end({ winner: ww.p, detail: 'The flip lined up four!', delay: 1300, coins: duo ? 20 : ww.p === 1 ? 35 : 10 }); return; }
              turn = 3 - turn; if (!duo && turn === 2) think = .55; } return; }
          if (falling) { var f = falling, ty = cy(f.r); f.v = Math.min(f.v + 3200 * dt, 2400); f.y += f.v * dt; if (f.y >= ty) { if (f.bounce < 1 && f.v > 300) { f.y = ty; f.v = -f.v * .28; f.bounce++; api.sfx('clack'); } else { f.y = ty; land(); } } }
          if (!duo && turn === 2 && !falling && !over) { think -= dt; if (think <= 0) play(L.cpu(b, 2, api.diff || 'medium', rnd)); }
        },
        down: function (id, x) { if (flipT > 0 || falling || over || (!duo && turn === 2)) return; hoverC = U.clamp(Math.floor((x - bx) / cell), 0, C - 1); },
        move: function (id, x) { if (hoverC >= 0) hoverC = U.clamp(Math.floor((x - bx) / cell), 0, C - 1); },
        up: function (id, x) { if (hoverC < 0) return; var c = hoverC; hoverC = -1; if (falling || (!duo && turn === 2)) return; play(c); },
        draw: function (g) {
          var t = api.theme, pc = turn === 1 ? U.P1 : U.P2;
          var label = over ? '' : duo ? 'Player ' + turn + "'s turn" : turn === 1 ? 'Your turn' : 'Computer is thinking…';
          if (label) { g.font = U.font(24, 900); var tw = g.measureText(window.MG_I18N ? MG_I18N.tr(label) : label).width, x0 = W / 2 - (tw + 36) / 2;   // GT M4: measure the translated words, so the coin never lands on them (and it works with the colour-blind marker)
            U.piece(g, api.piece, x0 + 13, api.safeTop + 52, 13, pc); U.text(g, label, x0 + 36, api.safeTop + 52, 24, pc, 'left', 900); }
          if (duo && !over) U.text(g, 'Tap a column to drop your pebble', W / 2, api.safeTop + 82, 14, t.soft, 'center', 700);
          if (hoverC >= 0 && !falling) { g.fillStyle = 'rgba(255,255,255,.12)'; U.rr(g, bx + hoverC * cell + 3, by - cell * .9, cell - 6, bh + cell * .9, cell * .3); g.fill(); U.piece(g, api.piece, cx(hoverC), by - cell * .5, cell * .36, pc); }
          // rack, drawn like a real board: back + slot interiors, then the pebbles, then the front face with holes
          // punched out (evenodd), so a falling pebble is hidden behind the face and shows through hole by hole.
          var HR = cell * .38;
          if (flipT > 0) { g.save(); g.translate(W / 2, by + bh / 2); g.rotate(Math.PI * (1 - flipT / .7)); g.translate(-W / 2, -(by + bh / 2)); }
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, bx - 8, by - 6, bw + 16, bh + 20, 22); g.fill();
          g.fillStyle = '#0E1C40'; U.rr(g, bx - 4, by - 6, bw + 8, bh + 8, 18); g.fill();          // back panel / slot interior
          for (var c = 0; c < C; c++) for (var r = 0; r < R; r++) { var p = b[c][r]; if (p) U.piece(g, api.piece, cx(c), cy(r), cell * .4, p === 1 ? U.P1 : U.P2); }
          if (falling) U.piece(g, api.piece, cx(falling.c), falling.y, cell * .4, falling.p === 1 ? U.P1 : U.P2);
          g.fillStyle = '#2958A8'; U.rr(g, bx - 8, by - 10, bw + 16, bh + 16, 22);
          for (var c2 = 0; c2 < C; c2++) for (var r2 = 0; r2 < R; r2++) { g.moveTo(cx(c2) + HR, cy(r2)); g.arc(cx(c2), cy(r2), HR, 0, Math.PI * 2); }
          g.fill('evenodd');
          // subtle inner rim for depth: shadow on the upper inside edge, a faint highlight on the lower one
          g.lineWidth = Math.max(2, cell * .05);
          for (var c3 = 0; c3 < C; c3++) for (var r3 = 0; r3 < R; r3++) { var hx = cx(c3), hy = cy(r3);
            g.strokeStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.arc(hx, hy, HR - g.lineWidth / 2, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
            g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(hx, hy, HR - g.lineWidth / 2, Math.PI * .15, Math.PI * .85); g.stroke(); }
          g.fillStyle = '#1F468A'; g.fillRect(bx - 18, by + bh + 4, 12, 26); g.fillRect(bx + bw + 6, by + bh + 4, 12, 26);
          if (flipT > 0) g.restore();
          if (topsy && !over) { var left = L.FLIP_EVERY - (moves % L.FLIP_EVERY); U.text(g, flipT > 0 ? 'Flip!' : 'Flip in ' + U.pl(left, 'move'), W / 2, by + bh + 50, 14, left <= 2 ? '#FFE39A' : t.soft, 'center', 900); }
          if (winner) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); var a = winner.cells[0], z = winner.cells[3]; g.moveTo(cx(a[0]), cy(a[1])); g.lineTo(cx(z[0]), cy(z[1])); g.stroke(); }
          if (!duo) U.text(g, 'You', bx + 30, by + bh + 50, 14, U.P1, 'center', 800), U.text(g, 'Computer', bx + bw - 40, by + bh + 50, 14, U.P2, 'center', 800);
        }
      };
    }
  });
})();
