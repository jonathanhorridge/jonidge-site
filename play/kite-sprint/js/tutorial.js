/* Guided first flight (about 20 s): a short hand-made course plus a step-by-step coach. It is NOT a daily course: it has its own fixed layout, pays
 * nothing, saves no ghost and never touches the seeded daily generator or the sim. Steps appear one at a time and move on when the player does
 * the thing (or, failing that, after a short while / a bit further along the course). */
(function (root) {
  'use strict';
  var S = root.KCSim;

  function course() {
    var F = [], id = 0;
    function ring(x, y) { F.push({ type: 'ring', id: id++, x: x, y: y, r: 38, x0: x - 188, x1: x + 188 }); }
    function sorted() { F.sort(function (a, b) { return a.x0 - b.x0; }); F.forEach(function (f, i) { f.id = i; }); }
    // 1) a gentle arc of rings to learn "hold / release" on
    ring(1500, 700); ring(1640, 660); ring(1780, 700);
    // 2) an updraft with rings above it
    F.push({ type: 'updraft', id: 0, x0: 2500, x1: 2700, top: 300, power: 2300 });
    ring(2900, 520); ring(3040, 470); ring(3180, 520);
    // 3) a tailwind zone (white arrows) with rings, then a headwind zone (grey arrows)
    F.push({ type: 'gust', id: 0, x0: 5500, x1: 6300, y0: 520, y1: 770, power: 360 });
    ring(5700, 640); ring(5840, 640); ring(5980, 640); ring(6120, 640);
    F.push({ type: 'gust', id: 0, x0: 6650, x1: 7200, y0: 380, y1: 680, power: -300 });
    ring(6750, 760); ring(6950, 820);
    sorted();
    return { seed: 'tutorial', version: S.VERSION, length: 8000, theme: S.THEMES[0], features: F, tutorial: true };
  }

  var STEPS = [
    { id: 'hold', at: 0, title: 'Hold to rise', text: 'Press and hold anywhere. Your kite climbs.', min: 0.9, max: 7, done: function (c) { return c.heldT >= 0.7; } },
    { id: 'release', at: 0, title: 'Let go to dive', text: 'Release and the kite swoops down and gains speed.', min: 1.2, max: 7, done: function (c) { return c.heldT >= 0.7 && !c.g.hold && c.g.s.vy > 90; } },
    { id: 'ring', at: 800, title: 'Fly through the rings', text: 'Every ring gives a speed boost and is worth 2 rings in your wallet.', min: 1.5, max: 9, done: function (c) { return c.g.s.rings >= 1 || c.g.s.x > 1950; } },
    { id: 'updraft', at: 1900, title: 'Updrafts lift you for free', text: 'Steer into the glowing column and rise without holding.', min: 1.5, max: 9, done: function (c) { return c.g.s.ups >= 1 || c.g.s.x > 3000; } },
    { id: 'speed', at: 3200, title: 'Watch your speed', arrow: true, text: 'Climbing costs speed. Hold too long and the kite slows and sags. Dive (release) to speed up again.', min: 4.4, max: 4.8, done: function (c) { return false; } },
    { id: 'wind', at: 5100, title: 'Wind zones', text: 'White arrows push you forward. Grey arrows slow you: dive out of them.', min: 4.5, max: 7, done: function (c) { return c.g.s.x > 7300; } },
    { id: 'finish', at: 7300, title: 'Almost there!', text: 'Fly on to the finish line.', min: 0, max: 99, done: function (c) { return false; } }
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
    if (this.i === 0 && !g.hold) { /* waiting for the first press */ }
    if (age >= st.max || (age >= st.min && st.done(this))) { this.i++; this.shownAt = null; if (this.i >= STEPS.length) this.finished = true; this.render(); }
  };

  root.KCTutorial = { course: course, STEPS: STEPS, Coach: Coach };
})(this);
