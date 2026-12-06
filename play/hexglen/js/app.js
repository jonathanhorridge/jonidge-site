/* Hexglen UI. Plain JS, no build step (webDir = www for Capacitor). */
(function () {
  'use strict';
  var H = window.HH, M = window.HHMeta, A = window.HHArt, AU = window.HHAudio, ST = window.HHStore, PF = window.HHPlatform, NT = window.HHNotify;
  var CFG = window.HEXGLEN_CONFIG, OF = window.HHOffers, AD = window.HHAds, IAP = window.HHIap, LB = window.HHLeaderboard.create(CFG, ST, window.fetch ? window.fetch.bind(window) : null);
  var GAME_URL = 'jonidge.com/play/hexglen';
  var view = document.getElementById('view');
  var REAL_TODAY = H.utcDateKey();
  var params = new URLSearchParams(location.search);
  var dateKey = REAL_TODAY, overridden = false;
  if (params.get('date') && H.validDateKey(params.get('date'))) { dateKey = params.get('date'); overridden = dateKey !== REAL_TODAY; }
  if (params.get('fresh') === '1') { ST.reset(); if (params.get('tutorial') !== '1') ST.set('tutorial', true); }   // test hook: clean slate (tutorial skipped unless &tutorial=1)
  var settings = Object.assign({ sfx: true, music: false, haptics: true, skin: 'meadow', reminder: { on: false, time: '19:00' } }, ST.get('settings', {}));
  /* ---- optional invite-a-friend (js/referrals.js). Off unless config.flags.referrals is true, or ?referrals=stub on localhost for development ---- */
  var RC = CFG.referrals, RFX = window.HHReferrals, RBX = window.HHReferralsBackend;
  var devStubOn = new URLSearchParams(location.search).get('referrals') === 'stub' && RC.devStub === 'localhost' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var liveOn = CFG.flags.referrals === true && !devStubOn;   // never construct the live Firebase adapter for tests, screenshots, or the stub
  var RBK = RBX.select(RC, { store: window.HHStore, devStub: devStubOn, enabled: liveOn, allowLive: liveOn, opts: { gameId: RC.gameId, cap: RC.cap, maxTriesPerDay: RC.maxTriesPerDay, rewardA: RC.rewardA, rewardB: RC.rewardB, currencyName: RC.currencyName } });
  var RF = RFX.create({ store: window.HHStore, backend: RBK }).init(Object.assign({}, RC, { enabled: CFG.flags.referrals === true || devStubOn }));
  var inviteSyncOffline = false;
  /* ---- optional cloud save (js/cloudsave.js): the player's own iCloud / Play Games account. Off unless CLOUD_SAVE_ENABLED and native; ?cloudsave=stub on localhost = fake cloud for tests ---- */
  var CSX = window.HHCloudSave, CCFG = CFG.cloudSave || {}, applyingCloud = false;
  var csDev = new URLSearchParams(location.search).get('cloudsave') === 'stub' && CCFG.devStub === 'localhost' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var csBackend = csDev ? CSX.stubBackend(window.localStorage) : (CFG.flags.CLOUD_SAVE_ENABLED === true && PF.native ? CSX.nativeBackend(PF.cloudPlugin(), PF.os === 'ios' ? 'icloud' : 'playgames') : null);
  var CS = CSX.create({
    store: ST, backend: csBackend, config: { enabled: !!csBackend && (csDev || CFG.flags.CLOUD_SAVE_ENABLED === true), debounceMs: csDev && params.get('cloudms') ? +params.get('cloudms') : CCFG.debounceMs },
    hooks: {
      owned: function () { return IAP.owned; }, grantOwned: function (ids) { IAP.grantOwned(ids); },
      settings: function () { return settings; },
      applySettings: function (s) { SETTINGS_SYNC.forEach(function (k) { if (s && s[k] !== undefined) settings[k] = s[k]; }); },
      canApply: function () { return screen !== 'game'; }, beforeApply: function () { applyingCloud = true; }, afterApply: function () { applyingCloud = false; },
      onApplied: function () { settingsApplied(); },
      onRestored: function () { toast('Progress restored'); }
    }
  });
  var SETTINGS_SYNC = CSX.SETTINGS_KEYS;
  var CLOUD_KEYS = { results: 1, best: 1, streak: 1, covered: 1, events: 1, villagers: 1, village: 1, tutorial: 1, 'iap.owned': 1, settings: 1 };
  ST.onChange(function (k) { if (CS.enabled() && CLOUD_KEYS[k] && !applyingCloud) CS.schedule('change'); });   // debounced ~5 s: currency (streak freezes), decorations, settings
  function settingsApplied() {                      // cloud data was merged in: refresh what the UI keeps in memory
    applyingCloud = true; try { saveSettings(); PF.setHaptics(settings.haptics); AU.setSfx(settings.sfx); AU.setMusic(settings.music); applySkin(); } finally { applyingCloud = false; }
    if (screen === 'home') renderHome();
  }
  function cloudPushNow(why) { if (CS.enabled()) CS.schedule(why, 0); }     // purchases, finished puzzles, app to background

  var screen = 'home', g = null, daily = null, preview = null, counted = false, svgEl = null, lastScoreShown = 0, busy = false, timers = [], gameDate = dateKey, focusReq = -1, hl = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.className = 'show'; clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = ''; }, 2400); }
  function clearTimers() { timers.forEach(clearInterval); timers = []; ST.remove('active'); }   // every screen change passes here; the game screen sets 'active' again
  function saveSettings() { ST.set('settings', settings); }

  /* ---------------- saved data ---------------- */
  function results() { return ST.get('results', {}); }
  function streak() { return ST.get('streak', H.emptyStreak()); }
  function village() { return ST.get('village', []); }
  function covered() { return ST.get('covered', []); }
  function eventState() { return ST.get('events', {}); }
  function villagerState() { return ST.get('villagers', {}); }
  function daysPlayed() { return Object.keys(results()).length; }
  function isCountedDate(d) { return d === REAL_TODAY; }
  function usableSkins() { return OF.usableSkins(daysPlayed(), IAP.owned); }
  /* ---- rewarded-ad bonuses (opt-in; off in the browser) ---- */
  function adState() { return ST.get('adstate', OF.emptyState()); }
  function adsOn() { return AD.enabled(); }
  function promptsOn() { return adsOn() && !IAP.noAds(); }          // "no ad prompts" hides the offers shown during play; Settings keeps them
  function offerCtx() { return { today: REAL_TODAY, streak: streak(), undosLeft: g ? g.undosLeft : 0, started: !!g, finishedToday: !!results()[REAL_TODAY] }; }
  function offerOK(id) { return adsOn() && OF.status(adState(), id, offerCtx()).available; }
  /* shows the rewarded ad, then applies the reward. cb(result) is called only when the reward was earned. */
  function watchOffer(id, cb, always) {
    always = always || function () {};
    if (!offerOK(id)) { always(); return toast('That bonus is not available right now'); }
    AU.ensure(); toast('Loading a short video…');
    AD.showRewarded(id).then(function (r) {
      if (!r.rewarded) { always(); return toast(r.reason === 'closed-early' ? 'Video closed early, no reward this time' : r.reason === 'no-consent' ? 'Ads need your privacy choice first (Settings)' : 'No video available right now, try again later'); }
      var res = OF.claim(adState(), id, offerCtx()); ST.set('adstate', res.offers);
      if (id === 'freeze' || id === 'rescue') ST.set('streak', res.streak);
      PF.haptic('success'); cb(res); always();
    });
  }
  function applySkin() {
    var ok = usableSkins();
    if (ok.indexOf(settings.skin) < 0) settings.skin = 'meadow';
    A.setSkin(settings.skin);
  }
  function syncReminders() {
    var sr = streak(), alive = H.streakAlive(sr, REAL_TODAY);
    NT.sync({ on: settings.reminder.on, time: settings.reminder.time, solvedToday: !!results()[REAL_TODAY], streak: alive ? sr.streak : 0 });
  }
  function starStr(n) { var s = ''; for (var i = 0; i < 3; i++) s += '<span class="star' + (i < n ? ' on' : '') + '">★</span>'; return '<span class="stars">' + s + '</span>'; }
  function vname(reqId) { var v = M.villagerFor(reqId); return v ? v.name : ''; }
  function avatar(id, px) { return '<svg class="avatar" width="' + px + '" height="' + px + '" viewBox="-14 -34 28 44" aria-hidden="true">' + A.DEFS + A.person(id) + '</svg>'; }

  /* ---------------- shared pieces ---------------- */
  function bagIcons(d) {
    var c = {}; d.tiles.forEach(function (t) { c[t] = (c[t] || 0) + 1; });
    return H.TYPES.map(function (t) { return '<span class="bagi" title="' + H.LABEL[t] + '">' + H.EMOJI[t] + '<b>' + c[t] + '</b></span>'; }).join('');
  }
  function calendarHtml() {
    var res = results(), strip = M.calendarStrip(REAL_TODAY, res, covered(), 7);
    return '<div class="cal" data-testid="calendar">' + strip.map(function (d) {
      var icon = d.status === 'played' ? '✓' : d.status === 'frozen' ? '❄️' : d.status === 'today' ? '•' : '';
      return '<div class="cd ' + d.status + (d.isToday ? ' tod' : '') + '" data-status="' + d.status + '"><span class="dw">' + d.dow + '</span><span class="dm">' + icon + '</span><span class="dn">' + d.day + '</span></div>';
    }).join('') + '</div>';
  }
  function eventCardHtml(date) {
    var th = M.weeklyTheme(date), ev = eventState()[th.weekKey] || { days: [], claimed: false };
    var dots = ''; for (var i = 0; i < th.daysNeeded; i++) dots += '<span class="dot' + (i < ev.days.length ? ' on' : '') + '"></span>';
    return '<div class="card event" data-testid="event" style="--ec:' + th.color + '"><div class="ehead"><span class="eicon">' + th.icon + '</span><div><div class="etitle">' + th.name + '</div>' +
      '<div class="esub">This week · ends ' + th.endsOn + '</div></div></div><p class="wtext">' + esc(th.blurb) + '</p>' +
      '<div class="egoal">Goal: ' + esc(th.text) + '</div><div class="eprog"><span class="dots">' + dots + '</span><span>' + (ev.claimed ? 'Reward claimed: ' + esc(th.reward.name) : 'Reach it on ' + th.daysNeeded + ' days to win the ' + esc(th.reward.name)) + '</span></div></div>';
  }

  /* ---------------- VILLAGE RENDERING ---------------- */
  var VS = 30;
  function villageSVG(o) {
    o = o || {};
    var items = village(), lay = M.layoutVillage(items), maxRing = 1, byCell = {};
    lay.forEach(function (p) { byCell[p.q + ',' + p.r] = p; maxRing = Math.max(maxRing, H.dist([p.q, p.r], [0, 0])); });
    var R = Math.max(2, maxRing + 1), cells = [];
    for (var r = -R; r <= R; r++) for (var q = -R; q <= R; q++) if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= R) cells.push([q, r]);
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    cells.forEach(function (c) {
      var x = VS * A.SQ3 * (c[0] + c[1] / 2), y = VS * 1.5 * A.K * c[1];
      minX = Math.min(minX, x - VS * 0.87); maxX = Math.max(maxX, x + VS * 0.87); minY = Math.min(minY, y - VS * A.K - 50); maxY = Math.max(maxY, y + VS * A.K + 14);
    });
    var revealFrom = o.reveal ? items.length - o.reveal : items.length, html = '', sparkle = '';
    cells.forEach(function (c) {
      var p = byCell[c[0] + ',' + c[1]], ring = H.dist(c, [0, 0]), cls = ring === R ? 'fringe' : '', wild = null;
      if (!p && ring >= 1 && M.hashCell(c[0], c[1]) < 0.4) wild = M.hashCell(c[1], c[0]) < 0.5 ? 'tree' : 'trees';
      var hexHtml = A.villageHex(c[0], c[1], VS, p ? p.item : null, cls, p ? null : wild);
      if (p && p.i >= revealFrom) {
        var d = ((p.i - revealFrom) * 0.55 + 0.35).toFixed(2), px = VS * A.SQ3 * (c[0] + c[1] / 2), py = VS * 1.5 * A.K * c[1];
        hexHtml = '<g class="newitem" style="--d:' + d + 's">' + hexHtml + '</g>';
        sparkle += '<text class="spark" x="' + px.toFixed(0) + '" y="' + (py - 34).toFixed(0) + '" style="--d:' + d + 's" text-anchor="middle" font-size="16">✨</text>';
      }
      if (p && p.item.kind === 'villager') hexHtml = '<g class="vclick" data-villager="' + p.item.type + '">' + hexHtml + '</g>';
      html += hexHtml;
    });
    var W = Math.round(maxX - minX + 20), Hh = Math.round(maxY - minY + 10);
    var newest = lay.length ? lay[lay.length - 1] : { q: 0, r: 0 };
    var nx = VS * A.SQ3 * (newest.q + newest.r / 2) - minX + 10, ny = VS * 1.5 * A.K * newest.r - minY + 5;
    var size = o.mini ? 'width="100%" style="max-height:' + (o.maxH || 200) + 'px"' : 'width="' + W + '" height="' + Hh + '"';
    return { html: '<svg id="vsvg" class="vsvg" data-testid="village-svg" ' + size + ' viewBox="' + (minX - 10).toFixed(0) + ' ' + (minY - 5).toFixed(0) + ' ' + W + ' ' + Hh + '" preserveAspectRatio="xMidYMid meet">' + A.DEFS + html + sparkle + '</svg>', nx: nx, ny: ny, W: W, H: Hh, count: items.length };
  }
  function progressHtml() {
    var dp = daysPlayed(), cur = M.levelFor(dp), nx = M.nextMilestone(dp);
    var base = cur ? cur.days : 0, pct = nx ? Math.round((dp - base) / (nx.days - base) * 100) : 100;
    return { name: cur ? cur.name : 'Empty meadow', level: cur ? cur.level : 0, next: nx, pct: pct, dp: dp };
  }

  /* ---------------- HOME ---------------- */
  function renderHome() {
    clearTimers(); screen = 'home'; g = null; daily = H.generateDaily(dateKey);
    var res = results()[dateKey], str = streak(), w = H.weatherById(daily.weather), alive = H.streakAlive(str, REAL_TODAY), pr = progressHtml();
    var reqs = daily.requests.map(function (r) {
      var def = H.requestDef(r.tier, r.id), v = M.villagerFor(r.id);
      return '<li>' + avatar(v.id, 26) + '<span class="rp ' + r.tier + '">+' + H.REQUEST_POINTS[r.tier] + '</span><span><b>' + v.name + '</b> asks: ' + esc(def.text) + '</span></li>';
    }).join('');
    var mini = village().length ? villageSVG({ mini: true, maxH: 190 }).html : '<p class="muted">Your village is an empty meadow. Finish a puzzle to build your first cottage.</p>';
    var th = M.weeklyTheme(REAL_TODAY);
    var done = res && !overridden, homeCounted = H.utcDateKey() === dateKey && !res, sp = (function () { var s0 = ST.get('game.practice', null); return s0 && s0.board ? s0 : null; })(), sv = done ? null : savedFor(dateKey, !homeCounted);
    view.innerHTML =
      '<section class="screen home">' +
      '<header class="hero"><div class="logo">' + A.iconSVG('house', 54) + '</div><h1>Hexglen</h1><p class="tag">a cozy daily hex puzzle</p></header>' +
      firstLaunchInviteHtml() +
      '<div class="chips"><span class="chip streak" data-testid="streak">🔥 ' + (alive ? str.streak : 0) + ' day streak</span><span class="chip freeze" title="A freeze covers one missed day">❄️ ' + str.freezes + ' freeze' + (str.freezes === 1 ? '' : 's') + '</span></div>' +
      '<div class="card calcard">' + calendarHtml() + '<p class="muted calnote">❄️ A freeze quietly covers a missed day. You earn one after every 7 days you play (max 2).</p></div>' +
      rescueHtml() +
      '<div class="card daily">' +
      '<div class="dhead"><div><div class="dnum">Puzzle #' + daily.number + (overridden ? ' <em>practice</em>' : '') + '</div><div class="ddate">' + dateKey + ' (UTC)</div></div>' +
      '<div class="weather" title="' + esc(w.text) + '"><span>' + w.icon + '</span>' + w.name + '</div></div>' +
      '<p class="wtext">' + esc(w.text) + '</p>' +
      '<div class="bag"><span class="lbl">Today\'s 15 tiles</span>' + bagIcons(daily) + '</div>' +
      '<p class="muted starleg" data-testid="star-legend">Stars: ★ ' + H.STAR_THRESHOLDS[0] + ' · ★★ ' + H.STAR_THRESHOLDS[1] + ' · ★★★ ' + H.STAR_THRESHOLDS[2] + ' points. 19 hexes, 15 tiles: 4 stay empty on purpose.</p>' +
      '<ul class="reqs">' + reqs + '</ul>' +
      (done ? '<div class="done">Today\'s score <b>' + res.score + '</b> ' + starStr(H.stars(res.score)) + '</div><div class="nextin">Next puzzle in <b id="cd">' + M.fmtHMS(M.msUntilNextPuzzle(Date.now())) + '</b></div>' : '') +
      '<button class="btn primary" id="play" data-testid="play">' + (done ? 'View today\'s result' : sv ? 'Continue your puzzle (' + sv.placed + ' of 15 placed)' : overridden ? 'Play this practice day' : 'Play today\'s puzzle') + '</button>' +
      (done ? '<button class="btn ghost" id="practice">↻ Replay today\'s puzzle (practice, doesn\'t count)</button><button class="btn ghost" id="different" data-testid="different">🎲 Try a different puzzle (practice)</button>' : '') +
      (sp && !(sv && !homeCounted) ? '<button class="btn ghost" id="cpractice" data-testid="continue-practice">Continue your practice puzzle (' + sp.placed + ' of 15 placed)</button>' : '') +
      '</div>' + eventCardHtml(REAL_TODAY) +
      '<div class="card vcard" data-testid="village-card"><div class="vtop"><h2>Your village</h2><span class="lvl">Lv ' + pr.level + ' · ' + pr.name + '</span></div><div class="vmini">' + mini + '</div>' +
      '<div class="bar"><i style="width:' + pr.pct + '%"></i></div><p class="muted">' + (pr.next ? nextLine(pr) : 'Grand Glen reached. The village keeps growing.') + '</p>' +
      '<button class="btn" id="visit" data-testid="visit-village">Visit your village</button></div>' +
      inviteCardHtml() + lbHtml() +
      '<div class="card practice"><h2>Practice any day</h2><p class="muted">Every date has its own fixed puzzle. Pick one to try (it won\'t count for streaks or the village).</p>' +
      '<div class="row"><input type="date" id="dpick" value="' + dateKey + '" aria-label="Puzzle date"><button class="btn small" id="dgo">Go</button></div></div>' +
      settingsHtml() + footHtml() + '</section>';
    $('#play').onclick = function () { AU.ensure(); if (done) renderSummary(res, true); else startGame(); };
    var prc = $('#practice'); if (prc) prc.onclick = function () { startGame({ practice: true, fresh: true, date: dateKey }); };
    var dif = $('#different'); if (dif) dif.onclick = function () { startGame({ practice: true, fresh: true, date: pickPracticeDate() }); };
    var cpr = $('#cpractice'); if (cpr) cpr.onclick = function () { startGame({ practice: true, date: sp.date }); };
    $('#visit').onclick = function () { renderVillageScreen(); };
    $('#dgo').onclick = function () {
      var v = $('#dpick').value; if (!H.validDateKey(v)) return toast('Pick a valid date');
      var u = new URL(location.href); u.searchParams.set('date', v); location.href = u.toString();
    };
    wireSettings(); wireInviteHome();
    var rs = $('#rescue'); if (rs) rs.onclick = function () { watchOffer('rescue', function () { toast('Streak rescued! Play today to keep it.'); renderHome(); }); };
    if (done) tickCountdown('#cd');
    if (settings.music) document.addEventListener('pointerdown', function once() { AU.setMusic(true); document.removeEventListener('pointerdown', once); });
  }
  function rescueHtml() {
    if (!promptsOn() || !offerOK('rescue')) return '';
    return '<div class="card bonus" data-testid="rescue"><h2>Your ' + streak().streak + '-day streak took a rest</h2><p class="muted">' + esc(OF.OFFERS.rescue.text) + ' Totally optional.</p><button class="btn" id="rescue">📺 Watch to rescue my streak</button></div>';
  }
  function lbHtml() {
    var rows = LB.history(5).map(function (e) { return '<li><span>' + e.date + '</span><b>' + e.score + '</b> ' + starStr(e.stars) + (e.assisted ? ' <em class="tag">assisted</em>' : '') + '</li>'; }).join('');
    return '<div class="card lb" data-testid="leaderboard"><h2>Your results</h2>' + (rows ? '<ul class="lbrows">' + rows + '</ul>' : '<p class="muted">Finish a puzzle to see it here.</p>') +
      '<p class="muted">Global and friends boards switch on when online play ships. Your best so far: <b>' + (ST.get('best', 0) || '–') + '</b></p></div>';
  }
  function tickCountdown(sel) {
    var iv = setInterval(function () { var e = $(sel); if (!e) return; var ms = M.msUntilNextPuzzle(Date.now()); e.textContent = M.fmtHMS(ms); if (ms < 1000) setTimeout(renderHome, 1500); }, 1000);
    timers.push(iv);
  }
  function settingsHtml() {
    var native = PF.native, rem = settings.reminder;
    return '<div class="card settings"><h2>Settings</h2>' +
      '<div class="srow"><span>How to play</span><button class="btn small" id="howto" data-testid="howto">Replay tutorial</button></div>' +
      '<label class="srow"><span>Sound effects</span><input type="checkbox" id="sfx"' + (settings.sfx ? ' checked' : '') + '></label>' +
      '<label class="srow"><span>Ambient music</span><input type="checkbox" id="mus"' + (settings.music ? ' checked' : '') + '></label>' +
      '<label class="srow"><span>Haptics</span><input type="checkbox" id="hap"' + (settings.haptics ? ' checked' : '') + '></label>' +
      '<label class="srow"><span>Gentle daily reminder' + (native ? '' : ' <em>app only</em>') + '</span><input type="checkbox" id="rem" data-testid="reminder-toggle"' + (rem.on ? ' checked' : '') + (native ? '' : ' disabled') + '></label>' +
      '<label class="srow' + (rem.on ? '' : ' dim') + '"><span>Reminder time</span><select id="remtime"' + (native ? '' : ' disabled') + '>' +
      NT.PRESETS.map(function (t) { return '<option' + (t === rem.time ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label>' +
      '<p class="muted">One quiet notification a day at most, only if you haven\'t played yet. Nothing leaves your device.</p>' + inviteSettingsHtml() + '</div>' + bonusesHtml() + privacyHtml();
  }
  function bonusesHtml() {
    if (!adsOn()) return '';
    var fz = offerOK('freeze');
    return '<div class="card" data-testid="bonuses"><h2>Optional video bonuses</h2><p class="muted">Always your choice. Never during a puzzle unless you tap it.</p>' +
      '<div class="srow"><span>' + esc(OF.OFFERS.freeze.title) + '<br><small class="muted">' + esc(OF.OFFERS.freeze.text) + '</small></span><button class="btn small" id="bfreeze"' + (fz ? '' : ' disabled') + '>' + (fz ? '📺 Watch' : 'Not now') + '</button></div></div>';
  }
  function privacyHtml() {
    var base = CFG.policyBase;
    return '<div class="card privacy" data-testid="privacy"><h2>Privacy &amp; data</h2>' +
      '<p class="muted">' + (CS.enabled() ? 'Your progress is stored on this device and backed up to your own ' + (PF.os === 'ios' ? 'iCloud' : 'Google Play Games') + ' account. Jonidge cannot see it.' : 'Your progress is stored only on this device.') + (RF.enabled() ? ' Optional invites keep an anonymous id and a one-way device hash on our server.' : '') + ' <a href="' + base + 'privacy" target="_blank" rel="noopener">Privacy policy</a> · <a href="' + base + 'terms" target="_blank" rel="noopener">Terms</a> · <a href="' + base + 'support" target="_blank" rel="noopener">Support</a></p>' +
      (adsOn() ? '<div class="srow"><span>Ad privacy choices</span><button class="btn small" id="adprivacy">Manage</button></div>' : '') +
      (IAP.enabled() || csDev ? '<div class="srow"><span>Purchases' + (CS.enabled() ? ' &amp; progress' : '') + '</span><button class="btn small" id="restore" data-testid="restore">Restore purchases</button></div>' : '') +
      '<div class="srow"><span>Delete game data</span><button class="btn small danger" id="wipe" data-testid="wipe">Delete…</button></div></div>';
  }
  function wireSettings() {
    $('#howto').onclick = function () { showTutorial(true); };
    $('#sfx').onchange = function (e) { settings.sfx = e.target.checked; AU.setSfx(settings.sfx); saveSettings(); AU.play('tap'); };
    $('#mus').onchange = function (e) { settings.music = e.target.checked; saveSettings(); AU.setMusic(settings.music); };
    $('#hap').onchange = function (e) { settings.haptics = e.target.checked; PF.setHaptics(settings.haptics); saveSettings(); PF.haptic('tap'); };
    $('#rem').onchange = function (e) { setReminder(e.target.checked, true); };
    var bf = $('#bfreeze'); if (bf) bf.onclick = function () { watchOffer('freeze', function () { toast('+1 streak freeze'); renderHome(); }); };
    var ap = $('#adprivacy'); if (ap) ap.onclick = function () { AD.showPrivacyOptions().then(function (ok) { if (!ok) toast('No privacy options needed in your region'); }); };
    var rb = $('#restore'); if (rb) rb.onclick = function () {
      rb.disabled = true;
      var buying = IAP.enabled() ? IAP.restore() : Promise.resolve({ ok: true, owned: [] });
      buying.then(function (r) {
        var cloud = CS.enabled() ? CS.sync('restore') : Promise.resolve(null);
        return cloud.then(function (c) {
          var before = c && c.restored;
          toast(!r.ok ? 'Could not reach the store' : before ? 'Progress restored' : c && c.changed ? 'Purchases and progress restored' : 'Purchases restored');
          applySkin(); rb.disabled = false; if (screen === 'home') renderHome();
        });
      });
    };
    $('#wipe').onclick = function () {
      if (!window.confirm('Delete all Hexglen data on this device (progress, streak, village, settings)? This cannot be undone.')) return;
      var go = function () { ST.reset(); toast('All game data deleted'); setTimeout(function () { location.href = location.pathname; }, 500); };
      if (CS.enabled()) { toast('Deleting…'); Promise.race([CS.wipeCloud(), new Promise(function (r) { setTimeout(function () { r({ ok: false }); }, 4000); })]).then(go); } else go();   // also empties the cloud backup so it is not restored right back
    };
    $('#remtime').onchange = function (e) { settings.reminder.time = e.target.value; saveSettings(); syncReminders(); toast('Reminder set for ' + e.target.value); };
  }
  function setReminder(on, fromHome) {
    if (!on) { settings.reminder.on = false; saveSettings(); syncReminders(); if (fromHome) renderHome(); return; }
    NT.request().then(function (st) {
      if (st === 'granted') { settings.reminder.on = true; saveSettings(); syncReminders(); toast('Reminder on at ' + settings.reminder.time); }
      else { settings.reminder.on = false; saveSettings(); toast(st === 'unsupported' ? 'Reminders work in the mobile app' : 'Notifications are off for Hexglen in system settings'); }
      if (screen === 'home') renderHome(); else if (screen === 'summary') { var b = $('#remind'); if (b) b.textContent = settings.reminder.on ? 'Reminder on ✓' : 'Remind me gently'; }
    });
  }

  /* ---------------- VILLAGE SCREEN ---------------- */
  function skinSku(skin) { var p = OF.shipped().filter(function (x) { return x.kind === 'skin' && x.skin === skin; })[0]; return p ? p.id : null; }
  function buy(id) {
    IAP.buy(id).then(function (r) {
      if (r.ok) { toast('Thank you! Unlocked.'); applySkin(); PF.haptic('success'); } else if (!r.cancelled) toast('Purchase not completed (' + (r.reason || 'try again later') + ')');
      if (screen === 'village') renderVillageScreen();
    });
  }
  function renderVillageScreen(reveal) {
    clearTimers(); screen = 'village'; var pr = progressHtml(), vs = villagerState(), dp = pr.dp;
    var vv = villageSVG({ reveal: reveal || 0 });
    var vill = Object.keys(M.VILLAGERS).map(function (id) {
      var v = M.VILLAGERS[id], s = vs[id], met = !!s, n = met ? s.done : 0, toGift = M.FRIEND_STEPS - (n % M.FRIEND_STEPS);
      var dots = ''; for (var i = 0; i < M.FRIEND_STEPS; i++) dots += '<span class="dot' + (met && i < (n % M.FRIEND_STEPS || (n && n % M.FRIEND_STEPS === 0 ? M.FRIEND_STEPS : 0)) ? ' on' : '') + '"></span>';
      return '<div class="vill ' + (met ? 'met' : 'locked') + '" data-testid="villager-' + id + '">' + (met ? avatar(id, 44) : '<div class="silh">?</div>') +
        '<div class="vinfo"><b>' + (met ? v.name : '???') + '</b> <span class="muted">the ' + v.role + '</span><div class="vsub">' + (met ? n + ' request' + (n === 1 ? '' : 's') + ' done · gift: ' + v.giftName : 'Moves in when you finish one of their requests') + '</div>' +
        (met ? '<div class="eprog"><span class="dots">' + dots + '</span><span class="muted">' + (toGift === M.FRIEND_STEPS ? 'next gift in ' + toGift : toGift + ' more for a gift') + '</span></div>' : '') + '</div></div>';
    }).join('');
    var ms = M.MILESTONES.map(function (m) {
      var ok = dp >= m.days;
      return '<li class="' + (ok ? 'done' : '') + '"><span class="mk">' + (ok ? '✓' : m.days) + '</span><span><b>Day ' + m.days + ': ' + m.name + '</b><br><span class="muted">' + esc(m.text) + '</span></span></li>';
    }).join('');
    var unl = usableSkins(), shopOn = IAP.enabled();
    var skins = Object.keys(M.SKIN_UNLOCK).map(function (id) {
      var ok = unl.indexOf(id) >= 0;
      return '<button class="skin' + (settings.skin === id ? ' sel' : '') + (ok ? '' : ' lock') + '" data-skin="' + id + '" data-testid="skin-' + id + '">' + A.skinSwatch(id, 40) + '<span>' + A.SKINS[id].name + '</span><small>' + (ok ? (settings.skin === id ? 'in use' : 'tap to use') : 'Day ' + M.SKIN_UNLOCK[id] + (shopOn && skinSku(id) ? ' or ' + (IAP.price(skinSku(id)) || 'buy') : '')) + '</small></button>';
    }).join('');
    var shop = shopOn ? '<div class="card shop" data-testid="shop"><h2>Shop</h2><p class="muted">Cosmetic only. Nothing here changes scoring, and every tile set can also be earned by playing.</p>' +
      OF.shipped().filter(function (p) { return p.kind === 'noads' || p.kind === 'bundle'; }).map(function (p) {
        return '<div class="srow"><span><b>' + esc(p.title) + '</b><br><small class="muted">' + esc(p.text) + '</small></span>' + (IAP.isOwned(p.id) ? '<span class="tag">owned</span>' : '<button class="btn small" data-buy="' + p.id + '">' + (IAP.price(p.id) || 'Buy') + '</button>') + '</div>';
      }).join('') + '</div>' : '';
    var th = M.weeklyTheme(REAL_TODAY), ev = eventState()[th.weekKey] || { days: [], claimed: false };
    view.innerHTML =
      '<section class="screen vscreen"><header class="gbar"><button class="icon" id="back" aria-label="Back">‹</button><div class="gtitle"><div class="vname" data-testid="vlevel">Lv ' + pr.level + ' · ' + pr.name + '</div><div>' + vv.count + (vv.count === 1 ? ' thing' : ' things') + ' in your glen · ' + dp + (dp === 1 ? ' day' : ' days') + ' played' + '</div></div></header>' +
      (reveal ? '<div class="banner" data-testid="new-today">✨ ' + reveal + ' new today!</div>' : '') +
      '<div class="vscroll" id="vscroll" data-testid="village-scroll">' + vv.html + '</div>' +
      '<div class="card"><div class="bar"><i style="width:' + pr.pct + '%"></i></div><p class="muted">' + (pr.next ? nextLine(pr) : 'Grand Glen reached: the glen keeps growing.') + '</p></div>' +
      '<div class="card"><h2>Villagers</h2><div class="vills">' + vill + '</div></div>' + inviteDecoCardHtml() +
      '<div class="card event2" style="--ec:' + th.color + '"><h2>' + th.icon + ' ' + th.name + '</h2><p class="muted">' + esc(th.text) + ' · ' + ev.days.length + '/' + th.daysNeeded + ' days · prize: ' + esc(th.reward.name) + (ev.claimed ? ' (won!)' : '') + '</p></div>' +
      '<div class="card"><h2>Tile looks</h2><div class="skins">' + skins + '</div><p class="muted">Cosmetic only: tile sets never change scoring.</p></div>' + shop +
      '<div class="card"><h2>Milestones</h2><ol class="mlist">' + ms + '</ol></div>' +
      '<button class="btn ghost" id="home2">Home</button></section>';
    $('#back').onclick = renderHome; $('#home2').onclick = renderHome;
    Array.prototype.forEach.call(view.querySelectorAll('.skin'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-skin');
        if (usableSkins().indexOf(id) < 0) {
          if (!IAP.enabled() || !skinSku(id)) return toast('Unlocks on day ' + M.SKIN_UNLOCK[id] + ' of playing');
          return buy(skinSku(id));
        }
        settings.skin = id; A.setSkin(id); saveSettings(); AU.play('tap'); PF.haptic('tap'); renderVillageScreen();
      };
    });
    Array.prototype.forEach.call(view.querySelectorAll('[data-buy]'), function (b) { b.onclick = function () { buy(b.getAttribute('data-buy')); }; });
    Array.prototype.forEach.call(view.querySelectorAll('.vclick'), function (el) {
      el.addEventListener('pointerdown', function () { var v = M.VILLAGERS[el.getAttribute('data-villager')]; toast(v.name + ': "' + v.line + '"'); AU.play('tap'); });
    });
    var sc = $('#vscroll'); sc.scrollLeft = Math.max(0, vv.nx - sc.clientWidth / 2); sc.scrollTop = Math.max(0, vv.ny - sc.clientHeight / 2);
    if (reveal) { AU.play('big'); PF.haptic('success'); }
  }

  /* ---------------- GAME ---------------- */
  /* ---------------- GAME: saving, resuming, starting ---------------- */
  /* One in-progress run is kept for today's daily ('game.YYYY-MM-DD') and one for practice ('game.practice'); 'active' remembers that the
     player was on the game screen, so a reload resumes the board instead of dropping to Home. */
  function saveKey() { return counted ? 'game.' + gameDate : 'game.practice'; }
  function saveProgress() {
    if (!g) return;
    ST.set(saveKey(), { date: gameDate, practice: !counted, board: g.board, queue: g.queue, stash: g.stash, placed: g.placed, undosLeft: g.undosLeft, undosMax: g.undosMax, history: g.history, assisted: !!g.assisted });
  }
  function savedFor(date, practice) {
    var sv = ST.get(practice ? 'game.practice' : 'game.' + date, null);
    return sv && sv.board && (!sv.date || sv.date === date) ? sv : null;
  }
  function pickPracticeDate() { // a different, already-published puzzle (never today's, never the one just played)
    var span = H.dayNumber(REAL_TODAY) - H.dayNumber('2026-11-01'), pool = [], i, last = ST.get('lastPractice', '');
    for (i = 1; i <= span; i++) { var d = M.addDays(REAL_TODAY, -i); if (d !== gameDate && d !== dateKey && d !== last) pool.push(d); }
    if (!pool.length) for (i = 1; i <= 30; i++) pool.push(M.addDays(REAL_TODAY, i));
    var pick = pool[Math.floor(Math.random() * pool.length)]; ST.set('lastPractice', pick); return pick;
  }
  function startGame(o) {
    o = o || {};
    gameDate = o.date || dateKey; daily = H.generateDaily(gameDate);
    counted = !o.practice && isCountedDate(gameDate) && !results()[gameDate];
    g = H.newGame(daily, { undos: counted ? H.DAILY_UNDOS : H.PRACTICE_UNDOS });
    if (!counted && o.fresh) ST.remove('game.practice');
    var sv = savedFor(gameDate, !counted);
    if (sv) { g.board = sv.board; g.queue = sv.queue; g.stash = sv.stash; g.placed = sv.placed; g.undosLeft = sv.undosLeft; g.undosMax = sv.undosMax || (counted ? H.DAILY_UNDOS : H.PRACTICE_UNDOS); g.history = sv.history || []; g.assisted = !!sv.assisted; }
    else if (!counted) ST.remove('game.practice');
    preview = null; busy = false; focusReq = -1; hl = {};
    renderGame(); AU.play('start');
    if (H.isOver(g)) return finishGame();
    saveProgress(); ST.set('active', { date: gameDate, practice: !counted });
    if (!ST.get('tutorial', false)) showTutorial(false);
  }
  function bootScreen() { // resume an unfinished run after a reload / app restart
    var a = ST.get('active', null);
    if (a && a.date && H.validDateKey(a.date) && (a.practice || a.date === REAL_TODAY) && savedFor(a.date, !!a.practice)) return startGame({ practice: !!a.practice, date: a.date });
    renderHome();
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && screen === 'game') saveProgress(); });
  window.addEventListener('pagehide', function () { if (screen === 'game') saveProgress(); });

  /* ---------------- first-run tutorial (skippable, replayable from Settings or the ? button) ---------------- */
  function tutIllustration() {
    var T = function (type, x, y, sc) { return '<g transform="translate(' + x + ',' + y + ') scale(' + sc + ')">' + A.tileGroup(type, 0, 0, { spin: false, thick: type === 'empty' ? 5 : undefined }) + '</g>'; };
    return '<svg class="tutart" viewBox="-150 -46 300 92" aria-hidden="true">' + A.DEFS + T('forest', -100, 4, 0.72) +
      '<text x="-62" y="8" font-size="22" fill="#8a6a54" text-anchor="middle">→</text>' + T('empty', -26, 4, 0.72) + '<g opacity=".6">' + T('forest', -26, -2, 0.62) + '</g>' +
      '<rect x="-47" y="-34" width="42" height="17" rx="8.5" fill="#fffaf0" stroke="#e07a5f" stroke-width="1.5"/><text x="-26" y="-22" font-size="11" font-weight="800" text-anchor="middle" fill="#c4553f">+1</text>' +
      '<text x="14" y="8" font-size="22" fill="#8a6a54" text-anchor="middle">→</text>' + T('forest', 52, 4, 0.72) + T('forest', 100, 4, 0.72) +
      '<rect x="52" y="-34" width="48" height="17" rx="8.5" fill="#fffaf0" stroke="#e07a5f" stroke-width="1.5"/><text x="76" y="-22" font-size="11" font-weight="800" text-anchor="middle" fill="#c4553f">+3</text></svg>';
  }
  function tutSteps() {
    var shortTip = {
      forest: 'Forest: groves score 1, 3, 6, 10… keep them together.',
      field: 'Field: patches score 1, 3, 6, 10… keep them together.',
      river: 'River: 1 per tile, plus a bonus when it stretches 2 / 3 / 4+ hexes.',
      house: 'House: +1 per different neighbour kind, +3 more at 4 kinds.',
      windmill: 'Windmill: +2 per touching Field (+3 in Clear Skies), doubled with a River.',
      market: 'Market: +2 per touching House.'
    };
    var tiles = H.TYPES.map(function (t) { return '<li><span class="tico">' + A.iconSVG(t, 30) + '</span><span>' + esc(shortTip[t]) + '</span></li>'; }).join('');
    var thr = H.STAR_THRESHOLDS;
    return [
      { title: 'Tap a hex, then confirm', html: tutIllustration() +
        '<ul class="tutlist"><li><span>Everyone gets the same <b>15 tiles</b> each day. The tile in <b>NOW</b> goes on the board.</span></li>' +
        '<li><span><b>Tap an empty hex</b> to preview it. The badge shows the points you would gain. <b>Tap it again</b> (or press <b>Place</b>) to confirm. Drag the NOW tile onto a hex to place it at once.</span></li>' +
        '<li><span>The board has <b>19 hexes</b> for 15 tiles, so <b>4 stay empty</b> on purpose. Choosing which ones is part of the puzzle.</span></li></ul>' },
      { title: 'Neighbours make the points', html: '<p class="tutlead">Touching tiles are what score. Your total only ever goes up.</p><ul class="tutlist icons">' + tiles + '</ul>' },
      { title: 'Your tray, Pip\'s quests and stars', html: '<ul class="tutlist">' +
        '<li><span><b>NEXT</b> shows the next two tiles.</span></li>' +
        '<li><span><b>STASH</b> parks the NOW tile to swap back later.</span></li>' +
        '<li><span><b>Undo</b>: 1 on the daily, ' + H.PRACTICE_UNDOS + ' in practice.</span></li>' +
        '<li><span><b>Pip</b> and friends (the two chips) ask for something worth <b>+6</b> or <b>+12</b>. Tap a chip to light up its hexes.</span></li>' +
        '<li><span><b>Stars</b> at ' + thr[0] + ' / ' + thr[1] + ' / ' + thr[2] + '. The score box shows the next one.</span></li></ul>' }
    ];
  }
  function closeTutorial() {
    var ov = document.getElementById('tut'); if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    document.removeEventListener('keydown', tutKey); ST.set('tutorial', true);
  }
  function tutKey(e) { if (e.key === 'Escape') closeTutorial(); }
  function showTutorial(fromHelp) {
    var old = document.getElementById('tut'); if (old && old.parentNode) old.parentNode.removeChild(old);
    var step = 0, steps = tutSteps(), ov = document.createElement('div');
    ov.id = 'tut'; ov.className = 'tut'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'How to play'); ov.setAttribute('data-testid', 'tutorial');
    document.body.appendChild(ov); document.addEventListener('keydown', tutKey);
    function draw() {
      var s = steps[step], last = step === steps.length - 1, dots = '';
      for (var i = 0; i < steps.length; i++) dots += '<span class="tdot' + (i === step ? ' on' : '') + '"></span>';
      ov.innerHTML = '<div class="tutcard"><div class="tutstep" data-testid="tutorial-step">Step ' + (step + 1) + ' of ' + steps.length + '</div><h2>' + s.title + '</h2><div class="tutbody">' + s.html + '</div>' +
        '<div class="tutdots">' + dots + '</div><div class="tutbtns"><button type="button" class="btn quiet" id="tskip" data-testid="tutorial-skip">Skip</button>' +
        (step ? '<button type="button" class="btn" id="tback" data-testid="tutorial-back">Back</button>' : '') +
        '<button type="button" class="btn primary" id="tnext" data-testid="tutorial-next">' + (last ? (fromHelp ? 'Done' : 'Let\'s play!') : 'Next') + '</button></div></div>';
      $('#tskip', ov).onclick = closeTutorial;
      $('#tnext', ov).onclick = function () { if (last) closeTutorial(); else { step++; draw(); } };
      var tb = $('#tback', ov); if (tb) tb.onclick = function () { step--; draw(); };
      $('#tnext', ov).focus();
    }
    draw();
  }

  function footHtml() {
    var b = CFG.policyBase;
    return '<footer class="homefoot" data-testid="home-foot"><a href="' + b + 'privacy" target="_blank" rel="noopener">Privacy</a><span>·</span><a href="' + b + 'terms" target="_blank" rel="noopener">Terms</a><span>·</span><a href="' + b + 'support" target="_blank" rel="noopener">Support</a></footer>';
  }
  function nextLine(pr) { return 'Next: <b>Day ' + pr.next.days + ' · ' + pr.next.name + '</b> (' + pr.dp + ' of ' + pr.next.days + ' days played). ' + esc(pr.next.text); }

  function starNote(score) {
    var thr = H.STAR_THRESHOLDS, n = thr.filter(function (t) { return score < t; })[0];
    return n != null ? 'Stars at ' + thr.join(' / ') + ' points. ' + (n - score) + ' more for the next one.' : 'All three stars! (' + thr.join(' / ') + ' points)';
  }

  function reqChips() {
    var sc = H.gameScore(g);
    return daily.requests.map(function (r, i) {
      var def = H.requestDef(r.tier, r.id), ok = sc.requestsDone[i], qp = H.questProgress(g.board, r), pct = Math.min(100, Math.round(qp.cur / qp.goal * 100));
      return '<button type="button" class="rchip ' + (ok ? 'ok' : '') + (focusReq === i ? ' focus' : '') + '" data-i="' + i + '" data-testid="req-' + i + '" aria-pressed="' + (focusReq === i) + '" title="' + esc(vname(r.id) + ': ' + def.text + ' (tap to light up the hexes that count)') + '">' +
        '<span class="rp ' + r.tier + '">' + (ok ? '✓' : '+' + H.REQUEST_POINTS[r.tier]) + '</span><span class="rt"><span class="rtx"><b>' + vname(r.id) + ':</b> ' + esc(def.text) + '</span>' +
        '<span class="rprog"><i style="width:' + pct + '%"></i></span><span class="rlab" data-testid="req-progress-' + i + '">' + (ok ? 'Done! ' : '') + esc(qp.label) + '</span></span></button>';
    }).join('');
  }
  function starsInner(n) { var s = ''; for (var i = 0; i < 3; i++) s += '<span class="star' + (i < n ? ' on' : '') + '">★</span>'; return s; }
  function idleTip() {
    var cur = g && H.current(g);
    return '<div class="tip" data-testid="tip">' + (cur ? '<span class="tipico">' + H.EMOJI[cur] + '</span><span>' + esc(H.tileTip(cur, daily.weather)) + '</span>' : '<span class="tipico">✨</span><span>All tiles placed. Nice glen!</span>') + '</div>';
  }
  function showTip(type) {
    var el = $('#ticker'); if (!el || !type) return;
    el.innerHTML = '<div class="tip" data-testid="tip"><span class="tipico">' + H.EMOJI[type] + '</span><span>' + esc(H.tileTip(type, daily.weather)) + '</span></div>';
    clearTimeout(showTip._t); showTip._t = setTimeout(function () { var e = $('#ticker'); if (e) e.innerHTML = idleTip(); }, 6000);
  }
  function applyFocus() {
    hl = {};
    if (focusReq >= 0 && g && daily.requests[focusReq]) H.questProgress(g.board, daily.requests[focusReq]).cells.forEach(function (c) { hl[H.key(c[0], c[1])] = 1; });
  }
  function setFocus(i) { focusReq = focusReq === i ? -1 : i; redrawAll(); $('#reqs2').innerHTML = reqChips(); }
  function cellFromPoint(x, y) {
    var el = document.elementFromPoint(x, y), hit = el && el.closest ? el.closest('.hit') : null;
    if (!hit) return null; var p = hit.getAttribute('data-cell').split(',');
    return { q: +p[0], r: +p[1] };
  }
  function nearPreview(x, y, slop) {
    slop = slop == null ? 10 : slop;
    if (!preview) return false;
    var n = document.querySelector('[data-testid=cell-' + preview.q + '_' + preview.r + ']');
    if (!n) return false;
    var r = n.getBoundingClientRect();
    return x >= r.left - slop && x <= r.right + slop && y >= r.top - slop && y <= r.bottom + slop;
  }
  function cellFromEvent(e) {
    var hit = e.target && e.target.closest ? e.target.closest('.hit') : null;
    if (hit) { var p = hit.getAttribute('data-cell').split(','); return { q: +p[0], r: +p[1] }; }
    return cellFromPoint(e.clientX, e.clientY);
  }
  /* Board taps live on the svg, not on each hex: redrawing a cell (preview / place / drop animation)
     must not drop the pointer listener or swallow a second tap. A ~10 px slop still counts as the same hex. */
  function wireBoardPointers() {
    var svg = svgEl, ptr = { down: false, x: 0, y: 0, q: 0, r: 0, placed: false };
    function onDown(e) {
      if (busy || !g || H.isOver(g) || screen !== 'game') return;
      var c = cellFromEvent(e);
      if (!c && nearPreview(e.clientX, e.clientY, 10)) c = { q: preview.q, r: preview.r };
      if (!c) return;
      e.preventDefault();
      ptr.down = true; ptr.x = e.clientX; ptr.y = e.clientY; ptr.q = c.q; ptr.r = c.r; ptr.placed = false;
      try { svg.setPointerCapture(e.pointerId); } catch (x) {}
    }
    function onUp(e) {
      if (!ptr.down) return;
      ptr.down = false;
      if (ptr.placed || busy || !g) return;
      if (Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 10) return;  // a real drag across hexes is not a tap
      var c = cellFromEvent(e) || cellFromPoint(e.clientX, e.clientY) || { q: ptr.q, r: ptr.r };
      if (preview && (nearPreview(e.clientX, e.clientY, 10) || nearPreview(ptr.x, ptr.y, 10) || (preview.q === ptr.q && preview.r === ptr.r))) {
        confirmPlace(); ptr.placed = true; return;
      }
      onCell(c.q, c.r);
    }
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', function () { ptr.down = false; });
  }
  function wireDrag() { // drag the NOW tile onto a hex: releasing on a valid empty hex places it at once
    var cur = $('#cur'), ghost = null, down = false, sx = 0, sy = 0, lastHot = null;
    function hot(c) { var key = c && !g.board[H.key(c.q, c.r)] ? H.key(c.q, c.r) : null; if (key === lastHot) return; lastHot = key; Array.prototype.forEach.call(document.querySelectorAll('.hit.hot'), function (n) { n.classList.remove('hot'); }); if (key) { var n = document.querySelector('[data-testid=cell-' + c.q + '_' + c.r + ']'); if (n) n.classList.add('hot'); } }
    cur.addEventListener('pointerdown', function (e) { if (busy || !g || !H.current(g)) return; down = true; sx = e.clientX; sy = e.clientY; try { cur.setPointerCapture(e.pointerId); } catch (x) {} });
    cur.addEventListener('pointermove', function (e) {
      if (!down) return;
      if (!ghost) { if (Math.hypot(e.clientX - sx, e.clientY - sy) < 8) return; ghost = document.createElement('div'); ghost.className = 'dragghost'; ghost.innerHTML = A.iconSVG(H.current(g), 64); document.body.appendChild(ghost); cur.classList.add('dragging'); }
      ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; hot(cellFromPoint(e.clientX, e.clientY));
    });
    function end(e, drop) {
      if (!down) return; down = false; cur.classList.remove('dragging');
      if (ghost) { if (ghost.parentNode) ghost.parentNode.removeChild(ghost); ghost = null; hot(null); if (drop) { var c = cellFromPoint(e.clientX, e.clientY); if (c && g && !g.board[H.key(c.q, c.r)]) { setPreview(c.q, c.r); confirmPlace(); } } }
    }
    cur.addEventListener('pointerup', function (e) { end(e, true); }); cur.addEventListener('pointercancel', function (e) { end(e, false); });
  }
  function renderGame() {
    clearTimers(); screen = 'game';
    var w = H.weatherById(daily.weather);
    view.innerHTML =
      '<section class="screen game">' +
      '<header class="gbar"><button class="icon" id="back" aria-label="Back to home">‹</button>' +
      '<div class="gtitle"><div>#' + daily.number + ' · ' + gameDate + (counted ? '' : ' <em>practice</em>') + '</div><div class="wchip">' + w.icon + ' ' + w.name + '</div></div>' +
      '<button class="icon" id="help" data-testid="help" aria-label="How to play" title="How to play">?</button>' +
      '<div class="scorebox"><div class="slabel">SCORE</div><div class="score" id="score" data-testid="score">0</div><div class="gstars" id="gstars" data-testid="game-stars"></div><div class="snext" id="snext" data-testid="next-star"></div></div></header>' +
      '<div class="reqs2" id="reqs2">' + reqChips() + '</div>' +
      '<div class="boardwrap"><svg id="board" data-testid="board" viewBox="-170 -152 340 296" preserveAspectRatio="xMidYMid meet">' + A.DEFS + '<g id="cells"></g><g id="fx"></g></svg></div>' +
      '<div class="boardnote" id="boardnote">19 hexes, 15 tiles: 4 stay empty on purpose, you pick which.</div>' +
      '<div class="ticker" id="ticker" aria-live="polite"></div>' +
      '<div class="pantry" id="pantry" data-testid="pantry"></div>' +
      '<div class="tray"><div class="curwrap"><div class="curlabel">NOW</div><div class="cur" id="cur" data-testid="current" title="Drag me onto a hex"></div></div>' +
      '<div class="nexts"><div class="curlabel">NEXT</div><div class="nx" id="nexts"></div></div>' +
      '<div class="stashwrap"><div class="curlabel" id="stashlabel">STASH</div><button class="stashbox" id="stash" data-testid="stash" title="Park this tile and swap it back later"></button></div></div>' +
      '<div class="actions"><button class="btn small" id="undo" data-testid="undo" title="The daily puzzle allows 1 undo, practice allows 3">↶ Undo <span id="undon"></span></button>' +
      '<button class="btn primary" id="place" data-testid="place" disabled>Tap a hex</button></div></section>';
    svgEl = $('#board');
    var cellsG = $('#cells');
    H.CELLS.forEach(function (c) { var el = document.createElementNS('http://www.w3.org/2000/svg', 'g'); el.setAttribute('id', 'c_' + c[0] + '_' + c[1]); cellsG.appendChild(el); });
    applyFocus(); H.CELLS.forEach(function (c) { drawCell(c[0], c[1]); });
    $('#back').onclick = function () { saveProgress(); renderHome(); };
    $('#help').onclick = function () { showTutorial(true); };
    $('#undo').onclick = doUndo; $('#stash').onclick = doStash; $('#place').onclick = confirmPlace;
    $('#reqs2').addEventListener('click', function (e) { var c = e.target.closest ? e.target.closest('.rchip') : null; if (c) { AU.play('tap'); setFocus(+c.getAttribute('data-i')); } });
    var sec = $('.screen.game');
    sec.addEventListener('click', function (e) { var t = e.target.closest ? e.target.closest('[data-tile]') : null; if (t) showTip(t.getAttribute('data-tile')); });
    sec.addEventListener('mouseover', function (e) { var t = e.target.closest ? e.target.closest('[data-tile]') : null; if (t && t !== showTip._last) { showTip._last = t; showTip(t.getAttribute('data-tile')); } });
    sec.addEventListener('pointerdown', function (e) { var t = e.target.closest ? e.target.closest('[data-tile]') : null; if (!t) return; clearTimeout(showTip._h); showTip._h = setTimeout(function () { showTip(t.getAttribute('data-tile')); }, 380); });
    sec.addEventListener('pointerup', function () { clearTimeout(showTip._h); });
    wireDrag();
    wireBoardPointers();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) Array.prototype.forEach.call(view.querySelectorAll('svg'), function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
    lastScoreShown = 0; refreshHud(true);
  }
  function drawCell(q, r, dropped) {
    var el = $('#c_' + q + '_' + r), k = H.key(q, r), t = g.board[k], c = A.center(q, r), html;
    if (t) { html = A.tileGroup(t, c.x, c.y, {}); if (dropped) html = '<g class="drop">' + html + '</g>'; }
    else html = A.tileGroup('empty', c.x, c.y, { thick: 5 });
    if (!t && preview && preview.q === q && preview.r === r) html += '<g class="ghost">' + A.tileGroup(H.current(g), c.x, c.y, { spin: false, cls: 'ghosttile' }) + '</g>' + deltaBadge(c);
    var hp = A.hexPts(c.x, c.y, A.S * 0.98, A.K);
    if (hl[k]) html += '<polygon class="qhl" points="' + A.pts(A.hexPts(c.x, c.y, A.S * 0.93, A.K)) + '"/>';
    html += '<polygon class="hit" data-cell="' + q + ',' + r + '" data-testid="cell-' + q + '_' + r + '" points="' + A.pts(hp) + '" fill="transparent"/>';
    el.innerHTML = html;
  }
  function deltaBadge(c) {
    var before = H.gameScore(g), t = H.current(g), tmp = Object.assign({}, g.board); tmp[H.key(preview.q, preview.r)] = t;
    var after = H.score(tmp, { weather: daily.weather, requests: daily.requests }), d = after.total - before.total;
    preview.delta = d;
    return '<g transform="translate(' + c.x.toFixed(1) + ',' + (c.y + 10).toFixed(1) + ')"><g class="pbadge"><rect x="-17" y="-11" width="34" height="19" rx="9.5" fill="#fffaf0" stroke="#e07a5f" stroke-width="1.6"/><text y="3.5" text-anchor="middle" font-size="12" font-weight="800" fill="#c4553f">' + (d >= 0 ? '+' : '') + d + '</text></g></g>';
  }
  function redrawAll() { applyFocus(); H.CELLS.forEach(function (c) { drawCell(c[0], c[1]); }); }
  function refreshHud(instant) {
    var sc = H.gameScore(g), el = $('#score');
    // the live score is always the exact value of the board as it stands (the same scoring function the result screen uses); no count-up lag
    el.textContent = sc.total; el.setAttribute('data-value', sc.total);
    if (!instant && sc.total !== lastScoreShown) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    lastScoreShown = sc.total;
    var thr = H.STAR_THRESHOLDS, nextT = thr.filter(function (t) { return sc.total < t; })[0];
    $('#gstars').innerHTML = starsInner(H.stars(sc.total));
    $('#snext').textContent = nextT != null ? '★ at ' + nextT + ' · ' + (nextT - sc.total) + ' to go' : 'All 3 stars!';
    $('#reqs2').innerHTML = reqChips();
    var counts = {}; g.queue.forEach(function (t) { counts[t] = (counts[t] || 0) + 1; }); if (g.stash) counts[g.stash] = (counts[g.stash] || 0) + 1;
    $('#pantry').innerHTML = '<span class="lbl">Left · ' + (g.queue.length + (g.stash ? 1 : 0)) + '</span>' + H.TYPES.map(function (t) {
      return '<button type="button" class="bagi' + (counts[t] ? '' : ' zero') + '" data-tile="' + t + '" title="' + esc(H.tileTip(t, daily.weather)) + '">' + H.EMOJI[t] + '<b>' + (counts[t] || 0) + '</b></button>';
    }).join('');
    var cur = H.current(g);
    $('#cur').innerHTML = cur ? A.iconSVG(cur, 74) + '<div class="cname">' + H.LABEL[cur] + '</div>' : '<div class="cdone">All placed</div>';
    $('#nexts').innerHTML = g.queue.slice(1, 3).map(function (t) { return '<div class="nxi" data-tile="' + t + '" title="' + esc(H.LABEL[t]) + '">' + A.iconSVG(t, 44) + '</div>'; }).join('') || '<span class="muted">–</span>';
    var sb = $('#stash');
    sb.innerHTML = g.stash ? '<span class="stashed">' + A.iconSVG(g.stash, 44) + '<small>' + H.LABEL[g.stash] + '</small></span>' : '<span class="muted">swap</span>';
    sb.className = 'stashbox' + (g.stash ? ' has' : ''); $('#stashlabel').textContent = g.stash ? 'STASHED' : 'STASH';
    sb.disabled = !(g.stash ? g.queue.length > 0 : g.queue.length > 1);
    var videoUndo = g.undosLeft <= 0 && promptsOn() && offerOK('undo'), max = g.undosMax || H.DAILY_UNDOS;
    $('#undon').textContent = videoUndo ? '📺 video' : g.undosLeft > 0 ? g.undosLeft + ' left' + (counted ? ' (daily)' : '') : 'none left'; $('#undo').disabled = !(g.history.length && (g.undosLeft > 0 || videoUndo));
    var pb = $('#place'); pb.disabled = !preview;
    pb.textContent = preview ? 'Place ' + H.LABEL[cur] + (preview.delta != null ? ' (' + (preview.delta >= 0 ? '+' : '') + preview.delta + ')' : '') : cur ? 'Tap a hex' : 'Done';
    var tk = $('#ticker'); if (tk && !tk.firstChild) tk.innerHTML = idleTip();
    $('#boardnote').textContent = H.isOver(g) ? '' : (19 - g.placed) + ' hexes left · ' + (g.queue.length + (g.stash ? 1 : 0)) + ' tiles to place: ' + (19 - g.placed - g.queue.length - (g.stash ? 1 : 0)) + ' stay empty on purpose';
  }
  function setPreview(q, r) {
    if (busy || !g || H.isOver(g) || g.board[H.key(q, r)]) return;
    var old = preview; if (old && old.q === q && old.r === r) return;
    preview = { q: q, r: r };
    if (old) drawCell(old.q, old.r);
    drawCell(q, r); AU.play('preview'); PF.haptic('tap'); refreshHud(true);
    var tk = $('#ticker'); if (tk) tk.innerHTML = idleTip();
  }
  function onCell(q, r) {
    if (busy || !g || H.isOver(g)) return;
    if (g.board[H.key(q, r)]) { AU.play('error'); return; }
    if (preview && preview.q === q && preview.r === r) return confirmPlace();
    setPreview(q, r);
  }
  function questNow() { return daily.requests.map(function (r) { return H.questProgress(g.board, r).cur; }); }
  function confirmPlace() {
    if (!preview || busy) return;
    var p = preview, before = H.gameScore(g), qBefore = questNow(); preview = null;
    var t = H.place(g, p.q, p.r); if (!t) return;
    var after = H.gameScore(g), diff = H.diffParts(before, after), total = after.total - before.total, qAfter = questNow();
    focusReq = -1; for (var i = 0; i < qAfter.length; i++) if (qAfter[i] > qBefore[i]) { focusReq = i; break; }   // light up the quest this tile advanced
    redrawAll(); drawCell(p.q, p.r, true); AU.play('place'); PF.haptic('place');
    tickerPopup(total, diff);
    refreshHud(false); saveProgress();
    if (diff.length >= 3) { AU.play('big'); PF.haptic('big'); } else if (total > 0) setTimeout(function () { AU.play('combo', diff.length); }, 120);
    if (H.isOver(g)) { busy = true; setTimeout(finishGame, 1300); }
  }
  var POP_LABEL = { grove: 'Forest', pasture: 'Field', river: 'River', windmill: 'Windmill', house: 'House', market: 'Market', request: 'Request done!' };
  // the "+N" breakdown lives in its own slot under the board, so it never covers neighbouring tiles
  function tickerPopup(total, diff) {
    var el = $('#ticker'); if (!el) return;
    el.innerHTML = '<div class="tkin" data-testid="popup"><b class="tkbig">' + (total >= 0 ? '+' : '') + total + '</b>' + diff.map(function (d) { return '<span class="tkp">' + esc(POP_LABEL[d.key]) + ' ' + (d.delta > 0 ? '+' : '') + d.delta + '</span>'; }).join('') + '</div>';
    clearTimeout(showTip._t); showTip._t = setTimeout(function () { var e = $('#ticker'); if (e) e.innerHTML = idleTip(); }, 4000);
  }
  function doUndo() {
    if (busy) return;
    if (g.undosLeft <= 0 && g.history.length && promptsOn() && offerOK('undo')) {
      busy = true;
      return watchOffer('undo', function (res) { g.undosLeft += res.undoBonus; g.assisted = true; saveProgress(); toast('Extra undo granted. This run is marked assisted.'); }, function () { busy = false; refreshHud(false); });
    }
    if (!H.undo(g)) { AU.play('error'); return; } preview = null; focusReq = -1; redrawAll(); refreshHud(false); AU.play('undo'); saveProgress(); toast(g.undosLeft > 0 ? 'Undone. ' + g.undosLeft + ' undo' + (g.undosLeft === 1 ? '' : 's') + ' left.' : 'Undone. That was your last undo' + (counted ? ' (the daily puzzle allows 1; practice allows 3).' : '.')); }
  function doStash() {
    if (busy) return; if (!H.stash(g)) { AU.play('error'); return; }
    if (preview) preview = { q: preview.q, r: preview.r };
    var tk = $('#ticker'); if (tk) tk.innerHTML = idleTip();
    redrawAll(); refreshHud(true); AU.play('stash'); PF.haptic('tap'); saveProgress();
    var sb = $('#stash'); sb.classList.remove('flash'); void sb.offsetWidth; sb.classList.add('flash');
    toast(g.stash ? H.LABEL[g.stash] + ' stashed. Swap it back any time.' : 'Swapped with your stash.');
  }

  /* ---------------- FINISH ---------------- */
  function finishGame() {
    var sc = H.gameScore(g), st = H.stars(sc.total);
    var info = { score: sc.total, stars: st, parts: sc.parts, requestsDone: sc.requestsDone, rank: H.rank(sc.total), date: gameDate, number: daily.number, counts: H.partCounts(g.board), moments: [], items: [] };
    if (counted) {
      var dBefore = daysPlayed(), dAfter = dBefore + 1, moments = info.moments;
      var ac = M.applyCompletion(streak(), dateKey); ST.set('streak', ac.state); info.streak = ac.state.streak;
      if (ac.covered.length) ST.set('covered', covered().concat(ac.covered));
      ac.events.forEach(function (e) {
        if (e.type === 'freeze-used') moments.push({ icon: '❄️', text: 'A streak freeze covered ' + e.dates.length + ' missed day' + (e.dates.length > 1 ? 's' : '') + '. Your streak lives on!' });
        else if (e.type === 'freeze-earned') moments.push({ icon: '✨', text: 'You earned a streak freeze! (' + e.freezes + ' saved)' });
        else if (e.type === 'streak-reset') moments.push({ icon: '🌱', text: 'A fresh start: your ' + e.was + '-day streak has rested. Day 1 begins now.' });
        else if (e.type === 'streak-milestone') moments.push({ icon: '🔥', text: e.n + '-day streak! The glen is proud of you.' });
      });
      var items = M.villageReward(daily, sc.total, sc.requestsDone, dAfter);
      var vr = M.villagersOnComplete(villagerState(), daily, sc.requestsDone); ST.set('villagers', vr.state);
      vr.events.forEach(function (e) {
        var v = M.VILLAGERS[e.villager];
        if (e.type === 'moved-in') { moments.push({ icon: '🏡', text: v.name + ' the ' + v.role + ' moved in! "' + v.line + '"' }); items.push(e.item); }
        else if (e.type === 'gift') { moments.push({ icon: '🎁', text: v.name + ' gave you a gift: ' + v.giftName + '!' }); items.push(e.item); }
        else { var left = M.FRIEND_STEPS - (vr.state[v.id].done % M.FRIEND_STEPS); moments.push({ icon: '💬', text: v.name + ' thanks you. ' + left + ' more request' + (left === 1 ? '' : 's') + ' for a gift.' }); }
      });
      var th = M.weeklyTheme(dateKey), eo = M.eventOnComplete(eventState(), th, dateKey, sc.stats); ST.set('events', eo.state);
      if (eo.claimedNow) { items.push(th.reward); moments.push({ icon: th.icon, text: th.name + ' reward: ' + th.reward.name + ' for your village!' }); }
      else if (eo.newDay) moments.push({ icon: th.icon, text: th.name + ': goal reached! ' + eo.progress + '/' + th.daysNeeded + ' days.' });
      else if (!eo.goalMet) moments.push({ icon: th.icon, text: th.name + ' goal: ' + th.text + '.' });
      M.milestonesCrossed(dBefore, dAfter).forEach(function (m) {
        moments.push({ icon: '🏆', text: 'Milestone: ' + m.name + '! ' + m.text });
      });
      info.items = items.map(function (it) { return { kind: it.kind, type: it.type }; });
      var v = village(); info.items.forEach(function (it) { v.push({ kind: it.kind, type: it.type, date: dateKey }); }); ST.set('village', v);
      if (sc.total > ST.get('best', 0)) ST.set('best', sc.total);
      info.share = H.shareString(daily, g.board, sc.total, { requestsDone: sc.requestsDone, streak: ac.state.streak }) + '\n' + GAME_URL;
      info.assisted = !!g.assisted;
      var all = results(); all[dateKey] = info; ST.set('results', all);
      RF.recordPlayUnit();                                  // invite feature: one finished counted daily (no-op unless the feature is on and a friend's code was used)
      LB.submit({ date: dateKey, score: sc.total, stars: st, assisted: info.assisted, board: g.board }, daily, {});
      ST.remove('game.' + dateKey);
      applySkin(); syncReminders();
    } else {
      info.share = H.shareString(daily, g.board, sc.total, { requestsDone: sc.requestsDone }) + '\n' + GAME_URL;
      info.practice = true;
    }
    if (!counted) ST.remove('game.practice');
    window.__hhLastResult = info;
    renderSummary(info, false);
    if (counted) { referralSync(); cloudPushNow('puzzle'); }
  }

  /* ---------------- SUMMARY + COME BACK TOMORROW ---------------- */
  function renderSummary(info, fromSaved) {
    clearTimers(); screen = 'summary';
    daily = H.generateDaily(info.date || dateKey);
    var rows = Object.keys(H.PART_LABEL).filter(function (k) { return info.parts[k] > 0; }).map(function (k) { var n = info.counts && info.counts[k]; return '<li><span>' + H.PART_LABEL[k] + (n ? ' <small class="muted">' + n + ' tile' + (n === 1 ? '' : 's') + '</small>' : '') + '</span><b>+' + info.parts[k] + ' pts</b></li>'; }).join('');
    var items = (info.items || []).map(function (it) { return '<span class="got">' + A.villageItem(it.kind, it.type) + '</span>'; }).join('');
    var moments = (info.moments || []).map(function (m) { return '<li class="moment"><span class="mi">' + m.icon + '</span><span>' + esc(m.text) + '</span></li>'; }).join('');
    var w = H.weatherById(daily.weather), tomorrow = H.generateDaily(M.addDays(info.date, 1)), tw = H.weatherById(tomorrow.weather), tv = M.villagerFor(tomorrow.requests[0].id), tth = M.weeklyTheme(M.addDays(info.date, 1));
    var isToday = info.date === REAL_TODAY;
    var rem = settings.reminder, canBonus = isToday && !info.practice && promptsOn() && offerOK('deco');
    view.innerHTML =
      '<section class="screen summary">' +
      '<header class="shead"><div class="dnum">Puzzle #' + info.number + (info.practice ? ' <em>practice</em>' : '') + '</div><div class="ddate">' + info.date + ' · ' + w.icon + ' ' + w.name + '</div></header>' +
      '<div class="bigscore"><div class="bs" id="bs" data-testid="final-score">0</div><div class="rank" data-testid="rank">' + esc(info.rank) + '</div>' + starStr(0) + '<div class="muted starnote" data-testid="star-note">' + starNote(info.score) + '</div></div>' +
      '<div class="card"><ul class="breakdown">' + rows + '</ul><div class="reqsum" data-testid="result-quests">' + daily.requests.map(function (r, i) { var ok = info.requestsDone[i]; return '<div class="reqrow ' + (ok ? 'done' : 'missed') + '" data-testid="result-quest-' + i + '" data-status="' + (ok ? 'done' : 'missed') + '"><span class="reqmark" aria-label="' + (ok ? 'Done' : 'Missed') + '">' + (ok ? '✓' : '✗') + '</span> <b>' + vname(r.id) + ':</b> ' + esc(H.requestDef(r.tier, r.id).text) + '</div>'; }).join('') + '</div></div>' +
      (info.assisted ? '<div class="card assist" data-testid="assisted"><b>Assisted run</b><p class="muted">You used a video bonus (extra undo). It still counts for your streak and village, but stays off the global ranking.</p></div>' : '') +
      (moments ? '<div class="card"><h2>Today in the glen</h2><ul class="moments" data-testid="moments">' + moments + '</ul></div>' : '') +
      (items ? '<div class="card"><h2>Added to your village</h2><div class="village got-row">' + items + '</div><button class="btn primary" id="seev" data-testid="see-village">See your village grow</button></div>' : (info.practice ? '<div class="card"><p class="muted">Practice runs don\'t score for the leaderboard, streak or village.</p></div>' : '')) +
      (canBonus ? '<div class="card bonus" data-testid="bonus-deco"><h2>Bonus decoration</h2><p class="muted">' + esc(OF.OFFERS.deco.text) + '</p><button class="btn" id="bdeco" data-testid="bonus-deco-btn">📺 Watch for a decoration</button></div>' : '') +
      (info.practice ? '' :
        '<div class="card tomorrow" data-testid="tomorrow"><h2>Come back tomorrow</h2><div class="cdbig"><span class="lbl">Next puzzle in</span><b id="cd2" data-testid="countdown">' + M.fmtHMS(M.msUntilNextPuzzle(Date.now())) + '</b></div>' +
        '<p class="muted">Tomorrow: ' + tw.icon + ' <b>' + tw.name + '</b>. ' + esc(tv.name) + ' the ' + tv.role + ' has a request waiting.' + (tth.weekKey !== M.weeklyTheme(info.date).weekKey ? ' A new week begins: <b>' + tth.name + '</b>!' : '') + '</p>' +
        '<div class="strip2">' + calendarHtml() + '</div>' +
        '<button class="btn' + (rem.on ? '' : ' primary') + '" id="remind" data-testid="remind">' + (rem.on ? 'Reminder on ✓' : 'Remind me gently') + '</button>' +
        (PF.native ? '' : '<p class="muted">Daily reminders are available in the mobile app.</p>') + '</div>') +
      '<div class="card share"><h2>Share your result</h2><pre id="sharetxt" data-testid="share">' + esc(info.share) + '</pre>' +
      '<div class="row"><button class="btn primary" id="copy" data-testid="copy">Copy</button><button class="btn" id="shr">Share</button></div></div>' +
      '<p class="muted center">' + (info.practice ? 'Practice runs don\'t count for your streak, village or rankings.' : 'Replays and practice puzzles don\'t count for your streak, village or rankings.') + '</p>' +
      '<div class="row"><button class="btn solid home" id="home">Home</button><button class="btn solid replay" id="again" data-testid="replay">↻ Replay this puzzle</button></div>' +
      '<button class="btn solid different" id="different" data-testid="different">🎲 Try a different puzzle</button></section>';
    var bs = $('#bs'), t0 = performance.now(), target = info.score, dur = fromSaved ? 0 : 700; bs.setAttribute('data-final', target);
    (function step(t) { var p = dur ? Math.min(1, (t - t0) / dur) : 1; bs.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
    var starsEl = $('.bigscore .stars');
    for (var i = 0; i < 3; i++) (function (i) {
      setTimeout(function () { var s = starsEl.children[i]; if (s && i < H.stars(info.score)) { s.classList.add('on', 'pop'); if (!fromSaved) { AU.play('star', i); PF.haptic('tap'); } } }, fromSaved ? 0 : 900 + i * 380);
    })(i);
    if (!fromSaved) setTimeout(function () { AU.play('finish'); PF.haptic('success'); }, 300);
    if ($('#cd2')) tickCountdown('#cd2');
    var bd = $('#bdeco'); if (bd) bd.onclick = function () {
      watchOffer('deco', function () {
        var rng = H.makeRng('hexglen|bonusdeco|' + info.date), type = M.DECOS[H.randInt(rng, M.DECOS.length)], v = village();
        v.push({ kind: 'deco', type: type, date: info.date }); ST.set('village', v); toast('A new decoration is waiting in your village!'); renderVillageScreen(1);
      });
    };
    var sv = $('#seev'); if (sv) sv.onclick = function () { renderVillageScreen(fromSaved ? 0 : (info.items || []).length); };
    var rb = $('#remind'); if (rb) rb.onclick = function () { setReminder(!settings.reminder.on, false); };
    $('#copy').onclick = function () {
      var txt = info.share, done = function () { toast('Copied! Paste it anywhere.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { legacyCopy(txt); done(); }); else { legacyCopy(txt); done(); }
      AU.play('tap');
    };
    $('#shr').onclick = function () { PF.share(info.share).catch(function () { $('#copy').click(); }); };
    $('#home').onclick = renderHome;
    $('#again').onclick = function () { startGame({ practice: true, fresh: true, date: info.date }); };
    $('#different').onclick = function () { startGame({ practice: true, fresh: true, date: pickPracticeDate() }); };
    Array.prototype.forEach.call(view.querySelectorAll('svg'), function (s) { if (s.pauseAnimations) s.pauseAnimations(); });   // the results screen holds still
  }
  function legacyCopy(txt) {
    var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta);
  }

  /* ---------------- INVITE A FRIEND (optional; js/referrals.js) ----------------
     Hidden unless config.flags.referrals is on. Never blocks play. Rewards are exclusive village decorations for the inviter only,
     granted after the friend has played; cosmetic, they never touch the puzzle, seed, score or leaderboard. */
  var INVITE_MSG = {
    format: 'Codes have 6 letters and numbers, like AB3K9Q.', self: 'That is your own code. Share it with a friend instead.', already: 'You have already entered a code.',
    rate: 'That is a lot of tries for today. Please try again tomorrow.', invalid: 'That code did not work. Check it and try again.', 'device-used': 'This device has already used an invite code.',
    disabled: 'Invites are not switched on yet.'
  };
  function inviteDecos() { return village().filter(function (x) { return x.src === 'invite'; }); }
  function grantInvite(rw) {
    var v = village(), have = v.filter(function (x) { return x.src === 'invite'; }).length;
    M.inviteDecoItems(have, rw.amount).forEach(function (it) { v.push({ kind: 'deco', type: it.type, date: REAL_TODAY, src: 'invite' }); });
    ST.set('village', v); return true;
  }
  function referralSync() {
    if (!RF.enabled()) return Promise.resolve(null);
    return RF.sync(grantInvite).then(function (r) {
      inviteSyncOffline = !!(r && r.offline);
      if (r && r.granted && r.granted.length) {
        var a = r.granted.filter(function (x) { return x.kind === 'A'; }).length, b = r.granted.filter(function (x) { return x.kind === 'B'; }).length, n = 0;
        r.granted.forEach(function (x) { n += x.amount; });
        toast(b && !a ? 'Your friend kept playing. ' + n + ' more decorations now stand in your village. Thank you for sharing.' : 'Your friend finished their first games. ' + (n === 1 ? 'A new decoration stands' : n + ' new decorations stand') + ' in your village. Thank you for sharing.');
        PF.haptic('success');
        if (screen === 'home') renderHome(); else if (screen === 'invite') renderInvite(); else if (screen === 'village') renderVillageScreen();
      } else if (screen === 'invite') { var m = $('#inv-wait'); if (m) m.style.display = inviteSyncOffline && RF.status().backend !== 'none' ? '' : 'none'; }
      return r;
    });
  }
  function copyText(txt, msg) {
    var done = function () { toast(msg || 'Copied! Paste it anywhere.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { legacyCopy(txt); done(); }); else { legacyCopy(txt); done(); }
  }
  function pasteInto(sel) {
    if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) { var el = $(sel); if (el) el.value = String(t || '').trim().slice(0, 80); }, function () { toast('Press and hold in the box to paste'); });
    else toast('Press and hold in the box to paste');
  }
  function submitInviteCode(raw, after) {
    var r = RF.applyCode(raw);
    if (!r.ok) { toast(INVITE_MSG[r.reason] || 'That code did not work.'); return; }
    PF.haptic('success'); toast('Code saved. It will be checked when you are online. Nothing changes for your game.'); AU.play('tap'); after();
  }
  function inviteCodeStatusText(s) {
    if (!s.redeemedCode) return '';
    if (s.redeemState === 'rejected') return 'Code ' + s.redeemedCode + ': ' + (INVITE_MSG[s.rejectReason] || INVITE_MSG.invalid);
    return 'You are using ' + s.redeemedCode + '. Thank you! Your friend gets a little thank-you when you have played a few days; you get the usual welcome, nothing more.';
  }
  function firstLaunchInviteHtml() {
    var s = RF.status(); if (!RF.shouldShowFirstLaunch() || (daysPlayed() > 0 && !s.pendingCode)) return '';
    return '<div class="card invite first" data-testid="invite-first"><h2>Have a friend\'s code?</h2>' + (s.pendingCode
      ? '<p class="muted">A friend\'s invite code is ready: <b class="codeinline" data-testid="invite-prefill">' + esc(s.pendingCode) + '</b></p><div class="row"><button class="btn small primary" id="if-confirm">Confirm</button><button class="btn small quiet" id="if-skip">Not now</button></div>'
      : '<p class="muted">Totally optional. Hexglen plays the same with or without one.</p><div class="row"><input id="if-code" maxlength="12" placeholder="e.g. AB3K9Q" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Friend\'s invite code"><button class="btn small" id="if-paste">Paste</button><button class="btn small primary" id="if-go">Use code</button></div><button class="btn quiet" id="if-skip">Not now</button>') + '</div>';
  }
  function inviteCardHtml() {
    if (!RF.enabled()) return '';
    var s = RF.status();
    return '<div class="card invite" data-testid="invite-card"><div class="vtop"><h2>Invite a friend</h2><span class="lvl" data-testid="invite-count">' + s.successfulInvites + ' of ' + s.cap + '</span></div>' +
      '<p class="muted">Optional. Share your code. When a friend has played a few days, a new decoration for your village appears.</p><button class="btn" id="inv-open" data-testid="invite-open">Invite a friend</button></div>';
  }
  function inviteSettingsHtml() {
    if (!RF.enabled()) return '';
    var s = RF.status();
    return '<div class="srow col" data-testid="invite-settings"><span>Have a friend\'s code?<br><small class="muted">' + (s.redeemedCode ? esc(inviteCodeStatusText(s)) : 'Optional, never needed to play.') + '</small></span>' +
      (s.redeemedCode && s.redeemState !== 'rejected' ? '' : '<div class="row"><input id="st-code" maxlength="12" placeholder="AB3K9Q" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Friend\'s invite code"><button class="btn small" id="st-go">Use code</button></div>') +
      '<button class="btn small" id="st-invite">Invite a friend</button></div>';
  }
  function wireInviteHome() {
    var sk = $('#if-skip'); if (sk) sk.onclick = function () { RF.dismissPending(); renderHome(); };
    var cf = $('#if-confirm'); if (cf) cf.onclick = function () { submitInviteCode(RF.status().pendingCode, renderHome); };
    var go = $('#if-go'); if (go) go.onclick = function () { submitInviteCode($('#if-code').value, renderHome); };
    var pa = $('#if-paste'); if (pa) pa.onclick = function () { pasteInto('#if-code'); };
    var op = $('#inv-open'); if (op) op.onclick = function () { renderInvite(); };
    var si = $('#st-invite'); if (si) si.onclick = function () { renderInvite(); };
    var sg = $('#st-go'); if (sg) sg.onclick = function () { submitInviteCode($('#st-code').value, renderHome); };
  }
  function inviteDecoCardHtml() {
    var items = inviteDecos(); if (!RF.enabled() && !items.length) return '';
    var seen = {}, tiles = items.filter(function (x) { return !seen[x.type] && (seen[x.type] = true); }).map(function (x) {
      return '<span class="got" title="' + esc(M.inviteDecoName(x.type) || '') + '">' + A.villageItem('deco', x.type) + '</span>';
    }).join('');
    return '<div class="card" data-testid="invite-decos"><h2>Friendship decorations</h2><p class="muted">Thank-you gifts from the optional invite feature. ' + (items.length ? items.length + ' in your village.' : 'None yet.') + ' Cosmetic only.</p>' + (tiles ? '<div class="gotrow">' + tiles + '</div>' : '') + '</div>';
  }
  function renderInvite() {
    clearTimers(); screen = 'invite';
    if (!RF.enabled()) return renderHome();
    var s = RF.status(), code = RF.myCode(), cap = s.cap, pct = Math.round(Math.min(1, s.successfulInvites / cap) * 100), items = inviteDecos(), cfg = RF.config();
    var seen = {}, tiles = items.filter(function (x) { return !seen[x.type] && (seen[x.type] = true); }).map(function (x) { return '<span class="got" title="' + esc(M.inviteDecoName(x.type) || '') + '">' + A.villageItem('deco', x.type) + '</span>'; }).join('');
    var mine = s.redeemedCode && s.redeemState !== 'rejected';
    var dev = devStubOn ? '<div class="card dev" data-testid="invite-dev"><h2>Developer stub</h2><p class="muted">Local imitation of the server (nothing is sent anywhere). Not shown in releases.</p>' +
      '<div class="row"><button class="btn small" id="dv-friendcode">Make a fake friend code</button><button class="btn small" id="dv-offline">' + (RBK.isOnline() ? 'Go offline' : 'Go online') + '</button></div>' +
      '<div class="row"><button class="btn small" id="dv-f1">Fake friend: joined</button><button class="btn small" id="dv-f2">Fake friend: qualified (A)</button><button class="btn small" id="dv-f3">Fake friend: bonus (A+B)</button></div></div>' : '';
    view.innerHTML = '<section class="screen invitescreen">' +
      '<header class="gbar"><button class="icon" id="back" aria-label="Back">‹</button><div class="gtitle"><div class="vname">Invite a friend</div><div>Optional, always your choice</div></div></header>' +
      '<div class="card invcode"><div class="muted">Your invite code</div><div class="bigcode" data-testid="my-code">' + esc(code) + '</div>' +
      '<div class="row"><button class="btn" id="inv-copy" data-testid="invite-copy">Copy</button><button class="btn primary" id="inv-share" data-testid="invite-share">Share</button></div>' +
      '<p class="muted linkline" data-testid="invite-link">' + esc(RF.link(code).replace(/^https?:\/\//, '')) + '</p></div>' +
      '<div class="card"><h2>How it works</h2><ol class="how"><li>Share your code with someone you choose, using your phone\'s share sheet. Nothing is read from your contacts.</li>' +
      '<li>Your friend plays a few days. Installing or typing a code earns nothing by itself.</li>' +
      '<li>You get a new village decoration, and more if they keep going. Up to ' + cap + ' friends.</li></ol>' +
      '<p class="muted">Your friend gets the usual new-player experience, no extra reward. Decorations are cosmetic and never change a score.</p></div>' +
      '<div class="card"><h2>Your invites</h2><div class="bar"><i style="width:' + pct + '%"></i></div><p class="muted" data-testid="invite-progress">' + s.successfulInvites + ' of ' + cap + ' invites used' + (s.capReached ? '. You have reached the limit, thank you!' : '') + '</p>' +
      (tiles ? '<div class="gotrow">' + tiles + '</div><p class="muted">' + items.length + ' friendship decoration' + (items.length === 1 ? '' : 's') + ' in your village.</p>' : '<p class="muted">No friendship decorations yet.</p>') +
      '<p class="muted" id="inv-wait" data-testid="invite-wait" style="' + (inviteSyncOffline && s.backend !== 'none' ? '' : 'display:none') + '">We\'ll add your invite reward when you\'re back online.</p>' +
      (s.outbox ? '<p class="muted" data-testid="invite-queued">' + s.outbox + ' update' + (s.outbox === 1 ? '' : 's') + ' waiting to be sent when you are online.</p>' : '') + '</div>' +
      '<div class="card"><h2>Have a friend\'s code?</h2>' + (mine ? '<p class="muted" data-testid="invite-used">' + esc(inviteCodeStatusText(s)) + '</p>' :
        (s.redeemState === 'rejected' ? '<p class="muted">' + esc(inviteCodeStatusText(s)) + '</p>' : '') +
        '<div class="row"><input id="iv-code" maxlength="12" placeholder="e.g. AB3K9Q" value="' + esc(s.pendingCode || '') + '" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Friend\'s invite code"><button class="btn small" id="iv-paste">Paste</button><button class="btn small primary" id="iv-go">Use code</button></div>') +
      '<p class="muted">Optional. Entering a code never unlocks or changes anything in the game.</p></div>' + dev +
      '<p class="muted center">Invites keep an anonymous id and a one-way device hash. <a href="' + CFG.policyBase + 'privacy" target="_blank" rel="noopener">Privacy policy</a></p>' +
      '<button class="btn quiet" id="home2">Home</button></section>';
    $('#back').onclick = renderHome; $('#home2').onclick = renderHome;
    $('#inv-copy').onclick = function () { copyText(RF.shareText(), 'Invite copied. Paste it anywhere.'); AU.play('tap'); };
    $('#inv-share').onclick = function () { var txt = RF.shareText(); PF.share(txt).catch(function () { copyText(txt, 'Invite copied. Paste it anywhere.'); }); };
    var go = $('#iv-go'); if (go) go.onclick = function () { submitInviteCode($('#iv-code').value, renderInvite); };
    var pa = $('#iv-paste'); if (pa) pa.onclick = function () { pasteInto('#iv-code'); };
    if (devStubOn) {
      $('#dv-friendcode').onclick = function () { var c = RBK.createFriendCode(); var el = $('#iv-code'); if (el) el.value = c; toast('Fake friend code ' + c); };
      $('#dv-offline').onclick = function () { RBK.setOnline(!RBK.isOnline()); renderInvite(); };
      var sim = function (stage) { RF.flush().then(function () { var r = RBK.simulateFriend(code, stage); toast(r.ok ? 'Fake friend: ' + r.state : 'Open this screen online once first (' + r.reason + ')'); return referralSync(); }).then(function () { if (screen === 'invite') renderInvite(); }); };
      $('#dv-f1').onclick = function () { sim('redeemed'); }; $('#dv-f2').onclick = function () { sim('qualified'); }; $('#dv-f3').onclick = function () { sim('bonused'); };
    }
    referralSync();
  }

  /* ---------------- boot ---------------- */
  new MutationObserver(function () { window.scrollTo(0, 0); }).observe(view, { childList: true });
  window.__hh = { CS: CS, CSX: CSX, RF: RF, RB: RBK, referralSync: referralSync, H: H, M: M, OF: OF, AD: AD, IAP: IAP, LB: LB, watchOffer: watchOffer, redraw: function () { if (screen === 'home') renderHome(); }, state: function () { return g; }, date: function () { return dateKey; }, screen: function () { return screen; }, settings: function () { return settings; } };
  PF.onBack(function () {
    if (screen === 'home') return false;
    if (screen === 'game') saveProgress();
    renderHome(); return true;
  });
  PF.onPause(function () { cloudPushNow('background'); });
  PF.onResume(function () { if (CS.enabled() && screen !== 'game') CS.sync('resume'); syncReminders(); if (RF.enabled()) { RF.recordDayOpen(); referralSync(); } if (screen === 'home') renderHome(); });
  NT.onTap(function () { if (screen !== 'game') renderHome(); });
  PF.Store.whenReady(function () {
    if (RF.enabled()) {                                                  // optional invites: pre-fill from a ?invite= link, an app link or the Play install referrer; never auto-submits
      RF.ingestLaunch({ url: location.href }); RF.recordDayOpen();
      PF.getLaunchUrl().then(function (u) { if (u && RF.ingestLaunch({ url: u }).ok && screen === 'home') renderHome(); });
      PF.onUrlOpen(function (u) { if (RF.ingestLaunch({ url: u }).ok && screen === 'home') renderHome(); });
      if (RF.needsInstallReferrer()) PF.installReferrer().then(function (r) { if (RF.ingestLaunch({ playReferrer: r.referrer || '' }).ok && screen === 'home') renderHome(); });
      setTimeout(referralSync, 1500); setInterval(function () { if (screen !== 'game') referralSync(); }, 120000);
    }
    if (CS.enabled()) {                                                 // optional cloud save: restore silently on a fresh install, merge on launch / resume, push after purchases + puzzles + background
      IAP.onChange(function () { cloudPushNow('purchase'); });
      CS.sync('launch');
    }
    PF.setup(); PF.setHaptics(settings.haptics); AU.setSfx(settings.sfx); IAP.init().then(function () { applySkin(); }); applySkin(); syncReminders(); bootScreen();
    if (adsOn()) setTimeout(function () { AD.start(); }, 2500);       // consent/privacy check happens in the background; no ad is ever requested before a tap
  });
})();
