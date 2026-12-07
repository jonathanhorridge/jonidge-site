/* Twinflip (original take on the folk card game "pairs"): flip two cards, keep matching pairs.
 * Solo: clear the board in as few turns as possible. Duo: take turns, a match lets you go again, most pairs wins. */
(function () {
  'use strict';
  var U = MG_U;
  var SYM = [['star', '#FFC94A'], ['heart', '#FF6F91'], ['flower', '#B57CFF'], ['gem', '#4FD1E8'], ['moon', '#F3E1B6'], ['leaf', '#6BCB77'], ['drop', '#5AA9FF'], ['sun', '#FF9F43']];
  function sym(g, k, x, y, r, c) {
    g.fillStyle = c; g.strokeStyle = U.shade(c, -50); g.lineWidth = Math.max(2, r * .1);
    if (k === 'moon') { g.beginPath(); g.arc(x, y, r, .6, Math.PI * 2 - .6 + Math.PI * 0, false); g.arc(x + r * .45, y - r * .1, r * .78, Math.PI * 2 - .9, .9, true); g.closePath(); g.fill(); g.stroke(); return; }
    if (k === 'leaf') { g.beginPath(); g.moveTo(x - r, y + r * .6); g.quadraticCurveTo(x - r * .9, y - r, x + r, y - r * .7); g.quadraticCurveTo(x + r * .6, y + r * .9, x - r, y + r * .6); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - r * .8, y + r * .5); g.lineTo(x + r * .5, y - r * .4); g.stroke(); return; }
    if (k === 'drop') { g.beginPath(); g.moveTo(x, y - r * 1.1); g.bezierCurveTo(x + r * .3, y - r * .5, x + r * .95, y, x + r * .8, y + r * .45); g.arc(x, y + r * .35, r * .8, .15, Math.PI - .15); g.bezierCurveTo(x - r * .95, y, x - r * .3, y - r * .5, x, y - r * 1.1); g.fill(); g.stroke(); return; }
    if (k === 'sun') { for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-r * .1, -r * 1.1, r * .2, r * .4); g.restore(); } U.circle(g, x, y, r * .6); g.fill(); g.stroke(); return; }
    U.path(g, k, x, y, r * .9); g.fill(); g.stroke();
  }
  MG.register({
    id: 'twin', name: 'Twinflip', color: '#C0603F', duo: 'pass', solo: 'score', soloNote: 'fewest turns', countdown: false, lowerIsBetter: true,
    tagline: 'Find the matching pairs.',
    rules: ['Tap two cards to turn them over.', 'A matching pair stays face up.', 'Solo: clear the board in as few turns as you can.', '2 players: a match lets you go again. Most pairs wins.'],
    bestFmt: function (v) { return U.pl(v, 'turn'); },
    icon: function (g, s) { [[.18, .2, 'star', 1], [.52, .2, null], [.18, .54, null], [.52, .54, 'star', 1]].forEach(function (c) { g.fillStyle = c[2] ? '#FFF6E9' : '#6A4BC0'; U.rr(g, s * c[0], s * c[1], s * .3, s * .3, s * .05); g.fill(); if (c[2]) sym(g, 'star', s * (c[0] + .15), s * (c[1] + .15), s * .09, '#FFC94A'); else { g.fillStyle = 'rgba(255,255,255,.25)'; U.circle(g, s * (c[0] + .15), s * (c[1] + .15), s * .05); g.fill(); } }); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var deck = []; SYM.forEach(function (s, i) { deck.push(i, i); }); U.shuffle(deck, rnd);
      var cards = deck.map(function (k) { return { k: k, up: false, done: false, f: 0, owner: 0 }; });
      var open = [], lock = 0, turn = 1, pairs = [0, 0], turns = 0, time = 0, over = false, flash = 0;
      var cols = 4, rows = 4, gap = 10, cw = Math.min((W - 40 - gap * 3) / 4, (H - api.safeTop - api.safeBottom - 240 - gap * 3) / 4 / 1.25), ch = cw * 1.25, gw = cw * 4 + gap * 3, gx = (W - gw) / 2, gy = Math.max(api.safeTop + 150, (H - (ch * 4 + gap * 3)) / 2 + 30);
      function at(i) { return { x: gx + (i % cols) * (cw + gap), y: gy + Math.floor(i / cols) * (ch + gap) }; }
      function tap(i) {
        var c = cards[i]; if (over || lock > 0 || c.up || c.done) return;
        c.up = true; open.push(i); api.sfx('flip');
        if (open.length === 2) {
          turns++; var a = cards[open[0]], b = cards[open[1]];
          if (a.k === b.k) { a.done = b.done = true; a.owner = b.owner = turn; pairs[turn - 1]++; open = []; api.sfx('score'); api.haptic('medium'); var p = at(i); api.popText('Pair!', p.x + cw / 2, p.y, { color: '#FFE39A', size: 24 }); api.P.burst(p.x + cw / 2, p.y + ch / 2, SYM[a.k][1], 16, 180); flash = .6;
            if (cards.every(function (q) { return q.done; })) { over = true; api.celebrate(W / 2, gy + 2 * ch, [SYM[0][1], SYM[1][1], SYM[3][1]]);
              if (duo) api.end({ winner: pairs[0] > pairs[1] ? 1 : pairs[1] > pairs[0] ? 2 : 0, detail: pairs[0] + ' – ' + pairs[1] + ' pairs', delay: 900 });
              else api.end({ score: turns, title: U.pl(turns, 'turn'), detail: 'Cleared in ' + time.toFixed(1) + ' s' + (turns <= 12 ? ' · sharp memory!' : ''), coins: U.clamp(52 - turns * 1.5, 8, 40), delay: 900 }); } }
          else { lock = 2.0; }
        }
      }
      return {
        update: function (dt) {
          if (!over) time += dt; flash = Math.max(0, flash - dt);
          cards.forEach(function (c) { var tgt = c.up || c.done ? 1 : 0; c.f += U.clamp(tgt - c.f, -dt * 6, dt * 6); });
          if (lock > 0) { lock -= dt; if (lock <= 0) { open.forEach(function (i) { cards[i].up = false; }); open = []; if (duo) { turn = 3 - turn; api.sfx('soft'); } } }
        },
        down: function (id, x, y) { if (lock > 0) { lock = 0.0001; return; }   // a mismatch stays up ~2 s, or until tapped
          for (var i = 0; i < 16; i++) { var p = at(i); if (x >= p.x && x <= p.x + cw && y >= p.y && y <= p.y + ch) { tap(i); return; } } },
        draw: function (g) {
          var t = api.theme;
          if (duo) [1, 2].forEach(function (p) { var x = p === 1 ? W * .3 : W * .7, c = p === 1 ? U.P1 : U.P2, on = turn === p && !over;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - 70, api.safeTop + 30, 140, 64, 22); g.fill();
            U.text(g, 'Player ' + p, x, api.safeTop + 50, 15, on ? '#fff' : t.soft, 'center', 800); U.text(g, U.pl(pairs[p - 1], 'pair'), x, api.safeTop + 76, 20, on ? '#fff' : c, 'center', 900); });
          else { U.text(g, 'Turns ' + turns, W * .35, api.safeTop + 60, 24, t.ink, 'center', 900); U.text(g, time.toFixed(1) + ' s', W * .7, api.safeTop + 60, 24, t.soft, 'center', 900); if (api.best != null) U.text(g, 'Best ' + U.pl(api.best, 'turn'), W / 2, api.safeTop + 92, 14, t.soft, 'center', 700); }
          if (!duo && lock > 0 && !over) U.text(g, 'No match – tap to continue', W / 2, api.safeTop + 120, 15, t.gold, 'center', 800);
          if (duo && !over) U.text(g, lock > 0 ? 'No match – tap to pass the phone' : 'Player ' + turn + ': pick two cards', W / 2, api.safeTop + 120, 16, lock > 0 ? t.gold : t.soft, 'center', 800);
          cards.forEach(function (c, i) {
            var p = at(i), sx = Math.abs(Math.cos(c.f * Math.PI)), face = c.f > .5;
            g.save(); g.translate(p.x + cw / 2, p.y + ch / 2); g.scale(Math.max(.02, sx), 1);
            g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, -cw / 2 + 2, -ch / 2 + 4, cw, ch, 14); g.fill();
            if (face) { g.fillStyle = c.done ? (duo ? (c.owner === 1 ? '#FFE3DF' : '#DDF7F5') : '#FFF6E9') : '#FFF6E9'; U.rr(g, -cw / 2, -ch / 2, cw, ch, 14); g.fill(); sym(g, SYM[c.k][0], 0, 0, cw * .26, SYM[c.k][1]); if (c.done && duo) { var oc = c.owner === 1 ? U.P1 : U.P2; g.fillStyle = oc; U.circle(g, cw * .32, -ch * .35, U.cb ? 9 : 6); g.fill(); U.mark(g, oc, cw * .32, -ch * .35, 15); } }
            else { var gr = g.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2); gr.addColorStop(0, '#6A4BC0'); gr.addColorStop(1, '#4A3290'); g.fillStyle = gr; U.rr(g, -cw / 2, -ch / 2, cw, ch, 14); g.fill();
              g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; U.rr(g, -cw / 2 + 6, -ch / 2 + 6, cw - 12, ch - 12, 10); g.stroke();
              g.fillStyle = 'rgba(255,255,255,.22)'; for (var k = 0; k < 4; k++) { U.circle(g, (k % 2 ? 1 : -1) * cw * .16, (k < 2 ? -1 : 1) * ch * .16, cw * .06); g.fill(); } U.circle(g, 0, 0, cw * .1); g.fill(); }
            g.restore();
          });
        }
      };
    }
  });
})();
