/* Pop Parade (original): balloons drift up; pop ONLY the colour on your banner. Pops in quick succession build a chain
 * bonus, a wrong colour costs 2 and breaks the chain. The banner colour changes every few seconds. 45 s.
 * Split screen: each player has their own balloons (same parade, fair) and their own banner colour. */
(function () {
  'use strict';
  var U = MG_U, COLS = [['#FF6F91', 'pink'], ['#FFC94A', 'yellow'], ['#4FD1E8', 'blue'], ['#6BCB77', 'green'], ['#B57CFF', 'purple']], TIME = 45;
  MG.register({
    id: 'pop', name: 'Pop Parade', color: '#D841A2', duo: 'split', solo: 'score', soloNote: 'beat your best', batch: 3,
    tagline: 'Pop only your colour.',
    modes: [{ id: 'classic', name: 'Classic', note: 'Pop only your colour. Quick pops in a row add a chain bonus.' },
      { id: 'windy', name: 'Windy day', note: 'Gusts blow the balloons sideways. Watch the arrow and lead your taps!' ,
        rules: ['Pop only balloons in your banner colour.', 'Gusts blow the balloons sideways: watch the arrow and lead your taps.', 'Right colour: +1, and quick pops in a row add a chain bonus.', 'Wrong colour: −2 and the chain breaks.'] }],
    rules: ['Balloons float up. Your banner shows which colour to pop.', 'Right colour: +1, and quick pops in a row add a chain bonus.', 'Wrong colour: −2 and the chain breaks.', 'The banner colour changes every few seconds. 45 seconds.'],
    icon: function (g, s) { [[.32, .45, 0], [.55, .35, 2], [.7, .55, 1]].forEach(function (b) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = s * .015; g.beginPath(); g.moveTo(s * b[0], s * (b[1] + .13)); g.lineTo(s * b[0], s * (b[1] + .3)); g.stroke(); g.fillStyle = COLS[b[2]][0]; g.beginPath(); g.ellipse(s * b[0], s * b[1], s * .11, s * .14, 0, 0, Math.PI * 2); g.fill(); }); },
    create: function (api) {
      var W = api.W, H = api.H, duo = api.duo, R0 = api.rng, time = TIME, over = false;
      var players = duo ? [1, 2] : [1], fieldH = duo ? H / 2 : H - api.safeTop - api.safeBottom - 120, fieldTop = duo ? 0 : api.safeTop + 120;
      var st = {}, spawnT = 0, br = Math.min(W * .085, 36), seq = U.rng(Math.floor(R0() * 1e9));
      players.forEach(function (p) { st[p] = { score: 0, chain: 0, lastPop: -9, target: (p === 1 ? 0 : 2), tT: 7, warn: 0, balloons: [], pops: [] }; });
      var windy = api.gmode === 'windy', gust = { next: 3, t: 0, dir: 1, dur: 0, on: false }, WARN = .8;
      function wind(dt) {   // Windy day: a warned gust every few seconds pushes every balloon the same way (bouncing off the edges)
        if (!windy) return; if (!gust.on) { gust.next -= dt; if (gust.next <= 0) { gust.on = true; gust.t = 0; gust.dur = 1.4 + seq() * .8; api.sfx('whoosh'); } }
        else { gust.t += dt; if (gust.t >= gust.dur) { gust.on = false; gust.next = 2.6 + seq() * 2.4; gust.dir = seq() < .5 ? -1 : 1; } }
        var f = gust.on ? Math.sin(Math.PI * Math.min(1, gust.t / gust.dur)) * (150 + (TIME - time) * 2.5) * gust.dir : 0; if (!f) return;
        players.forEach(function (p) { st[p].balloons.forEach(function (b) { if (b.popped) return; b.x += f * dt; if (b.x < br) { b.x = br; } if (b.x > W - br) { b.x = W - br; } }); });
      }
      function newTarget(S, p) { var n; do { n = Math.floor(R0() * COLS.length); } while (n === S.target); S.target = n; S.tT = 6 + R0() * 3; api.sfx('chime', n); }
      function spawn() { var x = br + seq() * (W - br * 2), c = Math.floor(seq() * COLS.length), v = 70 + seq() * 50 + (TIME - time) * 2.2, wob = seq() * 6;
        players.forEach(function (p) { var S = st[p]; if (seq() < .4) c = S.target; S.balloons.push({ x: x, y: fieldH + br * 1.6, c: c, v: v, wob: wob, popped: 0 }); }); }
      function tap(p, x, y) { var S = st[p], hit = null;
        for (var i = S.balloons.length - 1; i >= 0; i--) { var b = S.balloons[i]; if (!b.popped && U.dist(x, y, b.x, b.y) < br * 1.15) { hit = b; break; } }
        if (!hit) return; hit.popped = .001; var good = hit.c === S.target, tNow = TIME - time;
        if (good) { S.chain = tNow - S.lastPop < 1.1 ? S.chain + 1 : 1; S.lastPop = tNow; var pts = 1 + Math.floor((S.chain - 1) / 3); S.score += pts; S.pops.push({ x: hit.x, y: hit.y, t: 0, txt: '+' + pts + (S.chain >= 4 ? ' chain ' + S.chain : ''), c: '#FFC94A' }); api.sfx('pop'); api.haptic(S.chain >= 4 ? 'medium' : 'light'); if (S.chain >= 4) api.shake(2 + Math.min(4, S.chain * .3), .1); }
        else { S.chain = 0; S.score = Math.max(0, S.score - 2); S.pops.push({ x: hit.x, y: hit.y, t: 0, txt: '−2', c: '#FF6F61' }); api.sfx('bad'); api.haptic('heavy'); api.shake(7, .22); }
        return { good: good, b: hit }; }
      return {
        tension: function () { return MG_JUICE.tension({ left: time, total: TIME }); },
        debug: function () { return { st: st, time: time, br: br, fieldTop: fieldTop, duo: duo, windy: windy, gust: gust }; },
        update: function (dt) {
          if (over) return; time -= dt; wind(dt); spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = U.lerp(.55, .3, 1 - time / TIME); }
          players.forEach(function (p) { var S = st[p]; S.tT -= dt; if (S.tT <= 0) newTarget(S, p);
            S.balloons.forEach(function (b) { b.y -= b.v * dt; if (b.popped) b.popped += dt; }); S.balloons = S.balloons.filter(function (b) { return b.y > -br * 3 && b.popped < .25; });
            S.pops.forEach(function (q) { q.t += dt; }); S.pops = S.pops.filter(function (q) { return q.t < .8; }); });
          if (time <= 0) { time = 0; over = true;
            if (duo) { var a = st[1].score, c = st[2].score; api.end({ winner: a > c ? 1 : c > a ? 2 : 0, detail: a + ' – ' + c + ' points', delay: 700 }); }
            else api.end({ score: st[1].score, title: U.pl(st[1].score, 'point'), detail: 'Chains of 4+ add bonus points.', coins: U.clamp(st[1].score, 5, 45), delay: 700 }); }
        },
        down: function (id, x, y) {
          if (over) return;
          if (duo) { var loc = U.half.local(x, y, W, H); tap(loc.p, loc.x, loc.y); }   // half-local coords == field coords (y=0 at the divider, H/2 at the player's edge)
          else tap(1, x, y - fieldTop);
        },
        draw: function (g) {
          var t = api.theme;
          function field(p, flipped) {
            var S = st[p], tc = COLS[S.target];
            if (windy && (gust.on || gust.next < WARN)) { var wa = gust.on ? .35 : .2 + .2 * Math.sin(Date.now() / 60), wy = fieldH * .42; g.globalAlpha = wa; g.fillStyle = '#E8F4FF'; g.save(); g.translate(W / 2, wy); g.scale(gust.dir, 1);
              g.beginPath(); g.moveTo(-W * .3, -10); g.lineTo(W * .12, -10); g.lineTo(W * .12, -30); g.lineTo(W * .3, 0); g.lineTo(W * .12, 30); g.lineTo(W * .12, 10); g.lineTo(-W * .3, 10); g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1;
              U.text(g, gust.on ? 'Gust!' : 'Wind coming…', W / 2, wy + 46, 16, '#E8F4FF', 'center', 900); }
            S.balloons.forEach(function (b) { var k = b.popped ? 1 + b.popped * 4 : 1, a = b.popped ? 1 - b.popped * 4 : 1, x = b.x + Math.sin(b.y / 40 + b.wob) * 6; if (a <= 0) return;
              g.globalAlpha = a; g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, b.y + br * 1.2); g.quadraticCurveTo(x + 6, b.y + br * 1.7, x, b.y + br * 2.3); g.stroke();
              g.fillStyle = COLS[b.c][0]; g.beginPath(); g.ellipse(x, b.y, br * k, br * 1.18 * k, 0, 0, Math.PI * 2); g.fill();
              g.beginPath(); g.moveTo(x - 5, b.y + br * 1.24); g.lineTo(x + 5, b.y + br * 1.24); g.lineTo(x, b.y + br * 1.1); g.fill();
              g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(x - br * .35, b.y - br * .45, br * .18, br * .3, -.4, 0, Math.PI * 2); g.fill(); U.pat(g, b.c, x, b.y + br * .1, br * k); g.globalAlpha = 1; });
            S.pops.forEach(function (q) { g.globalAlpha = 1 - q.t / .8; U.text(g, q.txt, q.x, q.y - q.t * 50, 22, q.c, 'center', 900); g.globalAlpha = 1; });
            // banner: always at the player's own side (bottom of their view)
            var by = fieldH - 50, warn = S.tT < 1.2 && Math.floor(S.tT * 6) % 2;
            g.fillStyle = 'rgba(14,8,36,.78)'; U.rr(g, 12, by, W - 24, 42, 21); g.fill(); g.fillStyle = tc[0]; g.beginPath(); g.ellipse(40, by + 21, 12, 15, 0, 0, Math.PI * 2); g.fill(); U.pat(g, S.target, 40, by + 22, 13);
            U.text(g, (warn ? 'changing… ' : 'Pop ') + tc[1], 64, by + 21, 17, warn ? t.soft : tc[0], 'left', 900);
            U.text(g, S.score, W - 76, by + 21, 22, p === 1 ? U.P1 : U.P2, 'center', 900); U.text(g, Math.ceil(time) + 's', W - 34, by + 21, 14, t.soft, 'center', 800);
            if (S.chain >= 2) U.text(g, 'chain ' + S.chain, W / 2 + 40, by + 21, 13, t.gold, 'center', 800);
          }
          if (duo) { for (var p = 1; p <= 2; p++) { g.save(); if (p === 2) { g.translate(W, H / 2); g.rotate(Math.PI); } else g.translate(0, H / 2); g.beginPath(); g.rect(0, 0, W, H / 2); g.clip();
              g.fillStyle = p === 1 ? U.P1 : U.P2; g.globalAlpha = .07; g.fillRect(0, 0, W, H / 2); g.globalAlpha = 1; field(p); g.restore(); } U.divider(g, W, H, t); }
          else { g.save(); g.translate(0, fieldTop); g.beginPath(); g.rect(0, -fieldTop, W, fieldH + fieldTop); g.clip(); field(1); g.restore();
            U.text(g, 'Score ' + st[1].score, W / 2, api.safeTop + 50, 30, t.ink, 'center', 900); if (api.best != null) U.text(g, 'Best ' + api.best, W / 2, api.safeTop + 84, 14, t.soft, 'center', 800); }
        }
      };
    }
  });
})();
