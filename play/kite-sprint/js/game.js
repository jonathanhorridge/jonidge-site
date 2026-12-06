/* Kite Sprint run: fixed-step loop over KCSim, procedural canvas renderer, juice (trail, tail rope, wind streaks,
 * particles, screen shake, hit-stop), local ghost replay, HUD. */
(function (root) {
  'use strict';
  var S = root.KCSim, W = S.W, DT = S.DT;
  var TAU = Math.PI * 2;

  function hash01(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function Game(canvas, opts) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.opts = opts; this.course = opts.course; this.ghost = opts.ghost || null;
    var Cos = root.KCCos; this.loadout = opts.loadout || Cos.defaults();
    this.cosK = Cos.find('kite', this.loadout.kite); this.cosT = Cos.find('tail', this.loadout.tail); this.cosR = Cos.find('trail', this.loadout.trail);
    this.kite = this.cosK;
    // region / endless runs bring a gear kite (stat modifiers + its own look); daily and ghost runs never do, so they stay on the exact classic physics
    var gear = opts.gear || null, Wd = root.KCWorld; this.Wd = Wd; this.gear = gear; this.endless = !!(this.course && this.course.endless);
    if (gear && gear.look && this.loadout.kite === 'classic') { this.cosK = gear.look; this.kite = this.cosK; }
    this.s = gear ? S.newState({ mods: gear.mods, hp: this.endless ? gear.hp : 0, fx: this.endless ? gear.fx : null }) : S.newState();
    this.rec = new S.Recorder();
    this.toasts = []; this.dmgFlash = 0; this.breaking = false; this.awaiting = false; this.ended = false; this.revivedAd = false; this.hpShown = this.s.maxHp || 0; this.smokeT = 0; this.bannerT = 0; this.bannerName = '';
    this.th = this.course.theme; this._thId = this.th && this.th.id;
    this.hold = false; this.running = false; this.countdown = opts.countdown != null ? opts.countdown : 3.2; this.acc = 0; this.last = 0;
    if (opts.startY) this.s.y = opts.startY;   // tutorial only: start already in the air
    this.shake = 0; this.hitStop = 0; this.flash = 0; this.time = 0;
    this.combo = 0; this.comboT = 0; this.comboBest = 0; this.comboPop = 0; this.pops = []; this.wakeT = 0; this.finT = 0;   // presentation only: never read by the sim
    this.trail = []; this.parts = []; this.streaks = [];
    this.lineT = 0.5; this.kAng = 0.1;   // visual only: line tension (0 slack .. 1 taut) and the kite's drawn tilt
    this.tail = []; for (var i = 0; i < 14; i++) this.tail.push({ x: -10 * i, y: 430, px: -10 * i, py: 430 });
    this.camX = -200; this.camY = 0;
    for (var k = 0; k < 70; k++) this.streaks.push(this._newStreak(true));
    var rm = opts.reduced; if (rm == null) rm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.reduced = !!rm; this.haptics = opts.haptics !== false;
    this.zoomW = 780;
    var noop = { play: function () {}, wind: function () {} };
    this._sfx = opts.silent || !root.Sfx ? noop : root.Sfx;
    this.resize();
  }

  Game.prototype.resize = function () {
    var dpr = Math.min(root.devicePixelRatio || 1, 2), r = this.c.getBoundingClientRect();
    this.c.width = Math.round(r.width * dpr); this.c.height = Math.round(r.height * dpr);
    this._skyGrad = null; this._layout();
  };

  /* Look-ahead: the visible width follows airspeed so you always see about 2 s of course ahead of the kite
   * (portrait phones are narrow, so the world is zoomed out; extra sky/ground above and below is just scenery). */
  Game.prototype._layout = function () {
    var vw = this.zoomW, cw = this.c.width, ch = this.c.height, d = Math.min(root.devicePixelRatio || 1, 2);
    // The top ~100 px (timer, progress / HP bar, rings) belong to the HUD: the playfield is fitted below it so the kite never flies under the HUD.
    var rsv = this.opts.hud === false ? 0 : (104 + (this.opts.safeTop || 0)) * d;
    this.scale = Math.min(cw / vw, (ch - rsv) / (W.H + 40));
    this.viewW = cw / this.scale; this.viewH = ch / this.scale; this.oy = Math.max(0, (this.viewH - W.H) / 2) + rsv / (2 * this.scale);
  };

  Game.prototype._newStreak = function (anywhere) {
    return { x: anywhere ? Math.random() * 1.2 : 1.05 + Math.random() * 0.2, y: Math.random(), len: 20 + Math.random() * 60, sp: 0.6 + Math.random() * 0.8, a: 0.15 + Math.random() * 0.35 };
  };

  Game.prototype.setHold = function (h) { this.hold = h; };

  Game.prototype.start = function () {
    var self = this; this.running = true; this.last = performance.now();
    var reg = this.course.region && !this.endless && this.Wd && this.Wd.REGIONS.filter(function (r) { return r.id === self.course.region; })[0];
    if (reg) this._sfx.ambience && this._sfx.ambience(reg.id, reg.musicRate);
    function frame(now) {
      if (!self.running) return;
      var dt = Math.min(0.1, (now - self.last) / 1000) * (self.opts.timeScale || 1); self.last = now;
      if (self.paused) dt = 0;
      self.update(dt); self.draw();
      self.raf = requestAnimationFrame(frame);
    }
    this.raf = requestAnimationFrame(frame);
  };
  /** Pause for the quit confirmation: the sim and the clock stand still, the picture stays. */
  Game.prototype.pause = function () { this.paused = true; this.hold = false; };
  Game.prototype.resume = function () { this.paused = false; this.last = performance.now(); this.acc = 0; };
  Game.prototype.stop = function () { this.running = false; cancelAnimationFrame(this.raf); this._sfx.wind(0, false); this._sfx.ambience && this._sfx.ambience(null, 1); };

  Game.prototype.update = function (dt) {
    this.time += dt;
    var s = this.s;
    if (this.countdown > 0) {
      var before = Math.ceil(this.countdown); this.countdown -= dt; var after = Math.ceil(this.countdown);
      if (after !== before && after > 0) { this.opts.onCount && this.opts.onCount(after); }
      if (this.countdown <= 0) { this.opts.onCount && this.opts.onCount(0); }
    } else if (this.breaking) {
      if (this.breakDelay > 0) { this.breakDelay -= dt; if (this.breakDelay <= 0 && !this.awaiting) { this.awaiting = true; this.opts.onBreak ? this.opts.onBreak(this._info(), this) : this.endRun(); } }
    } else if (!s.finished) {
      if (this.hitStop > 0) { this.hitStop -= dt; }
      else {
        this.acc += dt;
        var n = 0;
        while (this.acc >= DT && n < 24) {
          if (this.endless) this.course.extend(s.x + 4200);
          var h = this.opts.autopilot ? this._ap() : this.hold;
          this.rec.record(s, h); S.step(s, this.course, h); this.acc -= DT; n++;
          this._events();
          if (s.dead && !this.breaking) { this._break(); break; }
          if (s.finished) { this._finish(); break; }
        }
      }
    }
    this._theme(dt);
    if (dt > 0 && this.countdown <= 0 && !this.breaking && !s.finished) {
      this._groundFx(dt); this._nearMiss();
      if (this.hold) this._holdLong = (this._holdLong || 0) + dt; else this._holdLong = 0;
      // Climbing costs speed in every mode (the sim pulls vx down while you hold). Warn once per run after a long hold,
      // including Daily and World — not only Endless. The vx < 340 gate hid the hint while the kite was still fast.
      if (this._holdLong > 1.3 && !this.opts.autopilot && !s.dead && !this.opts.tutorial) this._hintOnce('taps', 'Short taps keep your speed', '#FFE08A');
      // Top-speed line strain (Endless only: s.strain only accumulates when maxHp is set). Warn before the sim chips HP
      // (that starts at s.strain > 1.1). No sim change, no grace period in the engine.
      if (s.maxHp && !s.dead && s.strain > 0.25 && !this.opts.autopilot) {
        this._hintOnce('taps', 'Short taps keep your speed', '#FFE08A');
        this._strainOnT = (this._strainOnT || 0) + dt;
        this._strainWarn = 1;
        // Shake for about 1 s, then fade; the red halo stays for the whole overspeed stretch.
        if (!this.reduced && this._strainOnT <= 1) {
          var sa = this._strainOnT < 0.7 ? 1 : Math.max(0, (1 - this._strainOnT) / 0.3);
          this.shake = Math.max(this.shake, 4 * sa);
          if (this._strainOnT < 0.25) this.dmgFlash = Math.max(this.dmgFlash, 0.28);
        }
      } else {
        this._strainOnT = 0;
        this._strainWarn = Math.max(0, (this._strainWarn || 0) - dt * 1.8);
      }
      // New players who just hold pin to the ceiling at cruise and it feels passive. Cue once per run, first 5 runs, not in the tutorial.
      if (!this.opts.autopilot && !this.opts.tutorial && !s.dead && this.hold && s.y <= W.CEIL + 8) this._ceilT = (this._ceilT || 0) + dt;
      else this._ceilT = 0;
      if ((this._ceilT || 0) >= 3 && this._newFlyer()) this._hintOnce('ceil', 'Tap, don\'t hold', '#FFE08A');
    }
    this._wreckStep(dt);
    if (this.opts.onTick && !this.paused) this.opts.onTick(this, dt);
    // camera: kite sits ~28% from left, leads with speed
    var wantW = S.clamp(2.6 * s.vx, 700, 1000);
    this.zoomW = lerp(this.zoomW, wantW, 1 - Math.pow(0.05, dt)); this._layout();
    var lead = 0.26 - 0.08 * S.clamp((s.vx - 200) / 560, 0, 1), tx = s.x - this.viewW * lead;   // look-ahead grows with speed
    this.camX = this.countdown > 0 ? tx : lerp(this.camX, tx, 1 - Math.pow(0.0001, dt));
    this.shake = Math.max(0, this.shake - dt * 30);
    this.flash = Math.max(0, this.flash - dt * 3); this.dmgFlash = Math.max(0, this.dmgFlash - dt * 2.2);
    for (var q = this.toasts.length - 1; q >= 0; q--) { this.toasts[q].life -= dt; if (this.toasts[q].life <= 0) this.toasts.splice(q, 1); }
    if (this.s.maxHp) this.hpShown += (this.s.hp - this.hpShown) * (1 - Math.pow(0.002, dt));
    this._updateFx(dt);
    this._sfx.wind(S.clamp((s.vx - 150) / 600, 0, 1), this.countdown <= 0 && !s.finished && !this.breaking);
  };

  /* One ground rule in every mode: touching the ground or the sea scrapes. The kite skids (loses speed) and throws sparks. Endless also wears the
   * kite (a 'scrape' event; see sim.js). Visual and audio feedback only here; the physics lives in the sim. */
  Game.prototype._hintOnce = function (key, text, col) { this._hinted = this._hinted || {}; if (this._hinted[key] || this.opts.silent) return; this._hinted[key] = 1; this._toast(text, col); };
  Game.prototype._newFlyer = function () {
    var St = root.KC && root.KC.store, n = St && St.data ? (St.data.runs || 0) : 0;
    return n < 5;   // stop once the player has a few finished runs under their belt
  };
  Game.prototype._groundFx = function (dt) {
    var s = this.s; if (!s.ground) { this._scrapeT = 0; return; }
    this._scrapeT = (this._scrapeT || 0) + dt; this._sparkT = (this._sparkT || 0) - dt;
    var sea = this.th && this.th.ground === 'sea';
    if (this._sparkT <= 0) {
      this._sparkT = this.reduced ? 0.12 : 0.045;
      this._burst(s.x - 14, W.GROUND + 4, 2, sea ? ['#FFFFFF', '#BEE9FF'] : ['#FFE08A', '#FFFFFF', '#FFB347'], 230, 0.4, sea ? 'dot' : 'spark');
    }
    if (!this.reduced) this.shake = Math.max(this.shake, 2.5);
    if (this._scrapeT > 0.25 && (this._skidSnd = (this._skidSnd || 0) - dt) <= 0) { this._skidSnd = 0.32; this._sfx.play('skid', 0.35, 0.8); }
    if (this._scrapeT > 0.45) this._hintOnce(this.endless ? 'low-e' : 'low', this.endless ? 'Too low! Pull up, scraping hurts' : 'Skimming the ground slows you down', '#FFB347');
  };
  /* Close call: the kite's picture overlapped a hazard, but the hitbox (a smaller core) did not touch. Tells the player what counts as a hit. */
  Game.prototype._nearMiss = function () {
    var s = this.s, F = this.course.features, near = this._near || (this._near = {});
    for (var i = s.cursor; i < F.length; i++) {
      var f = F[i]; if (f.x0 > s.x + 200) break;
      if (f.type !== 'bird' && f.type !== 'storm') continue;
      var b = f.type === 'bird' ? S.birdPos(f, s.t) : f, dx = s.x - b.x, dy = s.y - b.y, d2 = dx * dx + dy * dy;
      var hr = f.type === 'bird' ? f.r + W.KITE_R - 6 : f.r * 0.8 + W.KITE_R;
      if (d2 > hr * hr && d2 < (hr + 46) * (hr + 46)) { if (!near[f.id] && s.invuln <= 0) { near[f.id] = 1; this._toast('Close call!', '#FFFFFF'); this._sfx.play('whoosh', 0.35, 1.2); } }
      else if (d2 > (hr + 120) * (hr + 120)) near[f.id] = 0;
    }
  };
  /* the broken kite tumbles, crumples and fades (instead of vanishing) */
  Game.prototype._wreckStep = function (dt) {
    var w = this.wreck; if (!w) return;
    w.t += dt; w.vy += 1500 * dt; w.vx *= (1 - 1.2 * dt); w.x += w.vx * dt; w.y = Math.min(W.GROUND + 4, w.y + w.vy * dt); w.rot += w.vr * dt;
    if (w.y >= W.GROUND + 4 && !w.bounced) { w.bounced = true; w.vy = -w.vy * 0.28; w.vr *= 0.4; this._burst(w.x, W.GROUND, 6, ['#9AA0B5', '#C9CDDA'], 140, 0.6, 'smoke'); }
  };

  /* autopilot (menu kite, tests): the classic bot on daily courses, the look-ahead bot on region and endless courses */
  Game.prototype._ap = function () {
    var s = this.s;
    if (!this.course.region || !this.Wd) return S.botHold(s, this.course);
    if (s.tick % 3 === 0 || this._apH == null) this._apH = this.Wd.planHold(s, this.course);
    return this._apH;
  };

  /* endless: the backdrop follows the biome under the kite and blends across the border */
  Game.prototype._theme = function (dt) {
    if (!this.endless || !this.Wd) return;
    var Wd = this.Wd, x = this.s.x + 200, L = Wd.BIOME_LEN, idx = Math.floor(Math.max(0, x) / L), pos = x - idx * L, R = Wd.REGIONS, mk = function (i) { var r = R[((i % R.length) + R.length) % R.length]; return Object.assign({ id: r.id, name: r.name }, r.theme); };
    var th = mk(idx), B = 520;
    if (pos < B && idx > 0) th = root.KCScenery.mixTheme(mk(idx - 1), th, 0.5 + pos / (2 * B));
    else if (pos > L - B) th = root.KCScenery.mixTheme(th, mk(idx + 1), (pos - (L - B)) / (2 * B));
    var cur = R[idx % R.length];
    if (this._biome !== cur.id) { this._biome = cur.id; this.bannerT = 3.2; this.bannerName = cur.name; if (idx > 0) this._sfx.play('whoosh', 0.5); this._sfx.ambience && this._sfx.ambience(cur.id, cur.musicRate); }
    this.bannerT = Math.max(0, this.bannerT - dt);
    this.th = th; this._skyGrad = null;
  };
  Game.prototype._info = function () { var s = this.s; return { x: s.x, metres: this.Wd ? this.Wd.metres(s.x) : 0, rings: s.rings, hits: s.hits, ups: s.ups, time: s.t, dmg: s.dmg, scrapes: this.scrapes || 0, combo: this.comboBest, revives: s.revives, cause: this.breakKind, canAd: !this.revivedAd, maxHp: s.maxHp, hp: s.hp }; };
  Game.prototype._toast = function (text, col) { this.toasts.push({ text: text, col: col || '#FFFFFF', life: 1.6, max: 1.6 }); if (this.toasts.length > 3) this.toasts.shift(); };
  /* the kite breaks: shards, smoke, shake; then the app decides (second chance or end) */
  Game.prototype._break = function () {
    var s = this.s, k = this.cosK; this.breaking = true; this.breakDelay = 0.95; this.breakKind = s.lastBreak || this.breakKind;
    this.shake = this.reduced ? 0 : 28; this.flash = this.reduced ? 0 : 0.9; this.hitStop = 0; this.dmgFlash = 1;
    this._burst(s.x, s.y, 18, [k.a, k.b, '#FFFFFF'], 520, 1.5, 'shard'); this._burst(s.x, s.y, 12, ['#6B6F85', '#9AA0B5', '#C9CDDA'], 160, 1.2, 'smoke'); this._burst(s.x, s.y, 14, ['#FFE08A', '#FFFFFF'], 420, 0.7, 'spark');
    this._sfx.play('crash', 1); if (this.haptics) this.opts.onHaptic && this.opts.onHaptic('break');
    this.wreck = { x: s.x, y: s.y, vx: s.vx * 0.45, vy: Math.min(s.vy, 0) - 180, rot: this.kAng + 0.25, vr: 7 + Math.random() * 3, t: 0 };
    this._toast('Kite broken!', '#FF8A9B');
  };
  /** Second chance (after an ad): back in the air with some HP and a moment of invulnerability. */
  Game.prototype.revive = function (frac, inv) {
    var s = this.s; S.revive(s, frac == null ? 0.4 : frac, inv == null ? 2.5 : inv); this.revivedAd = true; this.breaking = false; this.awaiting = false; this.hitStop = 0; this.acc = 0; this.wreck = null;
    s.vx = Math.max(s.vx, 280); s.vy = Math.min(s.vy, -220); this.hpShown = s.hp; this.last = performance.now(); this._events();
  };
  Game.prototype.endRun = function () {
    if (this.ended) return; this.ended = true; var s = this.s, info = this._info(), self = this; this.breaking = true; this.awaiting = true;
    setTimeout(function () { self.opts.onFinish && self.opts.onFinish(Object.assign(info, { endless: true })); }, 350);
  };

  Game.prototype._events = function () {
    var s = this.s, ev = s.events, self = this;
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (e.e === 'ring') this._ringCombo(e);
      else if (e.e === 'hit') {
        this.shake = this.reduced ? 0 : 14; this.hitStop = this.reduced ? 0 : 0.07; this.flash = this.reduced ? 0 : (e.kind === 'zap' ? 1 : 0.5);
        this._burst(s.x, s.y, e.kind === 'bird' ? 16 : 22, e.kind === 'bird' ? ['#FFFFFF', '#D8E2F0', '#9AA8BC'] : ['#FFF59D', '#FFFFFF', '#B39DDB'], 340, 0.8, e.kind === 'bird' ? 'feather' : 'spark');
        if (e.dmg) this.dmgFlash = 1;
        this._hitToast(e);
        this.hitRing = { t: 0, x: s.x, y: s.y };
        this._sfx.play(e.kind === 'zap' || e.kind === 'storm' ? 'zap' : e.kind === 'blast' ? 'boom' : 'hit', 0.9);
        if (this.haptics) this.opts.onHaptic && this.opts.onHaptic('hit');
      }
      else if (e.e === 'perk') {
        var PN = { repair: ['Repaired', '#2BD67B'], x2: ['Rings ×2', '#FFC933'], shield: ['Shield', '#6FB1FF'], magnet: ['Magnet', '#FF7D8E'] }[e.kind] || ['Perk', '#fff'];
        this._burst(e.x, e.y, 16, [PN[1], '#FFFFFF'], 300, 0.7); this._toast(PN[0], PN[1]); this._sfx.play(e.kind === 'repair' ? 'repair' : 'perk', 0.8); if (this.haptics) this.opts.onHaptic && this.opts.onHaptic('perk');
      }
      else if (e.e === 'shield') { this._burst(s.x, s.y, 14, ['#6FB1FF', '#FFFFFF'], 300, 0.6); this._toast('Shield absorbed it!', '#6FB1FF'); this._sfx.play('perk', 0.8, 0.8); }
      else if (e.e === 'fixed') { this._burst(s.x, s.y, 20, ['#2BD67B', '#FFFFFF'], 320, 0.8); this._toast('Kite Fix! +HP', '#2BD67B'); this._sfx.play('repair', 0.9); }
      else if (e.e === 'revive') { this._burst(s.x, s.y, 26, ['#FFE08A', '#FFFFFF', '#9BE7FF'], 380, 1.0); this.flash = this.reduced ? 0 : 0.6; this._toast(e.src === 'perk' ? 'Second Chance!' : 'Back in the air!', '#FFE08A'); this._sfx.play('revive', 0.95); if (this.haptics) this.opts.onHaptic && this.opts.onHaptic('perk'); }
      else if (e.e === 'break') { this.breakKind = e.kind; }
      else if (e.e === 'strain') { this._toast('Line strain! Ease off', '#FF8A5C'); this._sfx.play('hit', 0.4, 0.6); }
      else if (e.e === 'devil') this._sfx.play('whoosh', 0.7, 0.8);
      else if (e.e === 'gust') this._sfx.play('gust', 0.6);
      else if (e.e === 'head') this._sfx.play('gust', 0.45, 0.7);
      else if (e.e === 'updraft') { this._sfx.play('updraft', 0.55); if (!this.reduced) this._burst(s.x, s.y + 20, 12, ['#FFE08A', '#FFFFFF', '#FFC27A'], 220, 0.8, 'rise'); }
      else if (e.e === 'scrape') { this.scrapes = (this.scrapes || 0) + 1; if (!this.reduced) this.dmgFlash = Math.max(this.dmgFlash, e.hard ? 0.9 : 0.55); this._sfx.play('hit', e.hard ? 0.5 : 0.25, 0.55); if (this.haptics && e.hard) this.opts.onHaptic && this.opts.onHaptic('hit'); }
      else if (e.e === 'skid') { this._sfx.play('skid', 0.5); if (!this.reduced) this.shake = Math.max(this.shake, 4); this._burst(s.x, W.GROUND + 10, 8, ['#7CC77F', '#A8E6A1'], 160, 0.5); }
    }
    ev.length = 0;
  };

  /* Ring combo (cosmetic): rings taken within 1.6 s of each other build a streak. Each link pops bigger and the pickup pitch climbs
   * (about 1.0 -> 1.7). Purely presentational: it never touches the sim, the score or the payout. */
  var COMBO_GAP = 1.6;
  Game.prototype._ringCombo = function (e) {
    this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = COMBO_GAP; if (this.combo > this.comboBest) this.comboBest = this.combo;
    var c = this.combo, k = Math.min(c - 1, 9);
    this._burst(e.x, e.y, 14 + Math.min(c, 8) * 2, ['#FFD166', '#FFF3B0', '#FFFFFF'], 260 + k * 14, 0.5);
    this._sfx.play('ring', Math.min(0.95, 0.65 + k * 0.03), 1 + k * 0.075);
    if (c >= 2) this._sfx.play('coin', 0.18 + k * 0.02, 1 + k * 0.06);
    if (!this.reduced) { this.pops.push({ x: e.x, y: e.y, t: 0 }); this.comboPop = 1; }
    if (c === 5 || c === 10 || c === 15 || c === 20) { this._toast('Combo \u00d7' + c + '!', '#FFD166'); this._sfx.play('star', 0.6, 1 + k * 0.03); if (this.haptics) this.opts.onHaptic && this.opts.onHaptic('ring'); }
  };

  var HIT_NAME = { bird: 'Bird', storm: 'Storm cloud', zap: 'Lightning', blast: 'Firework', crash: 'Rock' };
  /* What a hit means in each mode, shown the moment it happens */
  Game.prototype._hitToast = function (e) {
    var s = this.s, nm = HIT_NAME[e.kind] || 'Hit', goal = this.course.goal;
    if (this.endless) this._toast(nm + '! −' + Math.round(e.dmg) + ' HP', '#FF8A9B');
    else if (goal) this._toast(s.hits > goal.maxHits ? nm + '! ★★★ lost' : nm + '! −1 star risk (' + s.hits + '/' + goal.maxHits + ' allowed for ★★★)', s.hits > goal.maxHits ? '#FF8A9B' : '#FFE08A');
    else this._toast(nm + '! You lose speed', '#FFE08A');
  };

  Game.prototype._finish = function () {
    var s = this.s;
    var g = this.rec.finish(this.course, s, { name: 'Your best', loadout: this.loadout });
    for (var i = 0; i < 60; i++) this._burst(this.course.length + 40, 150 + Math.random() * 600, 1, ['#FF5D73', '#FFD166', '#06D6A0', '#4CC9F0', '#B388FF'], 420, 1.6, 'confetti');
    this._sfx.play('finish', 0.9); this.finT = 1.2; if (!this.reduced) { this.flash = Math.max(this.flash, 0.35); this.shake = Math.max(this.shake, 6); }
    var self = this;
    setTimeout(function () { self.opts.onFinish && self.opts.onFinish({ time: s.finishT, combo: self.comboBest, rings: s.rings, hits: s.hits, birdHits: s.birdHits, ups: s.ups, ghost: g }); }, 1100);
  };

  Game.prototype._burst = function (x, y, n, cols, sp, life, kind) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, v = sp * (0.3 + Math.random() * 0.7);
      this.parts.push({ x: x, y: y, vx: Math.cos(a) * v + (kind === 'confetti' ? -100 : 0), vy: Math.sin(a) * v - (kind === 'confetti' ? 200 : 0), life: life * (0.6 + Math.random() * 0.4), max: life, c: cols[i % cols.length], kind: kind || 'dot', r: 3 + Math.random() * 4, rot: Math.random() * TAU });
    }
  };

  Game.prototype._updateFx = function (dt) {
    var s = this.s, i;
    // particles
    for (i = this.parts.length - 1; i >= 0; i--) {
      var p = this.parts[i]; p.life -= dt; if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      var drag = p.kind === 'feather' || p.kind === 'confetti' ? 2.5 : 1.5;
      p.vx -= p.vx * drag * dt; p.vy -= p.vy * drag * dt; p.vy += (p.kind === 'feather' ? 60 : p.kind === 'confetti' ? 180 : p.kind === 'shard' ? 520 : p.kind === 'smoke' ? -70 : p.kind === 'rise' ? -110 : 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 6;
    }
    // trail
    if (this.countdown <= 0) { this.trail.push({ x: s.x, y: s.y }); if (this.trail.length > 34) this.trail.shift(); }
    // tail rope (verlet, anchored at kite bottom, blown back by wind)
    // Visual-only pose. Towed from the right: the kite leans nose-into-the-wind (clockwise), more so when the line is taut; climbing lifts the
    // nose, diving drops it. The line is tauter when climbing (the kite is hauling against the flyer) and sags when diving.
    var tgtT = this.countdown > 0 ? 0.5 : S.clamp(0.55 - s.vy / 520, 0.12, 1), kf = 1 - Math.pow(0.02, dt);
    this.lineT = lerp(this.lineT, tgtT, kf);
    var tgtA = this.countdown > 0 ? 0.1 : Math.atan2(s.vy, Math.max(80, s.vx)) * 0.4 + 0.12 + 0.2 * this.lineT;
    this.kAng = lerp(this.kAng, tgtA, 1 - Math.pow(0.0005, dt));
    var kA = this.kAng + 0.25, ax = s.x - Math.sin(kA) * 48, ay = s.y + Math.cos(kA) * 48;   // tail attaches at the kite's lower tip
    var t0 = this.tail[0]; t0.x = ax; t0.y = ay;
    for (i = 1; i < this.tail.length; i++) {
      var q = this.tail[i], vx = (q.x - q.px) * 0.9, vy = (q.y - q.py) * 0.9;
      q.px = q.x; q.py = q.y; q.x += vx - 30 * dt * 10 * 0.4; q.y += vy + 30 * dt + Math.sin(this.time * 9 + i * 0.8) * 0.6;
    }
    for (var it = 0; it < 3; it++) for (i = 1; i < this.tail.length; i++) {
      var A = this.tail[i - 1], B = this.tail[i], dx = B.x - A.x, dy = B.y - A.y, d = Math.sqrt(dx * dx + dy * dy) || 1, seg = 9, k = (d - seg) / d;
      B.x -= dx * k; B.y -= dy * k;
    }
    // wind streaks (screen space, flow faster than the scenery)
    var speed = (s.vx + 250) / this.viewW * (this.reduced ? 0.6 : 1);
    for (i = 0; i < this.streaks.length; i++) {
      var st = this.streaks[i]; st.x -= speed * st.sp * dt * (s.inGust > 0 ? 1.8 : 1);
      if (st.x < -0.2) this.streaks[i] = this._newStreak(false);
    }
    // combo timers, ring pops, finish banner, and a faint wake behind the kite when it is really moving
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    this.comboPop = Math.max(0, this.comboPop - dt * 4); if (this.finT > 0) this.finT -= dt;
    for (i = this.pops.length - 1; i >= 0; i--) { this.pops[i].t += dt; if (this.pops[i].t > 0.4) this.pops.splice(i, 1); }
    var spf = S.clamp((s.vx - 150) / 630, 0, 1);
    if (!this.reduced && this.countdown <= 0 && !s.dead && !s.finished && spf > 0.55 && (this.wakeT -= dt) <= 0) {
      this.wakeT = 0.05 + (1 - spf) * 0.2;
      this.parts.push({ x: s.x - 26, y: s.y + 6 + (Math.random() - 0.5) * 20, vx: -40, vy: (Math.random() - 0.5) * 30, life: 0.45, max: 0.45, c: '#FFFFFF', kind: 'dot', r: 2 + Math.random() * 2, rot: 0 });
    }
  };

  // ---------- drawing ----------
  Game.prototype.draw = function () {
    var g = this.g, sc = this.scale, s = this.s, th = this.th, VW = this.viewW, Sc = root.KCScenery, region = !!th.ground;
    g.setTransform(1, 0, 0, 1, 0, 0);
    // sky
    if (!this._skyGrad) { var gr = g.createLinearGradient(0, 0, 0, this.c.height); gr.addColorStop(0, th.sky[0]); gr.addColorStop(0.6, th.sky[1]); gr.addColorStop(1, th.sky[2]); this._skyGrad = gr; }
    g.fillStyle = this._skyGrad; g.fillRect(0, 0, this.c.width, this.c.height);
    var shx = this.shake ? (Math.random() - 0.5) * this.shake : 0, shy = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    g.setTransform(sc, 0, 0, sc, shx * sc, (shy + this.oy) * sc);
    var cx = this.camX;
    // sun
    g.fillStyle = th.sun; g.globalAlpha = 0.9; g.beginPath(); g.arc(VW * 0.78, 220 - this.oy * 0.4, 90, 0, TAU); g.fill();
    g.globalAlpha = 0.25; g.beginPath(); g.arc(VW * 0.78, 220 - this.oy * 0.4, 140, 0, TAU); g.fill(); g.globalAlpha = 1;
    // far clouds (parallax 0.15)
    if (th.deco !== 'night') this._clouds(cx * 0.15, 1.0, 140 - this.oy, 900, 620, 0.8);
    if (region) Sc.sky(this, th, cx);
    // hills
    var ha = region ? ({ sea: 0.45, isles: 0.4, city: 0.0, ice: 0.5, dunes: 0.8 }[th.ground] != null ? { sea: 0.45, isles: 0.4, city: 0.0, ice: 0.5, dunes: 0.8 }[th.ground] : 1) : 1;
    if (ha > 0) this._hills(cx * 0.25, th.hill[0], W.GROUND - 330, 170 * ha, 0.0021, 0.5);
    if (th.deco !== 'night') this._clouds(cx * 0.35, 1.5, 200 - this.oy, 1000, 800, 0.95);
    if (ha > 0) this._hills(cx * 0.5, th.hill[1], W.GROUND - 150, 110 * ha, 0.0034, 1.7);
    if (region) Sc.ground(this, th, cx); else this._ground(cx);
    // world layer
    g.save(); g.translate(-cx, 0);
    this._features(cx, VW, 'back');
    this._finishLine();
    // ghost
    if (this.ghost && this.countdown <= 0) {
      var gp = S.ghostAt(this.ghost, s.finished ? s.finishT : s.t);
      if (gp.x > cx - 400 && gp.x < cx + VW + 50) {
        // ghosts wear the cosmetics their owner had equipped (older / remote ghosts without a loadout use the default)
        var gl = (this.ghost.meta && this.ghost.meta.loadout) || root.KCCos.defaults(), gt = s.finished ? s.finishT : s.t, gk = root.KCCos.find('kite', gl.kite), q, gtp = [], grp = [];
        var gp0 = S.ghostAt(this.ghost, Math.max(0, gt - 0.08)), gvy = (gp.y - gp0.y) / 0.08, gvx = Math.max(80, (gp.x - gp0.x) / 0.08);
        var gT = S.clamp(0.55 - gvy / 520, 0.12, 1), gA = Math.atan2(gvy, gvx) * 0.4 + 0.12 + 0.2 * gT, gKA = gA + 0.25;
        for (q = 0; q < 14; q++) { var tp = S.ghostAt(this.ghost, Math.max(0, gt - q * 0.045)); gtp.push({ x: tp.x - Math.sin(gKA) * 46 - q * 4, y: tp.y + Math.cos(gKA) * 46 + q * 0.8 }); }
        for (q = 0; q < 22; q++) { var rp = S.ghostAt(this.ghost, Math.max(0, gt - (22 - q) * 0.026)); grp.push({ x: rp.x - 22, y: rp.y + 6 }); }
        root.KCCos.drawTrail(g, grp, root.KCCos.find('trail', gl.trail), 0.4, this.time);
        root.KCCos.drawTail(g, gtp, root.KCCos.find('tail', gl.tail), gk, 0.45, this.time);
        var gb = root.KCCos.drawLine(g, gp.x, gp.y, gA, 0.95, gp.x + Math.max(380, 1.05 * (W.H + this.oy + 60 - gp.y)) + 140 * gT, W.H + this.oy + 60, gT, 0.4, this.time);
        root.KCCos.drawKite(g, gp.x, gp.y, gA, gk, 0.95, 0.5); root.KCCos.drawKnot(g, gb, 0.5);
        g.fillStyle = 'rgba(40,60,90,0.7)'; g.font = '700 28px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(this.ghost.meta && this.ghost.meta.name || 'Ghost', gp.x, gp.y - 58);
      }
    }
    // kite line: bridle point -> off-screen flyer ahead (right) and far below, so the kite is towed from the right
    var ang = this.kAng, T = this.lineT, ay2 = W.H + this.oy + 60, reach = Math.max(380, 1.05 * (ay2 - s.y)) + 140 * T;   // never steeper than ~45 deg, so it reads as coming from the right
    var kb = s.dead ? null : root.KCCos.drawLine(g, s.x, s.y, ang, 1, s.x + reach, ay2, T, 1, this.time);
    // trail, tail, kite (cosmetics)
    var i, tr = []; for (i = 0; i < this.trail.length; i++) tr.push({ x: this.trail[i].x - 22, y: this.trail[i].y + 6 });
    root.KCCos.drawTrail(g, tr, this.cosR, 1, this.time);
    root.KCCos.drawTail(g, this.tail, this.cosT, this.cosK, 1, this.time);
    // ring pops (expanding rings where a ring was taken) and a warm glow while riding an updraft
    if (this.pops.length) { g.lineWidth = 5; for (i = 0; i < this.pops.length; i++) { var po = this.pops[i], pk = po.t / 0.4; g.globalAlpha = 1 - pk; g.strokeStyle = '#FFE066'; g.beginPath(); g.arc(po.x, po.y, 26 + 70 * pk, 0, TAU); g.stroke(); } g.globalAlpha = 1; }
    if (s.inUp && !s.dead && !this.reduced) { g.globalAlpha = 0.22 + 0.08 * Math.sin(this.time * 9); g.fillStyle = '#FFD98A'; g.beginPath(); g.arc(s.x, s.y, 62, 0, TAU); g.fill(); g.globalAlpha = 1; }
    // kite (blink while invulnerable)
    if (!s.dead && !(s.invuln > 0 && Math.floor(this.time * 20) % 2)) {
      var fx = s.fx;
      if (fx) {
        if (fx.x2T > s.t) { g.globalAlpha = 0.35 + 0.15 * Math.sin(this.time * 8); g.fillStyle = '#FFD166'; g.beginPath(); g.arc(s.x, s.y, 54, 0, TAU); g.fill(); g.globalAlpha = 1; }
        if (fx.magnetT > s.t) { g.strokeStyle = 'rgba(255,93,115,0.55)'; g.lineWidth = 4; g.setLineDash([8, 10]); g.beginPath(); g.arc(s.x, s.y, 86 + Math.sin(this.time * 6) * 4, this.time * 2, this.time * 2 + TAU); g.stroke(); g.setLineDash([]); }
      }
      if ((this._strainWarn > 0 || s.straining) && !this.reduced && !s.dead) {   // red halo: the line is overstressed (warns before HP drops, then while it does)
        g.save(); g.globalAlpha = 0.45 + 0.25 * Math.abs(Math.sin(this.time * 10));
        g.fillStyle = '#FF3B4A'; g.beginPath(); g.arc(s.x, s.y, 64, 0, TAU); g.fill(); g.restore();
      }
      root.KCCos.drawKite(g, s.x, s.y, ang, this.cosK, 1, 1); root.KCCos.drawKnot(g, kb, 1);

      if (fx && fx.shield > 0) { g.strokeStyle = 'rgba(111,177,255,0.9)'; g.fillStyle = 'rgba(111,177,255,0.18)'; g.lineWidth = 5; g.beginPath(); g.arc(s.x, s.y, 56 + Math.sin(this.time * 5) * 2, 0, TAU); g.fill(); g.stroke(); }
      if (s.maxHp && s.hp / s.maxHp < 0.3 && !this.reduced) { this.smokeT -= 1 / 60; if (this.smokeT <= 0) { this.smokeT = 0.07; this.parts.push({ x: s.x - 10, y: s.y + 6, vx: -120 - Math.random() * 60, vy: -30 + Math.random() * 20, life: 0.8, max: 0.8, c: 'rgba(90,96,120,0.7)', kind: 'smoke', r: 6 + Math.random() * 4, rot: 0 }); } }
    }
    // broken kite: tumbling, crumpling wreck that fades out
    if (this.wreck && this.breaking) {
      var wk = this.wreck, wa = S.clamp(1 - (wk.t - 0.35) / 0.7, 0, 1), wsq = 1 - 0.55 * S.clamp(wk.t / 0.6, 0, 1);
      if (wa > 0) { g.save(); g.translate(wk.x, wk.y); g.rotate(wk.rot); g.scale(wsq, 1 - 0.35 * S.clamp(wk.t / 0.6, 0, 1)); g.globalAlpha = wa; root.KCCos.drawKite(g, 0, 0, 0, this.cosK, 1, 1); g.restore(); g.globalAlpha = 1; }
    }
    // hazards over the kite
    this._features(cx, VW, 'front');
    // hit ring: a quick expanding red ring where the kite was hit
    if (this.hitRing) { var hr = this.hitRing; hr.t += 1 / 60; if (hr.t > 0.45) this.hitRing = null; else { g.strokeStyle = 'rgba(255,70,90,' + (1 - hr.t / 0.45).toFixed(2) + ')'; g.lineWidth = 8; g.beginPath(); g.arc(s.x, s.y, 40 + hr.t * 150, 0, TAU); g.stroke(); } }
    // particles
    for (i = 0; i < this.parts.length; i++) {
      var p = this.parts[i], al = Math.max(0, p.life / p.max);
      g.globalAlpha = al; g.fillStyle = p.c;
      if (p.kind === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot * 1.6); g.beginPath(); g.moveTo(-p.r * 1.6, -p.r); g.lineTo(p.r * 1.8, -p.r * 0.2); g.lineTo(-p.r * 0.4, p.r * 1.4); g.closePath(); g.fill(); g.restore(); }
      else if (p.kind === 'smoke') { g.beginPath(); g.arc(p.x, p.y, p.r * 1.6 * (1.5 - al) + 4, 0, TAU); g.fill(); }
      else if (p.kind === 'confetti' || p.kind === 'feather') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * (p.kind === 'feather' ? 0.6 : 0.9)); g.restore(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.r * al + 1, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
    g.restore();
    if (region) { g.setTransform(sc, 0, 0, sc, 0, this.oy * sc); Sc.front(this, th); }
    g.setTransform(sc, 0, 0, sc, 0, this.oy * sc);
    // wind streaks (screen space)
    g.strokeStyle = '#FFFFFF'; g.lineCap = 'round';
    var spd = S.clamp((s.vx - 150) / 630, 0, 1), nShow = Math.ceil(this.streaks.length * (0.3 + 0.7 * spd));   // more and longer streaks as the SPEED gauge fills
    for (i = 0; i < nShow; i++) {
      var st = this.streaks[i]; g.globalAlpha = st.a * (0.35 + 1.1 * spd) * (this.reduced ? 0.5 : 1); g.lineWidth = 2 + 2.5 * spd;
      var len = st.len * (0.5 + spd * 1.9) * (s.inGust > 0 ? 1.6 : 1);
      var sy2 = st.y * this.viewH - this.oy; g.beginPath(); g.moveTo(st.x * VW, sy2); g.lineTo(st.x * VW + len, sy2); g.stroke();
    }
    if (spd > 0.6 && !this.reduced) {   // soft rush at the screen edges, only when the gauge is nearly full
      g.setTransform(1, 0, 0, 1, 0, 0); var ew = this.c.width, eh = this.c.height, ea = (spd - 0.6) * 0.5, eg = g.createLinearGradient(0, 0, ew * 0.18, 0);
      eg.addColorStop(0, 'rgba(255,255,255,' + ea.toFixed(3) + ')'); eg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = eg; g.fillRect(0, 0, ew * 0.18, eh);
      eg = g.createLinearGradient(ew, 0, ew * 0.82, 0); eg.addColorStop(0, 'rgba(255,255,255,' + ea.toFixed(3) + ')'); eg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = eg; g.fillRect(ew * 0.82, 0, ew * 0.18, eh);
      g.setTransform(sc, 0, 0, sc, 0, this.oy * sc);
    }
    g.globalAlpha = 1;
    // damage vignette (endless) and low-HP pulse
    var lowHp = this.s.maxHp && !this.s.dead && this.s.hp / this.s.maxHp < 0.3, vg = Math.max(this.dmgFlash * 0.7, lowHp ? 0.18 + 0.12 * Math.sin(this.time * 6) : 0);
    if (vg > 0 && !this.reduced) { g.setTransform(1, 0, 0, 1, 0, 0); var cw = this.c.width, ch = this.c.height, rg = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.75); rg.addColorStop(0, 'rgba(255,40,60,0)'); rg.addColorStop(1, 'rgba(255,40,60,' + vg.toFixed(3) + ')'); g.fillStyle = rg; g.fillRect(0, 0, cw, ch); }
    // finish moment: a bold FINISH! banner with the time, scaling in over the confetti
    if (this.finT > 0 && this.s.finished) {
      var fa = S.clamp(this.finT / 0.3, 0, 1), fp = 1 - S.clamp((1.2 - this.finT) / 0.25, 0, 1), fs = this.reduced ? 1 : 1 + 0.5 * fp * fp;
      var FW = this.c.width, F1 = Math.round(FW * 0.17 * fs), F2 = Math.round(FW * 0.085 * fs), ft = this.s.finishT, tx2 = Math.floor(ft / 60) + ':' + (ft % 60 < 10 ? '0' : '') + (ft % 60).toFixed(2);
      g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.globalAlpha = fa; g.textAlign = 'center'; g.lineJoin = 'round';
      g.font = '800 ' + F1 + 'px Fredoka, system-ui, sans-serif'; g.lineWidth = F1 * 0.2; g.strokeStyle = 'rgba(43,45,66,0.55)'; g.strokeText('FINISH!', FW / 2, this.c.height * 0.38); g.fillStyle = '#FFFFFF'; g.fillText('FINISH!', FW / 2, this.c.height * 0.38);
      g.font = '800 ' + F2 + 'px Fredoka, system-ui, sans-serif'; g.lineWidth = F2 * 0.22; g.strokeText(tx2, FW / 2, this.c.height * 0.38 + F1 * 0.75); g.fillStyle = '#FFE066'; g.fillText(tx2, FW / 2, this.c.height * 0.38 + F1 * 0.75); g.restore();
    }
    // flash
    if (this.flash > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(255,255,255,' + (this.flash * 0.45).toFixed(3) + ')'; g.fillRect(0, 0, this.c.width, this.c.height); }
    this._hud();
  };

  Game.prototype._clouds = function (off, scale, y0, y1, spacing, alpha) {
    var g = this.g, VW = this.viewW, k0 = Math.floor(off / spacing) - 1, k1 = Math.ceil((off + VW) / spacing) + 1;
    g.fillStyle = '#FFFFFF';
    for (var k = k0; k <= k1; k++) {
      var x = k * spacing + hash01(k) * spacing * 0.6 - off, y = lerp(y0, y1, hash01(k + 99)), r = (30 + hash01(k + 7) * 30) * scale;
      g.globalAlpha = alpha * (0.6 + 0.4 * hash01(k + 3));
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.arc(x + r * 1.1, y + r * 0.2, r * 0.8, 0, TAU); g.arc(x - r * 1.0, y + r * 0.3, r * 0.7, 0, TAU); g.arc(x + r * 0.3, y - r * 0.5, r * 0.75, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  };
  Game.prototype._hills = function (off, col, base, amp, freq, ph) {
    var g = this.g, VW = this.viewW; g.fillStyle = col; g.beginPath(); g.moveTo(0, W.H + this.oy + 20);
    for (var x = 0; x <= VW + 20; x += 20) { var wx = x + off; g.lineTo(x, base - amp * (0.6 * Math.sin(wx * freq + ph) + 0.4 * Math.sin(wx * freq * 2.3 + ph * 2))); }
    g.lineTo(VW + 20, W.H + this.oy + 20); g.closePath(); g.fill();
  };
  Game.prototype._ground = function (cx) {
    var g = this.g, VW = this.viewW, th = this.th, gy = W.GROUND + 18;
    g.fillStyle = th.hill[2]; g.fillRect(0, gy, VW, W.H - gy + this.oy + 20);
    // meadow depth: dark soil bands, trees, flower patches and fence posts at different parallax speeds (fills the zoomed-out portrait view)
    var bottom = W.H + this.oy + 20, row, k0, k;
    for (row = 0; row < 3; row++) {
      var par = 0.55 + row * 0.2, base = gy + 8 + row * 38, sp = 170 - row * 30, sz = 0.8 + row * 0.35;
      g.fillStyle = row === 1 ? th.hill[1] : th.hill[0]; g.globalAlpha = 0.5; g.fillRect(0, base + 36 * sz, VW, 6 * sz); g.globalAlpha = 1;
      k0 = Math.floor(cx * par / sp);
      for (k = k0 - 1; k < k0 + VW / sp + 2; k++) {
        var tx = k * sp - cx * par + hash01(k + row * 31) * sp * 0.7, ty = base, hh = 1 + hash01(k + 17 + row) * 0.6;
        if (ty > bottom) continue;
        var kind = hash01(k * 3 + row);
        if (kind < 0.5) { g.fillStyle = '#8B6B4A'; g.fillRect(tx - 4 * sz, ty - 10 * sz * hh, 8 * sz, 46 * sz * hh); g.fillStyle = row === 1 ? '#4FA36F' : '#5FB87F'; g.beginPath(); g.arc(tx, ty - 22 * sz * hh, 26 * sz * hh, 0, TAU); g.arc(tx - 18 * sz, ty - 8 * sz * hh, 18 * sz * hh, 0, TAU); g.arc(tx + 18 * sz, ty - 8 * sz * hh, 18 * sz * hh, 0, TAU); g.fill(); }
        else if (kind < 0.8) { for (var f = 0; f < 5; f++) { g.fillStyle = ['#FFD166', '#FFFFFF', '#FF8FA3'][f % 3]; g.beginPath(); g.arc(tx + (f - 2) * 11 * sz, ty + 20 * sz + (f % 2) * 6 * sz, 4.5 * sz, 0, TAU); g.fill(); } }
        else { g.fillStyle = 'rgba(255,255,255,0.8)'; for (var fp = 0; fp < 4; fp++) g.fillRect(tx + fp * 18 * sz, ty + 4 * sz, 5 * sz, 34 * sz); g.fillRect(tx, ty + 14 * sz, 54 * sz, 4 * sz); }
      }
    }
    g.strokeStyle = th.hill[1]; g.lineWidth = 3; g.lineCap = 'round';
    var sway = Math.sin(this.time * 3) * 4 + (this.s.vx - 300) / 60;
    for (var k = Math.floor(cx / 26); k < (cx + VW) / 26 + 1; k++) {
      var x = k * 26 - cx + hash01(k) * 12, h = 10 + hash01(k + 5) * 14;
      g.beginPath(); g.moveTo(x, gy + 4); g.quadraticCurveTo(x, gy - h * 0.5, x - sway, gy - h); g.stroke();
      if (hash01(k + 11) > 0.93) { g.fillStyle = hash01(k + 2) > 0.5 ? '#FFFFFF' : '#FFD166'; g.beginPath(); g.arc(x - sway, gy - h, 4, 0, TAU); g.fill(); }
    }
  };

  var FRONT = { bird: 1, storm: 1, block: 1, bolt: 1, blast: 1 };   // hazards are drawn after (over) the kite so they are never hidden behind it
  Game.prototype._features = function (cx, VW, pass) {
    var g = this.g, F = this.course.features, t = this.s.t, s = this.s;
    for (var i = 0; i < F.length; i++) {
      var f = F[i]; if (f.x1 < cx - 100) continue; if (f.x0 > cx + VW + 100) break;
      if ((pass === 'front') !== !!FRONT[f.type]) continue;
      if (f.type === 'vwind' || f.type === 'devil' || f.type === 'block' || f.type === 'bolt' || f.type === 'blast' || f.type === 'perk') { root.KCScenery.feature(this, f, this.th); continue; }
      if (f.type === 'gust') {
        var tail = f.power > 0;
        g.fillStyle = tail ? 'rgba(255,255,255,0.22)' : 'rgba(90,110,140,0.16)';
        roundRect(g, f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0, 40); g.fill();
        g.strokeStyle = tail ? 'rgba(255,255,255,0.85)' : 'rgba(80,100,130,0.45)'; g.lineWidth = 6; g.lineCap = 'round';
        var dir = tail ? 1 : -1, step = 110;
        for (var gx = f.x0 + 30; gx < f.x1 - 30; gx += step) for (var r = 0; r < 3; r++) {
          var yy = f.y0 + (f.y1 - f.y0) * (0.2 + r * 0.3), ph = ((t * 260 * dir + gx + r * 23) % step + step) % step;
          var x0 = gx + ph - step / 2; if (x0 < f.x0 + 20 || x0 > f.x1 - 50) continue;
          g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + 44 * dir, yy); g.lineTo(x0 + 30 * dir, yy - 10); g.moveTo(x0 + 44 * dir, yy); g.lineTo(x0 + 30 * dir, yy + 10); g.stroke();
        }
      } else if (f.type === 'updraft') {
        // Warm gold column of rising chevrons — deliberately unlike the cool, downward rain of a storm.
        var uw = f.x1 - f.x0, uh = W.GROUND - f.top + 20, gr = g.createLinearGradient(0, f.top, 0, W.GROUND);
        gr.addColorStop(0, 'rgba(255,186,50,0)'); gr.addColorStop(0.25, 'rgba(255,196,64,0.28)'); gr.addColorStop(1, 'rgba(255,140,40,0.5)');
        g.fillStyle = gr; roundRect(g, f.x0, f.top, uw, uh, 50); g.fill();
        g.strokeStyle = 'rgba(255,220,80,0.55)'; g.lineWidth = 6; roundRect(g, f.x0, f.top, uw, uh, 50); g.stroke();
        var mx = (f.x0 + f.x1) / 2, cols = 3, rows = 6, rise = ((t * 160) % 150);
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (var col = 0; col < cols; col++) {
          var ax = f.x0 + uw * (0.22 + col * 0.28);
          for (var row = 0; row < rows; row++) {
            var ay = W.GROUND - 40 - (row * 150 + rise) % Math.max(180, W.GROUND - f.top - 20);
            if (ay < f.top + 30) continue;
            var aw = 16 + (col === 1 ? 8 : 0);
            g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 7;
            g.beginPath(); g.moveTo(ax - aw, ay + 16); g.lineTo(ax, ay); g.lineTo(ax + aw, ay + 16); g.stroke();
            g.strokeStyle = '#FFB000'; g.lineWidth = 3.5; g.stroke();
          }
        }
        g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = '800 28px Fredoka, system-ui, sans-serif'; g.textAlign = 'center';
        g.fillText('▲', mx, f.top + 36);
      } else if (f.type === 'storm') {
        var st = S.stormStrike(f, t);
        // downdraft rain
        g.strokeStyle = 'rgba(90,110,160,0.4)'; g.lineWidth = 4;
        for (var d = 0; d < 16; d++) { var dx = f.x - f.r * 1.5 + hash01(d + f.id * 5) * f.r * 3, dy = f.y + f.r * 0.6 + ((t * 420 + hash01(d) * 600) % (W.GROUND - f.y)); g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx - 4, dy + 16); g.stroke(); }
        if (st.warn) { g.fillStyle = 'rgba(255,245,157,' + (0.15 + 0.15 * Math.sin(t * 40)).toFixed(3) + ')'; g.fillRect(f.x - 34, f.y, 68, W.GROUND - f.y + 20); }
        if (st.strike) {
          g.strokeStyle = '#FFF59D'; g.lineWidth = 7; g.shadowColor = '#FFFFFF'; g.shadowBlur = 20; g.beginPath(); g.moveTo(f.x, f.y + f.r * 0.5);
          var ly = f.y + f.r * 0.5, lx = f.x, seg = 0; while (ly < W.GROUND + 10) { ly += 50; lx = f.x + (hash01(seg++ + Math.floor(t * 20)) - 0.5) * 50; g.lineTo(lx, ly); }
          g.stroke(); g.shadowBlur = 0; g.lineWidth = 3; g.strokeStyle = '#FFFFFF'; g.stroke();
        }
        var dark = st.warn || st.strike ? '#4A4E7A' : '#5D6491';
        g.fillStyle = '#7A80AA'; cloudBlob(g, f.x, f.y - f.r * 0.15, f.r * 1.05);
        g.fillStyle = dark; cloudBlob(g, f.x, f.y + f.r * 0.05, f.r * 0.85);
        // eyes-free: little angry brow lines to read as hazard
        g.strokeStyle = '#2F3359'; g.lineWidth = 4; g.beginPath(); g.moveTo(f.x - f.r * 0.35, f.y - f.r * 0.05); g.lineTo(f.x - f.r * 0.12, f.y + f.r * 0.08); g.moveTo(f.x + f.r * 0.35, f.y - f.r * 0.05); g.lineTo(f.x + f.r * 0.12, f.y + f.r * 0.08); g.stroke();
      } else if (f.type === 'bird') {
        var b = S.birdPos(f, t), flap = Math.sin(t * 14 + f.ph);
        var BP = root.KCScenery.BIRDS[f.kind || 'bird'] || root.KCScenery.BIRDS.bird;
        g.save(); g.translate(b.x, b.y); g.scale(-BP.s, BP.s);
        g.fillStyle = BP.body; g.beginPath(); g.ellipse(0, 0, 20, 11, 0, 0, TAU); g.fill();
        g.beginPath(); g.arc(16, -5, 8, 0, TAU); g.fill();
        g.fillStyle = BP.beak; g.beginPath(); g.moveTo(23, -6); g.lineTo(33, -3); g.lineTo(23, 0); g.fill();
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(18, -7, 2.6, 0, TAU); g.fill();
        g.fillStyle = BP.wing; g.beginPath(); g.moveTo(-4, -2); g.quadraticCurveTo(-12, -26 * flap - 6, -26, -30 * flap); g.lineTo(6, -3); g.fill();
        g.restore();
        // off-screen warning arrow handled in HUD
      } else if (f.type === 'ring' && !s.taken[f.id]) {
        var pulse = 1 + Math.sin(t * 5 + f.id) * 0.06;
        g.strokeStyle = '#F4A300'; g.lineWidth = 13; g.beginPath(); g.ellipse(f.x, f.y, f.r * 0.45 * pulse, f.r * pulse, 0, 0, TAU); g.stroke();
        g.strokeStyle = '#FFE066'; g.lineWidth = 6; g.stroke();
      }
    }
  };

  Game.prototype._finishLine = function () {
    var g = this.g, L = this.course.length; if (L < this.camX - 100 || L > this.camX + this.viewW + 200) return;
    g.fillStyle = '#FFFFFF'; g.fillRect(L - 6, W.CEIL - 20, 12, W.GROUND - W.CEIL + 40);
    for (var y = W.CEIL; y < W.GROUND; y += 36) for (var c = 0; c < 2; c++) { g.fillStyle = ((y / 36 | 0) + c) % 2 ? '#2B2D42' : '#FFFFFF'; g.fillRect(L + 6 + c * 18, y, 18, 36); }
    g.fillStyle = '#FF5D73'; roundRect(g, L - 90, W.CEIL - 8, 180, 44, 14); g.fill();
    g.fillStyle = '#FFFFFF'; g.font = '800 26px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('FINISH', L, W.CEIL + 23);
  };

  Game.prototype._hud = function () {
    var g = this.g, s = this.s, d = Math.min(root.devicePixelRatio || 1, 2), Wc = this.c.width, sc = this.scale;
    g.setTransform(d, 0, 0, d, 0, 0);
    var w = Wc / d, top = 14 + (this.opts.safeTop || 0);
    var bx = 70, bw = w - 140, by = top + 50, p = S.clamp(s.x / this.course.length, 0, 1), EN = this.endless;
    // Tutorial: hide the HUD plate, progress bar and clock. Coach cards set the pace; the speed gauge and ring count stay.
    if (!this.opts.tutorial) {
      g.fillStyle = 'rgba(43,45,66,0.30)'; roundRect(g, 56, top - 6, w - 112, 72, 18); g.fill();   // HUD plate: keeps the timer and bars readable over any sky or kite
      if (!EN) {
      g.fillStyle = 'rgba(255,255,255,0.55)'; roundRect(g, bx, by, bw, 8, 4); g.fill();
      g.fillStyle = '#FF5D73'; roundRect(g, bx, by, Math.max(8, bw * p), 8, 4); g.fill();
      if (this.ghost) { var gp = S.ghostAt(this.ghost, s.t); g.fillStyle = '#FFFFFF'; g.strokeStyle = '#5D6491'; g.lineWidth = 2; g.beginPath(); g.arc(bx + bw * S.clamp(gp.x / this.course.length, 0, 1), by + 4, 6, 0, TAU); g.fill(); g.stroke(); }
      g.fillStyle = '#FFD166'; g.strokeStyle = '#FF5D73'; g.beginPath(); g.arc(bx + bw * p, by + 4, 7, 0, TAU); g.fill(); g.stroke();
      }
      // timer (daily / region) or distance (endless)
      var tt = this.countdown > 0 ? 0 : (s.finished ? s.finishT : s.t), label = fmt(tt);
      if (EN) label = (this.Wd ? this.Wd.metres(s.x) : 0).toLocaleString('en-US') + ' m';
      g.textAlign = 'center'; g.font = '800 34px Fredoka, system-ui, sans-serif'; g.lineWidth = 6; g.strokeStyle = 'rgba(43,45,66,0.35)';
      g.strokeText(label, w / 2, top + 36); g.fillStyle = '#FFFFFF'; g.fillText(label, w / 2, top + 36);
    }
    if (this.opts.hudExtras) this._hudExtras(g, s, w, top, EN);
    // ghost delta
    if (this.ghost && this.countdown <= 0) {
      var gp2 = S.ghostAt(this.ghost, s.t), dl = (gp2.x - s.x) / Math.max(150, s.vx);
      if (gp2.done) dl = s.t - this.ghost.time + (this.course.length - s.x) / Math.max(150, s.vx);
      g.font = '700 16px Fredoka, system-ui, sans-serif'; g.fillStyle = dl > 0 ? '#FFE3E8' : '#D9FFF1';
      g.fillText((dl > 0 ? '+' : '−') + Math.abs(dl).toFixed(2) + 's vs best', w / 2, top + 84);
    }
    // speed gauge
    var sp = S.clamp((s.vx - 150) / 630, 0, 1);
    g.fillStyle = 'rgba(43,45,66,0.30)'; roundRect(g, 7, top + 6, 24, 120, 12); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; roundRect(g, 14, top + 12, 10, 90, 5); g.fill();
    g.textAlign = 'center'; g.font = '800 9px Fredoka, system-ui, sans-serif'; g.fillStyle = '#FFFFFF'; g.fillText('SPEED', 19, top + 118);
    g.fillStyle = sp > 0.6 ? '#06D6A0' : '#4CC9F0'; roundRect(g, 14, top + 12 + 90 * (1 - sp), 10, 90 * sp, 5); g.fill();
    // incoming bird warnings at right edge
    var F = this.course.features, edge = this.camX + this.viewW;
    for (var i = s.cursor; i < F.length; i++) {
      var f = F[i]; if (f.x0 > edge + 500) break;
      if ((f.type === 'bird' || f.type === 'storm') && f.x > edge && f.x < edge + 500) {
        var yy = f.type === 'bird' ? S.birdPos(f, s.t).y : f.y, sy = (yy + this.oy) * sc / d, a = 1 - (f.x - edge) / 500;
        g.globalAlpha = 0.35 + 0.65 * a; g.fillStyle = f.type === 'bird' ? '#FF5D73' : '#5D6491';
        g.beginPath(); g.moveTo(w - 6, sy); g.lineTo(w - 22, sy - 10); g.lineTo(w - 22, sy + 10); g.closePath(); g.fill(); g.globalAlpha = 1;
      }
    }
    // countdown + hint
    if (this.countdown > 0) {
      var n = Math.ceil(this.countdown), fr = this.countdown - Math.floor(this.countdown);
      g.font = '800 ' + Math.round(90 + 40 * fr) + 'px Fredoka, system-ui, sans-serif'; g.fillStyle = '#FFFFFF'; g.strokeStyle = 'rgba(43,45,66,0.3)'; g.lineWidth = 8;
      g.strokeText(String(n), w / 2, this.c.height / d * 0.42); g.fillText(String(n), w / 2, this.c.height / d * 0.42);
    }
    if (s.t < 4 && !this.opts.autopilot && !this.opts.tutorial) {
      g.font = '700 18px Fredoka, system-ui, sans-serif'; g.fillStyle = 'rgba(43,45,66,0.75)';
      g.fillText('Hold to rise · release to dive', w / 2, this.c.height / d - 40 - (this.opts.safeBottom || 0));
    }
  };

  /* rings counter, durability bar, active perks, toasts and the biome banner */
  Game.prototype._hudExtras = function (g, s, w, top, EN) {
    var i, y;
    // rings: icon + collected / total, and what the second star needs (same wording as the result card: "Rings 18/29")
    if (this.totalRings == null) this.totalRings = this.course.features ? this.course.features.filter(function (f) { return f.type === 'ring'; }).length : 0;
    var goal = this.course.goal, tot = EN ? 0 : this.totalRings, txt = String(s.rings), sub = tot ? ' / ' + tot : '';
    g.font = '800 24px Fredoka, system-ui, sans-serif'; var w1 = g.measureText(txt).width; g.font = '700 16px Fredoka, system-ui, sans-serif'; var w2 = sub ? g.measureText(sub).width : 0;
    var pw = 44 + w1 + w2, px = w - 12 - pw, py = top + 72;
    g.fillStyle = 'rgba(43,45,66,0.38)'; roundRect(g, px, py, pw, 34, 17); g.fill();
    var icx = px + 19, icy = py + 17;   // round gold ring (not an oval, so it never reads as a zero)
    g.strokeStyle = '#F4A300'; g.lineWidth = 6; g.beginPath(); g.arc(icx, icy, 8, 0, TAU); g.stroke(); g.strokeStyle = '#FFE066'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(icx, icy, 8, -2.6, -1.7); g.stroke();
    g.textAlign = 'left'; g.font = '800 24px Fredoka, system-ui, sans-serif'; g.fillStyle = '#FFFFFF'; g.fillText(txt, px + 34, py + 26);
    // ring combo chip (x2 and up): pops when a link is added, drains as the 1.6 s window closes
    if (this.combo >= 2 && this.comboT > 0) {
      var cs = 1 + 0.28 * this.comboPop, cl = '\u00d7' + this.combo + ' combo', cw = 112, cxp = w - 12 - cw / 2, cyp = py + 56;
      g.save(); g.translate(cxp, cyp); g.scale(cs, cs);
      g.fillStyle = 'rgba(255,170,0,0.92)'; roundRect(g, -cw / 2, -14, cw, 28, 14); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)'; roundRect(g, -cw / 2 + 5, 9, (cw - 10) * S.clamp(this.comboT / COMBO_GAP, 0, 1), 3, 1.5); g.fill();
      g.textAlign = 'center'; g.font = '800 19px Fredoka, system-ui, sans-serif'; g.fillStyle = '#FFFFFF'; g.fillText(cl, 0, 6); g.restore();
    }
    if (sub) { g.font = '700 16px Fredoka, system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillText(sub, px + 34 + w1, py + 26); }
    if (goal && !EN) {
      var okG = s.rings >= goal.rings, gy = py + ((this.combo >= 2 && this.comboT > 0) ? 86 : 58);
      g.textAlign = 'right'; g.font = '800 16px Fredoka, system-ui, sans-serif'; g.lineWidth = 5; g.strokeStyle = 'rgba(43,45,66,0.5)';
      var g1 = okG ? '★★ reached' : '★★ needs ' + goal.rings + ' rings', g2 = '★★★ ≤ ' + goal.maxHits + ' hit' + (goal.maxHits === 1 ? '' : 's') + (s.hits > goal.maxHits ? ' (lost)' : ' (' + s.hits + ')');
      g.strokeText(g1, w - 12, gy); g.fillStyle = okG ? '#D9FFF1' : '#FFFFFF'; g.fillText(g1, w - 12, gy);
      g.strokeText(g2, w - 12, gy + 20); g.fillText(g2, w - 12, gy + 20);
    }
    if (s.maxHp) {
      var bw = Math.min(260, w - 150), bx = (w - bw) / 2, by = top + 50, f = S.clamp(this.hpShown / s.maxHp, 0, 1), low = f < 0.3, sh = this.dmgFlash > 0.1 ? (Math.random() - 0.5) * 6 * this.dmgFlash : 0;
      g.fillStyle = 'rgba(43,45,66,0.4)'; roundRect(g, bx + sh - 2, by - 2, bw + 4, 18, 9); g.fill();
      g.fillStyle = low ? (Math.floor(this.time * 5) % 2 ? '#FF3B5C' : '#FF8A9B') : f < 0.6 ? '#FFB020' : '#2BD67B'; roundRect(g, bx + sh, by, Math.max(10, bw * f), 14, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; roundRect(g, bx + sh + 3, by + 2, Math.max(4, bw * f - 6), 4, 2); g.fill();
      g.textAlign = 'center'; g.font = '800 12px Fredoka, system-ui, sans-serif'; g.fillStyle = '#FFFFFF'; g.fillText(Math.ceil(Math.max(0, s.hp)) + ' / ' + s.maxHp, w / 2, by + 11);
      if (s.straining) { g.fillStyle = Math.floor(this.time * 8) % 2 ? '#FF8A5C' : '#FFE3D6'; g.font = '800 14px Fredoka, system-ui, sans-serif'; g.fillText('LINE STRAIN — ease off', w / 2, by + 34); }
      // active perks
      var chips = [], fx = s.fx; if (fx.x2T > s.t) chips.push(['×2', '#FFC933', fx.x2T - s.t]); if (fx.magnetT > s.t) chips.push(['U', '#FF5D73', fx.magnetT - s.t]); if (fx.shield > 0) chips.push(['◈', '#4C9BFF', 0]); if (fx.second > 0) chips.push(['♥', '#FF7AA8', 0]); if (fx.fix) chips.push(['+', '#2BD67B', 0]);
      for (i = 0; i < chips.length; i++) { var cx = w / 2 - (chips.length - 1) * 19 + i * 38, cy = by + 50 + (s.straining ? 14 : 0); g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(cx, cy, 15, 0, TAU); g.fill(); g.fillStyle = chips[i][1]; g.font = '800 16px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(chips[i][0], cx, cy + 6); if (chips[i][2]) { g.strokeStyle = chips[i][1]; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 19, -Math.PI / 2, -Math.PI / 2 + TAU * S.clamp(chips[i][2] / 15, 0, 1)); g.stroke(); } }
    }
    // toasts
    for (i = 0; i < this.toasts.length; i++) { var T = this.toasts[i], a = S.clamp(T.life / 0.4, 0, 1) * S.clamp((T.max - T.life) / 0.12, 0, 1); y = this.c.height / (Math.min(root.devicePixelRatio || 1, 2)) * 0.34 + i * 30 - (T.max - T.life) * 22; g.globalAlpha = a; g.textAlign = 'center'; var fs = 22; g.font = '800 22px Fredoka, system-ui, sans-serif'; var tw0 = g.measureText(T.text).width; if (tw0 > w - 28) { fs = Math.max(13, Math.floor(22 * (w - 28) / tw0)); g.font = '800 ' + fs + 'px Fredoka, system-ui, sans-serif'; } g.lineWidth = 6; g.strokeStyle = 'rgba(43,45,66,0.4)'; g.strokeText(T.text, w / 2, y); g.fillStyle = T.col; g.fillText(T.text, w / 2, y); g.globalAlpha = 1; }
    if (EN && this.bannerT > 0) { var ba = S.clamp(this.bannerT / 0.6, 0, 1) * S.clamp((3.2 - this.bannerT) / 0.4, 0, 1); g.globalAlpha = ba; g.textAlign = 'center'; g.font = '800 30px Fredoka, system-ui, sans-serif'; g.lineWidth = 7; g.strokeStyle = 'rgba(43,45,66,0.4)'; g.strokeText(this.bannerName, w / 2, this.c.height / (Math.min(root.devicePixelRatio || 1, 2)) * 0.22); g.fillStyle = '#FFFFFF'; g.fillText(this.bannerName, w / 2, this.c.height / (Math.min(root.devicePixelRatio || 1, 2)) * 0.22); g.globalAlpha = 1; }
  };

  function roundRect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function cloudBlob(g, x, y, r) { g.beginPath(); g.arc(x, y, r * 0.7, 0, TAU); g.arc(x - r * 0.7, y + r * 0.2, r * 0.5, 0, TAU); g.arc(x + r * 0.7, y + r * 0.2, r * 0.55, 0, TAU); g.arc(x - r * 0.3, y - r * 0.4, r * 0.5, 0, TAU); g.arc(x + r * 0.35, y - r * 0.35, r * 0.45, 0, TAU); g.fill(); }
  function fmt(t) { var m = Math.floor(t / 60), sec = t - m * 60; return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(2); }

  root.KCGame = Game; root.KCfmt = fmt;
})(this);
