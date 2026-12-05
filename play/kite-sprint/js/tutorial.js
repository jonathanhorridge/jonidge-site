/* Guided first flight (about 20 s of flying): a short hand-made course plus a step-by-step coach. It is NOT a daily
 * course: it has its own fixed layout, pays nothing, saves no ghost and never touches the seeded daily generator or the sim.
 * Each step waits for the player to do the thing (hold, release, take a ring, ride an updraft, …) and only then moves on;
 * a timeout is a fallback, not the main path. The kite starts already in the air, with no countdown. */
(function (root) {
  'use strict';
  var S = root.KCSim || (typeof require === 'function' ? require('./sim.js') : null);

  var START_Y = 520;          // mid-air (ground is 1440); the daily course still starts at 740
  var LENGTH = 4800;          // ~16–22 s at typical tutorial speeds (cruise is 300)

  function course() {
    var F = [], id = 0;
    function ring(x, y) { F.push({ type: 'ring', id: id++, x: x, y: y, r: 38, x0: x - 188, x1: x + 188 }); }
    function storm(x, y, r) { F.push({ type: 'storm', x: x, y: y, r: r, period: 2.8, phase: 0.4, x0: x - r - 150, x1: x + r + 150 }); }
    function sorted() {
      F.forEach(function (f) { if (f.x0 == null) { f.x0 = f.x - (f.r || 0) - 150; f.x1 = f.x + (f.r || 0) + 150; } });
      F.sort(function (a, b) { return a.x0 - b.x0; }); F.forEach(function (f, i) { f.id = i; });
    }
    // 1) a close trio of rings to learn hold / release on
    ring(900, 560); ring(1040, 500); ring(1180, 560);
    // 2) a warm updraft with rings above it
    F.push({ type: 'updraft', id: 0, x0: 1550, x1: 1800, top: 280, power: 2300 });
    ring(1950, 440); ring(2080, 400); ring(2210, 440);
    // 3) a storm cloud high in the sky (fly under it) so the player can tell it from an updraft
    storm(2500, 260, 90);
    // 4) a tailwind, then a headwind
    F.push({ type: 'gust', id: 0, x0: 3000, x1: 3600, y0: 480, y1: 780, power: 360 });
    ring(3150, 600); ring(3300, 600); ring(3450, 600);
    F.push({ type: 'gust', id: 0, x0: 3800, x1: 4300, y0: 360, y1: 640, power: -300 });
    ring(3900, 720); ring(4100, 780);
    sorted();
    return { seed: 'tutorial', version: S.VERSION, length: LENGTH, theme: S.THEMES[0], features: F, tutorial: true };
  }

  var STEPS = [
    { id: 'hold', at: 0, title: 'Hold to rise', text: 'Press and hold anywhere. Your kite is already in the air — it climbs while you hold.', min: 0.35, max: 6, done: function (c) { return c.heldT >= 0.4; } },
    { id: 'release', at: 0, title: 'Let go to dive', text: 'Release and the kite swoops down and gains speed.', min: 0.4, max: 6, done: function (c) { return c.heldT >= 0.4 && !c.g.hold && c.g.s.vy > 60; } },
    { id: 'ring', at: 500, title: 'Fly through the rings', text: 'Steer through a ring. Every ring gives a speed boost and is worth 2 rings in your wallet.', min: 0.8, max: 20, done: function (c) { return c.g.s.rings >= 1; } },
    { id: 'updraft', at: 1300, title: 'Updrafts lift you for free', text: 'Steer into the golden column of rising arrows. You climb without holding.', min: 0.6, max: 7, done: function (c) { return c.g.s.ups >= 1 || c.g.s.inUp; } },
    { id: 'speed', at: 2100, title: 'Watch your speed', arrow: true, text: 'Climbing costs speed. Short taps keep your speed; a long hold makes the kite sag.', min: 2.2, max: 3.2, done: function () { return false; } },
    { id: 'wind', at: 2850, title: 'Wind and storms', text: 'White arrows push you forward. Grey arrows slow you. Dark storm clouds rain down — fly under them, not through them.', min: 1.2, max: 5, done: function (c) { return c.g.s.inGust !== 0; } },
    { id: 'finish', at: 4000, title: 'Almost there!', text: 'Fly on to the finish line.', min: 0, max: 99, done: function (c) { return c.g.s.finished || c.g.s.x >= 4700; } }
  ];

  /** Coach: call update(game, dt) every frame; it shows / hides the prompt card in `host`. */
  function Coach(host, onSkip) {
    this.i = 0; this.t = 0; this.heldT = 0; this.shownAt = null; this.host = host; this.onSkip = onSkip; this.g = null; this.finished = false;
    host.innerHTML = '<div class="tut" id="tut" hidden><div class="tut-top"><b id="tut-title"></b><span id="tut-dots"></span></div><p id="tut-text"></p><button class="btn mini" id="tut-skip">Skip ›</button></div><div class="tut-arrow" id="tut-arrow" hidden>▲ SPEED</div>';
    var self = this; host.querySelector('#tut-skip').onclick = function (e) { e.stopPropagation(); self.onSkip && self.onSkip(); };
  }
  Coach.prototype.render = function () {
    var st = STEPS[this.i], q = this.host.querySelector.bind(this.host), card = q('#tut');
    if (!st || this.finished) { card.hidden = true; q('#tut-arrow').hidden = true; return; }
    card.hidden = false; q('#tut-title').textContent = st.title; q('#tut-text').textContent = st.text;
    var dots = ''; for (var k = 0; k < STEPS.length; k++) dots += '<i class="' + (k < this.i ? 'done' : k === this.i ? 'on' : '') + '"></i>';
    q('#tut-dots').innerHTML = dots; q('#tut-arrow').hidden = !st.arrow; card.setAttribute('data-step', st.id);
  };
  Coach.prototype.update = function (g, dt) {
    this.g = g; if (this.finished) return;
    this.t += dt; if (g.hold) this.heldT += dt;
    var st = STEPS[this.i]; if (!st) return;
    if (this.shownAt == null) { if (g.s.x >= st.at) { this.shownAt = this.t; this.render(); } else { this.host.querySelector('#tut').hidden = true; return; } }
    var age = this.t - this.shownAt;
    // Advance on the action once the minimum reading time has passed; the max is only a fallback.
    if (age >= st.max || (age >= st.min && st.done(this))) { this.i++; this.shownAt = null; if (this.i >= STEPS.length) this.finished = true; this.render(); }
  };

  var API = { course: course, STEPS: STEPS, Coach: Coach, START_Y: START_Y, LENGTH: LENGTH };
  root.KCTutorial = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));
