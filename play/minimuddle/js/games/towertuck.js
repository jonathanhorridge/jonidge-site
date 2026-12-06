/* Tower Tuck (original): a block slides back and forth; tap to drop it on the stack. Overhang is trimmed off.
 * Perfect drops keep the full width and chain combos (no regrowth, so nothing ever overhangs). Solo score chase; one rewarded-video continue per round. */
(function () {
  'use strict';
  var U = MG_U;
  MG.logic.tower = {
    /** returns { w, x, cut } for dropping a block (x,w) on top (tx,tw); w<=0 means a miss */
    /** The placed block never extends past the block below: it keeps only the overlap. pieces = sliced-off parts. */
    /** perfect-snap tolerance: a few px, but never more than 15% of the top block (thin late stacks) */
    snapFor: function (snap, topW) { return Math.min(snap, topW * .15); },
    /** width the stack top and the next block get after a rewarded Continue: the widest of the last 5 placed blocks (the last good width),
     *  never a sliver (floor 35% of the base) and never wider than the base */
    continueWidth: function (widths, topW, base) { var best = topW; widths.slice(-5).forEach(function (w) { if (w > best) best = w; }); return Math.min(base, Math.max(best, base * .35, 48)); },
    drop: function (x, w, tx, tw, perfectPx) {
      var l = Math.max(x, tx), r = Math.min(x + w, tx + tw), ov = r - l;
      if (ov <= 0.5) return { x: x, w: 0, cut: w, perfect: false, miss: true, pieces: [{ x: x, w: w }] };
      if (Math.abs(x - tx) <= perfectPx && w >= tw - perfectPx) { var pw = Math.min(w, tw); return { x: tx, w: pw, cut: w - pw, perfect: true, pieces: w > tw ? [{ x: tx + tw, w: w - tw }] : [] }; }
      var pieces = []; if (x < l) pieces.push({ x: x, w: l - x }); if (x + w > r) pieces.push({ x: r, w: x + w - r });
      return { x: l, w: ov, cut: w - ov, perfect: false, pieces: pieces };
    }
  };
  MG.register({
    id: 'tower', name: 'Tower Tuck', color: '#D6A65C', duo: null, solo: 'score', soloNote: 'stack it high',
    tagline: 'Drop, trim, stack sky-high.',
    rules: ['A block slides back and forth above the tower.', 'Tap to drop it. Anything hanging past the block below is sliced off and falls.', 'Line it up perfectly to keep your width and build a combo.', 'Miss the tower completely and the round ends.'],
    icon: function (g, s) { var ws = [.6, .55, .5, .48, .42]; ws.forEach(function (w, i) { g.fillStyle = 'hsl(' + (20 + i * 28) + ',80%,62%)'; U.rr(g, s * (.5 - w / 2 + (i === 4 ? .08 : 0)), s * (.78 - i * .12), s * w, s * .11, s * .02); g.fill(); }); },
    create: function (api) {
      var W = api.W, H = api.H, BH = Math.max(24, Math.min(34, H * .036));
      var base = W * .62, stack = [{ x: (W - base) / 2, w: base, hue: 18 }], cur = null, cam = 0, camT = 0, debris = [], combo = 0, over = false, score = 0, flash = 0, flashTxt = '', dir = 1, speed = 170, lastW = base, nextW = null, SNAP = Math.max(4, W * .012);
      // GT P7: each run (and so each Muddle of the Day, which seeds api.rng from the date) gets its own colours, starting side and speed curve
      var R = api.rng, H0 = Math.floor(R() * 360), SP0 = 155 + Math.round(R() * 35), RAMP = 6 + R() * 2.2, SIDE = R() < .5 ? 1 : 0;
      function hue(i) { return (H0 + i * 17) % 360; }
      function spawn() { var top = stack[stack.length - 1]; dir = (stack.length + SIDE) % 2 ? 1 : -1; var w = nextW || top.w; nextW = null; cur = { x: dir > 0 ? -w * .3 : W - w * .7, w: w, hue: hue(stack.length) }; speed = Math.min(420, SP0 + stack.length * RAMP); }
      MG.logic.tower.lastRun = { hue: H0, speed: SP0, ramp: RAMP, side: SIDE }; stack[0].hue = H0;
      function yOf(i) { return H - api.safeBottom - 120 - i * BH + cam; }
      function drop() {
        if (!cur || over) return; var top = stack[stack.length - 1], r = MG.logic.tower.drop(cur.x, cur.w, top.x, top.w, MG.logic.tower.snapFor(SNAP, top.w)), y = yOf(stack.length);
        if (r.miss) { debris.push({ x: cur.x, y: y, w: cur.w, vy: 0, vx: dir * 60, rot: 0, hue: cur.hue, a: 1 }); cur = null; over = true; api.sfx('miss'); api.haptic('fail'); api.shake(12, .4);
          api.end({ score: score, title: score + (score === 1 ? ' block' : ' blocks'), detail: score >= 30 ? 'A towering effort!' : 'Tap right as the block lines up.', canContinue: true, coins: U.clamp(5 + score, 5, 45), delay: 900 }); return; }
        if (r.perfect) { combo++; api.sfx('perfect'); api.haptic(combo >= 3 ? 'medium' : 'light'); api.hitstop(.04); api.shake(2 + Math.min(6, combo), .15); api.popText(combo > 1 ? '×' + combo : '+1', r.x + r.w / 2, y - 26, { color: '#FFE39A', size: 24 + Math.min(14, combo * 2) }); flash = .8; flashTxt = combo > 1 ? 'Perfect ×' + combo : 'Perfect!';
          api.P.burst(r.x + r.w / 2, y, ['#fff', '#FFC94A'], 14, 160, api.effect === 'dot' ? 'star' : api.effect); }
        else { combo = 0; api.sfx('clack'); api.haptic('light'); api.shake(3, .12); api.popText('+1', r.x + r.w / 2, y - 26, { size: 22 });
          r.pieces.forEach(function (pc) { var left = pc.x < r.x; debris.push({ x: pc.x, y: y, w: pc.w, vy: -40, vx: (left ? -1 : 1) * 90, rot: 0, hue: cur.hue, a: 1 }); }); }
        stack.push({ x: r.x, w: r.w, hue: cur.hue }); lastW = r.w; score = stack.length - 1; camT = Math.max(0, (stack.length - 8) * BH); spawn();
      }
      return {
        tension: function () { return MG_JUICE.tension({ level: Math.min(1, score / 35) }); },
        debug: function () { return { stack: stack, cur: cur, debris: debris, over: over }; },   // read-only test hook (headless checks)
        start: spawn,
        onContinue: function () {
          over = false; debris = [];   // the sliced piece that was frozen mid-air is cleared
          var top = stack[stack.length - 1], gw = MG.logic.tower.continueWidth(stack.map(function (b) { return b.w; }), top.w, base);
          if (gw > top.w) { var c = top.x + top.w / 2; top.w = gw; top.x = U.clamp(c - gw / 2, 4, W - gw - 4); }   // restore the last good width instead of a sliver
          lastW = top.w; nextW = top.w; combo = 0; spawn(); api.sfx('perfect'); },
        update: function (dt) {
          cam = U.lerp(cam, camT, Math.min(1, dt * 6)); flash = Math.max(0, flash - dt);
          if (cur) { cur.x += dir * speed * dt; if (cur.x > W - cur.w * .7 && dir > 0) dir = -1; if (cur.x < -cur.w * .3 && dir < 0) dir = 1; }
          debris.forEach(function (d) { d.vy += 1400 * dt; d.y += d.vy * dt; d.x += d.vx * dt; d.rot += dt * 2.4 * Math.sign(d.vx || 1); d.a = Math.max(0, d.a - dt * .6); }); debris = debris.filter(function (d) { return d.y < H + 200 && d.a > 0; });
        },
        down: function () { drop(); },
        draw: function (g) {
          var t = api.theme;
          g.fillStyle = 'rgba(255,255,255,.06)'; for (var i = 0; i < 6; i++) { var cy = ((i * 211 + cam * .3) % (H + 100)) - 50; g.beginPath(); g.ellipse((i * 137) % W, cy, 60, 18, 0, 0, Math.PI * 2); g.fill(); }
          g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, yOf(0) + BH, W, H);
          function block(x, y, w, h, hu) { g.fillStyle = 'hsl(' + hu + ',78%,52%)'; g.fillRect(x, y + h - 6, w, 6); g.fillStyle = 'hsl(' + hu + ',82%,63%)'; g.fillRect(x, y, w, h - 6); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y, w, 4); }
          stack.forEach(function (b, i) { var y = yOf(i); if (y > H + BH || y < -BH) return; block(b.x, y, b.w, BH, b.hue); });
          if (cur) block(cur.x, yOf(stack.length), cur.w, BH, cur.hue);
          debris.forEach(function (d) { g.save(); g.globalAlpha = d.a; g.translate(d.x + d.w / 2, d.y + BH / 2); g.rotate(d.rot); block(-d.w / 2, -BH / 2, d.w, BH, d.hue); g.restore(); });
          U.text(g, score, W / 2, api.safeTop + 70, 64, t.ink, 'center', 900);
          if (api.best != null) U.text(g, 'Best ' + api.best, W / 2, api.safeTop + 112, 15, t.soft, 'center', 800);
          if (flash > 0) { g.globalAlpha = Math.min(1, flash * 2); U.text(g, flashTxt, W / 2, api.safeTop + 150, 26, t.gold, 'center', 900); g.globalAlpha = 1; }
          if (score === 0 && cur) U.text(g, 'Tap to drop', W / 2, H - api.safeBottom - 50, 18, t.soft, 'center', 800);
        }
      };
    }
  });
})();
