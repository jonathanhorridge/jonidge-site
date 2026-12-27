/* Dewsnatch (original catching arcade game): dewdrops slip off the leaves overhead and fall. Slide a little cup to catch them.
 * Golden dewdrops are worth 3. Prickly burrs fall too: a burr in the cup spills 5 drops and breaks the catch streak.
 * Catching drops one after another builds a streak that adds bonus points. 45 seconds.
 * Solo: beat your best. 2 players: split screen, each with their own shower; most points wins.
 * Leaves, drops, burrs and cups drawn in code. */
(function () {
  'use strict';
  var U = MG_U, TIME = 45;
  var L = MG.logic.dew = {
    /** spawn gap (s) and fall speed factor at time t */
    gap: function (t) { return Math.max(.32, .85 - t * .011); },
    speed: function (t, hh) { return hh * (.42 + Math.min(.38, t * .0085)); },
    burrChance: function (t) { return Math.min(.34, .08 + t * .006); }
  };
  function drop(g, x, y, r, gold) {
    g.fillStyle = gold ? '#FFD45A' : '#BDEBFF';
    g.beginPath(); g.moveTo(x, y - r * 1.5); g.quadraticCurveTo(x + r * 1.05, y - r * .1, x + r, y + r * .3); g.arc(x, y + r * .3, r, 0, Math.PI); g.quadraticCurveTo(x - r * 1.05, y - r * .1, x, y - r * 1.5); g.fill();
    g.fillStyle = 'rgba(255,255,255,.8)'; U.circle(g, x - r * .3, y + r * .35, r * .25); g.fill();
    if (gold) { g.strokeStyle = '#B8860B'; g.lineWidth = 1.5; g.stroke(); }
  }
  function burr(g, x, y, r) {
    g.strokeStyle = '#8A6A3A'; g.lineWidth = 2;
    for (var k = 0; k < 10; k++) { var a = k * Math.PI / 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45); g.stroke(); }
    g.fillStyle = '#A9844A'; U.circle(g, x, y, r); g.fill(); g.fillStyle = '#C9A56A'; U.circle(g, x - r * .3, y - r * .3, r * .35); g.fill();
  }
  function cup(g, x, y, w, h, c) {
    g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, x - w / 2 + 2, y + 3, w, h, 8); g.fill();
    var gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#F4E3C1'); gr.addColorStop(1, '#C9A36A');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w * .36, y + h); g.lineTo(x - w * .36, y + h); g.closePath(); g.fill();
    g.strokeStyle = c; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#8FD0F0'; g.beginPath(); g.ellipse(x, y, w / 2, h * .18, 0, 0, Math.PI * 2); g.fill();
  }
  MG.register({
    id: 'dew', hintY: .6, name: 'Dewsnatch', color: '#FF4FD8', duo: 'split', solo: 'score', soloNote: '45 seconds', batch: 6,
    tagline: 'Catch the dewdrops, dodge the burrs.',
    rules: ['Slide your finger to move the cup.', 'Catch falling dewdrops. Golden dewdrops are worth 3.', 'A burr in the cup spills 5 drops and breaks your streak.', 'Catch drops one after another to build a streak with bonus points.', '45 seconds. 2 players: split screen, most points wins.'],
    icon: function (g, s) {
      g.fillStyle = '#5DAA55'; g.beginPath(); g.ellipse(s * .5, s * .14, s * .36, s * .08, 0, 0, Math.PI * 2); g.fill();
      drop(g, s * .32, s * .38, s * .07, false); drop(g, s * .62, s * .3, s * .07, true); burr(g, s * .78, s * .52, s * .06);
      cup(g, s * .45, s * .66, s * .4, s * .2, U.P1);
    },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, rnd = api.rng;
      var time = TIME, over = false, started = false;
      function mk(p) {
        var hh = duo ? H / 2 : H;
        var f = { p: p, hh: hh, score: 0, streak: 0, best: 0, items: [], parts: [], next: .6, cx: W / 2, target: W / 2, shake: 0, msg: '', msgT: 0, caught: 0 };
        f.cw = W * (duo ? .22 : .24); f.ch = duo ? 22 : 30; f.cy = hh - (duo ? 30 : api.safeBottom + 64);
        f.top = duo ? 36 : api.safeTop + 90;
        return f;
      }
      var F = duo ? [mk(1), mk(2)] : [mk(1)];
      // P1 (Batch 6 QA): on narrow solo screens the left HUD label starts at x >= 62, clear of the pause button (left 12, 44 wide)
      function hudLeft(g, s, cx, y, size, col) {
        if (duo) { U.text(g, s, cx, y, size, col, 'center', 900); return; }
        var out = (typeof MG_I18N !== 'undefined' && MG_I18N.tr) ? MG_I18N.tr(s) : s;
        g.font = U.font(size, 900); var w = g.measureText(out).width;
        if (cx - w / 2 < 62) U.text(g, s, 62, y, size, col, 'left', 900); else U.text(g, s, cx, y, size, col, 'center', 900);
      }
      function spawn(f) {
        var t = TIME - time, burrIt = rnd() < L.burrChance(t), gold = !burrIt && rnd() < .12;
        f.items.push({ x: 24 + rnd() * (W - 48), y: f.top - 10, kind: burrIt ? 'burr' : gold ? 'gold' : 'drop', vy: L.speed(t, f.hh) * (.9 + rnd() * .25), sway: rnd() * 6 });
        f.next = L.gap(t) * (.75 + rnd() * .5);
      }
      function pop(f, x, y, c, n) { for (var k = 0; k < n; k++) f.parts.push({ x: x, y: y, vx: (rnd() - .5) * 200, vy: -rnd() * 160, t: 0, c: c }); }
      function step(f, dt) {
        f.parts.forEach(function (q) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 400 * dt; }); f.parts = f.parts.filter(function (q) { return q.t < .5; });
        if (f.msgT > 0) f.msgT -= dt;
        if (f.shake > 0) f.shake -= dt;
        if (over) return;
        f.cx += (f.target - f.cx) * Math.min(1, dt * 24); f.cx = U.clamp(f.cx, f.cw / 2 + 4, W - f.cw / 2 - 4);
        f.next -= dt; if (f.next <= 0) spawn(f);
        for (var i = f.items.length - 1; i >= 0; i--) {
          var it = f.items[i]; it.y += it.vy * dt; it.x += Math.sin(it.y / 40 + it.sway) * 12 * dt;
          var r = it.kind === 'burr' ? 13 : 10;
          if (it.y + r >= f.cy && it.y - r <= f.cy + f.ch && Math.abs(it.x - f.cx) < f.cw / 2 + r * .4) {
            f.items.splice(i, 1);
            if (it.kind === 'burr') { f.score = Math.max(0, f.score - 5); f.streak = 0; f.shake = .3; f.msg = 'Burr! −5'; f.msgT = 1; api.sfx('bad'); api.haptic('medium'); if (!duo) api.shake(6, .2); pop(f, it.x, f.cy, '#A9844A', 8); }
            else {
              f.streak++; f.best = Math.max(f.best, f.streak); f.caught++;
              var pts = (it.kind === 'gold' ? 3 : 1) + Math.floor(f.streak / 5);
              f.score += pts; api.sfx(it.kind === 'gold' ? 'coin' : 'drop'); api.haptic('light');
              pop(f, it.x, f.cy, it.kind === 'gold' ? '#FFD45A' : '#BDEBFF', 6);
              if (!duo && (it.kind === 'gold' || f.streak % 5 === 0)) api.popText('+' + pts + (f.streak % 5 === 0 ? ' · streak ' + f.streak : ''), f.cx, f.cy - 26, { color: '#FFE39A', size: 18 });
            }
            continue;
          }
          if (it.y - r > f.hh) { f.items.splice(i, 1); if (it.kind !== 'burr') f.streak = 0; }
        }
      }
      function drawField(g, f) {
        var th = api.theme, pc = f.p === 1 ? U.P1 : U.P2;
        g.save(); if (f.shake > 0) g.translate((rnd() - .5) * 6, 0);
        // leafy canopy
        g.fillStyle = '#4E9448'; for (var k = 0; k < 7; k++) { g.beginPath(); g.ellipse(W * (k + .5) / 7, f.top - 26, W / 9, 22, 0, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#6BB85E'; for (k = 0; k < 7; k++) { g.beginPath(); g.ellipse(W * (k + .5) / 7 - 6, f.top - 32, W / 12, 14, 0, 0, Math.PI * 2); g.fill(); }
        f.items.forEach(function (it) { if (it.kind === 'burr') burr(g, it.x, it.y, 11); else drop(g, it.x, it.y, 9, it.kind === 'gold'); });
        f.parts.forEach(function (q) { g.globalAlpha = 1 - q.t / .5; g.fillStyle = q.c; U.circle(g, q.x, q.y, 3.5); g.fill(); }); g.globalAlpha = 1;
        cup(g, f.cx, f.cy, f.cw, f.ch, pc);
        g.restore();
        var hy = duo ? 22 : api.safeTop + 42;
        hudLeft(g, duo ? String(f.score) : 'Points ' + f.score, W * .26, hy, duo ? 20 : 24, duo ? pc : th.ink);   // P1: at 320 the label starts right of the pause button
        U.text(g, Math.ceil(time) + ' s', W * .74, hy, duo ? 20 : 24, time < 6 ? '#FFB3A0' : th.soft, 'center', 900);
        if (f.streak >= 3) U.text(g, 'Streak ' + f.streak, W / 2, duo ? 22 : api.safeTop + 74, duo ? 14 : 16, '#FFE39A', 'center', 800);
        if (f.msgT > 0) U.text(g, f.msg, f.cx, f.cy - 30, 18, '#FFB3A0', 'center', 900);
      }
      return {
        tension: function () { return MG_JUICE.tension({ timeLeft: time, timeTotal: TIME }); },
        debug: function () { return { duo: duo, over: over, time: time, f: F.map(function (f) { return { score: f.score, streak: f.streak, cx: f.cx, cy: f.cy, cw: f.cw, items: f.items.map(function (it) { return { x: it.x, y: it.y, kind: it.kind }; }), caught: f.caught }; }) }; },
        update: function (dt) {
          if (!over) { time -= dt; if (time <= 0) { time = 0; over = true;
            if (!duo) { var s = F[0]; api.end({ score: s.score, title: U.pl(s.score, 'point'), detail: '{0} drops caught · best streak {1}'.replace('{0}', s.caught).replace('{1}', s.best), coins: U.clamp(8 + s.score / 4, 8, 45), delay: 700 }); }
            else { var a = F[0].score, b = F[1].score, w = a > b ? 1 : b > a ? 2 : 0; if (w) api.celebrate(W / 2, H / 2, w === 1 ? U.P1 : U.P2); api.end({ winner: w, detail: '{0} – {1} points'.replace('{0}', a).replace('{1}', b), delay: 700 }); } } }
          F.forEach(function (f) { step(f, dt); });
        },
        down: function (id, x, y) {
          if (over) return;
          if (!duo) { F[0].target = x; return; }
          var loc = U.half.local(x, y, W, H); F[loc.p - 1].target = loc.x;
        },
        move: function (id, x, y) {
          if (over) return;
          if (!duo) { F[0].target = x; return; }
          var loc = U.half.local(x, y, W, H); F[loc.p - 1].target = loc.x;
        },
        draw: function (g) {
          if (!duo) { drawField(g, F[0]); if (api.best != null) U.text(g, 'Best ' + api.best, W * .74, api.safeTop + 68, 14, api.theme.soft, 'center', 700); }
          else { [1, 2].forEach(function (p) { U.half.begin(g, p, W, H); drawField(g, F[p - 1]); U.half.end(g); }); U.divider(g, W, H, api.theme); }
        }
      };
    }
  });
})();
