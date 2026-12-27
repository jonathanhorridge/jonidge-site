/* Drumripple (original rhythm timing game): a pond drum sits in the middle of the water. Every beat a ripple spreads out
 * from its centre; tap anywhere just as the ripple crosses the rim ring. A perfect tap scores 3, a good tap 1, and hits in a row
 * build a combo worth bonus points. Miss the rim, or tap when no ripple is near it, and you lose one of three beats.
 * The tempo rises as you play, and from beat 8 some beats are double beats: a golden ripple follows close behind.
 * Solo: play until the beats run out. 2 players: split screen, the same beat pattern on each half; most points wins.
 * Pond drum, ripples and rim drawn in code. */
(function () {
  'use strict';
  var U = MG_U, LIVES = 3, BEATS = 40;   // a round ends after 40 beats (golden double ripples included) or when the beats run out
  var L = MG.logic.drum = {
    /** seconds a ripple needs to travel from the centre to the rim, at beat k */
    travel: function (k) { return Math.max(.85, 1.7 - k * .028); },
    /** seconds from beat k to beat k+1 */
    gap: function (k) { return Math.max(.62, 1.25 - k * .022); },
    doubleChance: function (k) { return k < 8 ? 0 : Math.min(.35, .12 + (k - 8) * .015); },
    PERFECT: .075, GOOD: .16,
    judge: function (err) { var a = Math.abs(err); return a <= L.PERFECT ? 'perfect' : a <= L.GOOD ? 'good' : 'miss'; }
  };
  function drum(g, x, y, R, rim) {
    g.fillStyle = 'rgba(0,0,0,.22)'; U.circle(g, x + 3, y + 6, R * 1.2); g.fill();
    var gr = g.createRadialGradient(x, y, R * .2, x, y, R * 1.2); gr.addColorStop(0, '#2E6E8E'); gr.addColorStop(1, '#1B4763');
    g.fillStyle = gr; U.circle(g, x, y, R * 1.2); g.fill();
    g.strokeStyle = rim || '#FFE39A'; g.lineWidth = Math.max(3, R * .045); U.circle(g, x, y, R); g.stroke();
    // drum skin in the middle
    g.fillStyle = '#C9553F'; U.circle(g, x, y, R * .3); g.fill();
    g.fillStyle = '#F2D6A2'; U.circle(g, x, y, R * .23); g.fill();
    g.strokeStyle = 'rgba(90,50,20,.5)'; g.lineWidth = 1.5;
    for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * R * .3, y + Math.sin(a) * R * .3); g.lineTo(x + Math.cos(a) * R * .36, y + Math.sin(a) * R * .36); g.stroke(); }
  }
  MG.register({
    id: 'drum', name: 'Drumripple', color: '#00F000', duo: 'split', solo: 'score', soloNote: '40 beats', batch: 7,
    tagline: 'Tap as the ripple crosses the rim.',
    rules: ['A round lasts 40 beats, or ends sooner if you lose all three beats.', 'Every beat a ripple spreads out from the centre of the pond drum.', 'Tap anywhere just as the ripple crosses the rim ring.', 'A perfect tap scores 3, a good tap scores 1, and hits in a row build a combo with bonus points.', 'A missed ripple, or a tap when no ripple is near the rim, costs one of your three beats.', 'The tempo rises, and from beat 8 some beats are double beats: a golden ripple follows close behind.', '2 players: split screen, same beat pattern; most points wins.'],
    icon: function (g, s) {
      drum(g, s * .5, s * .5, s * .36);
      g.strokeStyle = 'rgba(200,240,255,.8)'; g.lineWidth = s * .035; U.circle(g, s * .5, s * .5, s * .2); g.stroke();
      g.strokeStyle = '#FFD45A'; g.lineWidth = s * .03; U.circle(g, s * .5, s * .5, s * .27); g.stroke();
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      // beat plan shared by both players in split screen: [{at, travel, gold}]
      var plan = [], at = 1.1;
      for (var k = 0; k < 400; k++) {
        var tr = L.travel(k); plan.push({ at: at, travel: tr, gold: false, k: k });
        var gap = L.gap(k);
        if (rnd() < L.doubleChance(k)) { var d = Math.max(.3, gap * .45); plan.push({ at: at + d, travel: tr, gold: true, k: k }); }
        at += gap + tr * .15;
      }
      function mk(p) { return { p: p, spawned: 0, t: 0, next: 0, ripples: [], score: 0, lives: LIVES, combo: 0, bestCombo: 0, hits: 0, over: false, flash: 0, flashCol: '', msg: '', msgT: 0, beat: 0 }; }
      var F = duo ? [mk(1), mk(2)] : [mk(1)], over = false;
      function field(f) {
        var hh = duo ? H / 2 : H, land = !duo && H < 520 && W > H * 1.3;
        var side = land ? Math.min(230, W * .3) : 0;
        var top = duo ? 46 : land ? api.safeTop + 8 : api.safeTop + 104;
        var bot = hh - (duo ? (hh < 300 ? 44 : 100) : api.safeBottom + 52);
        var availW = land ? W - side - 20 : W - 24;
        var R = Math.min(availW / 2.5, (bot - top) / 2.5);
        var cx = land ? side + 10 + availW / 2 : W / 2, cy = top + (bot - top) / 2;
        return { hh: hh, R: R, cx: cx, cy: cy, land: land, side: side };
      }
      function finish() {
        if (over) return;
        if (!duo) { if (F[0].over) { over = true; var s = F[0]; api.end({ score: s.score, title: U.pl(s.score, 'point'), detail: '{0} ripples hit · best combo {1}'.replace('{0}', s.hits).replace('{1}', s.bestCombo), coins: U.clamp(8 + s.score / 6, 8, 45), delay: 900 }); } return; }
        if (F[0].over && F[1].over) { over = true; var a = F[0].score, b = F[1].score; api.end({ winner: a > b ? 1 : b > a ? 2 : 0, detail: '{0} – {1} points'.replace('{0}', a).replace('{1}', b), delay: 900 }); }
      }
      function loseBeat(f, why) {
        f.lives--; f.combo = 0; f.msg = why; f.msgT = .9; f.flash = .3; f.flashCol = '#FF6B6B';
        api.sfx('bad'); api.haptic('medium'); if (!duo) api.shake(5, .18);
        if (f.lives <= 0) { f.lives = 0; f.over = true; finish(); }
      }
      function hit(f, rp, j) {
        rp.judged = true; rp.res = j; rp.resT = 0;
        var pts = j === 'perfect' ? 3 : 1; f.combo++; f.bestCombo = Math.max(f.bestCombo, f.combo); f.hits++;
        var bonus = f.combo > 0 && f.combo % 5 === 0 ? 2 : 0;
        f.score += pts + bonus;
        f.msg = (j === 'perfect' ? 'Perfect' : 'Good') + (bonus ? ' · combo ' + f.combo : ''); f.msgT = .7;
        f.flash = .25; f.flashCol = j === 'perfect' ? '#FFE39A' : '#BDEBFF';
        api.sfx(j === 'perfect' ? 'perfect' : 'blip', f.combo); api.haptic('light');
        if (j === 'perfect' && !duo) { var D = field(f); api.popText(bonus ? '+{0} · combo {1}'.replace('{0}', pts + bonus).replace('{1}', f.combo) : '+3', D.cx, D.cy - D.R - 8, { color: '#FFE39A', size: 22 }); }
      }
      function step(f, dt) {
        if (f.msgT > 0) f.msgT -= dt;
        f.flash = Math.max(0, f.flash - dt);
        f.ripples.forEach(function (rp) { if (rp.judged) rp.resT += dt; });
        if (f.over) return;
        f.t += dt;
        while (f.next < plan.length && plan[f.next].at <= f.t) { var b = plan[f.next++]; f.ripples.push({ born: b.at, travel: b.travel, gold: b.gold, judged: false, resT: 0, seq: f.spawned || 0 }); f.spawned = (f.spawned || 0) + 1; if (!b.gold) { f.beat++; api.sfx('bop'); } }
        f.ripples.forEach(function (rp) {
          if (!rp.judged && f.t - (rp.born + rp.travel) > L.GOOD) { rp.judged = true; rp.res = 'miss'; rp.resT = 0; if (!f.over) loseBeat(f, 'Missed'); }
        });
        f.ripples = f.ripples.filter(function (rp) { return !(rp.judged && rp.resT > .45) && f.t - rp.born < rp.travel + 1; });
        if (!f.over && f.spawned >= BEATS && !f.ripples.some(function (rp) { return rp.seq < BEATS && !rp.judged; })) { f.over = true; f.done = true; api.sfx('perfect'); finish(); }
      }
      function tapField(f) {
        if (f.over) return;
        var best = null, be = 1e9;
        f.ripples.forEach(function (rp) { if (rp.judged) return; var e = f.t - (rp.born + rp.travel); if (Math.abs(e) < be) { be = Math.abs(e); best = rp; } });
        if (best && be <= L.GOOD) { hit(f, best, L.judge(f.t - (best.born + best.travel))); return; }
        // a tap while the nearest ripple is still far from the rim is "too early"; with nothing on the way it is simply ignored
        if (best) loseBeat(f, f.t < best.born + best.travel ? 'Too early' : 'Too late');
        else api.sfx('soft');
      }
      function drawField(g, f) {
        var D = field(f), th = api.theme, pc = f.p === 1 ? U.P1 : U.P2, R = D.R;
        drum(g, D.cx, D.cy, R, f.flash > 0 ? f.flashCol : duo ? pc : '#FFE39A');
        f.ripples.forEach(function (rp) {
          var age = f.t - rp.born, rr = R * age / rp.travel;
          if (rp.judged) {
            if (rp.res === 'miss') { g.strokeStyle = 'rgba(255,110,100,' + Math.max(0, .8 - rp.resT * 1.8) + ')'; g.lineWidth = 4; U.circle(g, D.cx, D.cy, Math.min(rr, R * 1.18)); g.stroke(); }
            else { g.strokeStyle = rp.res === 'perfect' ? 'rgba(255,227,154,' + Math.max(0, 1 - rp.resT * 2.2) + ')' : 'rgba(190,235,255,' + Math.max(0, .9 - rp.resT * 2) + ')'; g.lineWidth = 5; U.circle(g, D.cx, D.cy, R + rp.resT * R * .35); g.stroke(); }
            return;
          }
          if (rr < R * .3) return;
          var near = Math.abs(age - rp.travel) <= L.GOOD;
          g.strokeStyle = rp.gold ? (near ? '#FFF1B0' : '#FFD45A') : (near ? '#FFFFFF' : 'rgba(205,240,255,.85)');
          g.lineWidth = near ? 6 : 3.5;
          if (rp.gold) g.setLineDash([R * .12, R * .07]);
          U.circle(g, D.cx, D.cy, Math.min(rr, R * 1.18)); g.stroke(); g.setLineDash([]);
        });
        // HUD
        var hy = duo ? 22 : api.safeTop + 44;
        if (D.land) {
          var lx = D.side / 2 + 8;
          U.text(g, 'Points ' + f.score, lx, api.safeTop + 90, 24, th.ink, 'center', 900);
          U.text(g, 'Combo ' + f.combo, lx, api.safeTop + 126, 17, th.soft, 'center', 800);
          for (var q = 0; q < LIVES; q++) { g.strokeStyle = q < f.lives ? '#FFD45A' : 'rgba(255,255,255,.2)'; g.lineWidth = 3; g.beginPath(); g.arc(lx + (q - 1) * 22, api.safeTop + 160, 7, 0, Math.PI * 2); g.stroke(); }
        } else {
          U.text(g, duo ? f.score : 'Points ' + f.score, duo ? W * .72 : Math.max(W * .33, 118), hy, duo ? 20 : 24, duo ? pc : th.ink, 'center', 900);
          if (duo) U.text(g, 'Combo ' + f.combo, W * .3, hy, 16, pc, 'center', 800);
          else U.text(g, 'Combo ' + f.combo, W * .74, hy, 17, th.soft, 'center', 800);
          for (var k2 = 0; k2 < LIVES; k2++) { var tx = W / 2 + (k2 - 1) * 20, ty = duo ? 22 : api.safeTop + 80; if (!duo) tx = W / 2 + (k2 - 1) * 20; g.strokeStyle = k2 < f.lives ? '#FFD45A' : 'rgba(255,255,255,.2)'; g.lineWidth = 3; g.beginPath(); g.arc(tx, ty, 6, 0, Math.PI * 2); g.stroke(); }
        }
        var line = f.over ? (f.done ? 'Last beat!' : 'Out of beats') : f.msgT > 0 ? f.msg : '';
        if (line) U.text(g, line, D.land ? D.cx : W / 2, Math.min(D.hh - (duo ? 6 : api.safeBottom + 22), D.cy + R * 1.2 + (duo ? 16 : 28)), duo ? 14 : 18, f.over || f.msg === 'Missed' || f.msg === 'Too early' || f.msg === 'Too late' ? '#FFB3A0' : '#FFE39A', 'center', 900);
      }
      return {
        debug: function () { return { duo: duo, over: over, plan: plan.slice(0, 80), f: F.map(function (f) { var D = field(f); return { t: f.t, score: f.score, lives: f.lives, combo: f.combo, over: f.over,  cx: D.cx, cy: D.cy, R: D.R, ripples: f.ripples.map(function (rp) { return { born: rp.born, travel: rp.travel, gold: rp.gold, judged: rp.judged, hit: rp.born + rp.travel }; }) }; }) }; },
        update: function (dt) { F.forEach(function (f) { step(f, dt); }); if (!duo && !over) api.music(Math.min(1, F[0].hits / 40)); },
        down: function (id, x, y) {
          if (over) return;
          var f = !duo ? F[0] : F[U.half.local(x, y, W, H).p - 1];
          tapField(f);
        },
        draw: function (g) {
          if (!duo) drawField(g, F[0]);
          else { [1, 2].forEach(function (p) { U.half.begin(g, p, W, H); drawField(g, F[p - 1]); U.half.end(g); }); U.divider(g, W, H, api.theme); }
        }
      };
    }
  });
})();
