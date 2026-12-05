/* Echo Chimes (original): five wind chimes ring a pattern; ring it back. Each round adds one note.
 * Duo (pass-and-play): repeat the whole chain from memory, then add one note of your own. A slip loses. */
(function () {
  'use strict';
  var U = MG_U, COLS = ['#FF6F91', '#FFC94A', '#6BCB77', '#4FD1E8', '#B57CFF'];
  MG.register({
    id: 'echo', name: 'Echo Chimes', color: '#3E7FA8', duo: 'pass', solo: 'score', soloNote: 'longest chain', countdown: false, lockCost: 150,
    tagline: 'Ring the pattern back.',
    rules: ['Watch and listen as the chimes ring a pattern.', 'Tap the chimes in the same order.', '1 player: the chimes add one new note each round – you just ring it back.', '2 players: repeat the chain from memory, then add a note and pass the phone.'],
    icon: function (g, s) { g.fillStyle = '#7A5A3A'; U.rr(g, s * .12, s * .18, s * .76, s * .06, s * .03); g.fill(); [.5, .62, .44, .7, .56].forEach(function (l, i) { var x = s * (.22 + i * .14); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, s * .24); g.lineTo(x, s * .3); g.stroke(); g.fillStyle = COLS[i]; U.rr(g, x - s * .04, s * .3, s * .08, s * l * .9, s * .04); g.fill(); }); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, R = api.rng;
      var seq = [], idx = 0, phase = 'idle', t = 0, glow = [0, 0, 0, 0, 0], sway = [0, 0, 0, 0, 0], turn = 1, over = false, msg = '', best = 0, showGap = .55;
      var top = api.safeTop + 170, lens = [.58, .7, .5, .78, .62].map(function (k) { return k * (H - top - api.safeBottom - 120); }), cw = Math.min(56, W / 7.5);
      function cx(i) { return W * (.14 + i * .18); }
      function ring(i) { glow[i] = 1; sway[i] = 1; api.sfx('chime', i); api.buzz(6); api.P.burst(cx(i), top + lens[i] * .5, COLS[i], 10, 120, 'star'); }
      function startShow() { phase = 'show'; idx = 0; t = -.5; showGap = Math.max(.32, .6 - seq.length * .02); msg = 'Listen…'; }
      function nextRound() { seq.push(Math.floor(R() * 5)); startShow(); }
      function fail(i) {
        api.sfx('bad'); api.buzz(40); phase = 'fail'; glow[seq[idx]] = 1;
        if (duo) { over = true; api.end({ winner: 3 - turn, detail: 'Player ' + turn + ' slipped on note ' + (idx + 1) + ' of ' + seq.length, delay: 1100 }); }
        else { over = true; var sc = seq.length - 1; api.end({ score: sc, title: sc + ' notes', detail: 'You remembered ' + sc + ' in a row', canContinue: sc > 0, coins: U.clamp(sc * 3, 5, 45), delay: 1100 }); }
      }
      return {
        start: function () { if (duo) { phase = 'add'; msg = 'Player 1: ring any chime to start the chain'; } else nextRound(); },
        onContinue: function () { over = false; startShow(); },
        update: function (dt) {
          for (var i = 0; i < 5; i++) { glow[i] = Math.max(0, glow[i] - dt * 2.0); sway[i] *= Math.pow(.15, dt); }
          t += dt;
          if (phase === 'show' && t >= showGap) { t = 0; if (idx < seq.length) { ring(seq[idx]); idx++; } else { phase = 'input'; idx = 0; msg = 'Your turn'; } }
          if (phase === 'ok' && t > .7) { nextRound(); }
          if (phase === 'passwait' && t > .3) phase = 'pass';
        },
        down: function (id, x, y) {
          if (over) return;
          if (phase === 'pass') { phase = 'repeat'; idx = 0; msg = 'Player ' + turn + ': ring the whole chain (' + seq.length + ')'; api.sfx('tap'); return; }
          if (phase !== 'input' && phase !== 'repeat' && phase !== 'add') return;
          var hit = -1; for (var i = 0; i < 5; i++) if (Math.abs(x - cx(i)) < cw * .85 && y > top - 30 && y < top + lens[i] + 50) hit = i;
          if (hit < 0) return;
          if (phase === 'add') { ring(hit); seq.push(hit); turn = 3 - turn; phase = 'passwait'; t = 0; msg = ''; api.sfx('score'); return; }
          if (hit !== seq[idx]) { glow[hit] = 1; fail(hit); return; }
          ring(hit); idx++;
          if (idx >= seq.length) {
            if (duo) { phase = 'add'; msg = 'Now add one new note'; api.sfx('perfect'); }
            else { best = seq.length; phase = 'ok'; t = 0; msg = 'Nice! ' + seq.length; api.P.burst(W / 2, top - 60, COLS, 16, 160); }
          }
        },
        draw: function (g) {
          var th = api.theme;
          if (duo) [1, 2].forEach(function (p) { var x = p === 1 ? W * .3 : W * .7, c = p === 1 ? U.P1 : U.P2, on = turn === p && !over; g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - 66, api.safeTop + 30, 132, 46, 18); g.fill(); U.text(g, 'Player ' + p, x, api.safeTop + 53, 17, on ? '#fff' : th.soft, 'center', 900); });
          else { U.text(g, seq.length ? 'Chain ' + seq.length : '', W / 2, api.safeTop + 56, 30, th.ink, 'center', 900); if (api.best != null) U.text(g, 'Best ' + api.best, W / 2, api.safeTop + 88, 14, th.soft, 'center', 800); }
          U.text(g, msg, W / 2, api.safeTop + 116, phase === 'show' ? 22 : 17, phase === 'input' || phase === 'repeat' ? th.gold : phase === 'show' ? th.ink : th.soft, 'center', 900);
          if (!duo && phase === 'show') U.text(g, 'Watch the glowing chimes', W / 2, api.safeTop + 140, 13, th.soft, 'center', 700);
          if (duo && seq.length) U.text(g, 'Chain length ' + seq.length, W / 2, api.safeTop + 140, 13, th.soft, 'center', 700);
          // branch
          g.fillStyle = '#7A5A3A'; U.rr(g, W * .05, top - 36, W * .9, 16, 8); g.fill(); g.fillStyle = '#6BCB77'; g.beginPath(); g.ellipse(W * .9, top - 42, 22, 10, -.4, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(W * .1, top - 44, 18, 8, .5, 0, Math.PI * 2); g.fill();
          for (var i = 0; i < 5; i++) {
            var x = cx(i), a = Math.sin(Date.now() / 90 + i) * .08 * sway[i];
            var gl = glow[i], sc = 1 + gl * .16;
            if (gl > 0) { var hy = top + lens[i] * .5, hr = Math.max(cw * 1.6, lens[i] * .75) * (1 + gl * .25), hg = g.createRadialGradient(x, hy, 0, x, hy, hr); hg.addColorStop(0, U.hexA ? U.hexA(COLS[i], .85 * gl) : COLS[i]); hg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = U.hexA ? 1 : gl * .85; g.fillStyle = hg; g.beginPath(); g.ellipse(x, hy, hr * .8, hr, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
            g.save(); g.translate(x, top - 22); g.rotate(a); g.scale(sc, sc);
            g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 20); g.stroke();
            if (glow[i] > 0) { g.globalAlpha = glow[i] * .6; g.fillStyle = COLS[i]; U.rr(g, -cw * .9, 6, cw * 1.8, lens[i] + 28, cw); g.fill(); g.globalAlpha = 1; }
            var gr = g.createLinearGradient(-cw / 2, 0, cw / 2, 0); gr.addColorStop(0, U.shade(COLS[i], -30)); gr.addColorStop(.35, U.shade(COLS[i], 50 * (.4 + glow[i]))); gr.addColorStop(1, U.shade(COLS[i], -40));
            g.fillStyle = gr; U.rr(g, -cw / 2, 20, cw, lens[i], cw / 2); g.fill();
            g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, -cw / 2, 20 + lens[i] - 16, cw, 8, 4); g.fill();
            if (gl > 0) { g.globalAlpha = gl; g.strokeStyle = '#fff'; g.lineWidth = 4; U.rr(g, -cw / 2 - 3, 17, cw + 6, lens[i] + 6, cw / 2 + 3); g.stroke(); g.globalAlpha = 1; }
            g.restore();
          }
          if (phase === 'pass') { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, W, H); U.text(g, 'Pass to Player ' + turn, W / 2, H / 2 - 20, 34, turn === 1 ? U.P1 : U.P2, 'center', 900); U.text(g, 'Tap when ready – no peeking at the chain!', W / 2, H / 2 + 24, 16, '#fff', 'center', 700); }
        }
      };
    }
  });
})();
