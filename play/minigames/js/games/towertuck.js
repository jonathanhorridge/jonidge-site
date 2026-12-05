/* Tower Tuck (original): a block slides back and forth; tap to drop it on the stack. Overhang is trimmed off.
 * Perfect drops chain combos and win back width. Solo score chase; one rewarded-video continue per round. */
(function () {
  'use strict';
  var U = MG_U;
  MG.logic.tower = {
    /** returns { w, x, cut } for dropping a block (x,w) on top (tx,tw); w<=0 means a miss */
    drop: function (x, w, tx, tw, perfectPx) {
      if (Math.abs(x - tx) <= perfectPx) return { x: tx, w: tw, cut: 0, perfect: true };
      var l = Math.max(x, tx), r = Math.min(x + w, tx + tw); return { x: l, w: r - l, cut: w - (r - l), perfect: false };
    }
  };
  MG.register({
    id: 'tower', name: 'Tower Tuck', color: '#E08E3C', duo: null, solo: 'score', soloNote: 'stack it high',
    tagline: 'Drop, trim, stack sky-high.',
    rules: ['A block slides back and forth above the tower.', 'Tap to drop it. Any overhang is trimmed off.', 'Line it up perfectly to keep your width and build a combo.', 'Miss the tower completely and the round ends.'],
    icon: function (g, s) { var ws = [.6, .55, .5, .48, .42]; ws.forEach(function (w, i) { g.fillStyle = 'hsl(' + (20 + i * 28) + ',80%,62%)'; U.rr(g, s * (.5 - w / 2 + (i === 4 ? .08 : 0)), s * (.78 - i * .12), s * w, s * .11, s * .02); g.fill(); }); },
    create: function (api) {
      var W = api.W, H = api.H, BH = Math.max(24, Math.min(34, H * .036));
      var base = W * .62, stack = [{ x: (W - base) / 2, w: base, hue: 18 }], cur = null, cam = 0, camT = 0, debris = [], combo = 0, over = false, score = 0, flash = 0, flashTxt = '', dir = 1, speed = 170, lastW = base;
      function hue(i) { return (18 + i * 17) % 360; }
      function spawn() { var top = stack[stack.length - 1]; dir = stack.length % 2 ? 1 : -1; cur = { x: dir > 0 ? -top.w * .3 : W - top.w * .7, w: top.w, hue: hue(stack.length) }; speed = Math.min(420, 170 + stack.length * 7); }
      function yOf(i) { return H - api.safeBottom - 120 - i * BH + cam; }
      function drop() {
        if (!cur || over) return; var top = stack[stack.length - 1], r = MG.logic.tower.drop(cur.x, cur.w, top.x, top.w, 5);
        if (r.w <= 0) { debris.push({ x: cur.x, y: yOf(stack.length), w: cur.w, vy: 0, vx: dir * 60, rot: 0, hue: cur.hue }); cur = null; over = true; api.sfx('miss'); api.buzz(40);
          api.end({ score: score, title: score + (score === 1 ? ' block' : ' blocks'), detail: score >= 30 ? 'A towering effort!' : 'Tap right as the block lines up.', canContinue: true, coins: U.clamp(5 + score, 5, 45), delay: 700 }); return; }
        if (r.perfect) { combo++; api.sfx('perfect'); api.buzz(14); flash = .8; flashTxt = combo > 1 ? 'Perfect ×' + combo : 'Perfect!';
          if (combo >= 3) { var grow = Math.min(12, base - r.w); r.x -= grow / 2; r.w += grow; }
          api.P.burst(r.x + r.w / 2, yOf(stack.length), ['#fff', '#FFC94A'], 14, 160, api.effect === 'dot' ? 'star' : api.effect); }
        else { combo = 0; api.sfx('clack'); var cx = cur.x < top.x ? cur.x : r.x + r.w; debris.push({ x: cx, y: yOf(stack.length), w: r.cut, vy: 0, vx: (cur.x < top.x ? -1 : 1) * 80, rot: 0, hue: cur.hue }); }
        stack.push({ x: r.x, w: r.w, hue: cur.hue }); lastW = r.w; score = stack.length - 1; camT = Math.max(0, (stack.length - 8) * BH); spawn();
      }
      return {
        start: spawn,
        onContinue: function () { over = false; var top = stack[stack.length - 1]; top.w = Math.max(top.w, 40); spawn(); api.sfx('perfect'); },
        update: function (dt) {
          cam = U.lerp(cam, camT, Math.min(1, dt * 6)); flash = Math.max(0, flash - dt);
          if (cur) { cur.x += dir * speed * dt; if (cur.x > W - cur.w * .7 && dir > 0) dir = -1; if (cur.x < -cur.w * .3 && dir < 0) dir = 1; }
          debris.forEach(function (d) { d.vy += 1400 * dt; d.y += d.vy * dt; d.x += d.vx * dt; d.rot += dt * 2 * Math.sign(d.vx || 1); }); debris = debris.filter(function (d) { return d.y < H + 200; });
        },
        down: function () { drop(); },
        draw: function (g) {
          var t = api.theme;
          g.fillStyle = 'rgba(255,255,255,.06)'; for (var i = 0; i < 6; i++) { var cy = ((i * 211 + cam * .3) % (H + 100)) - 50; g.beginPath(); g.ellipse((i * 137) % W, cy, 60, 18, 0, 0, Math.PI * 2); g.fill(); }
          g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, yOf(0) + BH, W, H);
          function block(x, y, w, h, hu) { g.fillStyle = 'hsl(' + hu + ',78%,52%)'; g.fillRect(x, y + h - 6, w, 6); g.fillStyle = 'hsl(' + hu + ',82%,63%)'; g.fillRect(x, y, w, h - 6); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y, w, 4); }
          stack.forEach(function (b, i) { var y = yOf(i); if (y > H + BH || y < -BH) return; block(b.x, y, b.w, BH, b.hue); });
          if (cur) block(cur.x, yOf(stack.length), cur.w, BH, cur.hue);
          debris.forEach(function (d) { g.save(); g.translate(d.x + d.w / 2, d.y + BH / 2); g.rotate(d.rot); block(-d.w / 2, -BH / 2, d.w, BH, d.hue); g.restore(); });
          U.text(g, score, W / 2, api.safeTop + 70, 64, t.ink, 'center', 900);
          if (api.best != null) U.text(g, 'Best ' + api.best, W / 2, api.safeTop + 112, 15, t.soft, 'center', 800);
          if (flash > 0) { g.globalAlpha = Math.min(1, flash * 2); U.text(g, flashTxt, W / 2, api.safeTop + 150, 26, t.gold, 'center', 900); g.globalAlpha = 1; }
          if (score === 0 && cur) U.text(g, 'Tap to drop', W / 2, H - api.safeBottom - 50, 18, t.soft, 'center', 800);
        }
      };
    }
  });
})();
