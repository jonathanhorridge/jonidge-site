/* Game feel ("juice") for every minigame: screen shake, hit-stop, floating score pop-ups and graded haptics.
 * Pure state + drawing so it can be unit-tested in node. Original code. */
(function (root) {
  'use strict';
  // Graded haptics. `ms`/`pattern` drive navigator.vibrate on the web; `impact`/`note` drive @capacitor/haptics in the app.
  var HAPTICS = {
    light: { ms: 8, impact: 'LIGHT' },
    medium: { ms: 18, impact: 'MEDIUM' },
    heavy: { ms: 35, impact: 'HEAVY' },
    success: { pattern: [12, 50, 22], note: 'SUCCESS' },
    fail: { pattern: [40, 60, 40], note: 'ERROR' }
  };
  /** old api.buzz(ms) callers map onto the graded scale */
  function gradeFor(ms) { return ms == null || ms <= 12 ? 'light' : ms <= 25 ? 'medium' : 'heavy'; }
  var MAX_STOP = 0.12, MAX_SHAKE = 18, MAX_POPS = 24;

  function create(opt) {
    opt = opt || {};
    var rnd = opt.random || Math.random, reduced = !!opt.reducedMotion;
    var J = { mag: 0, dur: 0, t: 0, stop: 0, pops: [], ox: 0, oy: 0 };
    J.shake = function (mag, dur) {
      mag = Math.min(MAX_SHAKE, Math.max(0, +mag || 6)); if (reduced) mag *= 0.3;
      if (mag >= J.mag * (1 - J.t / (J.dur || 1))) { J.mag = mag; J.dur = Math.max(0.05, +dur || 0.25); J.t = 0; }
    };
    J.hitstop = function (sec) { J.stop = Math.min(MAX_STOP, Math.max(J.stop, +sec || 0.06)); };
    /** floating text; opt: {color, size, flip (draw upside-down for the far player), life, rise} */
    J.pop = function (text, x, y, o) {
      o = o || {}; if (J.pops.length >= MAX_POPS) J.pops.shift();
      J.pops.push({ text: String(text), x: x, y: y, t: 0, life: o.life || 0.9, color: o.color || '#fff', size: o.size || 26, flip: !!o.flip, rise: o.rise == null ? 46 : o.rise });
    };
    /** advance; returns the dt the game should simulate (0 while a hit-stop holds the frame) */
    J.step = function (dt) {
      var gdt = dt;
      if (J.stop > 0) { var used = Math.min(J.stop, dt); J.stop -= used; gdt = dt - used; if (J.stop > 1e-6) gdt = 0; }
      if (J.mag > 0) {
        J.t += dt; var k = 1 - J.t / J.dur;
        if (k <= 0) { J.mag = 0; J.ox = J.oy = 0; } else { var m = J.mag * k * k; J.ox = (rnd() * 2 - 1) * m; J.oy = (rnd() * 2 - 1) * m; }
      } else { J.ox = J.oy = 0; }
      for (var i = J.pops.length - 1; i >= 0; i--) { var p = J.pops[i]; p.t += dt; if (p.t >= p.life) J.pops.splice(i, 1); }
      return gdt;
    };
    J.draw = function (g, U) {
      for (var i = 0; i < J.pops.length; i++) {
        var p = J.pops[i], k = p.t / p.life, a = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3, s = k < 0.12 ? 0.6 + 4 * k : 1.08 - Math.min(0.08, (k - 0.12) * 0.3);
        var dy = p.rise * (1 - Math.pow(1 - Math.min(1, k * 1.6), 2));
        g.save(); g.globalAlpha = Math.max(0, a); g.translate(p.x, p.y + (p.flip ? dy : -dy)); if (p.flip) g.rotate(Math.PI); g.scale(s, s);
        g.lineWidth = Math.max(3, p.size / 6); g.strokeStyle = 'rgba(14,8,36,.75)'; g.font = (U ? U.font(p.size, 900) : '900 ' + p.size + 'px sans-serif');
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; var tx = root.MG_I18N ? root.MG_I18N.tr(p.text) : p.text; g.strokeText(tx, 0, 0); g.fillStyle = p.color; g.fillText(tx, 0, 0);
        g.restore();
      }
    };
    J.reset = function () { J.mag = J.stop = 0; J.ox = J.oy = 0; J.pops.length = 0; };
    return J;
  }
  /** round tension 0..1 for the reactive music: rises over the last stretch of a timed round and when a
   * score race is close to its goal (o: {left, total, scores:[a,b], goal, level}) */
  function tension(o) {
    o = o || {}; var t = 0;
    if (o.total > 0 && o.left != null) { var f = 1 - Math.max(0, o.left) / o.total; t = Math.max(t, f < 0.6 ? f * 0.4 : 0.24 + (f - 0.6) / 0.4 * 0.76); }
    if (o.scores && o.goal) { var a = o.scores[0] || 0, b = o.scores[1] || 0, hi = Math.max(a, b), near = hi / o.goal, close = 1 - Math.min(1, Math.abs(a - b) / Math.max(1, o.goal * 0.5));
      t = Math.max(t, Math.min(1, near * 0.6 + (near >= 0.5 ? close * 0.4 : 0))); }
    if (o.level != null) t = Math.max(t, Math.min(1, Math.max(0, o.level)));
    return Math.round(Math.min(1, Math.max(0, t)) * 100) / 100;
  }
  root.MG_JUICE = { create: create, tension: tension, HAPTICS: HAPTICS, gradeFor: gradeFor, MAX_STOP: MAX_STOP, MAX_SHAKE: MAX_SHAKE };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MG_JUICE;
})(typeof self !== 'undefined' ? self : this);
