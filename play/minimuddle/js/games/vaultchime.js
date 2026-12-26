/* Vaultchime (original presentation of the public-domain code-breaking deduction game): a vault hides a code of four chimes,
 * each one of six colours (colours may repeat). Build a guess from the chime shelf and ring it. Beside each guess, small pegs answer:
 * a gold peg for a chime of the right colour in the right spot, a pale peg for a right colour in the wrong spot.
 * Each chime colour also has its own shape, so colour is never the only clue. Crack the code within 8 tries.
 * Solo: fewest tries. 2 players: pass the phone, each gets a fresh vault with the same hidden code; fewest tries wins. Art drawn in code. */
(function () {
  'use strict';
  var U = MG_U, LEN = 4, COLS = 6, TRIES = 8;
  var PAL = ['#FF6F61', '#FFC94A', '#6BCB77', '#4FB6E8', '#B57CFF', '#F39AC4'];
  var L = MG.logic.vault = {
    LEN: LEN, COLS: COLS, TRIES: TRIES,
    secret: function (r) { var s = []; for (var i = 0; i < LEN; i++) s.push(Math.floor(r() * COLS)); return s; },
    /** [exact, colourOnly] */
    score: function (guess, secret) {
      var exact = 0, cg = [0, 0, 0, 0, 0, 0], cs = [0, 0, 0, 0, 0, 0];
      for (var i = 0; i < LEN; i++) { if (guess[i] === secret[i]) exact++; else { cg[guess[i]]++; cs[secret[i]]++; } }
      var co = 0; for (var c = 0; c < COLS; c++) co += Math.min(cg[c], cs[c]);
      return [exact, co];
    },
    /** every code consistent with the guesses so far */
    candidates: function (hist) {
      var all = [], i, a, b, c, d;
      for (a = 0; a < COLS; a++) for (b = 0; b < COLS; b++) for (c = 0; c < COLS; c++) for (d = 0; d < COLS; d++) all.push([a, b, c, d]);
      return all.filter(function (code) { return hist.every(function (h) { var s = L.score(h.g, code); return s[0] === h.s[0] && s[1] === h.s[1]; }); });
    }
  };
  function chime(g, x, y, r, c, dim) {
    var col = PAL[c];
    g.save(); if (dim) g.globalAlpha = .35;
    g.fillStyle = 'rgba(0,0,0,.25)'; U.circle(g, x + 1.5, y + 3, r); g.fill();
    var gr = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); gr.addColorStop(0, U.shade(col, 40)); gr.addColorStop(1, U.shade(col, -20));
    g.fillStyle = gr; U.circle(g, x, y, r); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = 'rgba(40,25,60,.75)'; var s = r * .46;
    g.beginPath();
    if (c === 0) U.circle(g, x, y, s * .8);
    else if (c === 1) { g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.closePath(); }
    else if (c === 2) { g.moveTo(x, y - s); g.lineTo(x + s * .9, y + s * .7); g.lineTo(x - s * .9, y + s * .7); g.closePath(); }
    else if (c === 3) g.rect(x - s * .75, y - s * .75, s * 1.5, s * 1.5);
    else if (c === 4) { for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? s * .45 : s * 1.05; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
    else { g.moveTo(x - s, y); g.lineTo(x + s, y); g.lineWidth = s * .55; g.strokeStyle = 'rgba(40,25,60,.75)'; g.stroke(); g.moveTo(x, y - s); g.lineTo(x, y + s); g.stroke(); }
    if (c < 5) g.fill();
    g.restore();
  }
  MG.register({
    id: 'vault', hintY: .42, name: 'Vaultchime', color: '#AA55FF', duo: 'pass', duoNote: 'Pass the phone: each player tries to crack the same hidden code.', solo: 'score', soloNote: 'fewest tries', countdown: false, lowerIsBetter: true, batch: 5,
    tagline: 'Crack the vault with clever guesses.',
    rules: ['The vault hides four chimes, each one of six colours. Colours may repeat.', 'Tap chimes on the shelf to fill the row, then tap Ring.', 'Gold peg: right colour, right spot. Pale peg: right colour, wrong spot.', 'Crack the code within 8 tries. 2 players: same code, separate vaults. Fewest tries wins.'],
    bestFmt: function (v) { return v > TRIES ? 'not cracked' : v === 1 ? '1 try' : '{0} tries'.replace('{0}', v); },
    icon: function (g, s) {
      g.fillStyle = '#5A4636'; U.rr(g, s * .12, s * .12, s * .76, s * .76, s * .14); g.fill(); g.strokeStyle = '#C9A36A'; g.lineWidth = s * .035; U.circle(g, s * .5, s * .5, s * .3); g.stroke();
      [[.36, .36, 0], [.64, .36, 3], [.36, .64, 2], [.64, .64, 1]].forEach(function (q) { chime(g, s * q[0], s * q[1], s * .1, q[2]); });
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, r = api.rng;
      var secret = L.secret(r), player = 1, hist = [[], []], cur = [], over = false, solved = [false, false], tries = [0, 0];
      var phase = duo ? 'pass' : 'play', reveal = 0, shake = 0, t = 0, sel = -1;
      var top = api.safeTop + 92, shelfH = 150, bottom = H - api.safeBottom - shelfH;
      var rowH = Math.min(58, (bottom - top - 10) / TRIES), bw = Math.min(W - 30, 380), bx = (W - bw) / 2;
      var CR = Math.min(20, rowH * .36), gap = CR * 2.5, x0 = bx + 34 + CR;
      function rowY(i) { return top + rowH * i + rowH / 2; }
      function shelf() { var y = H - api.safeBottom - shelfH; return { y: y, chimes: PAL.map(function (_, i) { return { x: W * (.1 + i * .16), y: y + 48 }; }), ring: { x: W / 2 - 80, y: y + 86, w: 160, h: 50 }, clear: { x: W - 70, y: y + 30, w: 56, h: 36 } }; }
      function ringIt() {
        if (cur.length < LEN) { shake = .35; api.sfx('bad'); return; }
        var s = L.score(cur, secret), h = hist[player - 1]; h.push({ g: cur.slice(), s: s }); tries[player - 1] = h.length; cur = [];
        if (s[0] === LEN) { solved[player - 1] = true; api.sfx('perfect'); api.celebrate(W / 2, top + rowH * 3, ['#FFC94A', '#fff', player === 1 ? U.P1 : U.P2]); api.popText('Cracked!', W / 2, top + rowH * h.length - rowH, { color: '#FFE39A', size: 30 }); }
        else { api.sfx(s[0] + s[1] ? 'chime' : 'soft', s[0]); api.haptic('light'); }
        reveal = .5;
        if (solved[player - 1] || h.length >= TRIES) endTurn();
      }
      function endTurn() {
        if (duo && player === 1) { player = 2; phase = 'passwait'; return; }
        over = true; phase = 'over';
        if (!duo) { var n = solved[0] ? tries[0] : TRIES + 1; api.end({ score: n, title: solved[0] ? (n === 1 ? 'Cracked in 1 try' : 'Cracked in {0} tries').replace('{0}', n) : 'The vault stays shut', detail: solved[0] ? (n <= 4 ? 'Brilliant deduction!' : 'The code is shown below') : 'The code is shown below', coins: solved[0] ? U.clamp(50 - n * 4, 10, 45) : 6, delay: 1400 }); return; }
        var a = solved[0] ? tries[0] : TRIES + 1, b = solved[1] ? tries[1] : TRIES + 1, w = a < b ? 1 : b < a ? 2 : 0;
        api.end({ winner: w, detail: (solved[0] ? (a === 1 ? '1 try' : '{0} tries').replace('{0}', a) : 'not cracked') + ' – ' + (solved[1] ? (b === 1 ? '1 try' : '{0} tries').replace('{0}', b) : 'not cracked'), delay: 1400 });
      }
      function inRect(b, x, y) { return x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h; }
      return {
        debug: function () { return { secret: secret, player: player, hist: hist, cur: cur.slice(), phase: phase, over: over, shelf: shelf(), solved: solved, tries: tries }; },
        update: function (dt) {
          t += dt; shake = Math.max(0, shake - dt); reveal = Math.max(0, reveal - dt);
          if (phase === 'passwait' && reveal <= 0) { phase = 'pass'; }
        },
        down: function (id, x, y) {
          if (over) return;
          if (phase === 'pass') { phase = 'play'; cur = []; api.sfx('tap'); return; }
          if (phase !== 'play' || reveal > 0) return;
          var S = shelf();
          if (inRect(S.ring, x, y)) { ringIt(); return; }
          for (var i = 0; i < COLS; i++) { var c = S.chimes[i]; if (U.dist(x, y, c.x, c.y) < W * .075) { if (cur.length < LEN) { cur.push(i); api.sfx('chime', i); api.haptic('light'); } else { shake = .3; api.sfx('soft'); } return; } }
          // tap a filled slot of the current row to take that chime back
          var h = hist[player - 1], ry = rowY(h.length);
          if (Math.abs(y - ry) < rowH / 2) for (var k = 0; k < cur.length; k++) if (Math.abs(x - (x0 + k * gap)) < CR * 1.1) { cur.splice(k, 1); api.sfx('soft'); return; }
          if (cur.length && x > bx + bw - 70 && Math.abs(y - ry) < rowH / 2) { cur.pop(); api.sfx('soft'); }
        },
        draw: function (g) {
          var th = api.theme, h = hist[player - 1], pc = player === 1 ? U.P1 : U.P2;
          U.text(g, duo ? 'Player ' + player : 'Vaultchime', W / 2, api.safeTop + 36, 22, duo ? pc : th.ink, 'center', 900);
          if (!over) U.text(g, 'Try {0} / {1}'.replace('{0}', Math.min(TRIES, h.length + 1)).replace('{1}', TRIES) + (duo ? '  ·  ' + (tries[0] ? (solved[0] ? (tries[0] === 1 ? 'Player 1: 1 try' : 'Player 1: {0} tries').replace('{0}', tries[0]) : 'Player 1: not cracked') : 'Player 1: …') : ''), W / 2, api.safeTop + 66, 15, th.soft, 'center', 800);
          // vault board
          g.fillStyle = 'rgba(0,0,0,.22)'; U.rr(g, bx, top, bw, rowH * TRIES + 8, 20); g.fill();
          var done = over;
          for (var i = 0; i < TRIES; i++) {
            var y = rowY(i), row = h[i], active = i === h.length && !over && phase === 'play';
            if (active) { g.fillStyle = 'rgba(255,255,255,.07)'; U.rr(g, bx + 6, y - rowH / 2 + 3, bw - 12, rowH - 6, 12); g.fill(); }
            var dx = shake && active ? Math.sin(t * 50) * 5 : 0;
            U.text(g, i + 1, bx + 18, y, 13, th.soft, 'center', 800);
            for (var k = 0; k < LEN; k++) { var x = x0 + k * gap + dx;
              if (row) chime(g, x, y, CR, row.g[k]);
              else if (active && cur[k] != null) chime(g, x, y, CR, cur[k]);
              else { g.strokeStyle = active ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.setLineDash(active ? [] : [3, 4]); U.circle(g, x, y, CR * .8); g.stroke(); g.setLineDash([]); }
            }
            if (row) { var px = x0 + LEN * gap + 8, pegs = []; for (var a = 0; a < row.s[0]; a++) pegs.push('#FFC94A'); for (var b = 0; b < row.s[1]; b++) pegs.push('#F3EDE0');
              for (var q = 0; q < LEN; q++) { var qx = px + (q % 2) * 18, qy = y - 9 + Math.floor(q / 2) * 18; if (pegs[q]) { g.fillStyle = pegs[q]; U.circle(g, qx, qy, 6.5); g.fill(); if (pegs[q] === '#FFC94A') { g.fillStyle = 'rgba(120,80,0,.6)'; U.circle(g, qx, qy, 2.5); g.fill(); } } else { g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1.5; U.circle(g, qx, qy, 5.5); g.stroke(); } } }
          }
          // the secret, revealed at the end
          if (over) { var sy = top - 0; }
          // shelf
          var S = shelf();
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, 10, S.y + 4, W - 20, shelfH - 8, 22); g.fill();
          g.fillStyle = '#6B4E36'; U.rr(g, 10, S.y, W - 20, shelfH - 8, 22); g.fill();
          S.chimes.forEach(function (c, i) { chime(g, c.x, c.y, Math.min(24, W * .065), i); });
          var ready = cur.length === LEN && phase === 'play' && !over;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, S.ring.x, S.ring.y + 4, S.ring.w, S.ring.h, 25); g.fill();
          g.fillStyle = ready ? '#FFC94A' : 'rgba(255,255,255,.12)'; U.rr(g, S.ring.x, S.ring.y, S.ring.w, S.ring.h, 25); g.fill();
          U.text(g, 'Ring', S.ring.x + S.ring.w / 2, S.ring.y + S.ring.h / 2, 22, ready ? '#3A2A10' : th.soft, 'center', 900);
          if (over) { U.text(g, 'Code', W * .2, api.safeTop + 66, 15, '#F3E1B6', 'center', 800); secret.forEach(function (c, i) { chime(g, W * .8 + (i - 1.5) * 26, api.safeTop + 66, 11, c); }); }
          if ((phase === 'pass' || phase === 'passwait') && !over) { g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, 0, W, H);
            if (phase === 'pass') { U.text(g, 'Player 2 · your vault', W / 2, H / 2 - 30, 30, U.P2, 'center', 900); U.text(g, 'Same hidden code · tap when ready', W / 2, H / 2 + 12, 16, '#fff', 'center', 700); U.text(g, solved[0] ? (tries[0] === 1 ? 'Player 1: cracked in 1 try' : 'Player 1: cracked in {0} tries').replace('{0}', tries[0]) : 'Player 1: did not crack it', W / 2, H / 2 + 44, 15, '#FFE39A', 'center', 800); } }
        }
      };
    }
  });
})();
