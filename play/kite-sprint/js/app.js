/* Screens: home (daily card, quests, streak + freeze), run, results, settings. Input: touch / mouse / Space / Up. */
(function (root) {
  'use strict';
  var C = root.KC_CONFIG, S = root.KCSim, Store = root.KCStore, fmt = root.KCfmt;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('game'), ui = $('ui'), game = null, mode = 'daily', seed = null, course = null, par = {};
  var params = new URLSearchParams(location.search);
  var N = root.KiteNative || null;

  function todaySeed() { return params.get('seed') || S.dailySeed(new Date()); }
  function parFor(c) { if (!par[c.seed]) par[c.seed] = S.botRun(c).state.finishT; return par[c.seed]; }
  function medal(t, p) {
    if (t <= p * 0.94) return { id: 'master', name: 'Wind Master', em: '🏆' };
    if (t <= p * 1.0) return { id: 'gold', name: 'Gold', em: '🥇' };
    if (t <= p * 1.08) return { id: 'silver', name: 'Silver', em: '🥈' };
    return { id: 'bronze', name: 'Bronze', em: '🥉' };
  }
  function cfg() { return Store.data.settings; }
  /* Results polish (presentation only): numbers count up (skipped with reduced motion), and the "one more run" hooks never change any stored value. */
  function countUps(scope) {
    applyMotion(); var els = scope.querySelectorAll('.cu'); if (!els.length) return;
    var rm = reduced(), t0 = performance.now(), DUR = 750;
    if (rm) return;
    els.forEach(function (el) { el.textContent = '0'; });
    (function step(now) {
      var k = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - k, 3);
      els.forEach(function (el) { el.textContent = String(Math.round(+el.getAttribute('data-to') * e)); });
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  function cu(n) { return '<span class="cu" data-to="' + n + '">' + n + '</span>'; }
  function lacking(t, p) { return t > p * 1.08 ? { id: 'Silver', d: t - p * 1.08 } : t > p ? { id: 'Gold', d: t - p } : t > p * 0.94 ? { id: 'Wind Master', d: t - p * 0.94 } : null; }
  function reduced() { var r = cfg().reduced; return r == null ? !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) : r; }
  function applyMotion() { document.body.classList.toggle('rm', reduced()); }
  function applyAudio() { Sfx.configure(cfg().sfx, cfg().music); }
  function haptic(kind) {
    if (!cfg().haptics) return;
    try {
      if (N && N.isNative) N.Haptics.impact({ style: kind === 'break' ? (N.ImpactStyle.Heavy || N.ImpactStyle.Medium) : kind === 'hit' ? N.ImpactStyle.Medium : N.ImpactStyle.Light });
      else if (navigator.vibrate) navigator.vibrate(kind === 'break' ? [70, 40, 90] : kind === 'hit' ? 40 : 15);
    } catch (e) {}
  }
  function tap() { Sfx.unlock(); applyAudio(); Sfx.play('click', 0.6); haptic('tap'); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function questsHtml() {
    return Store.questState().map(function (q) {
      var pct = Math.round(100 * q.progress / q.n);
      return '<div class="quest' + (q.done ? ' done' : '') + '"><div class="qtext"><span>' + esc(q.text) + '</span><small>' + q.progress + '/' + q.n + ' · +' + q.reward + ' 🌬️</small>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
        (q.claimed ? '<span class="claimed">✓</span>' : q.done ? '<button class="btn claim" data-claim="' + q.id + '">Claim</button>' : '') + '</div>';
    }).join('');
  }

  function resetScroll() {
    ui.scrollTop = 0;
    try { window.scrollTo(0, 0); } catch (e) {}
    var se = document.scrollingElement || document.documentElement;
    if (se) se.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
    var nodes = ui.querySelectorAll('*');
    for (var i = 0; i < nodes.length; i++) { if (nodes[i].scrollTop) nodes[i].scrollTop = 0; }
  }
  function home() {
    stopGame();
    seed = todaySeed(); course = S.generate(seed);
    var best = Store.best(seed), d = seed.replace('gustrally-', ''), p = parFor(course), D = Store.data;
    ui.className = 'screen home';
    ui.innerHTML =
      '<button class="btn icon gear" id="b-settings" aria-label="Settings">⚙️</button>' + root.KCModes.wallet() +
      '<div class="logo"><span class="logo-kite"></span><h1>' + C.title + '</h1><p class="tag">Hold to rise · release to dive</p></div>' +
      '<div class="card daily">' +
        '<div class="row"><span class="pill">Daily course</span><span class="date">' + d + '</span></div>' +
        '<div class="theme">' + course.theme.name + '</div>' +
        '<div class="stats"><div><b>' + (best ? fmt(best.time) : '—') + '</b><small>your best</small></div><div><b>' + fmt(p) + '</b><small>par</small></div>' +
        '<div><b>' + Store.streakShown() + '🔥</b><small>streak</small></div><div><b>' + D.freezes + '❄️</b><small title="Saves your streak if you miss a day. Earn one every 7 days.">freeze</small></div></div>' +
        '<button class="btn primary" id="b-daily">' + (best ? 'Race your ghost' : 'Fly today\u2019s course') + '</button>' +
        '<div class="next" id="next"></div>' +
      '</div>' +
      '<div class="modes"><button class="btn mode world" id="b-world"><span>🗺️</span><b>World</b><small>6 regions</small></button><button class="btn mode endless" id="b-endless"><span>♾️</span><b>Endless</b><small>how far?</small></button><button class="btn mode shop" id="b-shop"><span>🛠</span><b>Workshop</b><small>kites &amp; upgrades</small></button></div>' +
      '<div class="card quests"><div class="qhead"><b>Daily quests</b><span class="breeze">🌬️ ' + D.breeze + '</span></div><div id="quests">' + questsHtml() + '</div></div>' +
      '<div class="row2"><button class="btn" id="b-practice">Practice</button><button class="btn" id="b-locker">🪁 Locker</button></div>' +
      '<div class="row2"><button class="btn mini howto" id="b-howto">▶ How to play (20 s)</button></div>' +
      root.KCReferralsUI.homeHtml() +
      '<footer>' + C.brand + ' · prototype v' + C.version + '</footer>';
    resetScroll();
    $('b-daily').onclick = function () { tap(); mode = 'daily'; play(seed); };
    $('b-practice').onclick = function () { tap(); mode = 'practice'; play('practice-' + Math.floor(Math.random() * 1e9)); };
    $('b-settings').onclick = function () { tap(); settings(); };
    $('b-howto').onclick = function () { tap(); startTutorial(); };
    root.KCReferralsUI.wireHome();
    $('b-world').onclick = function () { tap(); root.KCModes.world(); };
    $('b-endless').onclick = function () { tap(); root.KCModes.endless(); };
    $('b-shop').onclick = function () { tap(); root.KCModes.workshop(); };
    $('b-locker').onclick = function () { tap(); locker(); };
    $('quests').onclick = function (e) {
      var id = e.target.getAttribute && e.target.getAttribute('data-claim'); if (!id) return;
      var r = Store.claimQuest(id); if (r) { Sfx.unlock(); Sfx.play('ring', 0.8); home(); }
    };
    tickNext();
    if (!Store.tutorialDone() && !welcomed && params.get('tut') !== '0' && params.get('autopilot') !== '1') { welcomed = true; welcome(); }
  }

  // ---------- guided first flight (about 20 s, skippable, replayable from Home and Settings) ----------
  var welcomed = false;
  function welcome() {
    var m = document.createElement('div'); m.className = 'modal welcome'; m.id = 'welcome';
    m.innerHTML = '<div class="card"><div class="big">🪁</div><h2>Welcome to ' + C.title + '!</h2><p class="fine">Learn to fly in 20 seconds: a short guided flight shows you how to climb, dive, grab rings and ride the wind.</p>' +
      '<button class="btn primary" id="w-go">Show me (20 s)</button><button class="btn" id="w-skip">Skip, I know how</button></div>';
    document.body.appendChild(m);
    $('w-go').onclick = function () { tap(); m.remove(); startTutorial(); };
    $('w-skip').onclick = function () { Sfx.play('click', 0.5); Store.markTutorial(); m.remove(); };
  }
  function startTutorial() {
    stopGame(); if (root.KC.bg) { root.KC.bg.stop(); root.KC.bg = null; }
    var st = document.getElementById('settings'); if (st) st.remove(); var wl = document.getElementById('welcome'); if (wl) wl.remove();
    mode = 'tutorial';
    ui.className = 'screen run'; ui.innerHTML = '<button class="btn icon pause" id="b-home" aria-label="Skip tutorial">✕</button><div id="tutbox"></div>'; resetScroll();
    function skip() { Store.markTutorial(); home(); }
    var coach = new root.KCTutorial.Coach($('tutbox'), skip);
    $('b-home').onclick = function (e) { e.stopPropagation(); skip(); };
    applyAudio();
    game = new root.KCGame(canvas, {
      course: root.KCTutorial.course(), hudExtras: true, tutorial: true, timeScale: +params.get('ts') || 1, countdown: 0, startY: root.KCTutorial.START_Y, reduced: reduced(), haptics: cfg().haptics, onHaptic: haptic, loadout: Store.loadout(),
      onTick: function (g, dt) { coach.update(g, dt); },
      onCount: function (n) { Sfx.play(n ? 'count' : 'go', 0.7); },
      onFinish: function (r) { Store.markTutorial(); tutorialResults(r); }
    });
    root.KC.game = game; game.start();
  }
  function tutorialResults(r) {
    var tot = root.KCTutorial.course().features.filter(function (f) { return f.type === 'ring'; }).length;
    ui.className = 'screen results';
    ui.innerHTML = '<div class="card"><div class="medal">🎓</div><h2>You\u2019re ready!</h2><div class="sub">You caught ' + r.rings + ' of ' + tot + ' rings in ' + fmt(r.time) + '.</div>' +
      '<div class="sub">The tutorial is practice only: it earns no rings and doesn\u2019t count for your streak.</div>' +
      '<button class="btn primary" id="t-daily">Fly today\u2019s course</button><div class="row2"><button class="btn" id="t-again">Replay tutorial</button><button class="btn" id="t-home">Home</button></div></div>';
    resetScroll();
    $('t-daily').onclick = function () { tap(); mode = 'daily'; seed = todaySeed(); course = S.generate(seed); play(seed); };
    $('t-again').onclick = function () { tap(); startTutorial(); };
    $('t-home').onclick = function () { tap(); home(); };
  }
  function tickNext() {
    var el = $('next'); if (!el) return;
    var now = new Date(), next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1), ms = next - now;
    var h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    el.textContent = 'New course in ' + h + 'h ' + String(m).padStart(2, '0') + 'm ' + String(s).padStart(2, '0') + 's';
    setTimeout(tickNext, 1000);
  }

  function legalLive(page) { var b = (C.legal && C.legal.base) || ''; return b ? (b.replace(/\/$/, '') + '/' + page) : ('legal/' + page + '.html'); }
  function legalLocal(page) { return 'legal/' + page + '.html'; }
  /** Prefer the public jonidge.com pages; fall back to the bundled copy when the device is offline. */
  function openLegal(page, ev) {
    if (ev) ev.preventDefault();
    var url = (typeof navigator !== 'undefined' && navigator.onLine === false) ? legalLocal(page) : legalLive(page);
    if (root.open) root.open(url, '_blank', 'noopener'); else location.href = url;
  }

  // ---------- cloud save + Restore purchases (Settings) ----------
  var CLOUD_NAMES = { icloud: 'iCloud', playgames: 'Google Play Games', mock: 'the test cloud' };
  function cloudHtml() {
    if (!root.KCCloud || !root.KCCloud.enabled()) return '';
    var nm = CLOUD_NAMES[root.KCCloud.backendName()] || 'your cloud account';
    return '<div class="cloudbox" id="cloudbox"><p class="fine"><b>Progress backup.</b> Your rings, Breeze, purchases and progress are backed up to your own ' + nm + ' account, so they come back after a reinstall or on a new phone. Jonidge cannot see this data. If ' + nm + ' is not available, the save stays on this device.</p>' +
      '<button class="btn mini" id="b-cloudsync">Back up now</button> <span class="fine" id="cloud-msg" role="status"></span></div>';
  }
  function restoreHtml() {
    if (!(IAP.mode === 'store' || IAP.mode === 'mock')) return '';   // web / purchases off: nothing to restore
    return '<div class="restorebox"><button class="btn mini" id="b-restore2">Restore purchases</button> <span class="fine" id="restore-msg" role="status"></span></div>';
  }
  function wireCloudSettings(m) {
    var cs = m.querySelector('#b-cloudsync');
    if (cs) cs.onclick = function () {
      var msg = m.querySelector('#cloud-msg'); cs.disabled = true; msg.textContent = 'Syncing...';
      root.KCCloud.sync('manual').then(function (r) { cs.disabled = false; msg.textContent = r && r.ok ? (r.restored ? 'Progress restored' : 'Backed up') : (r && r.skipped ? 'Backup is not available on this device right now' : 'Could not sync, try again later'); });
    };
    var rs = m.querySelector('#b-restore2');
    if (rs) rs.onclick = function () {
      var msg = m.querySelector('#restore-msg'); rs.disabled = true; msg.textContent = 'Checking...';
      IAP.restore().then(function (ok) {
        rs.disabled = false;
        var names = (IAP.lastRestored || []).map(function (s) { var pk = IAP.PACKS.filter(function (x) { return x.sku === s; })[0]; return pk ? pk.name : null; }).filter(Boolean);
        msg.textContent = !ok ? 'Could not reach the store' : names.length ? 'Restored: ' + names.join(', ') : 'Nothing to restore';
        if (ok && names.length && root.KCCloud) root.KCCloud.changed(true);
      });
    };
  }
  function cloudToast(text) {
    var t = document.createElement('div'); t.className = 'ref-toast cloud-toast'; t.setAttribute('role', 'status'); t.textContent = text; document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, 4200);
  }
  function inRun() { return !!(game && !game.ended && !(game.s && game.s.finished)); }
  function wireCloud() {
    var CS = root.KCCloud; if (!CS) return; CS.attach(Store);
    CS.onChange = function (kind) {
      if (kind === 'restored') cloudToast('Progress restored');
      if (!inRun() && document.getElementById('b-daily')) root.KC.home();   // refresh the wallet on the title screen; never interrupt a run
    };
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (CS.enabled()) CS.push('background'); }
      else { if (CS.enabled()) CS.sync('resume'); if (IAP.refresh) IAP.refresh(); }
    });
    root.addEventListener && root.addEventListener('pagehide', function () { if (CS.enabled()) CS.push('background'); });
  }

  function settings() {
    var m = document.createElement('div'); m.className = 'modal'; m.id = 'settings';
    function row(key, label, val) { return '<label class="set"><span>' + label + '</span><input type="checkbox" data-k="' + key + '"' + (val ? ' checked' : '') + '><i class="sw"></i></label>'; }
    m.innerHTML = '<div class="card"><h2>Settings</h2>' + row('sfx', 'Sound effects', cfg().sfx) + row('music', 'Music', cfg().music) +
      row('haptics', 'Haptics (vibration)', cfg().haptics) + row('reduced', 'Reduced motion (no shake or flashes)', reduced()) +
      '<p class="fine"><a href="' + legalLive(C.legal && C.legal.privacy || 'privacy') + '" data-legal="privacy" target="_blank" rel="noopener">Privacy Policy</a> · <a href="' + legalLive(C.legal && C.legal.terms || 'terms') + '" data-legal="terms" target="_blank" rel="noopener">Terms</a> · <a href="' + legalLive(C.legal && C.legal.deletion || 'data-deletion') + '" data-legal="data-deletion" target="_blank" rel="noopener">Delete data</a> · <a href="' + legalLive(C.legal && C.legal.support || 'support') + '" data-legal="support" target="_blank" rel="noopener">Support</a></p>' +
      (root.KCOnline && root.KCOnline.enabled() ? '<button class="btn mini" id="b-delonline">Delete my online data</button>' : '') +
      root.KCReferralsUI.settingsHtml() +
      (Ads.mode === 'live' && Ads.privacyRequired ? '<button class="btn mini" id="b-privopts">Ad privacy choices</button>' : '') +
      cloudHtml() + restoreHtml() +
      '<button class="btn" id="b-howto2">▶ How to play: guided flight (20 s)</button><p class="fine">Contact: ' + C.supportEmail + '</p><button class="btn primary" id="b-close">Done</button></div>';
    document.body.appendChild(m);
    m.addEventListener('change', function (e) { var k = e.target.getAttribute('data-k'); if (!k) return; Store.set(k, e.target.checked); applyAudio(); if (k === 'haptics' && e.target.checked) haptic('hit'); });
    var del = $('b-delonline'); if (del) del.onclick = function () { root.KCOnline.deleteAccount().then(function () { del.textContent = 'Online data deleted'; del.disabled = true; }).catch(function () { del.textContent = 'Could not reach the server, try again later'; }); };
    m.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[data-legal]'); if (a) openLegal(a.getAttribute('data-legal'), e); });
    root.KCReferralsUI.wireSettings(m);
    wireCloudSettings(m);
    var po = $('b-privopts'); if (po) po.onclick = function () { Ads.showPrivacyOptions(); };
    $('b-howto2').onclick = function () { tap(); startTutorial(); };
    $('b-close').onclick = function () { m.remove(); Sfx.play('click', 0.5); };
  }

  function play(sd) {
    stopGame();
    var c = sd === seed ? course : S.generate(sd);
    ui.className = 'screen run'; ui.innerHTML = '<button class="btn icon pause" id="b-home" aria-label="Home">✕</button>'; resetScroll();
    $('b-home').onclick = function (e) { e.stopPropagation(); confirmQuit(game, { title: 'Leave this run?', text: mode === 'daily' ? 'Your progress on today\u2019s course will be lost.' : 'Your progress on this practice course will be lost.', yes: 'Leave run' }, home); };
    applyAudio();
    Store.ghostsFor(sd).then(function (gs) {
      game = new root.KCGame(canvas, {
        course: c, ghost: gs[0] || null, hudExtras: true, autopilot: params.get('autopilot') === '1', timeScale: +params.get('ts') || 1,
        reduced: reduced(), haptics: cfg().haptics, onHaptic: haptic, loadout: Store.loadout(),
        onCount: function (n) { Sfx.play(n ? 'count' : 'go', 0.7); },
        onFinish: function (r) { results(c, r); }
      });
      root.KC.game = game;
      game.start();
    });
  }

  function results(c, r) {
    var daily = mode === 'daily', p = parFor(c), m = medal(r.time, p);
    var res = Store.submit(c.seed, r, daily, { par: p });
    if (daily) root.KCReferralsUI.playUnit();   // invite-a-friend: a finished daily is one play unit (no effect on the run, the course or ghosts)
    var earned = 10 + r.rings + (m.id === 'master' ? 25 : m.id === 'gold' ? 15 : m.id === 'silver' ? 8 : 3) + (res.improved && res.prev ? 10 : 0);
    Store.addBreeze(earned);
    if (res.improved && res.prev) Sfx.play('best', 0.8);
    var delta = res.prev ? r.time - res.prev.time : null, nx = lacking(r.time, p), best = res.improved || !res.prev ? r.time : res.prev.time;
    var hook = delta == null ? 'Race your new ghost and go faster!' : delta < 0 ? 'New best! Your old ghost is retired. Can you beat yourself again?' : delta < 0.5 ? 'So close: just ' + delta.toFixed(2) + 's off your best. Your ghost is waiting.' : 'Your best is ' + fmt(best) + '. Race your ghost!';
    var hooks = '<div class="hooks"><div class="hook">👻 ' + hook + '</div>' + (nx ? '<div class="hook">🎯 Next medal: ' + nx.id + ', ' + nx.d.toFixed(2) + 's faster</div>' : '<div class="hook">🏆 Top medal! Aim for a new best time.</div>') +
      (r.combo >= 3 ? '<div class="hook">✨ Best ring combo ×' + r.combo + '</div>' : '') + '</div>';
    var nDone = Store.questState().filter(function (q) { return q.done && !q.claimed; }).length;
    ui.className = 'screen results';
    ui.innerHTML =
      '<div class="card">' +
        '<div class="medal medal-' + m.id + '">' + m.em + '</div><h2>' + m.name + '</h2>' +
        '<div class="big">' + fmt(r.time) + '</div>' +
        (delta == null ? '<div class="sub">First flight on this course: your ghost is saved</div>' :
          '<div class="sub ' + (delta < 0 ? 'good' : 'bad') + '">' + (delta < 0 ? 'New best! −' : '+') + Math.abs(delta).toFixed(2) + 's vs best</div>') +
        '<div class="stats"><div><b>' + r.rings + '/' + c.features.filter(function (f) { return f.type === 'ring'; }).length + '</b><small>rings</small></div><div><b>' + r.hits + '</b><small>hits</small></div><div><b>' + fmt(p) + '</b><small>par</small></div></div>' +
        '<div class="earn">+' + cu(earned) + ' 🌬️ Breeze · +' + cu(res.ringsEarned) + ' ' + root.KCModes.ringIco() + ' rings <small>(' + r.rings + ' collected × ' + root.KCWorld.ECON.ring + (daily ? ' + ' + root.KCWorld.ECON.finish + ' finish bonus' : '') + ')</small></div>' +
        (res.freezeUsed ? '<div class="sub good">❄️ Streak freeze saved your streak!</div>' : '') +
        (res.freezeGained ? '<div class="sub good">❄️ You earned a streak freeze (7-day streak)</div>' : '') +
        (daily ? '<div class="sub">🔥 ' + Store.data.streak + '-day streak</div>' : '<div class="sub">Practice runs don\u2019t count for the daily streak</div>') +
        (nDone ? '<div class="sub good">🎯 ' + nDone + ' quest' + (nDone > 1 ? 's' : '') + ' ready to claim on Home</div>' : '') +
        hooks +
        '<button class="btn primary" id="b-again">One more run</button>' +
        adButtonHtml(earned) +
        '<div class="row2"><button class="btn" id="b-share">Share</button><button class="btn" id="b-home2">Home</button></div>' +
      '</div>';
    wireAd(earned); countUps(ui);
    resetScroll();
    $('b-again').onclick = function () { tap(); play(c.seed); };
    $('b-home2').onclick = function () { tap(); home(); };
    $('b-share').onclick = function () {
      var txt = '🪁 ' + C.title + ' ' + c.seed.replace('gustrally-', '') + ' — ' + fmt(r.time) + ' ' + m.em + ' (' + r.rings + ' rings)';
      if (N && N.isNative) N.Share.share({ text: txt }).catch(function () {});
      else if (navigator.share) navigator.share({ text: txt }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { $('b-share').textContent = 'Copied!'; });
    };
  }

  // ---------- rewarded ad: optional "double Breeze" (disabled unless KC_CONFIG.ads.mode is on) ----------
  function adButtonHtml(earned) {
    if (!Ads.available() || Store.adsLeft() <= 0) return '<button class="btn ghosty" id="b-ad" disabled>▶ Double Breeze (ads are off)</button>';
    return '<button class="btn ghosty on" id="b-ad">▶ Watch a short ad: +' + earned + ' 🌬️ Breeze (' + Store.adsLeft() + ' left today)</button>';
  }
  function wireAd(earned) {
    var b = $('b-ad'); if (!b || b.disabled) return;
    b.onclick = function () {
      b.disabled = true; Sfx.unlock();
      Ads.showRewarded('double_breeze', fakeAd).then(function (ok) {
        if (ok) { Store.noteAd(); Store.addBreeze(earned); b.textContent = '✓ +' + earned + ' 🌬️ Breeze added'; Sfx.play('ring', 0.8); }
        else b.textContent = 'No ad available right now';
      });
    };
  }
  /** Placeholder shown only in the browser test mode (?ads=mock). */
  function fakeAd() {
    return new Promise(function (res) {
      var m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="card"><h2>Test ad</h2><p class="fine">Simulated rewarded ad (no real ad, nothing is requested).</p><button class="btn primary" id="b-fakeclose">Close and claim reward</button></div>';
      document.body.appendChild(m); $('b-fakeclose').onclick = function () { m.remove(); res(true); };
    });
  }

  // ---------- locker (cosmetics shop) ----------
  var lockerTab = 'kite', Cos = root.KCCos;
  function locker() {
    var m = document.createElement('div'); m.className = 'modal locker'; m.id = 'locker';
    document.body.appendChild(m); var raf = 0, t0 = performance.now();
    function slotItems() { return Cos[lockerTab.toUpperCase() + 'S']; }
    function render() {
      var L = Store.loadout(), items = slotItems();
      m.innerHTML = '<div class="card"><div class="qhead"><h2>Locker</h2><span class="breeze">🌬️ ' + Store.data.breeze + '</span></div>' +
        '<div class="tabs">' + ['kite', 'tail', 'trail'].map(function (k) { return '<button class="tab' + (k === lockerTab ? ' on' : '') + '" data-tab="' + k + '">' + (k === 'kite' ? 'Kites' : k === 'tail' ? 'Tails' : 'Trails') + '</button>'; }).join('') + '</div>' +
        '<p class="fine">Cosmetics only. They never change how you fly. Earn Breeze by flying.</p>' +
        '<div class="grid">' + items.map(function (it) {
          var own = Store.owns(lockerTab, it.id), eq = L[lockerTab] === it.id, afford = Store.data.breeze >= it.price;
          return '<div class="item' + (eq ? ' eq' : '') + '"><canvas width="240" height="150" data-prev="' + it.id + '"></canvas><b>' + esc(it.name) + '</b>' +
            (eq ? '<span class="tag on">Equipped</span>' : own ? '<button class="btn mini" data-eq="' + it.id + '">Equip</button>' :
              '<button class="btn mini buy" data-buy="' + it.id + '"' + (afford ? '' : ' disabled') + '>🌬️ ' + it.price + '</button>') + '</div>';
        }).join('') + '</div>' + packHtml() + '<button class="btn primary" id="b-lclose">Done</button></div>';
    }
    function packHtml() {
      if (!IAP.enabled()) return '';
      return IAP.PACKS.map(function (p) { var owned = Store.data.packs[p.sku]; return '<div class="pack"><div><b>' + esc(p.name) + '</b><small>' + esc(p.blurb) + ' · cosmetic only, all items also earnable with Breeze</small></div>' +
        (owned ? '<span class="tag on">Owned</span>' : '<button class="btn mini" data-pack="' + p.sku + '"' + (IAP.mode === 'store' && !IAP.priceLabel(p) ? ' disabled' : '') + '>' + (IAP.mode === 'mock' ? 'Test buy' : (IAP.priceLabel(p) || 'Buy')) + '</button>') + '</div>'; }).join('') +
        (IAP.mode === 'store' || IAP.mode === 'mock' ? '<p class="fine"><button class="btn mini" id="b-restore">Restore purchases</button> ' + (IAP.needsWithdrawalNote() ? 'Digital content is delivered immediately; by buying you agree it starts right away and your 14-day right of withdrawal ends once it is delivered.' : '') + '</p>' : '');
    }
    function draw() {
      var L = Store.loadout(), t = (performance.now() - t0) / 1000;
      Array.prototype.forEach.call(m.querySelectorAll('canvas[data-prev]'), function (cv) { Cos.preview(cv, lockerTab, cv.getAttribute('data-prev'), L, t); });
      raf = requestAnimationFrame(draw);
    }
    m.addEventListener('click', function (e) {
      var t = e.target; if (!t.getAttribute) return;
      var tab = t.getAttribute('data-tab'), eq = t.getAttribute('data-eq'), buy = t.getAttribute('data-buy'), pk = t.getAttribute('data-pack');
      if (tab) { lockerTab = tab; Sfx.play('click', 0.5); render(); }
      else if (eq) { Store.equip(lockerTab, eq); Sfx.unlock(); Sfx.play('click', 0.6); render(); }
      else if (buy) { var r = Store.buy(lockerTab, buy); if (r === 'ok') { Sfx.unlock(); Sfx.play('ring', 0.8); Store.equip(lockerTab, buy); } render(); }
      else if (pk) { var pack = IAP.PACKS.filter(function (x) { return x.sku === pk; })[0]; IAP.purchase(pack, function () { return root.confirm ? root.confirm('Test mode: pretend to buy ' + pack.name + '? Nothing is charged.') : true; }).then(function (r2) { if (r2.ok) { Store.grantItems(pack.items, pack.sku); Sfx.play('ring', 0.8); render(); } }); }
      else if (t.id === 'b-restore') { t.textContent = 'Checking...'; IAP.restore().then(function (ok) { t.textContent = ok ? 'Restored (if you owned it)' : 'Could not reach the store'; setTimeout(render, 900); }); }
      else if (t.id === 'b-lclose') { cancelAnimationFrame(raf); m.remove(); if (root.KC.bg) { /* idle kite keeps its old look until next visit */ } home(); }
    });
    render(); draw();
  }

  function stopGame() { var q = document.getElementById('quit'); if (q) q.remove(); if (game) { game.stop(); game = null; } }
  /** Quit confirmation for runs that have started: the game pauses behind it. Runs that haven't started or are already over leave straight away. */
  function confirmQuit(g, o, onYes) {
    if (!g || g.countdown > 0 || g.ended || g.breaking || (g.s && g.s.finished)) { onYes(); return; }
    if (document.getElementById('quit')) return;
    g.pause(); var m = document.createElement('div'); m.className = 'modal quit'; m.id = 'quit';
    m.innerHTML = '<div class="card"><h2>' + o.title + '</h2><p class="fine">' + o.text + '</p><button class="btn primary" id="q-stay">Keep flying</button><button class="btn" id="q-leave">' + o.yes + '</button></div>';
    document.body.appendChild(m);
    $('q-stay').onclick = function () { m.remove(); Sfx.play('click', 0.5); g.resume(); };
    $('q-leave').onclick = function () { m.remove(); Sfx.play('click', 0.5); g.resume(); onYes(); };
  }

  // input
  var ignoreCancelUntil = 0;
  function blockMenu(e) { e.preventDefault(); ignoreCancelUntil = (root.performance ? performance.now() : Date.now()) + 500; }
  ['contextmenu', 'selectstart', 'dragstart'].forEach(function (ev) {
    canvas.addEventListener(ev, blockMenu); ui.addEventListener(ev, blockMenu);
  });
  function down(e) { if (!game) return; if (e.target.closest && e.target.closest('button')) return; Sfx.unlock(); game.setHold(true); if (e.cancelable) e.preventDefault(); }
  function up() { if (game) game.setHold(false); }
  function onPointerCancel() {
    var now = root.performance ? performance.now() : Date.now();
    if (now < ignoreCancelUntil) return;   // a blocked context menu often fires pointercancel; keep the hold
    up();
  }
  ui.addEventListener('pointerdown', down); canvas.addEventListener('pointerdown', down);
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', onPointerCancel); root.addEventListener('blur', up);
  root.addEventListener('keydown', function (e) { if (e.code === 'Space' || e.code === 'ArrowUp') { if (game) { Sfx.unlock(); game.setHold(true); e.preventDefault(); } } });
  root.addEventListener('keyup', function (e) { if (e.code === 'Space' || e.code === 'ArrowUp') up(); });
  root.addEventListener('resize', function () { if (game) game.resize(); if (root.KC && root.KC.bg) root.KC.bg.resize(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) up(); });
  // scrolling lists on the home screen must still scroll by touch
  ui.addEventListener('touchmove', function () {}, { passive: true });

  // idle background: an autopilot kite flies behind the home screen
  function idle() {
    var bg = new root.KCGame(canvas, { course: S.generate(todaySeed()), autopilot: true, silent: true, hud: false, reduced: reduced(), loadout: Store.loadout(), onFinish: function () {} });
    bg.countdown = 0; bg._hud = function () {}; root.KC.bg = bg; bg.start();
  }
  root.KC = { home: home, play: play, store: Store, sim: S };
  root.KCModes.install({ ui: ui, $: $, canvas: canvas, params: params, tap: tap, haptic: haptic, esc: esc, fmt: fmt, cu: cu, countUps: countUps, applyAudio: applyAudio, reduced: reduced, cfg: cfg, fakeAd: fakeAd,
    resetScroll: resetScroll, home: function () { root.KC.home(); }, confirmQuit: confirmQuit, stopGame: stopGame, setGame: function (g) { game = g; } });
  var _home = home; home = function () { stopGame(); if (root.KC.bg) root.KC.bg.stop(); _home(); idle(); };
  var _play = play; play = function (sd) { if (root.KC.bg) { root.KC.bg.stop(); root.KC.bg = null; } _play(sd); };
  root.KC.home = home; root.KC.play = play;
  // durable storage first (native Preferences -> localStorage mirror), then start
  KCPlatform.whenReady(function () {
    Store.hydrate(); applyAudio(); Ads.start(); root.KCReferralsUI.start();
    IAP.onOwned = function (sku) { var pk = IAP.PACKS.filter(function (x) { return x.sku === sku; })[0]; if (pk && !Store.data.packs[sku]) Store.grantItems(pk.items, pk.sku); };
    IAP.init(); wireCloud();
    // Restore from the cloud before the title screen when it answers quickly (fresh install on a new phone); otherwise the merge lands a moment later.
    var started = false, go = function () { if (started) return; started = true; home(); };
    if (root.KCCloud && root.KCCloud.enabled()) { setTimeout(go, 1500); root.KCCloud.sync('launch').then(go, go); } else go();
  });
})(this);
