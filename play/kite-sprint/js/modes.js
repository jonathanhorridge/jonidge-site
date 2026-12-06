/* World map, endless mode, ring workshop and the "second chance" ad offer. Installed by app.js (KCModes.install(App)). */
(function (root) {
  'use strict';
  var Wd = root.KCWorld, Store = root.KCStore, S = root.KCSim, Cos = root.KCCos;
  var ICON = { coast: '🌊', desert: '🏜️', alps: '🏔️', storm: '⛈️', city: '🏮', arctic: '❄️' };
  var STAT_NAMES = { lift: 'Lift', dive: 'Dive speed', dur: 'Durability', gust: 'Gust handling', magnet: 'Ring magnet' };
  var STAT_HINT = { lift: 'Climb faster while you hold', dive: 'Gain speed faster in a dive', dur: 'More HP in Endless · keep more speed after a hit', gust: 'Tailwinds push harder, headwinds slow you less', magnet: 'Rings are picked up from further away' };
  var CAUSE = { bird: 'a bird strike', storm: 'a storm cell', zap: 'lightning', blast: 'a firework blast', crash: 'a crash into rock', scrape: 'scraping the ground', strain: 'an overstressed line' };
  var REVIVE_FRAC = 0.4, REVIVE_INV = 2.5, REVIVE_COUNTDOWN = 6;
  var A, ui, $;

  function resetScroll() { if (A.resetScroll) A.resetScroll(); else if (ui) ui.scrollTop = 0; }
  function ringIco() { return '<i class="ringico"></i>'; }
  function wallet() { return '<span class="wallet" id="wallet">' + ringIco() + '<b>' + Store.data.rings + '</b></span>'; }
  function stars(n, of) { var s = ''; for (var i = 0; i < of; i++) s += '<span class="st' + (i < n ? ' on' : '') + '">★</span>'; return s; }
  function gearOpts(endless, ids) { var G = Store.gear(); return { mods: G.mods, hp: G.hp, look: G.kite.look, fx: endless ? Wd.fxFromPerks(ids || []) : null }; }

  /* ---------- launching a game with the shared run screen ---------- */
  function launch(opts, back) {
    A.stopGame(); if (root.KC.bg) { root.KC.bg.stop(); root.KC.bg = null; }
    ui.className = 'screen run'; ui.innerHTML = '<button class="btn icon pause" id="b-home" aria-label="Leave">✕</button>'; resetScroll();
    var g = null;
    $('b-home').onclick = function (e) {
      e.stopPropagation();
      if (g && g.endless && !g.ended && g.countdown <= 0) A.confirmQuit(g, { title: 'End this flight?', text: 'Your distance so far counts and you keep the rings you collected.', yes: 'End flight' }, function () { var d = $('revive'); if (d) d.remove(); g.endRun(); });
      else A.confirmQuit(g, { title: 'Leave this course?', text: 'Rings and stars from this attempt are lost.', yes: 'Leave course' }, back);
    };
    A.applyAudio();
    g = new root.KCGame(A.canvas, Object.assign({
      autopilot: A.params.get('autopilot') === '1', timeScale: +A.params.get('ts') || 1, reduced: A.reduced(), haptics: A.cfg().haptics, onHaptic: A.haptic, loadout: Store.loadout(), hudExtras: true,
      onCount: function (n) { root.Sfx.play(n ? 'count' : 'go', 0.7); }
    }, opts));
    A.setGame(g); root.KC.game = g; g.start(); return g;
  }

  /* ================= WORLD MAP ================= */
  function world() {
    A.stopGame(); if (root.KC.bg) { root.KC.bg.stop(); root.KC.bg = null; }
    var W = Store.worldView(), R = Wd.REGIONS, total = Wd.totalStars(W), next = null;
    R.forEach(function (r) { var st = Wd.regionStats(W, r.id); if (!next && Wd.regionUnlocked(W, r.id) && st.cleared < Wd.COURSES_PER_REGION) next = r.id; });
    ui.className = 'screen world';
    ui.innerHTML = '<div class="topbar"><button class="btn icon back" id="w-back" aria-label="Back">‹</button><h2>World</h2>' + wallet() + '</div>' +
      '<div class="wmap" id="wmap">' + root.KCWorldMap.svg(function (id) { return Wd.regionUnlocked(W, id); }) + R.map(function (r) {
        var un = Wd.regionUnlocked(W, r.id), st = Wd.regionStats(W, r.id), done = st.cleared >= Wd.COURSES_PER_REGION, pp = root.KCWorldMap.PINS[r.id];
        return '<button class="pin' + (un ? '' : ' locked') + (done ? ' done' : '') + (r.id === next ? ' next' : '') + '" data-region="' + r.id + '" style="left:' + (pp[0] / root.KCWorldMap.VW * 100).toFixed(2) + '%;top:' + (pp[1] / root.KCWorldMap.VH * 100).toFixed(2) + '%" aria-label="' + r.name + '">' +
          '<span class="pi">' + (un ? ICON[r.id] : '🔒') + '</span>' + (un ? '<small class="bd">' + st.cleared + '/' + Wd.COURSES_PER_REGION + '</small>' : '') + '<em class="nm">' + r.name + '</em></button>';
      }).join('') + '</div>' +
      '<div class="worldfoot"><div class="tot"><b>★ ' + total + '</b><small>of ' + (R.length * Wd.COURSES_PER_REGION * 3) + ' stars</small></div>' +
      '<div class="rlist">' + R.map(function (r) { var un = Wd.regionUnlocked(W, r.id), st = Wd.regionStats(W, r.id); return '<button class="rrow' + (un ? '' : ' locked') + '" data-region="' + r.id + '"><span>' + (un ? ICON[r.id] : '🔒') + '</span><b>' + r.name + '</b><i><u style="width:' + Math.round(100 * st.cleared / Wd.COURSES_PER_REGION) + '%"></u></i><small>' + (un ? st.cleared + '/' + Wd.COURSES_PER_REGION : 'locked') + '</small></button>'; }).join('') + '</div>' +
      '<p class="fine">Clear ' + Wd.UNLOCK_NEED + ' courses in a region to open the next one. Finish a whole region to unlock its kite in the Workshop.</p>' +
      '<div class="row2"><button class="btn" id="w-shop">🛠 Workshop</button><button class="btn" id="w-endless">♾️ Endless</button></div></div>';
    resetScroll();
    $('w-back').onclick = function () { A.tap(); A.home(); };
    $('w-shop').onclick = function () { A.tap(); workshop(world); };
    $('w-endless').onclick = function () { A.tap(); endlessPre(); };
    ui.querySelectorAll('.pin, .rrow').forEach(function (b) { b.onclick = function () { A.tap(); region(b.getAttribute('data-region')); }; });
  }

  function region(id) {
    var W = Store.worldView(), r = Wd.REGIONS.filter(function (x) { return x.id === id; })[0], idx = Wd.REGIONS.indexOf(r), un = Wd.regionUnlocked(W, id), st = Wd.regionStats(W, id), prev = Wd.REGIONS[idx - 1];
    var kite = Wd.KITES.filter(function (k) { return k.region === id; })[0], old = $('sheet'); if (old) old.remove();
    var m = document.createElement('div'); m.className = 'modal sheet'; m.id = 'sheet';
    var grid = '';
    for (var n = 0; n < Wd.COURSES_PER_REGION; n++) {
      var cu = un && Wd.courseUnlocked(W, id, n), s = W.stars[Wd.courseId(id, n)] || 0;
      grid += '<button class="course' + (cu ? '' : ' locked') + (s ? ' cleared' : '') + '" data-n="' + n + '"' + (cu ? '' : ' disabled') + '><b>' + (cu ? n + 1 : '🔒') + '</b><span>' + stars(s, 3) + '</span></button>';
    }
    var c0 = Wd.courseFor(id, 0);
    m.innerHTML = '<div class="card region" style="--rc:' + r.theme.hill[1] + ';--rs:' + r.theme.sky[0] + '"><div class="rhead"><span class="ricon">' + ICON[id] + '</span><div><h2>' + r.name + '</h2><small>' + r.tag + '</small></div></div>' +
      '<p class="blurb">' + r.blurb + '</p>' +
      (un ? '<div class="cgrid">' + grid + '</div>' +
        '<p class="goals"><span>★ Finish the course</span><span>★★ Collect ' + c0.goal.rings + '/' + c0.totalRings + ' rings (60%)</span><span>★★★ Take at most ' + c0.goal.maxHits + ' hit' + (c0.goal.maxHits === 1 ? '' : 's') + '</span></p>' +
        '<p class="fine">' + st.cleared + '/' + Wd.COURSES_PER_REGION + ' cleared · ' + st.stars + ' ★ · +' + Wd.ECON.star + ' rings for every new star, +' + Wd.ECON.finish + ' for finishing' + (kite ? '<br>Clear all ' + Wd.COURSES_PER_REGION + ' to unlock the <b>' + kite.name + '</b> kite in the Workshop' + (Wd.kiteUnlocked(W, kite.id) ? ' (unlocked ✓)' : '') : '') + '</p>'
        : '<div class="lockmsg">🔒 Clear ' + Wd.UNLOCK_NEED + ' courses in <b>' + (prev ? prev.name : '') + '</b> to open this region.</div>') +
      '<button class="btn primary" id="r-close">Close</button></div>';
    ui.appendChild(m);
    m.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.course'); if (b && !b.disabled) { A.tap(); m.remove(); playRegion(id, +b.getAttribute('data-n')); }
      else if (e.target === m || e.target.id === 'r-close') { m.remove(); }
    });
  }

  function playRegion(id, n) {
    var c = Wd.courseFor(id, n);
    launch({ course: c, gear: gearOpts(false), onFinish: function (r) { regionResults(c, r); } }, world);
  }

  function regionResults(c, r) {
    var out = Store.worldSubmit(c, r), reg = Wd.REGIONS.filter(function (x) { return x.id === c.region; })[0], W = Store.worldView(), br = 5 + 5 * out.stars;
    Store.addBreeze(br);
    var hasNext = c.n + 1 < Wd.COURSES_PER_REGION && Wd.courseUnlocked(W, c.region, c.n + 1);
    var g2 = r.rings >= c.goal.rings, g3 = g2 && r.hits <= c.goal.maxHits;
    ui.className = 'screen results world-res';
    ui.innerHTML = '<div class="card"><div class="rtag">' + ICON[c.region] + ' ' + reg.name + ' · course ' + (c.n + 1) + '</div>' +
      '<div class="starrow">' + stars(out.stars, 3) + '</div>' +
      '<div class="big">' + A.fmt(r.time) + '</div>' +
      '<ul class="goalist"><li class="ok">★ Finished</li><li class="' + (g2 ? 'ok' : 'no') + '">★★ Rings ' + r.rings + '/' + c.totalRings + ' <small>(need ' + c.goal.rings + ' = 60%)</small></li><li class="' + (g3 ? 'ok' : 'no') + '">★★★ Hits ' + r.hits + ' <small>(max ' + c.goal.maxHits + ')</small></li></ul>' +
      (out.boosted ? '<div class="sub good">Early-flyer bonus: +50% rings until your first upgrade</div>' : '') +
      '<div class="earn">+' + A.cu(out.pay) + ' ' + ringIco() + ' rings <small>(' + r.rings + ' collected × ' + Wd.ECON.ring + ' + ' + Wd.ECON.finish + ' finish' + (out.bonus ? ' + ' + out.bonus + ' star bonus' : '') + ')</small></div>' +
      '<div class="sub">+' + br + ' 🌬️ Breeze</div>' +
      '<div class="hooks">' + (out.stars >= 3 ? '<div class="hook">🌟 Perfect: all three stars!</div>' : !g2 ? '<div class="hook">🎯 Next star: ' + Math.max(1, c.goal.rings - r.rings) + ' more ring' + (c.goal.rings - r.rings > 1 ? 's' : '') + ' (need ' + c.goal.rings + ')</div>' : '<div class="hook">🎯 Next star: finish with at most ' + c.goal.maxHits + ' hit' + (c.goal.maxHits === 1 ? '' : 's') + ' (you had ' + r.hits + ')</div>') + (r.combo >= 3 ? '<div class="hook">✨ Best ring combo ×' + r.combo + '</div>' : '') + '</div>' +
      (out.newRegion ? '<div class="sub good">🗺️ New province unlocked!</div>' : '') +
      (out.newKite ? '<div class="sub good">🪁 ' + out.newKite.name + ' unlocked in the Workshop!</div>' : '') +
      (hasNext ? '<button class="btn primary" id="rr-next">Next course</button>' : '') +
      '<div class="row2"><button class="btn" id="rr-retry">Retry</button><button class="btn" id="rr-map">Map</button></div></div>';
    A.countUps(ui);
    var starEls = ui.querySelectorAll('.starrow .st.on'); starEls.forEach(function (el, i) { el.style.animationDelay = (0.25 + i * 0.35) + 's'; setTimeout(function () { root.Sfx.play('star', 0.8, 1 + i * 0.12); A.haptic('tap'); }, 250 + i * 350); });
    if (out.gained) root.Sfx.play('coin', 0.6);
    resetScroll();
    if (hasNext) $('rr-next').onclick = function () { A.tap(); playRegion(c.region, c.n + 1); };
    $('rr-retry').onclick = function () { A.tap(); playRegion(c.region, c.n); };
    $('rr-map').onclick = function () { A.tap(); world(); };
  }

  /* ================= ENDLESS ================= */
  function endlessPre() {
    A.stopGame(); if (root.KC.bg) { root.KC.bg.stop(); root.KC.bg = null; }
    var D = Store.data, G = Store.gear(), E = D.endless;
    var stay = /\bendless-pre\b/.test(ui.className);
    ui.className = 'screen endless-pre';
    ui.innerHTML = '<div class="topbar"><button class="btn icon back" id="e-back" aria-label="Back">‹</button><h2>Endless</h2>' + wallet() + '</div>' +
      '<div class="e-scroll">' +
      '<div class="card best"><div class="bigm">' + E.best.toLocaleString('en-US') + ' m</div><small>your best distance · ' + E.runs + ' run' + (E.runs === 1 ? '' : 's') + '</small></div>' +
      '<div class="card rules"><p>Fly as far as you can. The course never ends and gets harder. The biome changes every 800 m.</p>' +
      '<p><b>Your kite takes damage</b> from birds, storms, lightning, fireworks, rock, scraping the ground (0.3 s is free, then it wears) and from holding top speed too long. At 0 HP it breaks.</p>' +
      '<p>Grab patches in the air: 🔧 repair · ×2 rings · 🛡 shield · 🧲 magnet.</p></div>' +
      '<div class="card flying"><div><small>Flying</small><b>' + G.kite.name + '</b></div><div><small>HP</small><b>' + G.hp + '</b></div><button class="btn mini" id="e-shop">Workshop</button></div>' +
      '<div class="card perks"><div class="qhead"><b>Run perks</b><small>buy with rings, then arm for the next run</small></div>' +
      Wd.PERKS.map(function (p) {
        var cnt = Store.perkCount(p.id), armed = E.armed.indexOf(p.id) >= 0;
        return '<div class="perk' + (armed ? ' armed' : '') + '" data-perk="' + p.id + '"><span class="pic">' + p.icon + '</span><div class="ptx"><b>' + p.name + '</b><small>' + p.desc + '</small></div>' +
          '<div class="pbtn"><button class="btn mini buy" data-buyperk="' + p.id + '"' + (D.rings < p.price ? ' disabled' : '') + '>' + ringIco() + p.price + '</button>' +
          '<button class="btn mini arm' + (armed ? ' on' : '') + '" data-arm="' + p.id + '"' + (cnt ? '' : ' disabled') + '>' + (armed ? 'Armed ✓' : 'Arm ×' + cnt) + '</button></div></div>';
      }).join('') + '</div></div>' +
      '<div class="e-go-bar"><button class="btn primary" id="e-go">Start flight</button></div>';
    if (!stay) resetScroll();
    $('e-back').onclick = function () { A.tap(); A.home(); };
    $('e-shop').onclick = function () { A.tap(); workshop(endlessPre); };
    $('e-go').onclick = function () { A.tap(); startEndless(); };
    ui.onclick = function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b) return;
      var buy = b.getAttribute('data-buyperk'), arm = b.getAttribute('data-arm');
      if (buy) { if (Store.buyPerk(buy) === 'ok') { root.Sfx.unlock(); root.Sfx.play('coin', 0.7); Store.armPerk(buy, true); } endlessPre(); }
      else if (arm) { Store.armPerk(arm, E.armed.indexOf(arm) < 0); root.Sfx.play('click', 0.5); endlessPre(); }
    };
  }
  function startEndless() {
    ui.onclick = null;
    var ids = Store.takeArmed(), seed = A.params.get('eseed') || String(Math.floor(Math.random() * 1e9)), c = Wd.endlessCourse(seed);
    launch({ course: c, gear: gearOpts(true, ids), perkIds: ids, onBreak: breakOffer, onFinish: endlessResults }, endlessPre);
  }

  /* The kite broke (HP 0, and the Second Chance perk, if armed, has already been used up): offer one rewarded-ad second chance per run. */
  function breakOffer(info, g) {
    var adOn = info.canAd && root.Ads.available();
    if (!adOn) { g.endRun(); return; }
    var d = document.createElement('div'); d.className = 'revive'; d.id = 'revive'; var left = REVIVE_COUNTDOWN, timer = 0;
    d.innerHTML = '<div class="card"><h2>Your kite broke!</h2><p class="sub">' + info.metres.toLocaleString('en-US') + ' m · hit by ' + (CAUSE[info.cause] || 'something nasty') + '</p>' +
      '<button class="btn primary" id="b-revive">▶ Watch an ad for a second chance</button>' +
      '<small>Back in the air with ' + Math.round(REVIVE_FRAC * 100) + '% HP and a moment of safety. Once per run.</small>' +
      '<button class="btn" id="b-endrun">End run (<span id="cd">' + left + '</span>)</button></div>';
    ui.appendChild(d);
    function end() { clearInterval(timer); if (d.parentNode) d.remove(); g.endRun(); }
    timer = setInterval(function () { if (!d.parentNode) { clearInterval(timer); return; } left--; var cd = $('cd'); if (cd) cd.textContent = left; if (left <= 0) end(); }, 1000);
    $('b-endrun').onclick = function (e) { e.stopPropagation(); end(); };
    $('b-revive').onclick = function (e) {
      e.stopPropagation(); clearInterval(timer); this.disabled = true; $('b-endrun').disabled = true; root.Sfx.unlock();
      root.Ads.showRewarded('second_chance', A.fakeAd).then(function (ok) {
        if (ok) { d.remove(); g.revive(REVIVE_FRAC, REVIVE_INV); }
        else { var b = $('b-revive'); if (b) b.textContent = 'No ad available right now'; setTimeout(end, 1300); }
      });
    };
  }

  function endlessResults(info) {
    var out = Store.endlessSubmit(info), br = 10 + Math.floor(out.metres / 200), reg = Wd.biomeAt(info.x);
    if (out.metres >= 100) root.KCReferralsUI.playUnit();   // invite-a-friend: a finished Endless run (not an instant quit) is one play unit
    Store.addBreeze(br);
    if (out.newBest) root.Sfx.play('best', 0.9);
    ui.className = 'screen results endless-res';
    ui.innerHTML = '<div class="card"><div class="rtag">♾️ Endless</div><div class="medal">' + (out.newBest ? '🏆' : '🪁') + '</div><h2>' + (out.newBest ? 'New best!' : 'Kite down') + '</h2>' +
      '<div class="big">' + out.metres.toLocaleString('en-US') + ' m</div>' +
      '<div class="sub">' + (CAUSE[info.cause] ? 'Broken by ' + CAUSE[info.cause] + ' in ' + reg.name : 'Flight over') + '</div>' +
      '<div class="stats"><div><b>' + out.best.toLocaleString('en-US') + '</b><small>best (m)</small></div><div><b>' + info.rings + '</b><small>rings</small></div><div><b>' + Math.round(info.dmg || 0) + '</b><small>damage taken</small></div></div>' +
      '<div class="stats hitrow"><div><b>' + (info.hits || 0) + '</b><small>obstacles hit</small></div><div><b>' + (info.scrapes || 0) + '</b><small>scrapes</small></div></div>' +
      (out.boosted ? '<div class="sub good">Early-flyer bonus: +50% rings until your first upgrade</div>' : '') +
      '<div class="earn">+' + A.cu(out.bank) + ' ' + ringIco() + ' rings <small>(' + info.rings + ' collected × ' + Wd.ECON.ring + ' + ' + (out.bank - info.rings * Wd.ECON.ring) + ' for distance, 1 per ' + Wd.ECON.metresPerRing + ' m)</small></div>' +
      '<div class="sub">+' + br + ' 🌬️ Breeze</div>' +
      '<div class="hooks"><div class="hook">' + (out.newBest ? '🏆 A new record. How much further can you go?' : '🎯 ' + Math.max(1, out.best - out.metres).toLocaleString('en-US') + ' m to beat your best of ' + out.best.toLocaleString('en-US') + ' m') + '</div>' + (info.combo >= 3 ? '<div class="hook">✨ Best ring combo ×' + info.combo + '</div>' : '') + '</div>' +
      '<button class="btn primary" id="er-again">One more run</button>' +
      '<div class="row2"><button class="btn" id="er-shop">🛠 Workshop</button><button class="btn" id="er-home">Home</button></div></div>';
    A.countUps(ui);
    resetScroll();
    $('er-again').onclick = function () { A.tap(); startEndless(); };   // start a new flight right away (don't drop the player back under the fold on the pre-run screen)
    $('er-shop').onclick = function () { A.tap(); workshop(endlessPre); };
    $('er-home').onclick = function () { A.tap(); A.home(); };
  }

  /* ================= WORKSHOP ================= */
  var sel = null;
  function drawKitePrev(cv, kite, t, size) {
    var g = cv.getContext('2d'), w = cv.width, h = cv.height, th = (kite.region && Wd.REGIONS.filter(function (r) { return r.id === kite.region; })[0] || Wd.REGIONS[0]).theme;
    var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = th.hill[1]; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.82); g.quadraticCurveTo(w * 0.3, h * 0.7, w * 0.6, h * 0.84); g.quadraticCurveTo(w * 0.85, h * 0.72, w, h * 0.8); g.lineTo(w, h); g.fill();
    var x = w * 0.5, y = h * 0.46 + Math.sin(t * 1.6) * h * 0.04, ang = Math.sin(t * 1.2) * 0.12 + 0.1, k = kite.look;
    g.save(); g.scale(size, size); Cos.drawKite(g, x / size, y / size, ang, k, 1, 1); g.restore();
  }
  function workshop(back) {
    A.stopGame(); if (root.KC.bg) { root.KC.bg.stop(); root.KC.bg = null; }
    var W = Store.worldView(), raf = 0, t0 = performance.now(), D = Store.data; if (!sel || !Wd.KITE_BY[sel]) sel = D.gear.equipped;
    var stay = /\bshop\b/.test(ui.className);
    ui.className = 'screen shop'; ui.onclick = null;
    function render() {
      D = Store.data; var k = Wd.KITE_BY[sel], ks = Store.kiteState(sel), lv = ks.levels, tiers = D.gear.tiers[sel] || {}, reg = k.region && Wd.REGIONS.filter(function (r) { return r.id === k.region; })[0];
      var rs = k.region ? Wd.regionStats(W, k.region) : null, status = '';
      var action = ks.equipped ? '<button class="btn primary" disabled>Equipped ✓</button>' : ks.owned ? '<button class="btn primary" id="k-equip">Equip</button>' :
        !ks.unlocked ? '<button class="btn" disabled>🔒 Clear ' + reg.name + ' (' + rs.cleared + '/' + Wd.COURSES_PER_REGION + ')</button>' :
        '<button class="btn primary" id="k-buy"' + (D.rings < k.price ? ' disabled' : '') + '>Buy · ' + ringIco() + k.price + '</button>';
      var rows = Object.keys(STAT_NAMES).map(function (st) {
        var base = k.base[st], tn = tiers[st] || 0, tot = lv[st], cost = Store.upgradeCost(sel, st), segs = '', list = Wd.tierCost(D.gear.tiers, sel, st);
        for (var i = 1; i <= 10; i++) segs += '<i class="' + (i <= base ? 'b' : i <= tot ? 't' : '') + '"></i>';
        var pips = ''; for (var j = 0; j < Wd.MAX_TIER; j++) pips += '<u class="' + (j < tn ? 'on' : '') + '"></u>';
        return '<div class="stat" data-stat="' + st + '"><div class="sl"><b>' + STAT_NAMES[st] + '</b><small>' + STAT_HINT[st] + '</small></div><div class="segs">' + segs + '</div><div class="pips">' + pips + '</div>' +
          (ks.owned ? (cost == null ? '<span class="maxed">MAX</span>' : '<button class="btn mini up" data-up="' + st + '"' + (D.rings < cost || tot >= 10 ? ' disabled' : '') + '>▲ ' + ringIco() + cost + (list != null && cost < list ? ' <em>first</em>' : '') + '</button>') : '<span class="maxed">·</span>') + '</div>';
      }).join('');
      ui.innerHTML = '<div class="topbar"><button class="btn icon back" id="s-back" aria-label="Back">‹</button><h2>Workshop</h2>' + wallet() + '</div>' +
        '<div class="kchips">' + Wd.KITES.map(function (x) { var s2 = Store.kiteState(x.id); return '<button class="kchip' + (x.id === sel ? ' on' : '') + (s2.equipped ? ' eq' : '') + '" data-kite="' + x.id + '"><canvas width="96" height="96" data-chip="' + x.id + '"></canvas><small>' + (s2.owned ? (s2.equipped ? '✓ ' : '') + x.name : s2.unlocked ? x.name : '🔒 ' + x.name) + '</small></button>'; }).join('') + '</div>' +
        '<div class="card kdetail"><canvas id="kprev" width="680" height="300"></canvas><div class="qhead"><h2>' + k.name + '</h2><span class="hp">♥ ' + Wd.maxHp(lv) + ' HP</span></div><p class="blurb">' + k.blurb + '</p>' +
        '<div class="stats-list">' + rows + '</div>' + action +
        (Store.earlyBoost() && ks.owned ? '<p class="fine good">Your first upgrade is half price (15 rings). World and Endless runs also pay +50% rings until then.</p>' : '') +
        '<p class="fine">Upgrades work in the World and in Endless. The daily course and ghost races always use standard stats, so they stay fair for everyone.</p></div>';
      Array.prototype.forEach.call(ui.querySelectorAll('canvas[data-chip]'), function (cv) { var kk = Wd.KITE_BY[cv.getAttribute('data-chip')]; drawKitePrev(cv, kk, 0, 1.6); });
      $('s-back').onclick = function () { cancelAnimationFrame(raf); A.tap(); back(); };
    }
    function draw() { var cv = $('kprev'); if (cv) drawKitePrev(cv, Wd.KITE_BY[sel], (performance.now() - t0) / 1000, 2.8); raf = requestAnimationFrame(draw); }
    ui.onclick = function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b) return;
      var kid = b.getAttribute('data-kite'), up = b.getAttribute('data-up');
      if (kid) { sel = kid; root.Sfx.play('click', 0.5); render(); }
      else if (up) { if (Store.upgrade(sel, up) === 'ok') { root.Sfx.unlock(); root.Sfx.play('repair', 0.7); } render(); }
      else if (b.id === 'k-buy') { if (Store.buyKite(sel) === 'ok') { root.Sfx.unlock(); root.Sfx.play('coin', 0.8); Store.equipKite(sel); } render(); }
      else if (b.id === 'k-equip') { Store.equipKite(sel); root.Sfx.play('click', 0.6); render(); }
    };
    render(); if (!stay) resetScroll(); draw();
  }

  root.KCModes = {
    install: function (app) { A = app; ui = app.ui; $ = app.$; root.KCModes.world = world; root.KCModes.endless = endlessPre; root.KCModes.workshop = function () { workshop(app.home); }; root.KCModes.playRegion = playRegion; root.KCModes.ringIco = ringIco; root.KCModes.wallet = wallet; },
    REVIVE_FRAC: REVIVE_FRAC, REVIVE_INV: REVIVE_INV, REVIVE_COUNTDOWN: REVIVE_COUNTDOWN
  };
})(this);
