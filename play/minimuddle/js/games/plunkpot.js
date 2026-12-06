/* Plunkpot (original take on the folk push-your-luck game "Pig", which is public domain): on your turn, tap Toss and a pebble
 * plunks into the pot showing 1 to 6 dots. Dots add to this turn's total; toss again or Bank it. A single dot is a plunk:
 * the turn's total is lost and the turn passes. First to 50. Pass-and-play, or vs the computer (Easy / Medium / Hard). */
(function () {
  'use strict';
  var U = MG_U, GOAL = 50;
  var L = MG.logic.plunk = {
    GOAL: GOAL,
    /** CPU decision: true = toss again, false = bank. me/opp = banked scores, pot = this turn's total */
    ai: function (me, opp, pot, diff, r) {
      r = r || Math.random;
      if (me + pot >= GOAL) return false;                         // a bank that wins is always taken
      if (pot === 0) return true;
      if (diff === 'easy') return pot < 6 + Math.floor(r() * 12); // timid or greedy at random
      if (diff === 'medium') return pot < 20;                     // the classic "hold at 20"
      if (opp >= GOAL - 8) return true;                           // hard: the other side is about to win, so chase
      var target = U.clamp(21 + Math.round((opp - me) / 8), 15, 30);
      return pot < target;
    }
  };
  function pips(g, x, y, s, v, col) {
    var o = s * .26, P = { 1: [[0, 0]], 2: [[-o, -o], [o, o]], 3: [[-o, -o], [0, 0], [o, o]], 4: [[-o, -o], [o, -o], [-o, o], [o, o]], 5: [[-o, -o], [o, -o], [0, 0], [-o, o], [o, o]], 6: [[-o, -o], [o, -o], [-o, 0], [o, 0], [-o, o], [o, o]] }[v] || [];
    g.fillStyle = col; P.forEach(function (q) { U.circle(g, x + q[0], y + q[1], s * .09); g.fill(); });
  }
  function pebble(g, x, y, s, v, col) {
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, y + s * .08, s * .55, s * .48, 0, 0, U.TAU); g.fill();
    var gr = g.createRadialGradient(x - s * .15, y - s * .2, s * .05, x, y, s * .6); gr.addColorStop(0, '#F4EEE2'); gr.addColorStop(1, '#C9BEA8');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, s * .55, s * .48, 0, 0, U.TAU); g.fill();
    if (v) pips(g, x, y, s, v, col || '#3A2F55');
  }
  MG.register({
    id: 'plunk', hintY: .5, star3: 'streak2', name: 'Plunkpot', color: '#409690', duo: 'pass', duoNote: 'Take turns on the same screen: tap Toss or Bank on your turn.', solo: 'cpu', countdown: false, batch: 4,
    tagline: 'Toss again or bank it? Push your luck.',
    rules: ['On your turn tap Toss: a pebble plunks into the pot showing 1 to 6 dots.', "The dots add to this turn's total. Toss again, or Bank to keep it.", "A single dot is a plunk: you lose this turn's total and the turn passes.", 'First to 50 wins.'],
    icon: function (g, s) { g.fillStyle = '#2F6F8F'; g.beginPath(); g.ellipse(s * .5, s * .62, s * .36, s * .2, 0, 0, U.TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = s * .02; g.beginPath(); g.ellipse(s * .5, s * .62, s * .22, s * .11, 0, 0, U.TAU); g.stroke(); pebble(g, s * .5, s * .36, s * .34, 5); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, r = api.rng, D = api.diff || 'medium';
      var score = [0, 0], tp = 1, pot = 0, last = 0, phase = 'idle', pt = 0, over = false, think = 0, msg = '', msgT = 0, rolls = 0, ripples = [];
      var pondX = W / 2, pondY = H * .5, pondR = Math.min(W * .36, H * .17);
      function btns() { var y = H - api.safeBottom - 150, bw = (W - 52) / 2; return { toss: { x: 18, y: y, w: bw, h: 78 }, bank: { x: 34 + bw, y: y, w: bw, h: 78 } }; }
      function cpuTurn() { return !duo && tp === 2; }
      function toss() {
        if (over || phase !== 'idle') return;
        phase = 'drop'; pt = 0; last = 1 + Math.floor(r() * 6); rolls++; api.sfx('whoosh');
      }
      function land() {
        ripples.push({ t: 0, big: last === 1 }); api.haptic(last === 1 ? 'heavy' : 'light'); if (last === 1) api.shake(6, .22);
        if (last === 1) { msg = 'Plunk! ' + (pot ? '−' + pot : 'Nothing lost'); pot = 0; phase = 'bust'; pt = 0; api.sfx('bad'); api.P.burst(pondX, pondY, ['#8FD3F4', '#fff', '#4FA3C7'], 22, 220); }
        else { pot += last; phase = 'idle'; api.sfx('clack'); if (cpuTurn()) think = .7; }
      }
      function bank() {
        if (over || phase !== 'idle' || pot <= 0) return;
        score[tp - 1] += pot; msg = 'Banked +' + pot; api.sfx('coin');
        api.P.burst(tp === 1 ? W * .27 : W * .73, api.safeTop + 104, tp === 1 ? U.P1 : U.P2, 16, 160);
        pot = 0;
        if (score[tp - 1] >= GOAL) { over = true; phase = 'over'; api.celebrate(W / 2, pondY, tp === 1 ? U.P1 : U.P2); api.end({ winner: tp, detail: score[0] + ' – ' + score[1], delay: 1100 }); return; }
        phase = 'pass'; pt = 0;
      }
      function switchTurn() { tp = 3 - tp; pot = 0; last = 0; phase = 'idle'; msg = ''; if (cpuTurn()) think = .8; }
      function inBtn(b, x, y) { return x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h; }
      return {
        debug: function () { return { score: score, tp: tp, pot: pot, phase: phase, over: over, btn: btns(), cpu: cpuTurn() }; },
        update: function (dt) {
          ripples.forEach(function (q) { q.t += dt; }); ripples = ripples.filter(function (q) { return q.t < 1.2; });
          if (msgT > 0) msgT -= dt;
          if (over) return;
          pt += dt;
          if (phase === 'drop' && pt >= .5) land();
          else if (phase === 'bust' && pt >= 1.1) switchTurn();
          else if (phase === 'pass' && pt >= .8) switchTurn();
          else if (phase === 'idle' && cpuTurn()) { think -= dt; if (think <= 0) { if (L.ai(score[1], score[0], pot, D, r)) toss(); else bank(); think = .7; } }
        },
        down: function (id, x, y) {
          if (over || cpuTurn()) return; var B = btns();
          if (inBtn(B.toss, x, y)) toss(); else if (inBtn(B.bank, x, y)) bank();
          else if (U.dist(x, y, pondX, pondY) < pondR * 1.1) toss();   // tapping the pot tosses too
        },
        draw: function (g) {
          var t = api.theme, pc = tp === 1 ? U.P1 : U.P2;
          // players: name, banked score and a progress stem to 50
          [1, 2].forEach(function (p) { var x = p === 1 ? W * .27 : W * .73, c = p === 1 ? U.P1 : U.P2, on = tp === p && !over;
            g.fillStyle = on ? c : 'rgba(0,0,0,.2)'; U.rr(g, x - 80, api.safeTop + 58, 160, 92, 22); g.fill();
            U.text(g, duo ? 'Player ' + p : p === 1 ? 'You' : 'Computer', x, api.safeTop + 78, 15, on ? '#fff' : t.soft, 'center', 800);
            U.text(g, score[p - 1], x, api.safeTop + 108, 28, on ? '#fff' : c, 'center', 900);
            g.fillStyle = 'rgba(255,255,255,.18)'; U.rr(g, x - 60, api.safeTop + 132, 120, 8, 4); g.fill(); g.fillStyle = on ? '#fff' : c; U.rr(g, x - 60, api.safeTop + 132, 120 * Math.min(1, score[p - 1] / GOAL), 8, 4); g.fill(); });
          U.text(g, 'First to ' + GOAL, W / 2, api.safeTop + 168, 12, t.soft, 'center', 800);
          var who = duo ? 'Player ' + tp : tp === 1 ? 'Your' : "Computer's";
          U.text(g, over ? '' : phase === 'bust' || phase === 'pass' ? msg : who + (duo ? "'s turn" : tp === 1 ? ' turn' : ' turn'), W / 2, api.safeTop + 198, 22, phase === 'bust' ? '#FF8A80' : phase === 'pass' ? t.gold : pc, 'center', 900);
          // the pot (a little pond in a stone ring)
          g.fillStyle = '#6E6A7E'; g.beginPath(); g.ellipse(pondX, pondY + 8, pondR + 16, pondR * .62 + 14, 0, 0, U.TAU); g.fill();
          var wg = g.createRadialGradient(pondX, pondY - pondR * .2, pondR * .1, pondX, pondY, pondR); wg.addColorStop(0, '#5FB7D9'); wg.addColorStop(1, '#2F6F8F');
          g.fillStyle = wg; g.beginPath(); g.ellipse(pondX, pondY, pondR, pondR * .62, 0, 0, U.TAU); g.fill();
          ripples.forEach(function (q) { var k = q.t / 1.2; g.strokeStyle = 'rgba(255,255,255,' + (.6 * (1 - k)) + ')'; g.lineWidth = q.big ? 4 : 2.5; for (var j = 0; j < (q.big ? 3 : 2); j++) { var rr = pondR * (.15 + k * (.7 + j * .25)); g.beginPath(); g.ellipse(pondX, pondY, rr, rr * .62, 0, 0, U.TAU); g.stroke(); } });
          var ps = Math.min(84, pondR * .7);
          if (phase === 'drop') { var k2 = Math.min(1, pt / .5); pebble(g, pondX, pondY - (1 - U.easeOut(k2)) * H * .25, ps * (1.15 - .15 * k2), 0); }
          else if (last && phase !== 'pass') { var wob = phase === 'bust' ? Math.sin(pt * 30) * 4 * (1 - pt) : 0; pebble(g, pondX + wob, pondY, ps, last, last === 1 ? '#C9473D' : '#3A2F55'); }
          // this turn's total
          var B = btns();
          U.text(g, 'This turn', W / 2, B.toss.y - 66, 14, t.soft, 'center', 800);
          U.text(g, '+' + pot, W / 2, B.toss.y - 34, 34, pot ? t.gold : t.soft, 'center', 900);
          // buttons
          var active = !over && phase === 'idle' && !cpuTurn();
          [['toss', 'Toss', pc], ['bank', pot ? 'Bank +' + pot : 'Bank', '#4FA35B']].forEach(function (q) { var b = B[q[0]], en = active && (q[0] === 'toss' || pot > 0);
            g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, b.x, b.y + 5, b.w, b.h, 24); g.fill(); g.fillStyle = en ? q[2] : 'rgba(255,255,255,.08)'; U.rr(g, b.x, b.y, b.w, b.h, 24); g.fill();
            U.text(g, q[1], b.x + b.w / 2, b.y + b.h / 2, 24, en ? '#fff' : t.soft, 'center', 900); });
          U.text(g, 'One dot = plunk, the turn total is lost', W / 2, B.toss.y + 104, 13, t.soft, 'center', 700);
          if (cpuTurn() && !over && phase === 'idle') U.thinking(g, W / 2, pondY + pondR * .62 + 52, U.P2);
        }
      };
    }
  });
})();
