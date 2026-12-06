/* Pebble Paper Snip (original naming of the public-domain hand game): both players secretly pick on their own half at
 * once - Pebble blunts Snip, Snip cuts Paper, Paper wraps Pebble. First to 3. Split-screen; solo vs computer. */
(function () {
  'use strict';
  var U = MG_U, HANDS = ['pebble', 'paper', 'snip'], NAMES = { pebble: 'Pebble', paper: 'Paper', snip: 'Snip' };
  var L = MG.logic.hands = {
    beats: function (a, b) { return (a === 'pebble' && b === 'snip') || (a === 'snip' && b === 'paper') || (a === 'paper' && b === 'pebble'); },
    judge: function (a, b) { return a === b ? 0 : L.beats(a, b) ? 1 : 2; },
    beatsOf: function (h) { return h === 'pebble' ? 'paper' : h === 'paper' ? 'snip' : 'pebble'; },
    losesTo: function (h) { return h === 'pebble' ? 'snip' : h === 'paper' ? 'pebble' : 'paper'; },
    /** the computer's pick from the player's history: Medium is random, Easy leans to losing, Hard reads your last / favourite hand */
    cpuPick: function (hist, D, rnd) {
      if (!hist.length || D === 'medium') return HANDS[Math.floor(rnd() * 3)];
      if (D === 'easy') return rnd() < .4 ? L.losesTo(hist[hist.length - 1]) : HANDS[Math.floor(rnd() * 3)];
      var freq = { pebble: 0, paper: 0, snip: 0 }; hist.forEach(function (h) { freq[h]++; });
      var top = 'pebble'; HANDS.forEach(function (h) { if (freq[h] >= freq[top]) top = h; });
      var guess = rnd() < .55 ? hist[hist.length - 1] : top;
      return rnd() < .78 ? L.beatsOf(guess) : HANDS[Math.floor(rnd() * 3)];
    }
  };
  function drawHand(g, h, x, y, s, col) {
    g.save(); g.translate(x, y);
    if (h === 'pebble') { g.fillStyle = '#9A8F86'; g.beginPath(); g.ellipse(0, s * .05, s * .42, s * .32, -.2, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-s * .12, -s * .08, s * .12, s * .06, -.3, 0, Math.PI * 2); g.fill(); }
    else if (h === 'paper') { g.rotate(-.12); g.fillStyle = '#FFF6E9'; U.rr(g, -s * .32, -s * .4, s * .64, s * .8, s * .06); g.fill(); g.strokeStyle = 'rgba(43,35,80,.25)'; g.lineWidth = Math.max(2, s * .03); for (var i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-s * .2, -s * .2 + i * s * .14); g.lineTo(s * .2, -s * .2 + i * s * .14); g.stroke(); } }
    else { g.strokeStyle = '#D7DEE8'; g.lineWidth = s * .09; g.lineCap = 'round'; g.beginPath(); g.moveTo(-s * .05, s * .05); g.lineTo(s * .38, -s * .32); g.moveTo(-s * .05, -s * .05); g.lineTo(s * .38, s * .32); g.stroke(); g.strokeStyle = col; g.lineWidth = s * .07; [[-s * .22, -s * .16], [-s * .22, s * .16]].forEach(function (c) { U.circle(g, c[0], c[1], s * .13); g.stroke(); }); }
    g.restore();
  }
  MG.register({
    id: 'hands', star3: 'margin2', name: 'Pebble Paper Snip', color: '#A570C2', duo: 'split', solo: 'cpu', countdown: false, batch: 2,
    tagline: 'Pick in secret, reveal together.',
    rules: ['Each player picks Pebble, Paper or Snip on their own half.', 'Pebble blunts Snip, Snip cuts Paper, Paper wraps Pebble.', 'Picks stay hidden until both have chosen.', 'First to 3 wins.'],
    icon: function (g, s) { drawHand(g, 'pebble', s * .3, s * .62, s * .42, U.P1); drawHand(g, 'paper', s * .66, s * .38, s * .4, U.P2); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng, GOAL = 3;
      var pick = { 1: null, 2: null }, score = [0, 0], reveal = 0, last = null, over = false, cpuT = 0, hist = [], D = api.diff || 'medium';
      function cpuPick() { return L.cpuPick(hist, D, rnd); }
      function btns(hh) { var bw = Math.min(110, (W - 48) / 3), y = hh * .62; return HANDS.map(function (h, i) { return { h: h, x: W / 2 + (i - 1) * (bw + 12) - bw / 2, y: y, w: bw, h2: bw }; }); }
      function choose(p, h) {
        if (over || reveal > 0 || pick[p]) return; pick[p] = h; api.sfx('tap'); api.buzz(8);
        if (!duo && p === 1) { hist.push(h); cpuT = D === 'easy' ? .55 : D === 'hard' ? .22 : .35; }
        if (pick[1] && pick[2]) { var r = L.judge(pick[1], pick[2]); last = { a: pick[1], b: pick[2], r: r }; if (r) score[r - 1]++; reveal = 1.6; api.sfx(r ? 'score' : 'clack'); if (r) { api.impact('medium'); api.popText(r === 1 ? 'You!' : (duo ? 'P' + r + '!' : 'Snip!'), W / 2, r === 1 ? H * .7 : H * .3, { color: r === 1 ? U.P1 : U.P2, size: 28 }); } else { api.impact('light'); api.popText('Tie', W / 2, H / 2, { size: 24 }); }
          if (r && score[r - 1] >= GOAL) { over = true; api.celebrate(W / 2, r === 1 ? H * .75 : H * .25, r === 1 ? U.P1 : U.P2); api.end({ winner: r, margin: Math.abs(score[0] - score[1]), detail: score[0] + ' – ' + score[1], delay: 1500 }); } }
      }
      function soloHalfH() { return H * .55; }
      return {
        update: function (dt) {
          if (!duo && pick[1] && !pick[2] && cpuT > 0) { cpuT -= dt; if (cpuT <= 0) choose(2, cpuPick()); }
          if (reveal > 0 && !over) { reveal -= dt; if (reveal <= 0) { pick = { 1: null, 2: null }; last = null; } }
        },
        down: function (id, x, y) {
          if (duo) { var q = U.half.local(x, y, W, H); btns(H / 2).forEach(function (b) { if (q.x > b.x && q.x < b.x + b.w && q.y > b.y && q.y < b.y + b.h2) choose(q.p, b.h); }); }
          else { var oy = H - soloHalfH(); btns(soloHalfH()).forEach(function (b) { if (x > b.x && x < b.x + b.w && y - oy > b.y && y - oy < b.y + b.h2) choose(1, b.h); }); }
        },
        draw: function (g) {
          var t = api.theme;
          function side(p, hh, label) {
            var c = p === 1 ? U.P1 : U.P2, mine = last ? (p === 1 ? last.a : last.b) : null, won = last && last.r === p;
            g.fillStyle = c; g.globalAlpha = .08; g.fillRect(0, 0, W, hh); g.globalAlpha = 1;
            U.text(g, label + '  ·  ' + score[p - 1] + ' / ' + GOAL, W / 2, hh * .12 + 6, 17, c, 'center', 900);
            var msg = last ? (last.r === 0 ? 'Tie!' : won ? 'Point!' : '') : pick[p] ? 'Locked in… waiting' : 'Pick one';
            U.text(g, msg, W / 2, hh * .26 + 6, 15, won ? t.gold : t.soft, 'center', 800);
            if (mine) drawHand(g, mine, W / 2, hh * .44, Math.min(hh * .3, 120), c);
            btns(hh).forEach(function (b) { var on = pick[p] === b.h && !last; g.fillStyle = on ? c : 'rgba(255,255,255,.1)'; U.rr(g, b.x, b.y, b.w, b.h2, 22); g.fill();
              g.globalAlpha = pick[p] && !on ? .35 : 1; drawHand(g, b.h, b.x + b.w / 2, b.y + b.h2 * .44, b.w * .62, c); g.globalAlpha = 1;
              U.text(g, NAMES[b.h], b.x + b.w / 2, b.y + b.h2 - 12, 12, on ? '#fff' : t.soft, 'center', 800); });
          }
          if (duo) { [1, 2].forEach(function (p) { U.half.begin(g, p, W, H); side(p, H / 2, 'Player ' + p); U.half.end(g); }); U.divider(g, W, H, t); }
          else {
            var top = H - soloHalfH();
            U.text(g, 'Computer  ·  ' + score[1] + ' / ' + GOAL, W / 2, api.safeTop + 50, 17, U.P2, 'center', 900);
            U.text(g, last ? '' : pick[2] ? 'Locked in' : 'Thinking…', W / 2, api.safeTop + 78, 14, t.soft, 'center', 700);
            if (last) drawHand(g, last.b, W / 2, (api.safeTop + 90 + top) / 2, Math.min(120, (top - api.safeTop - 90) * .7), U.P2);
            g.save(); g.translate(0, top); side(1, soloHalfH(), 'You'); g.restore();
          }
        }
      };
    }
  });
})();
