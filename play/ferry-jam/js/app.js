/* Game UI v6: harbor loop, top-down roads, no-teleport driving, daily loop, shop. Display name: js/brand.js */
(function () {
  'use strict';
  var KEY = BRAND.storageKey;
  /* migrate saves written under an older name (BRAND.legacyStorageKeys) once, then drop the old key */
  try {
    if (!localStorage.getItem(KEY)) {
      (BRAND.legacyStorageKeys || []).some(function (k) {
        var old = localStorage.getItem(k);
        if (old) { localStorage.setItem(KEY, old); localStorage.removeItem(k); return true; }
        return false;
      });
    }
  } catch (e) {}
  var ECO = Economy.ECONOMY || Economy;
  var view = document.getElementById('view');
  var modalRoot = document.getElementById('modal-root');
  var toastEl = document.getElementById('toast');
  var banner = document.getElementById('ad-banner');
  var country = Economy.detectCountry ? Economy.detectCountry() : 'US';
  var currency = Economy.currencyFor ? Economy.currencyFor(country) : 'USD';
  var save, screen = 'home', play = null, busy = false, toastTimer = 0;
  var moveQueue = [];
  var lastRewarded = 0;
  var ROAD = 22;

  /* everyday colour words for messages (the art palette has fancy names: Coral, Iris, Mustard, Mint, Plum) */
  var COLOR_WORDS = { red: 'red', blue: 'purple', yellow: 'yellow', green: 'green', orange: 'pink' };
  function colorWord(c) { return COLOR_WORDS[c] || 'matching'; }
  function utcToday() {
    try { return new Date().toISOString().slice(0, 10); } catch (e) { return '1970-01-01'; }
  }
  function dayShift(iso, n) { return new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
  function defaultSave() {
    return {
      tickets: ECO.welcomeGift, welcomed: true, stars: {}, unlocked: 1, cleared: {},
      noAds: false, starterBought: false, dockTokens: 0, hintTokens: 3, laneTokens: 2,
      adsToday: { date: utcToday(), count: 0 },
      levelsSinceInterstitial: 0, seenHelp: false, seenTutorial: false,
      mutedSfx: false, mutedBgm: false,
      harborPass: false, harborPassUntil: null, harborClaim: null, adFreeUntil: null,
      skins: { owned: [], car: 'default', ferry: 'default' },
      streak: { count: 0, last: null, freeze: 0 },
      daily: { date: null, done: false, stars: 0, moves: 0, result: '', tiers: {} },
      runs: {}, dailyTier: null, referrals: {},
      login: { last: null, day: 0, claimed: false },
      quests: { date: null, items: [] },
      stats: { ferries: 0, combos: 0 }
    };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultSave();
      var s = Object.assign(defaultSave(), JSON.parse(raw));
      if (s.adsToday && s.adsToday.date !== utcToday()) s.adsToday = { date: utcToday(), count: 0 };
      s.skins = Object.assign({ owned: [], car: 'default', ferry: 'default' }, s.skins || {});
      s.streak = Object.assign({ count: 0, last: null, freeze: 0 }, s.streak || {});
      s.daily = Object.assign({ date: null, done: false, stars: 0, moves: 0, result: '', tiers: {} }, s.daily || {});
      if (!s.daily.tiers) s.daily.tiers = {};
      if (!s.runs || typeof s.runs !== 'object') s.runs = {};
      if (!s.referrals || typeof s.referrals !== 'object') s.referrals = {};
      s.login = Object.assign({ last: null, day: 0, claimed: false }, s.login || {});
      s.quests = Object.assign({ date: null, items: [] }, s.quests || {});
      s.stats = Object.assign({ ferries: 0, combos: 0 }, s.stats || {});
      if (s.bayTokens != null) { s.laneTokens = (s.laneTokens || 0) + s.bayTokens; delete s.bayTokens; } /* v5 saves */
      return s;
    } catch (e) { return defaultSave(); }
  }
  var Cloud = null; /* cloud save (js/cloudsave.js): null unless CLOUD_SAVE_ENABLED and a native adapter is present */
  function persist() { if (Cloud) Cloud.onPersist(); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

  /* ---- saved runs: a level or Daily in progress survives leaving, reloading and restarting.
     The per-level Undo allowance lives in the run, so Restart and re-entering never refill it; a clear drops the run. ---- */
  function runKey(mode, lv) { return mode === 'daily' ? 'daily:' + lv.seed : 'L' + lv.id; }
  function runSig(lv) { return lv.cars.length + ':' + lv.ferries.length + ':' + (lv.seed || lv.id); }
  function saveRun() {
    if (!play || play.ended || !play.key) return;
    save.runs = save.runs || {};
    save.runs[play.key] = {
      sig: runSig(play.level), at: Date.now(), state: play.state, history: play.history.slice(-40),
      freeUndos: play.freeUndos, undosUsed: play.undosUsed || 0, hints: play.hints || 0, lane: play.lane || 0,
      restarts: play.restarts || 0, tutorialStep: play.tutorialStep || 0
    };
    var d = utcToday();
    Object.keys(save.runs).forEach(function (k) { if (k.indexOf('daily:') === 0 && k.indexOf(d) === -1) delete save.runs[k]; });
    persist();
  }
  function dropRun(key) { if (key && save.runs && save.runs[key]) { delete save.runs[key]; persist(); } }
  function hasRun(key) { var r = save.runs && save.runs[key]; return !!(r && r.state && r.state.status === 'playing' && r.state.moves > 0); }

  function levelById(id) { return LEVELS.filter(function (l) { return l.id === id; })[0]; }
  function isUnlocked(id) { return id <= (save.unlocked || 1); }
  /* Remove Ads is permanent; the Starter Pack (7 days) and the Harbor Pass (30 days) expire. See js/entitlements.js. */
  function adsFree() { return Entitlements.adsFree(save, Date.now()); }
  function passClaimPending() { return Entitlements.passClaimPending(save, Date.now(), utcToday()); }
  function passDailyCoins() { var hp = Economy.product('harbor_pass'); return (hp && hp.extras && hp.extras.dailyBonus) || 20; }
  function claimPassNow() {
    var amt = Entitlements.claimPass(save, Date.now(), utcToday(), passDailyCoins());
    if (amt) persist();
    return amt;
  }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } }

  /* In play, messages go to the strip between the HUD and the board (never over the board, queue or buttons). */
  var msgTimer = 0;
  function say(text, ms) {
    if (!play) return;
    play.msg = text || '';
    clearTimeout(msgTimer);
    updateMsgbar();
    if (text && ms) msgTimer = setTimeout(function () { if (play && play.msg === text) { play.msg = ''; updateMsgbar(); } }, ms);
  }
  function updateMsgbar() {
    var el = document.getElementById('msgbar');
    if (!el || !play) return;
    var left = play.state ? play.state.cars.length : 0;
    var info = (play.mode === 'daily' ? 'Daily ' + (play.tier === 'easy' ? 'Easy' : 'Hard') : play.level.name) + ' · ' + left + (left === 1 ? ' car left' : ' cars left');
    el.className = 'msgbar' + (play.msg ? ' flash' : '');
    el.innerHTML = '<span>' + (play.msg || info) + '</span>';
  }
  function toast(msg) {
    if (screen === 'play' && play && document.getElementById('msgbar')) { say(msg, 2200); return; }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }
  function coinChip(withPlus) {
    return '<div class="coin-chip" data-go="shop">' + Art.ticketSVG() + '<b data-tickets="1">' + save.tickets + '</b>' +
      (withPlus !== false ? '<span class="plus" aria-label="Get coins">' + Art.icon('plus', '#fff') + '</span>' : '') + '</div>';
  }
  function streakBadge() {
    return '<div class="streak-badge" data-go="daily" title="Daily streak">' + Art.flameSVG() +
      '<b>' + (save.streak.count || 0) + '</b><small>STREAK</small></div>';
  }
  function gearBtn() {
    return '<button type="button" class="round-btn gear" data-act="settings" aria-label="Settings">' + Art.icon('gear') + '</button>';
  }
  function backBtn(to) {
    return '<button type="button" class="ico-btn" data-go="' + to + '" aria-label="Back">' + Art.icon('back') + '</button>';
  }
  function starStr(n, max) {
    max = max || 3;
    var s = '', i;
    for (i = 1; i <= max; i++) s += Art.icon(i <= (n || 0) ? 'star' : 'starOff');
    return '<div class="stars">' + s + '</div>';
  }
  /* The banner is a web-preview stub only: never in play (except as the win dialog opens), never on native builds. */
  function showBanner(where) {
    var native = !!(window.Monetize && Monetize.native);
    var hide = native || adsFree() || where === 'play' || where === 'daily' || where === 'help';
    banner.hidden = hide;
    banner.classList.toggle('over', where === 'win');
    banner.textContent = hide ? '' : 'Ad space · demo preview';
  }
  function closeModal() { modalRoot.className = ''; modalRoot.innerHTML = ''; }
  function openModal(html, cls) {
    modalRoot.className = 'open';
    modalRoot.innerHTML = '<div class="modal-back"><div class="modal ' + (cls || '') + '">' + html + '</div></div>';
  }
  function sfx(name) { if (window.AudioFx) AudioFx.play(name); }
  function applyMute() { if (window.AudioFx) AudioFx.setMute(!!save.mutedSfx, !!save.mutedBgm); }
  function pal(color) { return (typeof COLORS !== 'undefined' && COLORS[color]) || { fill: '#888', name: color }; }

  function ensureDailyMeta() {
    rollQuests();
    var d = utcToday();
    if (save.daily.date !== d) {
      save.daily = { date: d, done: false, stars: 0, moves: 0, result: '', tiers: {} };
      persist();
    }
  }
  function rollQuests() {
    var d = utcToday();
    if (save.quests.date === d && save.quests.items && save.quests.items.length) return;
    save.quests = {
      date: d,
      items: [
        { id: 'clear', label: 'Clear 2 levels', progress: 0, goal: 2, reward: ECO.questReward },
        { id: 'ferries', label: 'Fill 3 ferries', progress: 0, goal: 3, reward: ECO.questReward },
        { id: 'combo', label: 'Score a combo', progress: 0, goal: 1, reward: ECO.questReward }
      ]
    };
    persist();
  }
  /* Quest progress is only counted when a level is won (so undo can never farm it).
     Returns the quest that just completed, or null; the caller pays the reward as a line of the win dialog. */
  function bumpQuest(id, n) {
    rollQuests();
    var item = save.quests.items.filter(function (q) { return q.id === id; })[0];
    if (!item || item.done || !(n > 0)) return null;
    item.progress = Math.min(item.goal, (item.progress || 0) + n);
    var finished = null;
    if (item.progress >= item.goal && !item.done) { item.done = true; finished = item; }
    persist();
    return finished;
  }
  function pendingLogin() { return save.login.last !== utcToday(); }
  function loginDay() {
    var last = save.login.last, d = utcToday();
    if (!last) return 1;
    if (dayShift(last, 1) === d) return Math.min(7, (save.login.day || 0) + 1);
    return 1;
  }
  function claimLogin(mult) {
    if (!pendingLogin()) return 0;
    var day = loginDay();
    var amt = (ECO.loginCalendar[day - 1] || 10) * (mult || 1);
    save.login = { last: utcToday(), day: day, claimed: true };
    save.tickets += amt;
    persist();
    return amt;
  }
  function syncStreakOnOpen() {
    var d = utcToday(), st = save.streak;
    if (!st.last || st.last === d) return;
    if (st.last === dayShift(d, -1)) return;
    if (st.freeze > 0) { st.freeze -= 1; st.last = dayShift(d, -1); toast('Streak freeze used'); }
    else st.count = 0;
    persist();
  }
  function markDailyWin(stars, moves, tier) {
    tier = tier || 'hard';
    var d = utcToday(), st = save.streak, y = dayShift(d, -1);
    if (st.last === d) { /* counted */ }
    else if (st.last === y || st.count === 0) st.count = (st.last === y ? st.count : 0) + 1;
    else if (st.freeze > 0) { st.freeze -= 1; st.count += 1; }
    else st.count = 1;
    st.last = d;
    var boxes = '';
    for (var i = 0; i < 3; i++) boxes += i < stars ? '⭐' : '☆';
    var tiers = (save.daily.date === d && save.daily.tiers) || {};
    var prev = tiers[tier];
    if (!prev || !prev.done || stars >= prev.stars) tiers[tier] = { done: true, stars: stars, moves: moves };
    save.daily = {
      date: d, done: true, stars: stars, moves: moves, tiers: tiers,
      result: BRAND.name + ' Daily ' + (tier === 'easy' ? 'Easy ' : 'Hard ') + d + '\n' + boxes + '  ' + moves + ' moves\n🔥 Streak: ' + st.count
    };
    persist();
  }
  /* Daily Easy (5-7 moves) and Daily Hard (10-12 moves). The default follows the player's progress; the Daily screen lets them switch. */
  var dailyCache = null;
  function dailyTier() {
    if (save.dailyTier === 'easy' || save.dailyTier === 'hard') return save.dailyTier;
    return (save.unlocked || 1) >= 16 ? 'hard' : 'easy';
  }
  function todaysDaily(tier) {
    var d = utcToday();
    tier = tier || dailyTier();
    if (!dailyCache || dailyCache.date !== d) dailyCache = { date: d, tiers: {} };
    if (!dailyCache.tiers[tier]) {
      var lv = Engine.generateDaily(d, tier === 'easy' ? 1 : 2);
      lv.parLoop = Engine.minLoopJoins(lv);
      dailyCache.tiers[tier] = lv;
    }
    return dailyCache.tiers[tier];
  }

  /* ---------------- screens ---------------- */
  function render() {
    showBanner(screen); /* before drawing: the banner changes the room the board is fitted into */
    ensureDailyMeta();
    if (screen !== 'play') { var fll = document.getElementById('fly-layer'); if (fll) fll.innerHTML = ''; }
    if (screen === 'home') renderHome();
    else if (screen === 'levels') renderLevels();
    else if (screen === 'help') renderHelp();
    else if (screen === 'shop') renderShop();
    else if (screen === 'daily') renderDaily();
    else if (screen === 'rewards') renderRewards();
    else if (screen === 'invite' && refOn()) renderInvite();
    else if (screen === 'play') renderPlay();
    else if (screen === 'invite') { screen = 'home'; renderHome(); }
  }
  function sceneBits() {
    return '<div class="sky-bits"><div class="sparkles"></div><div class="waves"></div></div>';
  }
  function topbar(title, back) {
    return '<div class="topbar">' + backBtn(back || 'home') + '<h2>' + title + '</h2>' + coinChip(true) + '</div>';
  }

  function renderHome() {
    var questOpen = save.quests.items.some(function (q) { return !q.done; });
    var next = nextPlayable();
    var dailyDone = save.daily.done && save.daily.date === utcToday();
    view.innerHTML =
      '<div class="home">' + sceneBits() +
        '<div class="home-palm l">' + Art.palmSVG() + '</div><div class="home-palm r">' + Art.palmSVG(true) + '</div>' +
        '<div class="home-hud">' + coinChip(true) + '<span class="grow"></span>' + streakBadge() + gearBtn() + '</div>' +
        '<div class="home-hero">' +
          '<div class="logo-wrap">' + Art.logoSVG() + '</div>' +
          '<h1 class="wordmark' + (BRAND.name.length > 11 ? ' long' : '') + '">' + BRAND.split[0] + (BRAND.split[1] ? ' <span>' + BRAND.split[1] + '</span>' : '') + '</h1>' +
          '<p class="tagline">' + BRAND.tagline + '</p>' +
        '</div>' +
        '<div class="home-actions">' +
          '<button type="button" class="btn mega block" data-act="play-next"><span class="mega-sub">' + (hasRun('L' + next) ? 'Resume level ' : 'Level ') + next + '</span>' + Art.icon('play', '#fff') + ' Play</button>' +
          '<div class="home-row">' +
            '<button type="button" class="tile daily-tile" data-go="daily">' +
              '<span class="tile-ico">' + Art.flameSVG() + '</span><span class="tile-txt"><b>Daily Puzzle</b><small>' +
              (dailyDone ? 'Done · ' + save.streak.count + ' day streak' : 'New harbor today!') + '</small></span>' +
              (dailyDone ? '' : '<span class="new-tag">NEW</span>') + '</button>' +
            '<button type="button" class="tile gift-tile" data-go="rewards">' +
              '<span class="tile-ico">' + Art.icon('gift') + '</span><span class="tile-txt"><b>Rewards</b><small>' +
              (pendingLogin() || passClaimPending() ? 'Gift ready' : 'Daily quests') + '</small></span>' +
              (questOpen || pendingLogin() || passClaimPending() ? '<span class="dot"></span>' : '') + '</button>' +
          '</div>' +
          '<div class="home-row">' +
            '<button type="button" class="btn white block" data-go="levels">' + Art.icon('calendar') + ' Levels</button>' +
            '<button type="button" class="btn white block" data-go="shop">' + Art.icon('shop') + ' Shop</button>' +
          '</div>' +
          '<button type="button" class="link-btn" data-go="help">' + Art.icon('help') + ' How to play</button>' +
          (refOn() ? '<button type="button" class="link-btn" data-go="invite">' + Art.icon('gift') + ' Invite a friend</button>' : '') +
        '</div>' +
        '<div class="home-sea"><div class="home-boat">' + Art.loadedFerrySVG({ color: 'blue', capacity: 2 }, ['blue', 'blue']) + '</div>' +
          '<div class="home-boat b2">' + Art.loadedFerrySVG({ color: 'yellow', capacity: 1 }, ['yellow']) + '</div>' +
        '</div>' +
      '</div>';
    if (refOn()) setTimeout(refHomeHooks, 0);
  }

  function renderLevels() {
    var chapters = (typeof CHAPTERS !== 'undefined' && CHAPTERS) || [{ id: 1, name: 'Harbor', start: 1, end: LEVELS.length }];
    var html = '', nextId = nextPlayable();
    chapters.forEach(function (ch) {
      var got = 0, max = 0;
      LEVELS.forEach(function (lv) { if (lv.id >= ch.start && lv.id <= ch.end) { max += 3; got += save.stars[lv.id] || 0; } });
      html += '<div class="chapter-head"><span class="ch-no">Chapter ' + ch.id + '</span><b>' + ch.name + '</b><span class="ch-stars">' + Art.icon('star') + got + '/' + max + '</span></div>';
      LEVELS.filter(function (lv) { return lv.id >= ch.start && lv.id <= ch.end; }).forEach(function (lv) {
        var open = isUnlocked(lv.id);
        var isNext = open && lv.id === nextId;
        html += '<button type="button" class="lvl' + (open ? '' : ' locked') + (isNext ? ' next' : '') + '" ' +
          (open ? 'data-level="' + lv.id + '"' : 'disabled') + '>' +
          (open ? '<div class="num">' + lv.id + '</div>' : '<div class="lock-ico">' + Art.icon('lock') + '</div>') +
          '<div class="nm">' + (lv.name || ('Level ' + lv.id)) + '</div>' + starStr(save.stars[lv.id] || 0) + '</button>';
      });
    });
    view.innerHTML = '<div class="screen">' + sceneBits() + topbar('Levels') + '<div class="level-grid chapters">' + html + '</div></div>';
  }

  function renderHelp() {
    var mini = function (c, dir) { return '<span class="help-art">' + Art.carSVG({ color: c, id: 'h' + c }, { dir: dir || 'N', kind: 'sedan' }) + '</span>'; };
    view.innerHTML =
      '<div class="screen">' + sceneBits() + topbar('How to play') +
        '<div class="help-list">' +
        '<div class="help-card">' + mini('red') + '<div><h3>1. Tap a clear car</h3><p>A car can leave only if the road ahead is empty, all the way to the edge of the lot.</p></div></div>' +
        '<div class="help-card">' + mini('blue', 'E') + '<div><h3>2. Drive the road</h3><p>Cars never fall off the map. They drive the ring road down to the pier, then take the ramp.</p></div></div>' +
        '<div class="help-card"><span class="help-art wide">' + Art.loadedFerrySVG({ color: 'yellow', capacity: 2 }, ['yellow']) + '</span><div><h3>3. Match the boarding ferry</h3><p>Only a docked ferry loads, and only its own color. Full ferries sail and the NEXT ferry docks.</p></div></div>' +
        '<div class="help-card">' + mini('green', 'E') + '<div><h3>4. The loop road</h3><p>No ferry for that colour yet? The car circles the loop road. It is one lane with no overtaking, so only the lead car can turn off to the pier. A full loop means a road jam.</p></div></div>' +
        '<div class="help-card"><span class="help-art">' + Art.gateSVG() + '</span><div><h3>5. Specials</h3><p>Keys unlock cars, gates block lanes, some ferries take small cars only, some leave on a timer.</p></div></div>' +
        '</div>' +
        '<button type="button" class="btn mega block" data-act="close-help">' + (play && play.state && play.state.status === 'playing' ? 'Back to the board' : 'Back') + '</button>' +
      '</div>';
  }

  function priceOf(p) { var sp = window.IAP && IAP.priceOf && IAP.priceOf(p.id); return sp || Economy.formatPrice(p.priceUSD, currency); }
  function renderShop() {
    var P = function (id) { return Economy.product(id); };
    var packs = ['tickets_100', 'tickets_550', 'tickets_1200', 'tickets_2500'].map(function (id, i) {
      var p = P(id); if (!p) return '';
      return '<div class="pack' + (p.tag === 'Best' ? ' best' : '') + '">' +
        (p.tag ? '<span class="pack-tag">' + (p.tag === 'Best' ? 'Best value' : p.tag) + '</span>' : '') +
        '<div class="pack-art">' + Art.coinStackSVG(i === 3 ? 5 : i + 1) + '</div>' +
        '<div class="pack-amt">' + Art.ticketSVG() + p.tickets.toLocaleString('en-US') + '</div>' +
        '<button type="button" class="btn green sm block" data-buy="' + p.id + '">' + priceOf(p) + '</button></div>';
    }).join('');
    var ra = P('remove_ads'), hp = P('harbor_pass'), sp = P('starter_pack');
    var taxi = P('skin_car_taxi'), stripe = P('skin_ferry_stripe');
    var now = Date.now(), passOn = Entitlements.passActive(save, now), winOn = Entitlements.windowActive(save, now);
    var optional = ' Ads you choose to watch for coins stay optional.';
    var starterTxt = save.starterBought
      ? (winOn ? 'Your 7 days without banner or full-screen ads run until ' + fmtDate(save.adFreeUntil) + ' (' + Entitlements.daysLeft(save.adFreeUntil, now) + ' left). After that they come back.' : 'Purchased. The 7 days without banner or full-screen ads have ended.') + optional
      : '7 days with no banner or full-screen ads. One time only. After 7 days, between-level ads come back.' + optional;
    var passTxt = (passOn ? 'Active until ' + fmtDate(save.harborPassUntil) + ' (' + Entitlements.daysLeft(save.harborPassUntil, now) + ' left). ' : '') +
      'No banner or full-screen ads for 30 days, plus ' + passDailyCoins() + ' bonus coins each day you claim. After 30 days, between-level ads come back (unless you own Remove Ads).' + optional;
    view.innerHTML =
      '<div class="screen">' + sceneBits() + topbar('Shop') +
        '<div class="shop-list">' +
          '<div class="offer free"><div class="offer-art ad-art">' + Art.icon('ad', '#fff') + '</div>' +
            '<div class="offer-txt"><b>Free coins</b><small>Watch a short ad · +' + ECO.adReward.tickets + ' coins</small></div>' +
            '<button type="button" class="btn teal sm" data-act="watch-ad">Watch</button></div>' +
          '<div class="pack-grid">' + packs + '</div>' +
          '<div class="offer starter" data-offer="starter"><div class="offer-art">' + Art.coinStackSVG(3) + '</div>' +
            '<div class="offer-txt"><b>Starter Pack · ' + sp.tickets + ' coins + 3 hints</b><small>' + starterTxt + '</small></div>' +
            (save.starterBought ? '<button type="button" class="btn sm" disabled>Owned</button>' : '<button type="button" class="btn sm" data-buy="starter_pack">' + priceOf(sp) + '</button>') + '</div>' +
          '<div class="offer pass" data-offer="pass"><div class="offer-art">' + Art.ferrySVG({ color: 'yellow', capacity: 2 }) + '</div>' +
            '<div class="offer-txt"><b>Harbor Pass · 30 days</b><small>' + passTxt + '</small></div>' +
            '<div class="pass-actions">' +
              (passOn ? (passClaimPending() ? '<button type="button" class="btn green sm" data-act="claim-pass">Claim ' + passDailyCoins() + ' coins</button>' : '<span class="fine dark pass-claimed">Today\'s ' + passDailyCoins() + ' coins claimed. Back tomorrow.</span>') : '') +
              '<button type="button" class="btn sm" data-buy="harbor_pass">' + (passOn ? 'Add 30 days · ' : '') + priceOf(hp) + '</button></div></div>' +
          '<div class="offer noads" data-offer="noads"><div class="offer-art noads-art">AD<i></i></div>' +
            '<div class="offer-txt"><b>Remove Ads</b><small>No banner or full-screen ads, permanently. Ads you choose to watch for coins stay optional.</small></div>' +
            (save.noAds ? '<button type="button" class="btn sm" disabled>Owned</button>' : '<button type="button" class="btn sm" data-buy="remove_ads">' + priceOf(ra) + '</button>') + '</div>' +
          '<div class="section-head">Cosmetics</div>' +
          '<div class="pack-grid two">' +
            '<div class="pack skin"><div class="pack-art">' + Art.carSVG({ color: 'yellow', id: 'taxi' }, { dir: 'E', kind: 'sedan' }) + '</div><div class="pack-amt">Taxi skin</div>' +
              '<button type="button" class="btn green sm block" data-buy="skin_car_taxi">' + priceOf(taxi) + '</button></div>' +
            '<div class="pack skin"><div class="pack-art">' + Art.ferrySVG({ color: 'green', capacity: 2 }, { stripe: true }) + '</div><div class="pack-amt">Stripe livery</div>' +
              '<button type="button" class="btn green sm block" data-buy="skin_ferry_stripe">' + priceOf(stripe) + '</button></div>' +
          '</div>' +
          '<p class="fine">' + (window.Monetize && Monetize.native ? 'Prices are shown by your app store. ' : 'Demo preview: nothing is billed. ') + 'Questions: ' + BRAND.email + '.</p>' +
        '</div>' +
      '</div>';
  }

  function miniLot(lv) {
    if (!lv) return '';
    var cs = 12, W = lv.cols * cs + 8, H = lv.rows * cs + 8;
    var s = '<svg class="mini-lot" viewBox="-4 -4 ' + W + ' ' + H + '"><rect x="-4" y="-4" width="' + W + '" height="' + H + '" rx="6" fill="#4A505C"/>';
    (lv.obstacles || []).forEach(function (o) { s += '<rect x="' + (o.c * cs + 2) + '" y="' + (o.r * cs + 2) + '" width="8" height="8" rx="2" fill="#C48A4A"/>'; });
    lv.cars.forEach(function (car) {
      var p = carPos(car);
      s += '<rect x="' + (p.c0 * cs + 1.5) + '" y="' + (p.r0 * cs + 1.5) + '" width="' + ((p.c1 - p.c0 + 1) * cs - 3) + '" height="' + ((p.r1 - p.r0 + 1) * cs - 3) +
        '" rx="3" fill="' + (Art.PALETTE[car.color] || {}).body + '" stroke="#0004"/>';
    });
    return s + '</svg>';
  }

  function renderDaily() {
    var d = utcToday();
    var st = save.streak;
    var tier = dailyTier();
    var lv = todaysDaily(tier);
    var tdone = !!(save.daily.date === d && save.daily.tiers && save.daily.tiers[tier] && save.daily.tiers[tier].done);
    var trec = tdone ? save.daily.tiers[tier] : null;
    var week = '', names = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    for (var i = -6; i <= 0; i++) {
      var day = dayShift(d, i);
      var played = st.last && st.count > 0 && day <= st.last && day > dayShift(st.last, -st.count);
      week += '<div class="wk' + (played ? ' on' : '') + (i === 0 ? ' today' : '') + '"><span>' + names[new Date(day + 'T00:00:00Z').getUTCDay()] + '</span><i>' +
        (played ? Art.icon('check', '#fff') : (i === 0 ? '?' : '')) + '</i></div>';
    }
    var now = new Date();
    var left = Math.max(0, Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime());
    var hh = Math.floor(left / 3600000), mm = Math.floor(left % 3600000 / 60000);
    var pretty = new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' });
    view.innerHTML =
      '<div class="screen daily">' + sceneBits() + topbar('Daily Puzzle') +
        '<div class="daily-hero">' +
          '<div class="ribbon-title">Daily Harbor</div>' +
          '<div class="daily-date">' + pretty + '</div>' +
          '<div class="streak-row"><div class="big-flame">' + Art.flameSVG() + '<b>' + (st.count || 0) + '</b></div>' +
            '<div class="streak-txt"><b>' + (st.count || 0) + ' day streak</b><small>' + (st.freeze ? st.freeze + ' streak freeze ready' : 'No freeze yet. Grab one below.') + '</small></div></div>' +
          '<div class="week">' + week + '</div>' +
        '</div>' +
        '<div class="tier-switch" role="group" aria-label="Daily difficulty">' +
          '<button type="button" class="tier' + (tier === 'easy' ? ' on' : '') + '" data-act="daily-tier-easy">Easy<small>5–7 moves</small></button>' +
          '<button type="button" class="tier' + (tier === 'hard' ? ' on' : '') + '" data-act="daily-tier-hard">Hard<small>10–12 moves</small></button>' +
        '</div>' +
        '<div class="daily-card">' +
          '<div class="preview">' + miniLot(lv) + '</div>' +
          '<div class="facts">' +
            '<div><b>' + (lv ? lv.cars.length : '?') + '</b><small>cars</small></div>' +
            '<div><b>' + (lv ? lv.ferries.length : '?') + '</b><small>ferries</small></div>' +
            '<div><b>' + (lv ? lv.parMoves : '?') + '</b><small>moves</small></div>' +
          '</div>' +
          '<div class="rewards-row"><span>' + Art.ticketSVG() + '+' + ((ECO.dailyPuzzleReward || 25) + (tier === 'hard' ? (ECO.dailyHardBonus || 0) : 0)) + '</span><span>' + Art.icon('star') + '+' + (ECO.dailyPuzzlePerfect || 15) + ' perfect</span></div>' +
        '</div>' +
        (tdone
          ? '<div class="done-row">' + starStr(trec.stars) + '<span>Cleared in ' + trec.moves + ' moves</span></div>' +
            '<div class="home-row"><button type="button" class="btn teal block" data-act="daily-share">' + Art.icon('share', '#fff') + ' Share</button>' +
            '<button type="button" class="btn white block" data-act="daily-play">Replay</button></div>'
          : '<button type="button" class="btn mega block" data-act="daily-play">' + Art.icon('play', '#fff') + (hasRun('daily:' + lv.seed) ? ' Resume today\'s harbor' : ' Play today\'s harbor') + '</button>') +
        '<div class="daily-foot">' +
          '<button type="button" class="btn ghost sm" data-act="buy-freeze">' + Art.icon('snow') + ' Freeze · ' + ECO.streakFreezeCost + '</button>' +
          '<span class="countdown">Next harbor in ' + hh + 'h ' + mm + 'm</span>' +
        '</div>' +
        '<p class="fine">Same puzzle for everyone. Miss a day and a freeze keeps the streak.</p>' +
      '</div>';
  }

  function renderRewards() {
    rollQuests();
    var claimedUpTo = pendingLogin() ? loginDay() - 1 : save.login.day;
    var cal = ECO.loginCalendar.map(function (n, i) {
      var day = i + 1, cls = 'cal-day';
      if (day <= claimedUpTo) cls += ' claimed';
      if (pendingLogin() && loginDay() === day) cls += ' today';
      if (day === 7) cls += ' big';
      return '<div class="' + cls + '"><div class="d">Day ' + day + '</div><div class="ci">' + (day === 7 ? Art.icon('gift') : Art.ticketSVG()) + '</div><div class="n">+' + n + '</div>' +
        (day <= claimedUpTo ? '<span class="tick">' + Art.icon('check', '#fff') + '</span>' : '') + '</div>';
    }).join('');
    var quests = save.quests.items.map(function (q) {
      var pct = Math.min(100, Math.round((q.progress || 0) / q.goal * 100));
      return '<div class="quest' + (q.done ? ' done' : '') + '"><div class="info"><b>' + q.label + '</b><div class="bar"><i style="width:' + pct + '%"></i></div><small>' + (q.progress || 0) + '/' + q.goal + '</small></div>' +
        '<div class="q-rew">' + (q.done ? Art.icon('check', '#17A85C') : Art.ticketSVG() + '+' + q.reward) + '</div></div>';
    }).join('');
    var passPanel = '';
    if (Entitlements.passActive(save, Date.now())) {
      passPanel = '<div class="panel pass-panel" data-panel="pass"><div class="ribbon-title">Harbor Pass</div>' +
        '<p class="fine dark">' + passDailyCoins() + ' coins once a day while your pass is active. ' + Entitlements.daysLeft(save.harborPassUntil, Date.now()) + ' days left (until ' + fmtDate(save.harborPassUntil) + ').</p>' +
        (passClaimPending()
          ? '<div class="home-row"><button type="button" class="btn green block" data-act="claim-pass">Claim ' + passDailyCoins() + ' coins</button></div>'
          : '<p class="fine dark">Claimed today. Come back tomorrow.</p>') + '</div>';
    }
    view.innerHTML =
      '<div class="screen">' + sceneBits() + topbar('Rewards') +
        '<div class="panel"><div class="ribbon-title">Daily gift</div><div class="calendar">' + cal + '</div>' +
        (pendingLogin()
          ? '<div class="home-row"><button type="button" class="btn green block" data-act="claim-login">Claim</button>' +
            '<button type="button" class="btn teal block" data-act="claim-login-x2">' + Art.icon('ad', '#fff') + ' Claim ×2</button></div>'
          : '<p class="fine dark">Claimed today. Come back tomorrow for day ' + Math.min(7, save.login.day + 1) + '.</p>') +
        '</div>' +
        passPanel +
        '<div class="panel"><div class="ribbon-title">Daily quests</div>' + quests + '</div>' +
      '</div>';
  }

  /* ---------------- play ---------------- */
  /* v5: one top-down camera. The road network is drawn from measured geometry into one SVG,
     and cars drive the very same curves (turtle paths) from parking spot to ferry deck. */
  var ROADW = 30;
  var PI = Math.PI;

  function startLevel(id, mode, tier) {
    tier = mode === 'daily' ? (tier || dailyTier()) : null;
    var lv = mode === 'daily' ? todaysDaily(tier) : levelById(id);
    if (!lv) { toast('Could not load that harbor'); return; }
    if (mode !== 'daily' && !isUnlocked(id)) return;
    cancelFlights();
    clearTimeout(msgTimer);
    var st = Engine.init(lv);
    play = {
      level: lv, state: st, view: Engine.clone(st), history: [], mode: mode || 'campaign', tier: tier,
      key: runKey(mode, lv), msg: '', undosUsed: 0, hints: 0, lane: 0, restarts: 0,
      freeUndos: ECO.freeUndosPerLevel || 3, doubled: false, tutorialStep: 0,
      shownDocked: {}, intro: true, berthCount: Math.max(1, st.docked.length),
      berthOf: {}, cruise: {}, hidden: {}, flights: [], epoch: 0, ended: false
    };
    var run = save.runs && save.runs[play.key];
    if (run && run.sig === runSig(lv) && run.state) {
      /* resume: the board, the history and the per-level allowance come back exactly as they were left */
      play.freeUndos = run.freeUndos; play.undosUsed = run.undosUsed || 0; play.hints = run.hints || 0; play.lane = run.lane || 0;
      play.restarts = run.restarts || 0; play.tutorialStep = run.tutorialStep || 0;
      if (run.state.status === 'playing') {
        play.state = run.state; play.view = Engine.clone(run.state); play.history = run.history || [];
        play.intro = false; play.shownDocked = {};
        run.state.docked.forEach(function (f) { play.shownDocked[f.id] = true; });
        if (run.state.moves > 0) play.resumed = true;
      } else { play.restarts += 1; } /* it ended in a jam: pick it up on a fresh board, allowance kept */
    } else if (run) dropRun(play.key);
    moveQueue = [];
    busy = false;
    screen = 'play';
    render();
    if (play && play.resumed) { play.resumed = false; say('Welcome back. Your board was saved.', 2600); }
  }
  function nextPlayable() {
    for (var i = 0; i < LEVELS.length; i++) {
      if (isUnlocked(LEVELS[i].id) && !save.cleared[LEVELS[i].id]) return LEVELS[i].id;
    }
    return Math.min(save.unlocked || 1, LEVELS[LEVELS.length - 1].id);
  }
  function resetVisual() {
    if (!play) return;
    cancelFlights();
    play.hidden = {}; play.berthOf = {}; play.cruise = {}; play.ended = false;
    play.view = Engine.clone(play.state);
  }
  function syncView() {
    if (!play) return;
    play.view = Engine.clone(play.state);
  }
  function idsOf(list) { return (list || []).map(function (x) { return x.id; }).join(','); }
  function hasId(list, id) { return (list || []).some(function (x) { return x.id === id; }); }

  function carPos(car) {
    var cells = Engine.cellsOf(car);
    var rs = cells.map(function (p) { return p.r; }), cs = cells.map(function (p) { return p.c; });
    return { r0: Math.min.apply(null, rs), r1: Math.max.apply(null, rs), c0: Math.min.apply(null, cs), c1: Math.max.apply(null, cs) };
  }
  function carHtml(car) {
    var p = carPos(car);
    var badges = '';
    if (car.locked) badges += '<span class="badge">' + Art.lockBadge() + '</span>';
    if (car.isKey) badges += '<span class="badge">' + Art.keyBadge() + '</span>';
    var locked = play && Engine.isLocked(car, play.view);
    return '<button type="button" class="car' + (locked ? ' locked' : '') + '" data-car="' + car.id + '" style="grid-row:' + (p.r0 + 1) + ' / ' + (p.r1 + 2) +
      ';grid-column:' + (p.c0 + 1) + ' / ' + (p.c1 + 2) + '" aria-label="' + car.color + ' car">' +
      Art.carSVG(car, { dir: car.dir }) + badges + '</button>';
  }
  function deckCarHtml(car, dir) { return Art.carSVG(car, { dir: dir || 'S' }); }

  function assignBerths(V) {
    var n = play.berthCount, used = {}, map = {}, out = [], b;
    for (b = 0; b < n; b++) out.push(null);
    V.docked.forEach(function (f) {
      var k = play.berthOf[f.id];
      if (k != null && k < n && !used[k]) { map[f.id] = k; used[k] = true; }
    });
    V.docked.forEach(function (f) {
      if (map[f.id] != null) return;
      for (var k = 0; k < n; k++) if (!used[k]) { map[f.id] = k; used[k] = true; break; }
    });
    V.docked.forEach(function (f) { if (map[f.id] != null) out[map[f.id]] = f; });
    play.berthOf = map;
    return out;
  }
  /* loop sign: capacity pips in convoy order, lead car first */
  function loopSignInner() {
    var V = play.view, cap = Engine.loopCap(play.state), pips = '';
    var n = Math.max(cap, V.loop.length);
    for (var k = 0; k < n; k++) {
      var c = V.loop[k];
      if (c) pips += '<i class="lpip on' + (play.hidden[c.id] ? ' incoming' : '') + (k === 0 ? ' lead' : '') + '" style="--pc:' + pal(c.color).fill + '"></i>';
      else pips += '<i class="lpip"></i>';
    }
    return '<span class="loop-ico">' + Art.icon('loop', '#fff') + '</span><span class="loop-txt"><b>LOOP</b><small>' + V.loop.length + '/' + cap + '</small></span><span class="lpips">' + pips + '</span>';
  }
  function updateLoopSign() {
    var el = document.getElementById('loop-sign');
    if (el && play) el.innerHTML = loopSignInner();
  }
  function visibleLoaded(f) { return (f.cargo || []).filter(function (c) { return !play.hidden[c.id]; }).length; }

  function ferryHtml(f, cls) {
    var slots = Art.ferrySlots(f.capacity);
    var slotHtml = (f.cargo || []).map(function (c, i) {
      var s = slots[i];
      if (!s) return '';
      return '<div class="fslot' + (play.hidden[c.id] ? ' pending' : '') + '" data-cid="' + c.id + '" style="left:' + s.x + '%;top:' + s.y + '%;width:' + s.w + '%;height:' + s.h + '%">' + deckCarHtml(c, 'S') + '</div>';
    }).join('');
    var badges = '';
    if (f.maxLen) badges += '<span class="ferry-badge small-only">Cars only</span>';
    if (f.timeLimit) badges += '<span class="ferry-badge timer">⏱ ' + (f.timeLeft == null ? f.timeLimit : f.timeLeft) + '</span>';
    return '<div class="ferry ' + (cls || '') + '" data-ferry="' + f.id + '">' + badges +
      '<div class="ferry-art">' + Art.ferrySVG(f, { stripe: save.skins.ferry === 'stripe' }) + '</div>' +
      '<div class="ferry-slots">' + slotHtml + '</div></div>';
  }
  function signInner(f) {
    var pips = '', n = visibleLoaded(f);
    for (var k = 0; k < f.capacity; k++) pips += '<i class="pip' + (k < n ? ' on' : '') + '"></i>';
    return '<span class="dotc"></span>BOARDING <b>' + n + '/' + f.capacity + '</b><span class="cap-pips">' + pips + '</span>';
  }
  function powerBtn(act, cls, ico, label, count) {
    return '<button type="button" class="power ' + cls + '" data-act="' + act + '"><span class="orb">' + ico + '</span>' +
      '<span class="cnt' + (count > 0 ? '' : ' plus') + '">' + (count > 0 ? count : '+') + '</span><b>' + label + '</b></button>';
  }

  function renderPlay() {
    if (screen !== 'play' || !play) return;
    if (!busy) syncView();
    var lv = play.level, V = play.view;
    var rows = lv.rows, cols = lv.cols;
    var cells = '';
    var gates = Engine.activeBarriers ? Engine.activeBarriers(lv, V) : (lv.barriers || []);
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var obs = (lv.obstacles || []).some(function (o) { return o.r === r && o.c === c; });
        var gate = gates.filter(function (b) { return b.r === r && b.c === c; })[0];
        cells += '<div class="cell" style="grid-row:' + (r + 1) + ';grid-column:' + (c + 1) + '">' +
          (obs ? '<div class="obs">' + Art.crateSVG() + '</div>' : '') +
          (gate ? '<div class="gate">' + Art.gateSVG() + '</div>' : '') + '</div>';
      }
    }
    var cars = V.cars.map(carHtml).join('');
    var berthList = assignBerths(V);
    var shown = play.shownDocked || {};
    var berths = berthList.map(function (f, i) {
      if (!f) return '<div class="berth empty" data-berth="' + i + '"><div class="berth-sign">' + (V.queue.length ? 'Next ferry coming' : 'All ferries sailed') + '</div></div>';
      var p = pal(f.color);
      return '<div class="berth boarding" data-berth="' + i + '" style="--fc:' + p.fill + '">' +
        ferryHtml(f, shown[f.id] ? '' : 'arrive') +
        '<div class="berth-sign" data-sign="' + f.id + '">' + signInner(f) + '</div></div>';
    }).join('');
    play.shownDocked = {};
    V.docked.forEach(function (f) { play.shownDocked[f.id] = true; });
    var ramps = berthList.map(function (f, i) { return f ? '<div class="ramp" data-ramp="' + i + '"></div>' : ''; }).join('');
    /* the queue always fits: NEXT + as many THEN chips as the width allows, then a "+N" chip with colour dots */
    var qAvail = Math.min(window.innerWidth || 390, 430) - 24;
    var qFit = Math.max(2, 1 + Math.floor((qAvail - 80 - 10 - 58) / 78));
    var qShow = V.queue.length > qFit ? qFit - 1 : V.queue.length;
    var qMore = V.queue.slice(qShow);
    var q = V.queue.slice(0, qShow).map(function (f, i) {
      var p = pal(f.color);
      return '<div class="qferry" data-qid="' + f.id + '" title="' + colorWord(f.color) + '" style="--d:' + (i * 0.4) + 's">' +
        '<span class="next-tag" style="--fc:' + p.fill + '">' + (i === 0 ? 'NEXT' : 'THEN') + '</span>' +
        Art.ferrySVG(f, { stripe: save.skins.ferry === 'stripe' }) + '<span class="qcap">' + f.capacity + '</span></div>';
    }).join('');
    if (qMore.length) {
      q += '<div class="qmore" title="' + qMore.length + ' more ferries">+' + qMore.length + '<span class="qdots">' +
        qMore.slice(0, 6).map(function (f) { return '<i style="background:' + pal(f.color).fill + '"></i>'; }).join('') + '</span></div>';
    }
    var title = play.mode === 'daily' ? 'DAILY' : ('LEVEL ' + lv.id);
    view.innerHTML =
      '<div class="play">' +
        '<div class="hud">' +
          '<button type="button" class="level-pill" data-act="leave-play" data-to="' + (play.mode === 'daily' ? 'daily' : 'levels') + '">' + Art.icon('back', '#fff') + '<span>' + title + '</span></button>' +
          coinChip(true) + '<span class="grow"></span>' + gearBtn() + streakBadge() +
        '</div>' +
        '<div class="msgbar" id="msgbar"></div>' +
        '<div class="stage" id="stage">' +
          '<svg class="roads" id="roads" aria-hidden="true"></svg>' +
          '<div class="yard" id="yard">' +
            '<div class="deco palm-l">' + Art.palmSVG() + '</div>' +
            '<div class="deco palm-r">' + Art.palmSVG(true) + '</div>' +
            '<div class="deco rock-r">' + Art.rockSVG() + '</div>' +
            '<div class="ring" id="ring">' +
              '<div class="road road-n"></div>' +
              '<div class="yard-mid">' +
                '<div class="road road-w"></div>' +
                '<div class="lot" id="lot" style="grid-template-rows:repeat(' + rows + ',minmax(0,1fr));grid-template-columns:repeat(' + cols + ',minmax(0,1fr))">' + cells + cars + '</div>' +
                '<div class="road road-e"></div>' +
              '</div>' +
              '<div class="road road-s"></div>' +
            '</div>' +
          '</div>' +
          '<div class="dock-row" id="dock-row"><div class="deco bed-l">' + Art.flowerBedSVG() + '</div><div class="deco cone">' + Art.coneSVG() + '</div></div>' +
          '<div class="pier" id="pier"><div class="posts">' + new Array(11).join('<i>' + Art.bollardSVG() + '</i>') + '</div></div>' +
          '<div class="berths" id="berths">' + berths + '</div>' +
          '<div class="ramps" id="ramps">' + ramps + '</div>' +
          '<div class="loop-sign" id="loop-sign">' + loopSignInner() + '</div>' +
          '<div class="water"><div class="sparkles"></div><div class="waves"></div>' +
            '<div class="queue-row">' + (q || '<span class="q-empty">No more ferries in the queue</span>') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="powerbar">' +
          powerBtn('undo', 'undo', Art.icon('undo', '#fff'), 'Undo', play.freeUndos) +
          powerBtn('hint', 'hint', Art.icon('hint'), 'Hint', save.hintTokens || 0) +
          powerBtn('loop-lane', 'lane', Art.icon('loopPlus', '#fff'), 'Loop +1', save.laneTokens || 0) +
        '</div>' +
      '</div>';
    fitBoard();
    layoutHarbor();
    syncCruisers();
    updateMsgbar();
    if (play.intro) { play.intro = false; if (lv.blurb && (save.seenTutorial || lv.id > 1)) say(lv.blurb, 5200); }
    maybeTutorial();
  }

  function fitBoard() {
    var yard = document.getElementById('yard'), ring = document.getElementById('ring'), lot = document.getElementById('lot');
    if (!yard || !ring || !lot || !play) return;
    var lv = play.level, R = ROADW;
    var W = yard.clientWidth - 14, H = yard.clientHeight - 8;
    /* short screens with tall lots: thin the ring road before the cells get too small */
    if ((H - 2 * R) / lv.rows < 22) R = Math.max(16, Math.min(ROADW, Math.floor((H - 22 * lv.rows) / 2)));
    play.roadW = R;
    var cell = Math.floor(Math.min((W - 2 * R) / lv.cols, (H - 2 * R) / lv.rows, 66));
    cell = Math.max(18, cell); /* short phones + 7-row levels: shrink cells instead of sliding the lot under the HUD */
    lot.style.width = (cell * lv.cols) + 'px';
    lot.style.height = (cell * lv.rows) + 'px';
    /* fixed pixel tracks: a car leaving can never resize a row or column, so the rest stay exactly on their cells */
    lot.style.gridTemplateColumns = 'repeat(' + lv.cols + ',' + cell + 'px)';
    lot.style.gridTemplateRows = 'repeat(' + lv.rows + ',' + cell + 'px)';
    ring.style.width = (cell * lv.cols + 2 * R) + 'px';
    ring.style.setProperty('--road', R + 'px');
    lot.style.borderRadius = Math.max(2, Math.round(R * 0.8) - R / 2) + 'px';
    play.cell = cell;
  }
  window.addEventListener('resize', function () {
    if (screen === 'play' && play && !busy && !(play.flights && play.flights.length)) renderPlay();
  });

  /* ---------------- harbor geometry + road network ---------------- */
  function hermite(p0, h0, p3, h3) {
    var d = Math.hypot(p3.x - p0.x, p3.y - p0.y), L = d * 0.45;
    return {
      c1: { x: p0.x + Math.cos(h0) * L, y: p0.y + Math.sin(h0) * L },
      c2: { x: p3.x - Math.cos(h3) * L, y: p3.y - Math.sin(h3) * L }
    };
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function P(x, y) { return f1(x) + ',' + f1(y); }

  function layoutHarbor() {
    var stage = document.getElementById('stage');
    if (!stage || !play) return;
    var sr = stage.getBoundingClientRect();
    function rel(el) {
      var r = el.getBoundingClientRect();
      return { l: r.left - sr.left, t: r.top - sr.top, r: r.right - sr.left, b: r.bottom - sr.top, w: r.width, h: r.height };
    }
    var R = play.roadW || ROADW, W = sr.width, H = sr.height;
    var ring = rel(document.getElementById('ring')), pier = rel(document.getElementById('pier'));
    var g = { W: W, H: H, R: R };
    g.xl = ring.l + R / 2; g.xr = ring.r - R / 2; g.yT = ring.t + R / 2; g.yB = ring.b - R / 2;
    g.rc = Math.round(R * 0.8);
    g.Py = pier.t + pier.h / 2; g.pierBottom = pier.b;
    g.rr = Math.round(R * 0.9);
    g.xw = Math.min(8 + R / 2, g.xl); g.xe = Math.max(W - 8 - R / 2, g.xr);
    g.yLeg = g.yB + g.rc;

    /* loop sign sits on the quay inside the road loop; deco fills the sand either side of it */
    var yE = g.Py - R / 2;
    var innerL = g.xl + R / 2 + 8, innerR = g.xr - R / 2 - 8;
    var zoneT = g.yB + R / 2 + 6, zoneB = yE - 6;
    var ls = document.getElementById('loop-sign');
    var lsW = Math.min(innerR - innerL, ls.offsetWidth || 150), lsH = ls.offsetHeight || 34;
    var lsL = (innerL + innerR) / 2 - lsW / 2;
    var lsT = Math.max(zoneT - 2, (zoneT + zoneB) / 2 - lsH / 2);
    ls.style.left = lsL + 'px'; ls.style.top = lsT + 'px'; ls.style.maxWidth = (innerR - innerL) + 'px';
    var dr = rel(document.getElementById('dock-row'));
    [['.bed-l', innerL, lsL - 6, 58, 26], ['.cone', lsL + lsW + 6, innerR, 20, 20]].forEach(function (d) {
      var el = stage.querySelector('#dock-row ' + d[0]); if (!el) return;
      var room = d[2] - d[1], hRoom = zoneB - zoneT;
      if (room < d[3] * 0.6 || hRoom < d[4] * 0.6) { el.style.display = 'none'; return; }
      var k = Math.min(1, room / d[3], hRoom / d[4]);
      var w = d[3] * k, h = d[4] * k;
      el.style.display = ''; el.style.right = 'auto'; el.style.bottom = 'auto';
      el.style.width = w + 'px'; el.style.height = h + 'px';
      el.style.left = ((d[1] + d[2]) / 2 - w / 2 - dr.l) + 'px';
      el.style.top = ((zoneT + zoneB) / 2 - h / 2 - dr.t) + 'px';
    });
    g.loop = buildLoop(g);

    /* ferries + ramps (measured from the berth, which never animates) */
    g.berths = [];
    var F = Art.FERRY;
    Array.prototype.forEach.call(stage.querySelectorAll('.berth'), function (el) {
      var i = Number(el.getAttribute('data-berth'));
      var fe = el.querySelector('.ferry');
      if (!fe) { g.berths[i] = null; return; }
      var b = rel(el);
      var fw = b.w, fh = fw * F.vh / F.vw;
      var fid = fe.getAttribute('data-ferry');
      var f = play.view.docked.filter(function (x) { return x.id === fid; })[0];
      var slots = Art.ferrySlots(f ? f.capacity : 1).map(function (s) {
        return { cx: b.l + (s.x + s.w / 2) / 100 * fw, cy: b.t + (s.y + s.h / 2) / 100 * fh, w: s.w / 100 * fw, h: s.h / 100 * fh };
      });
      g.berths[i] = { id: fid, x: b.l, y: b.t, w: fw, h: fh, rampX: b.l + F.rampX * fw, rampW: Math.max(R - 2, F.rampWf * fw), deckTop: b.t + F.deckTop * fh, slots: slots };
    });
    Array.prototype.forEach.call(stage.querySelectorAll('.ramp'), function (el) {
      var bg = g.berths[Number(el.getAttribute('data-ramp'))];
      if (!bg) return;
      el.style.left = (bg.rampX - bg.rampW / 2) + 'px';
      el.style.width = bg.rampW + 'px';
      el.style.top = (g.pierBottom - 4) + 'px';
      el.style.height = Math.max(10, bg.deckTop - g.pierBottom + 10) + 'px';
    });
    play.geo = g;
    drawRoads(g);
  }

  function drawRoads(g) {
    var svg = document.getElementById('roads');
    if (!svg) return;
    var R = g.R, rc = g.rc, rr = g.rr, f = 9;
    var xl = g.xl, xr = g.xr, yT = g.yT, yB = g.yB, Py = g.Py;
    var ring = 'M' + P(xl + rc, yT) + ' H' + f1(xr - rc) + ' A' + rc + ',' + rc + ' 0 0 1 ' + P(xr, yT + rc) + ' V' + f1(yB - rc) +
      ' A' + rc + ',' + rc + ' 0 0 1 ' + P(xr - rc, yB) + ' H' + f1(xl + rc) + ' A' + rc + ',' + rc + ' 0 0 1 ' + P(xl, yB - rc) +
      ' V' + f1(yT + rc) + ' A' + rc + ',' + rc + ' 0 0 1 ' + P(xl + rc, yT) + ' Z';
    var hR = hermite({ x: xr, y: g.yLeg }, PI / 2, { x: g.xe, y: Py - rr }, PI / 2);
    var hL = hermite({ x: xl, y: g.yLeg }, PI / 2, { x: g.xw, y: Py - rr }, PI / 2);
    var legR = 'M' + P(xr, yB - rc) + ' V' + f1(g.yLeg) + ' C' + P(hR.c1.x, hR.c1.y) + ' ' + P(hR.c2.x, hR.c2.y) + ' ' + P(g.xe, Py - rr) +
      ' A' + rr + ',' + rr + ' 0 0 1 ' + P(g.xe - rr, Py);
    var legL = 'M' + P(xl, yB - rc) + ' V' + f1(g.yLeg) + ' C' + P(hL.c1.x, hL.c1.y) + ' ' + P(hL.c2.x, hL.c2.y) + ' ' + P(g.xw, Py - rr) +
      ' A' + rr + ',' + rr + ' 0 0 0 ' + P(g.xw + rr, Py);
    var forkR = 'M' + P(xr - rc - 4, yB) + ' H' + f1(xr - rc) + ' A' + rc + ',' + rc + ' 0 0 1 ' + P(xr, g.yLeg);
    var forkL = 'M' + P(xl + rc + 4, yB) + ' H' + f1(xl + rc) + ' A' + rc + ',' + rc + ' 0 0 0 ' + P(xl, g.yLeg);
    var pierRoad = 'M' + P(g.xw + rr, Py) + ' H' + f1(g.xe - rr);
    var strokes = [ring, legR, legL, forkR, forkL, pierRoad];
    /* branch shapes with curved fillets, so every junction is rounded */
    var shapes = [];
    var yS = Py + R / 2;
    g.berths.forEach(function (b) {
      if (!b) return;
      var x0 = b.rampX - b.rampW / 2, x1 = b.rampX + b.rampW / 2, yb = g.pierBottom - 1;
      shapes.push('M' + P(x0 - f, yS - 3) + ' V' + f1(yS) + ' A' + f + ',' + f + ' 0 0 1 ' + P(x0, yS + f) + ' V' + f1(yb) + ' H' + f1(x1) +
        ' V' + f1(yS + f) + ' A' + f + ',' + f + ' 0 0 1 ' + P(x1 + f, yS) + ' V' + f1(yS - 3) + ' Z');
    });
    var marks = [ring, 'M' + P(xr, g.yLeg) + ' C' + P(hR.c1.x, hR.c1.y) + ' ' + P(hR.c2.x, hR.c2.y) + ' ' + P(g.xe, Py - rr) + ' A' + rr + ',' + rr + ' 0 0 1 ' + P(g.xe - rr, Py) + ' H' + f1(g.xw + rr) +
      ' A' + rr + ',' + rr + ' 0 0 1 ' + P(g.xw, Py - rr) + ' C' + P(hL.c2.x, hL.c2.y) + ' ' + P(hL.c1.x, hL.c1.y) + ' ' + P(xl, g.yLeg)];
    var all = strokes.join(' '); /* one path per layer, so translucent layers never double up at junctions */
    function paths(list, attrs) { return list.map(function (d) { return '<path d="' + d + '" ' + attrs + '/>'; }).join(''); }
    /* v6 road style: ink kerb, granite stone edge, slate asphalt, cream edge lines, mustard centre dashes,
       and clockwise chevrons on the harbor loop so the one-way convoy reads at a glance */
    var arrows = '';
    if (g.loop && g.loop.total > 1) {
      for (var ai = 0; ai < 10; ai++) {
        var pa = loopAt(g.loop, (ai + 0.5) / 10), ca = Math.cos(pa.h), sa = Math.sin(pa.h), k = 4.5;
        arrows += '<path d="M' + P(pa.x - ca * k - sa * k, pa.y - sa * k + ca * k) + ' L' + P(pa.x + ca * k, pa.y + sa * k) +
          ' L' + P(pa.x - ca * k + sa * k, pa.y - sa * k - ca * k) + '"/>';
      }
    }
    var out =
      '<g fill="none" stroke-linejoin="round">' +
        paths([all], 'stroke="#0d2a3a" stroke-opacity=".28" stroke-width="' + (R + 9) + '" transform="translate(3,4)"') +
        paths(strokes, 'stroke="#1F2B3D" stroke-width="' + (R + 7) + '"') +
        paths(strokes, 'stroke="#D8CFBD" stroke-width="' + (R + 4) + '"') +
      '</g>' +
      paths(shapes, 'fill="#1F2B3D" stroke="#1F2B3D" stroke-width="7" stroke-linejoin="round"') +
      paths(shapes, 'fill="#D8CFBD" stroke="#D8CFBD" stroke-width="4" stroke-linejoin="round"') +
      paths(strokes, 'fill="none" stroke="#4A5262" stroke-width="' + R + '"') +
      paths(shapes, 'fill="#4A5262"') +
      '<g fill="none" stroke-linejoin="round">' +
        paths([all], 'stroke="#E9E2D2" stroke-opacity=".55" stroke-width="' + (R - 5) + '"') +
        paths([all], 'stroke="#4A5262" stroke-width="' + (R - 8) + '"') +
      '</g>' +
      '<g fill="none" stroke="#F2C766" stroke-width="2.2" stroke-dasharray="8 12" stroke-linecap="round">' + paths(marks, '') + '</g>' +
      '<g fill="none" stroke="#F2C766" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".85">' + arrows + '</g>';
    svg.setAttribute('viewBox', '0 0 ' + f1(g.W) + ' ' + f1(g.H));
    svg.setAttribute('width', f1(g.W));
    svg.setAttribute('height', f1(g.H));
    svg.innerHTML = out;
  }

  /* ---------------- turtle paths (the same curves the roads use) ---------------- */
  function Turtle(x, y, h) { this.x = x; this.y = y; this.h = h; this.rev = false; this.pts = [{ x: x, y: y, rev: false }]; }
  Turtle.prototype.push = function (x, y) { this.x = x; this.y = y; this.pts.push({ x: x, y: y, rev: this.rev }); };
  Turtle.prototype.fwd = function (d) {
    if (!(d > 0.5)) return this;
    var n = Math.ceil(d / 6), x0 = this.x, y0 = this.y, cx = Math.cos(this.h), cy = Math.sin(this.h);
    for (var i = 1; i <= n; i++) this.push(x0 + cx * d * i / n, y0 + cy * d * i / n);
    return this;
  };
  Turtle.prototype.toX = function (x) { return this.fwd(Math.abs(x - this.x) * (Math.sign(Math.cos(this.h) * (x - this.x)) > 0 ? 1 : 0)); };
  Turtle.prototype.toY = function (y) { return this.fwd(Math.abs(y - this.y) * (Math.sign(Math.sin(this.h) * (y - this.y)) > 0 ? 1 : 0)); };
  Turtle.prototype.turn = function (r, dir) {
    var cxx = this.x + r * Math.cos(this.h + dir * PI / 2), cyy = this.y + r * Math.sin(this.h + dir * PI / 2);
    var a0 = Math.atan2(this.y - cyy, this.x - cxx), n = Math.max(4, Math.ceil(r * PI / 2 / 4));
    for (var i = 1; i <= n; i++) {
      var a = a0 + dir * (PI / 2) * i / n;
      this.push(cxx + r * Math.cos(a), cyy + r * Math.sin(a));
    }
    this.h += dir * PI / 2;
    return this;
  };
  Turtle.prototype.curveTo = function (x, y, h3) {
    var p0 = { x: this.x, y: this.y }, p3 = { x: x, y: y }, c = hermite(p0, this.h, p3, h3);
    var d = Math.hypot(x - p0.x, y - p0.y), n = Math.max(4, Math.ceil(d / 5));
    for (var i = 1; i <= n; i++) {
      var t = i / n, u = 1 - t;
      this.push(u * u * u * p0.x + 3 * u * u * t * c.c1.x + 3 * u * t * t * c.c2.x + t * t * t * x,
        u * u * u * p0.y + 3 * u * u * t * c.c1.y + 3 * u * t * t * c.c2.y + t * t * t * y);
    }
    this.h = h3;
    return this;
  };
  Turtle.prototype.length = function () {
    var L = 0;
    for (var i = 1; i < this.pts.length; i++) L += Math.hypot(this.pts[i].x - this.pts[i - 1].x, this.pts[i].y - this.pts[i - 1].y);
    return L;
  };
  var HEAD = { N: -PI / 2, E: 0, S: PI / 2, W: PI };

  /* lot -> down the chosen side (R or L) of the ring, ending heading south at the top of that leg */
  function routeLot(g, start, dir, side) {
    var t = new Turtle(start.x, start.y, HEAD[dir]), rt = Math.min(g.R / 2, g.rc);
    var xs = side === 'R' ? g.xr : g.xl, sgn = side === 'R' ? 1 : -1;
    if (dir === 'N') {
      t.toY(g.yT + rt).turn(rt, sgn); t.toX(xs - sgn * g.rc).turn(g.rc, sgn); t.toY(g.yLeg);
    } else if (dir === 'E') {
      t.toX(g.xr - rt).turn(rt, 1); t.toY(g.yLeg);
    } else if (dir === 'W') {
      t.toX(g.xl + rt).turn(rt, -1); t.toY(g.yLeg);
    } else {
      t.toY(g.yB - rt).turn(rt, -sgn); t.toX(xs - sgn * g.rc).turn(g.rc, sgn);
    }
    return t;
  }
  function legDown(t, g, side) {
    if (side === 'R') { t.curveTo(g.xe, g.Py - g.rr, PI / 2); t.turn(g.rr, 1); }
    else { t.curveTo(g.xw, g.Py - g.rr, PI / 2); t.turn(g.rr, -1); }
    return t;
  }
  /* along the pier road and into a ramp (then onto the deck) */
  function pierTo(t, g, side, target, len) {
    var r = Math.min(14, g.R / 2 + 2), sgn = side === 'R' ? 1 : -1;
    if (target.type === 'ramp') {
      /* vans and buses take a wider turn and a longer straight run, so the body stays square to the ramp */
      var room = Math.max(0, target.deckTop + 4 - g.Py - 2);
      if ((len || 1) > 1) r = Math.max(r, Math.min(room, (play.cell || 40) * 0.8));
      t.toX(target.x + sgn * r).turn(r, -sgn); t.markLen = t.length();
      var lead = (len || 1) > 1 ? Math.min((target.slot.cy - target.deckTop) * 0.6, (play.cell || 40) * 0.8) : 0;
      t.toY(target.deckTop + 4 + lead);
      t.curveTo(target.slot.cx, target.slot.cy, PI / 2);
    } else {
      t.toX(target.x);
    }
    return t;
  }
  function routeFromLot(g, start, dir, target, len) {
    var sides = dir === 'E' ? ['R'] : dir === 'W' ? ['L'] : ['R', 'L'];
    var best = null;
    sides.forEach(function (side) {
      var t = pierTo(legDown(routeLot(g, start, dir, side), g, side), g, side, target, len);
      var L = t.length();
      if (!best || L < best.L) best = { t: t, L: L };
    });
    return best.t;
  }
  /* ---------------- the harbor loop: cars circle the ring road nose to tail ---------------- */
  /* u = 0 is the turn-off at the ring's bottom-right corner, where the leg drops to the pier.
     Traffic on the loop runs clockwise, one lane, no overtaking. */
  function buildLoop(g) {
    var t = new Turtle(g.xr, g.yB - g.rc, PI / 2);
    t.turn(g.rc, 1); t.toX(g.xl + g.rc); t.turn(g.rc, 1); t.toY(g.yT + g.rc);
    t.turn(g.rc, 1); t.toX(g.xr - g.rc); t.turn(g.rc, 1); t.toY(g.yB - g.rc);
    var pts = t.pts, cum = [0];
    for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    return { pts: pts, cum: cum, total: cum[cum.length - 1] || 1 };
  }
  function cyc(u) { return ((u % 1) + 1) % 1; }
  function loopAt(L, u) {
    var s = cyc(u) * L.total, lo = 0, hi = L.cum.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (L.cum[m] <= s) lo = m; else hi = m; }
    var a = L.pts[lo], b = L.pts[hi], seg = (L.cum[hi] - L.cum[lo]) || 1, k = (s - L.cum[lo]) / seg;
    var h0 = Math.atan2(b.y - a.y, b.x - a.x);
    var c = L.pts[Math.min(hi + 1, L.pts.length - 1)], h1 = hi + 1 < L.pts.length ? Math.atan2(c.y - b.y, c.x - b.x) : h0;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, h: angLerp(h0, h1, k * 0.5), i: hi };
  }
  function loopProject(L, x, y) {
    var best = 0, bd = 1e9;
    for (var i = 0; i < L.pts.length; i++) {
      var d = Math.hypot(L.pts[i].x - x, L.pts[i].y - y);
      if (d < bd) { bd = d; best = i; }
    }
    return L.cum[best] / L.total;
  }
  /* lot -> straight out to the ring, then a right turn to join the loop traffic */
  function routeJoin(g, start, dir) {
    var t = new Turtle(start.x, start.y, HEAD[dir]), rt = Math.min(g.R / 2, g.rc);
    if (dir === 'N') t.toY(g.yT + rt).turn(rt, 1);
    else if (dir === 'E') t.toX(g.xr - rt).turn(rt, 1);
    else if (dir === 'S') t.toY(g.yB - rt).turn(rt, 1);
    else t.toX(g.xl + rt).turn(rt, 1);
    t.fwd(g.R * 0.5);
    return t;
  }
  /* lead car: carry on round the loop to the turn-off, down the leg, along the pier, up the ramp */
  function routeFromLoop(g, u, target, len) {
    var L = g.loop, p = loopAt(L, u), t = new Turtle(p.x, p.y, p.h);
    for (var i = p.i; i < L.pts.length; i++) t.push(L.pts[i].x, L.pts[i].y);
    t.h = PI / 2;
    t.toY(g.yLeg);
    legDown(t, g, 'R');
    return pierTo(t, g, 'R', target, len);
  }
  var CRUISE_V = 58; /* px per second on the loop */
  function cruiserEl(car) {
    var cell = play.cell || 48, len = car.len || 1;
    var el = document.createElement('div');
    el.className = 'flyer cruiser';
    el.style.width = cell + 'px';
    el.style.height = (cell * len) + 'px';
    el.setAttribute('data-cruiser', car.id);
    el.innerHTML = '<div class="fl-sh">' + Art.carShadowSVG(car) + '</div><div class="fl-car">' + Art.carSVG(car, { dir: 'N', noShadow: true }) + '</div>';
    flyLayer().appendChild(el);
    return el;
  }
  function addCruiser(car, u) {
    var old = play.cruise[car.id];
    if (old && old.el.parentNode) old.el.parentNode.removeChild(old.el);
    play.cruise[car.id] = { car: car, u: cyc(u), el: cruiserEl(car) };
    placeCruiser(play.cruise[car.id]);
    startCruise();
  }
  function dropCruiser(id) {
    var c = play && play.cruise[id];
    if (!c) return null;
    if (c.el.parentNode) c.el.parentNode.removeChild(c.el);
    delete play.cruise[id];
    return c;
  }
  function placeCruiser(c, sr) {
    var g = play.geo, stage = document.getElementById('stage');
    if (!g || !g.loop || !stage) return;
    sr = sr || stage.getBoundingClientRect();
    var p = loopAt(g.loop, c.u), cell = play.cell || 48, w = cell, h = cell * (c.car.len || 1);
    var deg = p.h * 180 / PI + 90;
    c.el.style.width = w + 'px'; c.el.style.height = h + 'px';
    c.el.style.transform = 'translate(' + f1(sr.left + p.x - w / 2) + 'px,' + f1(sr.top + p.y - h / 2) + 'px)';
    if (c.k == null || c.kRoad !== play.roadW) { c.k = ringK(Art.carSVG(c.car, { dir: 'N', noShadow: true }), w, h); c.kRoad = play.roadW; }
    c.el.firstChild.style.transform = 'translate(' + f1(w * 0.05) + 'px,' + f1(w * 0.07) + 'px) rotate(' + f1(deg) + 'deg) scale(' + c.k.toFixed(3) + ')';
    c.el.lastChild.style.transform = 'rotate(' + f1(deg) + 'deg) scale(' + c.k.toFixed(3) + ')';
  }
  /* make every loop car that is not driving somewhere have a cruiser; drop strays */
  function syncCruisers() {
    if (!play || !play.geo || !play.geo.loop) return;
    var V = play.view, keep = {};
    var cell = play.cell || 48, tot = play.geo.loop.total, u = 0.62, prev = 0;
    V.loop.forEach(function (c) {
      keep[c.id] = true;
      if (play.hidden[c.id] || play.cruise[c.id]) return;
      if (prev) u -= cell * ((prev + (c.len || 1)) / 2 + 0.7) / tot; /* length-aware spacing: vans need more room */
      prev = c.len || 1;
      addCruiser(c, u);
    });
    Object.keys(play.cruise).forEach(function (id) { if (!keep[id]) dropCruiser(id); });
  }
  function startCruise() {
    if (play && !play.cruiseRaf) { play.cruiseT = null; play.cruiseRaf = requestAnimationFrame(cruiseTick); }
  }
  function cruiseTick(now) {
    if (!play) return;
    play.cruiseRaf = 0;
    var ids = Object.keys(play.cruise);
    if (screen !== 'play' || !ids.length) return;
    var stage = document.getElementById('stage'), g = play.geo;
    if (!stage || !g || !g.loop) return;
    var v = vtime(now), v0 = play.cruiseT == null ? v : play.cruiseT, dt = (v - v0) / 1000;
    play.cruiseT = v;
    var du = CRUISE_V * dt * (window.__fjSlowMo ? 1 / window.__fjSlowMo : 1) / g.loop.total;
    if (play.boost) du += play.boost.rate * Math.max(0, Math.min(v, play.boost.until) - Math.max(v0, play.boost.from || 0)) / 1000;
    var sr = stage.getBoundingClientRect();
    ids.forEach(function (id) { var c = play.cruise[id]; c.u = cyc(c.u + du); placeCruiser(c, sr); });
    play.cruiseRaf = requestAnimationFrame(cruiseTick);
  }
  /* a car will merge at uMerge in about T seconds: nudge the convoy ahead so it slots in behind the tail */
  function makeRoom(uMerge, T, newLen) {
    var g = play.geo, ids = Object.keys(play.cruise);
    if (!ids.length) return;
    var cell = play.cell || 48, vu = CRUISE_V / g.loop.total, shift = 0;
    function gapFor(id) { return cell * (((play.cruise[id].car.len || 1) + (newLen || 1)) / 2 + 0.65) / g.loop.total; }
    for (var pass = 0; pass < 4; pass++) {
      var need = 0;
      ids.forEach(function (id) {
        var gap = gapFor(id), pu = cyc(play.cruise[id].u + vu * T + shift), d = cyc(pu - uMerge);
        if (d < gap || d > 1 - gap) need = Math.max(need, cyc(uMerge + gap - pu));
      });
      if (!need) break;
      shift += need;
    }
    if (shift > 0) play.boost = { rate: shift / Math.max(0.3, T * 0.8), from: vtime(), until: vtime() + Math.max(0.3, T * 0.8) * 1000 };
  }

  /* ---------------- juice ---------------- */
  function fxBanner(text, cls) {
    var stage = document.getElementById('stage');
    if (!stage) return;
    var n = document.createElement('div');
    n.className = 'fx-toast ' + (cls || '');
    n.textContent = text;
    stage.appendChild(n);
    setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 1050);
  }

  function flyTickets(n, fromEl) {
    var chip = document.querySelector('[data-tickets]');
    if (!chip || !fromEl) { sfx('coin'); return; }
    var a = fromEl.getBoundingClientRect(), b = chip.getBoundingClientRect();
    for (var i = 0; i < Math.min(n, 7); i++) {
      var el = document.createElement('div');
      el.className = 'fly-ticket';
      el.innerHTML = Art.ticketSVG();
      el.style.left = (a.left + a.width / 2 - 14 + (i - 2) * 10) + 'px';
      el.style.top = (a.top + a.height / 2 - 14) + 'px';
      document.body.appendChild(el);
      (function (node, delay) {
        setTimeout(function () {
          node.style.transform = 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(.6)';
          node.style.opacity = '0.2';
        }, 30 + delay);
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 850 + delay);
      })(el, i * 70);
    }
    sfx('coin');
  }

  function burstConfetti(cx, cy, count) {
    var cvs = document.getElementById('fx');
    if (!cvs) return;
    var ctx = cvs.getContext('2d');
    /* clip to the game column (#app), so nothing spills into the margins of a wide window */
    var col = (document.getElementById('app') || document.body).getBoundingClientRect();
    cvs.style.left = col.left + 'px'; cvs.style.top = col.top + 'px'; cvs.style.width = col.width + 'px'; cvs.style.height = col.height + 'px';
    cvs.width = Math.round(col.width); cvs.height = Math.round(col.height);
    if (cx != null) { cx -= col.left; cy -= col.top; }
    var bits = [], i, local = cy != null;
    for (i = 0; i < (count || 90); i++) {
      var ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, sp = 3 + Math.random() * 5;
      bits.push({
        x: local ? cx : Math.random() * cvs.width, y: local ? cy : -20 - Math.random() * 80,
        vx: local ? Math.cos(ang) * sp : -2 + Math.random() * 4, vy: local ? Math.sin(ang) * sp : 2 + Math.random() * 4,
        w: 5 + Math.random() * 6, c: ['#F2393C', '#2F86FF', '#FFC81E', '#22C065', '#FF7A1A', '#FFFFFF'][i % 6], rot: Math.random() * 6
      });
    }
    var t = 0;
    function tick() {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      bits.forEach(function (b) {
        if (local) b.vy += 0.18;
        b.y += b.vy; b.x += b.vx; b.rot += 0.15;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -3, b.w, 6); ctx.restore();
      });
      if (++t < 95) requestAnimationFrame(tick); else ctx.clearRect(0, 0, cvs.width, cvs.height);
    }
    tick();
  }

  function splashAt(el) {
    var stage = document.getElementById('stage');
    if (!stage || !el) return;
    var sr = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    var s = document.createElement('div');
    s.className = 'splash';
    s.style.left = (r.left + r.width * 0.5 - sr.left) + 'px';
    s.style.top = (r.top + r.height * 0.82 - sr.top) + 'px';
    s.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i><b></b>';
    stage.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 950);
  }


  /* ---------------- flights: cars drive the whole way ---------------- */
  function flyLayer() {
    var l = document.getElementById('fly-layer');
    if (!l) { l = document.createElement('div'); l.id = 'fly-layer'; document.body.appendChild(l); }
    return l;
  }
  function cancelFlights() {
    if (play) {
      play.epoch = (play.epoch || 0) + 1;
      (play.flights || []).forEach(function (f) { f.cancelled = true; });
      play.flights = [];
      play.cruise = {};
      play.boost = null;
      play.catchup = false;
    }
    var l = document.getElementById('fly-layer');
    if (l) l.innerHTML = '';
    busy = false;
  }
  function vbOf(svg) {
    var m = /viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg);
    return m ? { w: +m[3], h: +m[4] } : { w: 110, h: 168 };
  }
  function fitK(vb, w, h) { return Math.min(w / vb.w, h / vb.h); }
  /* A vehicle on the ring road is scaled down just enough to sit inside the road (long vans and buses included),
     so it never overlaps the lot border or the cars on the lot's edge. */
  function ringK(svg, w, h) {
    var vb = vbOf(svg), R = play.roadW || ROADW, artW = vb.w * fitK(vb, w, h);
    return Math.max(0.45, Math.min(1, (R - 7) / Math.max(1, artW)));
  }
  function angLerp(a, b, t) {
    var d = b - a;
    while (d > PI) d -= 2 * PI;
    while (d < -PI) d += 2 * PI;
    return a + d * t;
  }
  function puff(x, y) {
    var d = document.createElement('i');
    d.className = 'dust';
    d.style.left = (x - 8) + 'px';
    d.style.top = (y - 8) + 'px';
    flyLayer().appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 620);
  }

  function fly(car, turtle, opts) {
    opts = opts || {};
    var stage = document.getElementById('stage');
    var sr = stage.getBoundingClientRect();
    var cell = play.cell || 48, len = car.len || 1;
    var w = cell, h = cell * len;
    var svg = Art.carSVG(car, { dir: 'N', noShadow: true });
    var vb = vbOf(svg), k0 = fitK(vb, w, h);
    var endScale = opts.endBox ? Math.min(1.05, fitK(vb, opts.endBox.w, opts.endBox.h) / k0) : 1;
    var pts = turtle.pts.slice();
    if (pts.length < 2) pts.push({ x: pts[0].x, y: pts[0].y - 1, rev: false });
    var cum = [0], fac = [], i;
    for (i = 1; i < pts.length; i++) {
      var dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y;
      cum.push(cum[i - 1] + Math.hypot(dx, dy));
      fac.push(Math.atan2(dy, dx) + (pts[i].rev ? PI : 0));
    }
    var total = cum[cum.length - 1] || 1;
    var scaleFrom = opts.scaleFrom != null ? Math.min(opts.scaleFrom, total) : total;
    var rk = ringK(svg, w, h), rampLen = Math.max(1, cell * 0.9);
    var el = document.createElement('div');
    el.className = 'flyer';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.innerHTML = '<div class="fl-sh">' + Art.carShadowSVG(car) + '</div><div class="fl-car">' + svg + '</div>';
    flyLayer().appendChild(el);
    var shEl = el.firstChild, carEl = el.lastChild;
    var dur = Math.max(600, Math.min(opts.maxDur || 1000, total * 1.0)) * (play.flights.length ? 0.85 : 1) * (opts.speed || 1) * (window.__fjSlowMo || 1); /* __fjSlowMo: screenshot tooling only */
    var delay = opts.delay != null ? opts.delay : 90;
    var flight = { el: el, cancelled: false };
    var shx = w * 0.05, shy = w * 0.07, seg = 0;
    function place(s) {
      while (seg < cum.length - 2 && cum[seg + 1] < s) seg++;
      var a = cum[seg], b = cum[seg + 1], t = b > a ? Math.max(0, Math.min(1, (s - a) / (b - a))) : 0;
      var p0 = pts[seg], p1 = pts[seg + 1];
      var x = p0.x + (p1.x - p0.x) * t, y = p0.y + (p1.y - p0.y) * t;
      var face = angLerp(fac[seg], fac[Math.min(seg + 1, fac.length - 1)], t * 0.5);
      var base = opts.onRing ? rk : 1 + (rk - 1) * Math.min(1, s / rampLen); /* shrink to road width once out of the lot */
      var sc = s > scaleFrom ? base + (endScale - base) * Math.min(1, (s - scaleFrom) / Math.max(1, total - scaleFrom)) : base;
      var deg = face * 180 / PI + 90;
      el.style.transform = 'translate(' + f1(sr.left + x - w / 2) + 'px,' + f1(sr.top + y - h / 2) + 'px)';
      carEl.style.transform = 'rotate(' + f1(deg) + 'deg) scale(' + sc.toFixed(3) + ')';
      shEl.style.transform = 'translate(' + f1(shx * sc) + 'px,' + f1(shy * sc) + 'px) rotate(' + f1(deg) + 'deg) scale(' + sc.toFixed(3) + ')';
      return { x: sr.left + x, y: sr.top + y, face: face, sc: sc };
    }
    if (skipping()) { place(total); flight.promise = Promise.resolve(); play.flights.push(flight); return flight; }
    place(0);
    var sv = carEl.querySelector('svg');
    if (opts.squash !== false && sv && sv.animate) {
      sv.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.16,.84)' }, { transform: 'scale(.92,1.1)' }, { transform: 'scale(1,1)' }], { duration: 260, easing: 'ease-out' });
    }
    flight.promise = new Promise(function (resolve) {
      var t0 = null, lastPuff = 0;
      function step(now) {
        if (flight.cancelled) return;
        var vnowT = vtime(now);
        if (t0 == null) t0 = vnowT + delay;
        var t = Math.max(0, Math.min(1, (vnowT - t0) / dur));
        var e = 0.3 * t + 0.7 * (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
        var p = place(e * total);
        if (t > 0.02 && t < 0.9 && now - lastPuff > 70) {
          lastPuff = now;
          puff(p.x - Math.cos(p.face) * h * 0.5 * p.sc, p.y - Math.sin(p.face) * h * 0.5 * p.sc);
        }
        if (t < 1) requestAnimationFrame(step); else resolve();
      }
      requestAnimationFrame(step);
    });
    play.flights.push(flight);
    return flight;
  }
  function endFlight(fl, keepEl) {
    var i = play.flights.indexOf(fl);
    if (i >= 0) play.flights.splice(i, 1);
    if (!keepEl && fl.el.parentNode) fl.el.parentNode.removeChild(fl.el);
  }
  function afterFlights() { return Promise.all(play.flights.map(function (f) { return f.promise; })); }
  /* Virtual animation clock. It runs at real speed for a single tap and speeds up while taps are waiting behind
     a running animation, so the board is never more than about half a second behind the player
     (see CATCHUP_RATE; the UI test measures the lag). Flights, cruisers, boosts and waits all read it. */
  var CATCHUP_RATE = 30, FLIGHT_CATCHUP = 3.5;
  /* while a tap is waiting, new animation steps are skipped to their end state (no drive, no waits) */
  function skipping() { return !!(play && moveQueue.length); }
  var VC = { t: 0, last: null };
  var FINISH_RATE = 2.5; /* the last tap of a level: the remaining convoy / sailing chain plays faster so the win never waits 9 s */
  function vrate() { return play ? (moveQueue.length ? CATCHUP_RATE : (play.catchup ? FLIGHT_CATCHUP : (play.finishing ? FINISH_RATE : 1))) : 1; }
  function vtime(now) {
    if (now == null) now = performance.now();
    if (VC.last == null) VC.last = now;
    if (now > VC.last) { VC.t += Math.min(100, now - VC.last) * vrate(); VC.last = now; }
    return VC.t;
  }
  window.__fjClock = function () { return { t: VC.t, rate: vrate() }; };
  function wait(ms) {
    if (skipping()) return Promise.resolve();
    return new Promise(function (resolve) {
      var end = vtime() + ms;
      (function poll(now) { if (vtime(now) >= end) resolve(); else requestAnimationFrame(poll); })(performance.now());
    });
  }

  function updateSign(fid) {
    var f = play.view.docked.filter(function (x) { return x.id === fid; })[0];
    var s = document.querySelector('[data-sign="' + fid + '"]');
    if (f && s) s.innerHTML = signInner(f);
  }
  function reveal(carId, at) {
    delete play.hidden[carId];
    var el = document.querySelector('[data-cid="' + carId + '"]');
    if (el && el.classList.contains('fslot')) {
      el.classList.remove('pending');
      el.classList.add('pop');
      var fe = el.closest('.ferry');
      if (fe) { fe.classList.remove('bob'); void fe.offsetWidth; fe.classList.add('bob'); updateSign(fe.getAttribute('data-ferry')); }
    } else if (at && play.geo && play.geo.loop) {
      var car = play.view.loop.filter(function (c) { return c.id === carId; })[0];
      if (car) addCruiser(car, loopProject(play.geo.loop, at.x, at.y));
      updateLoopSign();
      var sign = document.getElementById('loop-sign');
      if (sign) { sign.classList.remove('pop'); void sign.offsetWidth; sign.classList.add('pop'); }
    }
    sfx('tap');
  }
  function targetForFerry(fid, carId) {
    var g = play.geo, b = play.berthOf[fid], bg = g && g.berths[b];
    if (!bg) return null;
    var f = play.view.docked.filter(function (x) { return x.id === fid; })[0];
    var k = f ? (f.cargo || []).map(function (c) { return c.id; }).indexOf(carId) : 0;
    var slot = bg.slots[Math.max(0, k)] || bg.slots[0];
    return { type: 'ramp', x: bg.rampX, deckTop: bg.deckTop, slot: slot, endBox: { w: slot.w, h: slot.h } };
  }
  function driveFromLot(car, start, target) {
    if (target.type === 'loop') {
      var tj = routeJoin(play.geo, start, car.dir), end = tj.pts[tj.pts.length - 1];
      var T = (Math.max(600, Math.min(1000, tj.length())) + 90) / 1000;
      makeRoom(loopProject(play.geo.loop, end.x, end.y), T, car.len || 1);
      var fj = fly(car, tj, {});
      fj.end = end;
      return fj;
    }
    var tur = routeFromLot(play.geo, start, car.dir, target, car.len);
    return fly(car, tur, { endBox: target.endBox, scaleFrom: tur.markLen });
  }
  function ferryOf(S, carId) {
    var all = S.docked.concat(S.sailed || []);
    for (var i = 0; i < all.length; i++) if ((all[i].cargo || []).some(function (c) { return c.id === carId; })) return all[i].id;
    return null;
  }

  function sailFx(f) {
    var el = document.querySelector('.ferry[data-ferry="' + f.id + '"]');
    var full = (f.cargo || []).length >= f.capacity;
    var sign = document.querySelector('[data-sign="' + f.id + '"]');
    if (sign) { sign.classList.add('full'); sign.innerHTML = full ? 'FULL · SAILING' : 'TIME UP · SAILING'; }
    if (full) {
      fxBanner('FERRY FULL!', 'big');
      sfx('horn');
      /* coins for full ferries are paid with the win (itemised there), never mid-level, so Undo cannot farm them */
    } else {
      toast('A ferry left on its timer');
      sfx('horn');
    }
    if (!el) return;
    var r = el.getBoundingClientRect();
    setTimeout(function () {
      splashAt(el);
      if (full) burstConfetti(r.left + r.width / 2, r.top + r.height * 0.4, 60);
      el.classList.add('sailing');
    }, 220);
  }

  /* play out the engine's result step by step on the visual state, so nothing jumps */
  function resolveSeq(T, epoch, guard) {
    guard = guard || 0;
    if (!play || epoch !== play.epoch || guard > 16) return Promise.resolve();
    var V = play.view;
    var room = {};
    V.docked.forEach(function (f) { room[f.id] = f.capacity - (f.cargo || []).length; });
    var drains = [];
    for (var qi = 0; qi < V.loop.length; qi++) {
      var h = V.loop[qi];
      if (hasId(T.loop, h.id)) break;            /* first one still circling: nobody behind it may leave */
      var fid = ferryOf(T, h.id);
      if (!(fid && room[fid] > 0)) break;
      room[fid] -= 1; drains.push({ h: h, fid: fid });
    }
    if (drains.length) {
      /* the convoy speeds up together until the lead car reaches the turn-off, then it drives down at road speed
         (no long jump around the ring inside one short flight) */
      var lead = play.cruise[drains[0].h.id], gL = play.geo;
      if (lead && gL && gL.loop) {
        var rem = cyc(1 - lead.u), remPx = rem * gL.loop.total;
        if (remPx > gL.loop.total - 60) { rem = 0; remPx = 0; }   /* just past the turn-off after a coarse fast-forward frame */
        if (remPx > 70 && !skipping()) {
          var slow = window.__fjSlowMo || 1;
          var Tc = Math.min(1.7, Math.max(0.4, remPx / 620)) * slow;
          var target = Math.max(0, rem - 8 / gL.loop.total);
          play.boost = { rate: Math.max(0, target / Tc - CRUISE_V / slow / gL.loop.total), from: vtime(), until: vtime() + Tc * 1000 };
          startCruise();
          return wait(Tc * 1000 + 30).then(function () { play.boost = null; return resolveSeq(T, epoch, guard + 1); });
        }
      }
      var starts = drains.map(function (d) { var c = play.cruise[d.h.id]; return c ? c.u : 0.75; });
      drains.forEach(function (d) {
        V.loop = V.loop.filter(function (x) { return x.id !== d.h.id; });
        var f = V.docked.filter(function (x) { return x.id === d.fid; })[0];
        f.cargo = f.cargo || [];
        f.cargo.push({ id: d.h.id, color: d.h.color, len: d.h.len });
        f.loaded = f.cargo.length;
        play.hidden[d.h.id] = true;
      });
      renderPlay();
      var ps = drains.map(function (d, i) {
        var target = targetForFerry(d.fid, d.h.id);
        var c = dropCruiser(d.h.id);
        if (!target) { reveal(d.h.id); return Promise.resolve(); }
        var tur = routeFromLoop(play.geo, c ? c.u : starts[i], target, d.h.len);
        sfx('drive');
        var fl = fly(d.h, tur, { endBox: target.endBox, scaleFrom: tur.markLen, delay: i * 140, squash: false, maxDur: 1500, onRing: true });
        return fl.promise.then(function () { if (epoch !== play.epoch) return; reveal(d.h.id); endFlight(fl); });
      });
      return Promise.all(ps).then(function () { return resolveSeq(T, epoch, guard + 1); });
    }
    var sails = V.docked.filter(function (f) {
      if (hasId(T.docked, f.id)) return false;
      var fin = (T.sailed || []).filter(function (s) { return s.id === f.id; })[0];
      return fin && (fin.cargo || []).length === (f.cargo || []).length;
    });
    if (sails.length) {
      sails.forEach(sailFx);
      return wait(1000).then(function () {
        if (epoch !== play.epoch) return;
        V.docked = V.docked.filter(function (f) { return !sails.some(function (s) { return s.id === f.id; }); });
        while (V.docked.length < play.berthCount && V.queue.length &&
          (hasId(T.docked, V.queue[0].id) || hasId(T.sailed, V.queue[0].id))) {
          var nx = V.queue.shift();
          var tv = T.docked.filter(function (x) { return x.id === nx.id; })[0];
          if (tv && tv.timeLeft != null) nx.timeLeft = tv.timeLeft;
          nx.cargo = []; nx.loaded = 0;
          V.docked.push(nx);
        }
        renderPlay();
        return wait(V.docked.length ? 650 : 80).then(function () { return resolveSeq(T, epoch, guard + 1); });
      });
    }
    return Promise.resolve();
  }

  function settle() {
    if (!play || busy || play.flights.length) return;
    if (play.state.status !== 'playing') { finishLevel(); return; }
    if (moveQueue.length) tryMove(moveQueue.shift(), true);
  }
  function finishLevel() {
    if (play.ended) return;
    play.ended = true;
    if (play.state.status === 'won') onWin();
    else if (play.state.status === 'lost') onLose(play.loseWhy);
  }

  function runSimple(car, start, result) {
    var epoch = play.epoch;
    play.hidden[car.id] = true;
    renderPlay();
    var target = result.how === 'ferry' ? targetForFerry(result.ferryId, car.id) : { type: 'loop' };
    if (!target) { delete play.hidden[car.id]; renderPlay(); settle(); return; }
    var fl = driveFromLot(car, start, target);
    fl.promise.then(function () {
      if (!play || epoch !== play.epoch) return;
      reveal(car.id, fl.end);
      endFlight(fl);
      settle();
    });
  }

  function runComplex(car, start, result, prev, T) {
    busy = true;
    var epoch = play.epoch;
    play.catchup = play.flights.length > 0;   /* drives still running: let them finish quickly */
    afterFlights().then(function () {
      if (!play || epoch !== play.epoch) return null;
      play.catchup = false;
      var V = play.view = Engine.clone(prev);
      V.cars = V.cars.filter(function (c) { return c.id !== car.id; });
      V.keysCollected = T.keysCollected; V.openGates = T.openGates; V.moves = T.moves;
      var mini = { id: car.id, color: car.color, len: car.len };
      if (result.how === 'ferry') {
        var f = V.docked.filter(function (x) { return x.id === result.ferryId; })[0];
        if (f) { f.cargo = f.cargo || []; f.cargo.push(mini); f.loaded = f.cargo.length; }
        play.hidden[car.id] = true;
      } else if (result.how === 'loop') {
        V.loop.push(Engine.clone(result.car));
        play.hidden[car.id] = true;
      }
      renderPlay();
      var target = result.how === 'ferry' ? targetForFerry(result.ferryId, car.id)
        : { type: 'loop' };
      if (!target) return resolveSeq(T, epoch);
      var fl = driveFromLot(car, start, target);
      return fl.promise.then(function () {
        if (epoch !== play.epoch) return null;
        if (result.how === 'jammed') { endFlight(fl, true); sfx('honk'); return null; }
        reveal(car.id, fl.end);
        endFlight(fl);
        return resolveSeq(T, epoch);
      });
    }).then(function () {
      if (!play || epoch !== play.epoch) return;
      busy = false;
      renderPlay();
      settle();
    });
  }

  /* debug/test hook (read-only snapshot) */
  window.__fjDebug = function () {
    return play && { cars: play.state.cars.length, loop: play.state.loop.map(function (c) { return c.id; }), status: play.state.status,
      queue: moveQueue.slice(), busy: busy, flights: (play.flights || []).length, history: play.history.length };
  };
  /* A blocked tap: the car nudges toward whatever is in its way and back, the blocker flashes red,
     a short thud plays (sound setting respected) and phones tick lightly. */
  function haptic() {
    try {
      var H = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Haptics;
      if (H && H.impact) H.impact({ style: 'LIGHT' });
      else if (window.Monetize && Monetize.native) return; /* native without the plugin: stay silent */
      else if (navigator.vibrate && !save.mutedSfx) navigator.vibrate(12);
    } catch (e) {}
  }
  function pulseClass(node, cls, ms) {
    if (!node) return;
    node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls);
    setTimeout(function () { node.classList.remove(cls); }, ms);
  }
  function blockedFeedback(car, el, grid, locked) {
    var lv = play.level, dirs = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }, d = dirs[car.dir] || [0, -1];
    var cell = play.cell || 48, push = Math.round(cell * 0.3);
    if (locked) {
      sfx('bump'); haptic();
      say('Locked. Drive the key car out first.', 2000);
      if (el) { el.style.setProperty('--nx', '0px'); el.style.setProperty('--ny', '0px'); pulseClass(el, 'shake', 420); }
      return;
    }
    var blk = Engine.blockerOf(lv, car, grid);
    if (el) {
      /* nudge up to the blocker's edge but never through it */
      var gap = blk ? (Math.abs(blk.r - car.r) + Math.abs(blk.c - car.c)) : 1;
      var dist = Math.min(push, Math.max(4, (gap - ((car.len || 1) > 1 ? 1 : 0.4)) * cell * 0.5));
      el.style.setProperty('--nx', (d[0] * dist) + 'px'); el.style.setProperty('--ny', (d[1] * dist) + 'px');
      pulseClass(el, 'nudge', 460);
    }
    var name = '';
    if (blk) {
      var lot = document.getElementById('lot'), node = null;
      if (blk.kind === 'car') { node = document.querySelector('[data-car="' + blk.id + '"]'); var bc = play.state.cars.filter(function (c) { return c.id === blk.id; })[0]; name = bc ? 'the ' + colorWord(bc.color) + ((bc.len || 1) > 1 ? ' van' : ' car') : 'another car'; }
      else {
        var cellEl = lot && lot.children[blk.r * lv.cols + blk.c];
        node = cellEl && cellEl.querySelector('.obs, .gate');
        name = blk.kind === 'gate' ? 'a gate' : 'a crate';
      }
      pulseClass(node, 'blocked-flash', 700);
    }
    sfx('thud'); haptic();
    say(name ? 'Blocked by ' + name + '. Free it first.' : 'Blocked. Free the road ahead.', 1800);
  }
  function coachAfterMove(result) {
    if (play.mode === 'daily' || save.seenTutorial) return;
    var hand = document.querySelector('.tutor'); if (hand && hand.parentNode) hand.parentNode.removeChild(hand);
    if (play.tutorialStep === 0) { play.tutorialStep = 1; say('Nice! Cars follow the road to the ferry of their colour.', 4200); }
    else if (result.how === 'loop' && play.tutorialStep < 2) { play.tutorialStep = 2; say('No ferry for that colour yet? It circles the loop. Only the lead car can turn off.', 5200); }
    else if (play.tutorialStep === 1) play.tutorialStep = 3;
  }

  function tryMove(carId, fromQueue) {
    if (!play || play.ended || play.state.status !== 'playing') return;
    if (busy) {
      if (moveQueue.indexOf(carId) === -1) { moveQueue.push(carId); pulseClass(document.querySelector('[data-car="' + carId + '"]'), 'queued', 600); }
      return;
    }
    /* taps queued during an animation run first, in tap order, before this new one */
    if (!fromQueue && moveQueue.length) { if (moveQueue.indexOf(carId) === -1) moveQueue.push(carId); carId = moveQueue.shift(); }
    var lv = play.level, st = play.state;
    var car = st.cars.filter(function (c) { return c.id === carId; })[0];
    if (!car) return;
    var grid = Engine.occupancy(lv, st);
    var el = document.querySelector('[data-car="' + carId + '"]');
    var locked = Engine.isLocked(car, st);
    if (locked || !Engine.canExit(lv, car, grid, st)) {
      blockedFeedback(car, el, grid, locked);
      return;
    }
    var step = Engine.apply(lv, st, carId), result = step.result, T = step.state;
    if (!result.ok && result.how !== 'jammed') { sfx('thud'); return; }
    play.history.push(Engine.clone(st));
    play.state = T;
    play.finishing = T.status === 'won';
    coachAfterMove(result);
    saveRun();
    updateMsgbar();
    play.loseWhy = result.how === 'jammed' ? 'The loop was full and no ferry matched that car.' : (T.loop.length && !T.cars.length ? 'The lead car on the loop has no ferry left, and nobody can overtake it.' : 'No car can reach the road.');
    if (result.combo >= 2) fxBanner('COMBO ×' + result.combo, 'combo'); /* coins for combos are paid with the win, never mid-level */
    var stage = document.getElementById('stage'), sr = stage.getBoundingClientRect();
    var box = el ? el.getBoundingClientRect() : null;
    var start = box ? { x: box.left + box.width / 2 - sr.left, y: box.top + box.height / 2 - sr.top } : { x: sr.width / 2, y: sr.height / 3 };
    sfx('drive');
    var info = result.car;
    var loopAfter = st.loop.concat(result.how === 'loop' ? [{ id: carId }] : []);
    var simple = ((result.how === 'ferry' && !result.sailed) || result.how === 'loop') &&
      idsOf(st.docked) === idsOf(T.docked) && idsOf(T.loop) === idsOf(loopAfter) && idsOf(st.queue) === idsOf(T.queue);
    if (simple) runSimple(info, start, result);
    else runComplex(info, start, result, st, T);
  }

  /* Teach by doing: one short line in the message strip above the board, no buttons. Step 0 stays until the first
     tap, then each line shows briefly after the player's own action. The strip never covers the board or queue. */
  function maybeTutorial() {
    document.querySelectorAll('.tutor').forEach(function (n) { n.parentNode.removeChild(n); });
    if (!play || play.mode === 'daily' || save.seenTutorial || (play.tutorialStep || 0) > 0 || play.state.moves > 0) return;
    var stage = document.getElementById('stage');
    if (!stage) return;
    var id = Engine.hint(play.level, play.state) || Engine.legalMoves(play.level, play.state)[0];
    say('Tap the glowing car. Its road ahead must be clear.', 0);
    var car = id && stage.querySelector('[data-car="' + id + '"]');
    if (!car) return;
    car.classList.add('hinting');
    var tutor = document.createElement('div');
    tutor.className = 'tutor';
    var sr = stage.getBoundingClientRect(), cr = car.getBoundingClientRect();
    var hand = document.createElement('div');
    hand.className = 'hand-wrap';
    hand.innerHTML = Art.handSVG();
    hand.style.left = (cr.left - sr.left + cr.width * 0.4) + 'px';
    hand.style.top = (cr.top - sr.top + cr.height * 0.4) + 'px';
    tutor.appendChild(hand);
    stage.appendChild(tutor);
  }

  /* ---------------- level flow ---------------- */
  function undo() {
    if (!play) return;   /* also while animations run: the engine state is authoritative, the view is rebuilt from it */
    if (!play.history.length) { toast('Nothing to undo'); return; }
    function applyUndo() {
      var lanes = play.state.extraLanes || 0, used = play.state.usedLane; /* a bought Loop +1 survives undo */
      play.state = play.history.pop();
      if (lanes > (play.state.extraLanes || 0)) { play.state.extraLanes = lanes; play.state.usedLane = used; }
      play.undosUsed = (play.undosUsed || 0) + 1;
      moveQueue = []; resetVisual(); renderPlay(); saveRun();
    }
    if (play.freeUndos > 0) { play.freeUndos -= 1; applyUndo(); return; }
    openModal('<h3>Undo</h3><p>Free undos are used up for this level.</p><div class="actions">' +
      '<button class="btn block" data-act="undo-pay">' + Art.ticketSVG() + ' Spend ' + ECO.undoCost + '</button>' +
      '<button class="btn teal block" data-act="undo-ad">' + Art.icon('ad', '#fff') + ' Watch ad · 3 undos</button>' +
      '<button class="btn ghost block" data-act="close-modal">Cancel</button></div>');
    modalRoot._undoApply = applyUndo;
  }
  /* Restart gives a fresh board but NOT a fresh Undo allowance: that is per level until it is cleared. */
  function restart() {
    if (!play) return;
    moveQueue = []; busy = false;
    if (play.state.moves > 0 || play.state.status !== 'playing') play.restarts = (play.restarts || 0) + 1;
    play.state = Engine.init(play.level);
    play.history = [];
    play.shownDocked = {};
    play.msg = '';
    resetVisual();
    renderPlay();
    saveRun();
  }
  /* Stars need thought: 3 = a clean run (no undo, hint, Loop +1, restart or extra loop trip beyond the best line);
     2 = up to two slips; 1 = more. */
  function slips(state) {
    var par = play.level.parLoop, joins = state.joins || 0;
    return {
      extra: par == null ? 0 : Math.max(0, joins - par), undos: play.undosUsed || 0, hints: play.hints || 0,
      lane: play.lane || 0, restarts: play.restarts || 0, joins: joins, par: par
    };
  }
  function slipTotal(sl) { return sl.extra + sl.undos + sl.hints + sl.lane + sl.restarts; }
  function rateStars(state) {
    var n = slipTotal(slips(state));
    return n === 0 ? 3 : n <= 2 ? 2 : 1;
  }
  function slipNote(state, stars) {
    var sl = slips(state), bits = [];
    function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
    if (sl.undos) bits.push(pl(sl.undos, 'undo'));
    if (sl.hints) bits.push(pl(sl.hints, 'hint'));
    if (sl.lane) bits.push('Loop +1');
    if (sl.restarts) bits.push(pl(sl.restarts, 'restart'));
    if (sl.extra) bits.push(pl(sl.extra, 'extra loop trip') + ' (best line: ' + sl.par + ')');
    return stars === 3 ? 'Clean run: no undos, hints or wasted loop trips.' : 'Stars lost to: ' + bits.join(', ') + '.';
  }
  /* Everything that is paid for a win, itemised. Returns {lines, total, first}; the header is animated to match. */
  function grantWinRewards(stars) {
    var lines = [], first = false, S = play.state, per = ECO.perStar || 5;
    function add(label, amt) { if (amt > 0) lines.push({ label: label, amt: amt }); }
    function quest(q) { if (q) add('Quest: ' + q.label, q.reward); }
    add('Stars (' + stars + ' × ' + per + ')', stars * per);
    if (play.mode !== 'daily') {
      var id = play.level.id;
      first = !save.cleared[id];
      if (first) { save.cleared[id] = true; add('First clear', ECO.firstClearBonus || 0); }
      save.stars[id] = Math.max(save.stars[id] || 0, stars);
      if (id >= (save.unlocked || 1)) save.unlocked = Math.min(LEVELS[LEVELS.length - 1].id, id + 1);
      save.seenTutorial = true;
    } else {
      var rec = save.daily.date === utcToday() && save.daily.tiers && save.daily.tiers[play.tier];
      if (!(rec && rec.done)) { /* the daily bonus is paid once per difficulty per day */
        add('Daily harbor', ECO.dailyPuzzleReward || 0);
        if (play.tier === 'hard') add('Hard harbor', ECO.dailyHardBonus || 0);
        if (stars === 3) add('Perfect run', ECO.dailyPuzzlePerfect || 0);
      }
    }
    if (S.maxCombo > 1) add('Best combo ×' + S.maxCombo, Math.min(10, S.maxCombo * (ECO.comboBonus || 0)));
    var ff = S.ferriesFilled || 0;
    add('Full ferries × ' + ff, ff * (ECO.ferryFullBonus || 0));
    save.stats.ferries = (save.stats.ferries || 0) + ff;
    if (S.maxCombo > 1) save.stats.combos = (save.stats.combos || 0) + 1;
    if (play.mode !== 'daily') quest(bumpQuest('clear', 1));
    quest(bumpQuest('ferries', ff));
    quest(bumpQuest('combo', S.maxCombo > 1 ? 1 : 0));
    var total = lines.reduce(function (a, l) { return a + l.amt; }, 0);
    if (play.mode === 'daily') markDailyWin(stars, S.moves, play.tier);
    save.tickets += total;
    dropRun(play.key);
    persist();
    if (refOn()) Referrals.recordPlayUnit(); /* a cleared level is one play unit for the invite feature */
    return { lines: lines, total: total, first: first };
  }
  function maybeInterstitial(then) {
    then = then || function () {};
    if (adsFree()) return then();
    if (play && play.mode === 'daily') return then();
    if (Date.now() - lastRewarded < 15000) return then();
    var minLevel = (ECO.interstitial && ECO.interstitial.afterLevel) || 8;
    var every = (ECO.interstitial && ECO.interstitial.every) || 3;
    if ((play && play.level && play.level.id < minLevel) || (save.unlocked || 1) < minLevel) return then();
    save.levelsSinceInterstitial = (save.levelsSinceInterstitial || 0) + 1;
    persist();
    if (save.levelsSinceInterstitial < every) return then();
    save.levelsSinceInterstitial = 0;
    persist();
    Ads.showInterstitial().then(function () { then(); });
  }

  var chipToken = 0;
  /* the header coin counter counts from the old total to the new one, in step with the coins flying up to it */
  function countChip(from, to, delay) {
    var tok = ++chipToken;
    var chip = document.querySelector('[data-tickets]');
    if (!chip) return;
    chip.textContent = from;
    var t0 = null, ms = 750;
    setTimeout(function () {
      (function step(now) {
        if (tok !== chipToken) return;
        var c = document.querySelector('[data-tickets]'); if (!c) return;
        if (t0 == null) t0 = now;
        var t = Math.min(1, (now - t0) / ms);
        c.textContent = Math.round(from + (to - from) * t);
        if (t < 1) requestAnimationFrame(step);
      })(performance.now());
    }, delay || 0);
  }
  function rewardLines(lines) {
    return '<ul class="reward-lines">' + lines.map(function (l) {
      return '<li' + (l.cls ? ' class="' + l.cls + '"' : '') + '><span>' + l.label + '</span><b>+' + l.amt + '</b></li>';
    }).join('') + '</ul>';
  }
  function onWin() {
    var stars = rateStars(play.state);
    sfx('win');
    burstConfetti();
    document.querySelectorAll('.tutor').forEach(function (n) { n.parentNode.removeChild(n); });
    say('', 0);
    var before = save.tickets;
    var note = slipNote(play.state, stars);
    var granted = grantWinRewards(stars);
    if (Cloud) Cloud.pushNow();
    play.win = { before: before, granted: granted, stars: stars };
    var nextBtn = play.mode === 'daily'
      ? '<button class="btn green block" data-act="daily-share">' + Art.icon('share', '#fff') + ' Share result</button><button class="btn white block" data-go="daily">Back to daily</button>'
      : '<button class="btn green mega block" data-act="next">Next level ' + Art.icon('play', '#fff') + '</button>' +
        '<div class="home-row"><button class="btn white block" data-act="after-win-replay">' + Art.icon('restart') + ' Replay</button>' +
        '<button class="btn white block" data-act="after-win-levels">Levels</button></div>';
    openModal(
      '<h3>' + (play.mode === 'daily' ? 'Harbor cleared!' : 'Cleared!') + '</h3>' +
      '<div class="star-row">' + [1, 2, 3].map(function (i) { return Art.icon(i <= stars ? 'star' : 'starOff').replace('class="ico"', 'class="ico' + (i <= stars ? ' on' : '') + '"'); }).join('') + '</div>' +
      '<p class="star-note">' + play.state.moves + ' moves · ' + note + '</p>' +
      '<div class="reward">' + Art.ticketSVG() + '<b data-reward-total>+' + granted.total + '</b></div>' +
      '<div class="reward-box" data-reward-lines>' + rewardLines(granted.lines) + '</div>' +
      '<div class="actions">' + nextBtn +
      '<button class="btn teal sm block double-btn" data-act="double-coins">' + Art.icon('ad', '#fff') + ' Double these coins · watch ad</button></div>',
      'win');
    showBanner('win');
    var modal = modalRoot.querySelector('.modal');
    if (modal) flyTickets(Math.min(7, 3 + stars), modal.querySelector('.reward') || modal);
    countChip(before, save.tickets, 250);
  }

  function onLose(why) {
    sfx('thud');
    var extra = play.mode === 'daily'
      ? '<button class="btn teal block" data-act="streak-save">' + Art.icon('ad', '#fff') + ' Watch ad · save streak</button>'
      : '<button class="btn white block" data-act="skip">Skip level · ' + ECO.skipCost + ' coins</button>' +
        '<button class="btn teal sm block" data-act="lane-ad-retry">' + Art.icon('ad', '#fff') + ' Watch ad · undo + Loop +1</button>';
    openModal(
      '<h3>Road jam!</h3><div class="lose-art">' + Art.carSVG({ color: 'red', id: 'jam' }, { dir: 'E', kind: 'sedan' }) + Art.carSVG({ color: 'blue', id: 'jam2' }, { dir: 'W', kind: 'mini' }) + '</div>' +
      '<p>' + (why || 'The loop filled up before the right ferry arrived.') + '</p>' +
      '<div class="actions"><button class="btn mega block" data-act="restart-close">' + Art.icon('restart', '#fff') + ' Try again</button>' + extra +
      '<button class="btn ghost block" data-act="after-win-levels">Levels</button></div>', 'lose');
  }
  function afterWinNav(kind) {
    closeModal();
    showBanner('play');
    maybeInterstitial(function () {
      if (kind === 'next') startLevel(Math.min((play.level.id || 1) + 1, LEVELS[LEVELS.length - 1].id));
      else if (kind === 'replay') startLevel(play.mode === 'daily' ? 'daily' : play.level.id, play.mode === 'daily' ? 'daily' : undefined, play.tier); /* a cleared level starts over with a fresh allowance */
      else if (kind === 'levels') { screen = 'levels'; play = null; render(); }
    });
  }
  function spend(cost, label) {
    if (save.tickets < cost) { toast('Need ' + cost + ' coins' + (label ? ' for ' + label : '')); return false; }
    save.tickets -= cost;
    persist();
    return true;
  }
  function doHint() {
    var id = Engine.hint(play.level, play.state);
    if (!id) { toast('No hint right now'); return false; }
    play.state.usedHint = true;
    play.hints = (play.hints || 0) + 1;
    var el = document.querySelector('[data-car="' + id + '"]');
    if (el) el.classList.add('hinting');
    say('Try the glowing car.', 2200);
    saveRun();
    return true;
  }
  function doLoopLane() {
    play.state = Engine.addLane(play.state);
    play.lane = (play.lane || 0) + 1;
    renderPlay();
    saveRun();
    var sign = document.getElementById('loop-sign');
    if (sign) sign.classList.add('pop');
    toast('The loop now fits one more car');
  }
  function settingsModal() {
    var inPlay = screen === 'play' && play;
    openModal(
      '<h3>Settings</h3><div class="settings">' +
        '<button class="set-row" data-act="mute-sfx">' + Art.muteIcon('sfx', save.mutedSfx) + '<span>Sound effects</span><i class="tog' + (save.mutedSfx ? '' : ' on') + '"></i></button>' +
        '<button class="set-row" data-act="mute-bgm">' + Art.muteIcon('bgm', save.mutedBgm) + '<span>Music</span><i class="tog' + (save.mutedBgm ? '' : ' on') + '"></i></button>' +
      '</div><div class="actions">' +
        (inPlay ? '<button class="btn block" data-act="restart-close">' + Art.icon('restart', '#fff') + ' Restart level</button>' : '') +
        '<button class="btn white block" data-go="help">' + Art.icon('help') + ' How to play</button>' +
        (refOn() && !inPlay ? '<button class="btn white block" data-go="invite">' + Art.icon('gift') + ' Invite a friend</button>' +
          (refCanEnter() ? '<button class="btn white block" data-act="ref-code">Have a friend\'s code?</button>' : '') : '') +
        (window.Monetize && Monetize.native ? '<button class="btn white block" data-act="restore-iap">Restore purchases</button>' : '') +
        (window.Monetize && Monetize.privacyOptionsRequired ? '<button class="btn white block" data-act="privacy-options">Privacy choices (ads)</button>' : '') +
        (inPlay ? '<button class="btn white block" data-go="home">' + Art.icon('home') + ' Home</button>' : '') +
        '<button class="btn green block" data-act="close-modal">Close</button>' +
      '</div><p class="fine dark set-about">' + BRAND.name + ' by ' + BRAND.developer + ' · ' + BRAND.email + '</p>' +
      '<nav class="legal-links" aria-label="Legal">' +
      '<a href="' + BRAND.legal.privacy + '" target="_blank" rel="noopener">Privacy</a>' +
      '<a href="' + BRAND.legal.terms + '" target="_blank" rel="noopener">Terms</a>' +
      '<a href="' + BRAND.legal.support + '" target="_blank" rel="noopener">Support</a>' +
      '<a href="' + BRAND.legal.deleteData + '" target="_blank" rel="noopener">Delete data</a></nav>' +
      '<div class="danger-zone"><button type="button" class="btn danger-outline sm" data-act="reset-data">Reset progress &amp; data…</button></div>', 'settings-modal');
  }
  function handleBuy(id) {
    var p = Economy.product(id);
    if (!p) return;
    IAP.purchase(id).then(function (res) {
      if (!res || !res.ok) { if (res && res.error && !res.cancelled) toast(res.error); return; }
      var g = grantProduct(p);
      showBanner(screen); /* the web demo banner follows the new ad-free state */
      toast(g.skipped ? 'You already own the ' + p.title : (window.Monetize && Monetize.native ? 'Thanks! Unlocked: ' : 'Demo unlock: ') + p.title);
      if (screen === 'shop') renderShop();
      if (Cloud) Cloud.pushNow();
    });
  }
  function grantProduct(p) {
    var g = Entitlements.grant(save, p, Date.now());
    persist();
    return g;
  }
  /* restored non-consumables (native builds; js/monetize.js): permanent entitlements only, never coins or a fresh time window */
  if (window.Monetize) Monetize.onEntitlement = function (id) {
    var p = ECO.products ? ECO.products.filter(function (x) { return x.id === id; })[0] : (window.Economy && Economy.product(id));
    if (!Entitlements.restore(save, p)) return;
    persist();
    if (screen === 'shop') renderShop();
    if (Cloud) Cloud.pushNow();
  };
  function rewarded(reason, onOk) {
    Ads.showRewarded(reason).then(function (ok) {
      if (!ok) { if (window.Ads && Ads.lastFailed) toast('No ad is available right now. Try again later.'); return; }
      lastRewarded = Date.now(); onOk();
    });
  }
  function setCnt(sel, n) {
    var c = document.querySelector(sel);
    if (!c) return;
    c.textContent = n > 0 ? n : '+';
    c.classList.toggle('plus', !(n > 0));
  }

  /* ---------------- input ---------------- */
  function leaveTo(go) {
    if (screen === 'play' && go !== 'play') {
      cancelFlights(); moveQueue = []; busy = false; /* stop the drive/sail chain so it cannot redraw the board */
      /* left right after the final tap: still record the clear (no modal) */
      if (play && !play.ended && play.state.status === 'won') {
        play.ended = true;
        grantWinRewards(rateStars(play.state));
      } else if (play && !play.ended && play.state.status === 'playing') saveRun(); /* the board is kept for next time */
    }
    if (go === 'help') help_from = screen;
    screen = go; render();
  }
  var help_from = 'home';
  function leaveConfirm(to) {
    if (play && !play.ended && play.state.status === 'playing' && play.state.moves > 0) {
      saveRun();
      openModal('<h3>Leave level?</h3><p>Your board is saved. Pick it up again from ' + (to === 'daily' ? 'the Daily screen' : 'Levels or Play') + ' whenever you like.</p><div class="actions">' +
        '<button class="btn green block" data-act="close-modal">Keep playing</button>' +
        '<button class="btn white block" data-go="' + to + '">Leave</button></div>', 'leave-modal');
      return;
    }
    leaveTo(to);
  }
  function onClick(ev) {
    var t = ev.target.closest('[data-act],[data-go],[data-level],[data-car],[data-buy]');
    if (!t) return;
    if (window.AudioFx) { AudioFx.resume(); if (t.getAttribute('data-car') == null) sfx('tap'); }
    var act = t.getAttribute('data-act'), go = t.getAttribute('data-go');
    var lvl = t.getAttribute('data-level'), car = t.getAttribute('data-car'), buy = t.getAttribute('data-buy');
    if (go) { closeModal(); leaveTo(go); return; }
    if (lvl) { startLevel(Number(lvl)); return; }
    if (car) { tryMove(car); return; }
    if (buy) { handleBuy(buy); return; }
    switch (act) {
      case 'play-next': startLevel(nextPlayable()); return;
      case 'leave-play': leaveConfirm(t.getAttribute('data-to') || 'levels'); return;
      case 'close-help':
        save.seenHelp = true; persist();
        if (help_from === 'play' && play && play.state && play.state.status === 'playing') { screen = 'play'; render(); return; }
        screen = help_from && help_from !== 'help' && help_from !== 'play' ? help_from : 'home'; render(); return;
      case 'settings': settingsModal(); return;
      case 'mute-sfx': save.mutedSfx = !save.mutedSfx; persist(); applyMute(); settingsModal(); return;
      case 'mute-bgm': save.mutedBgm = !save.mutedBgm; persist(); applyMute(); settingsModal(); return;
      case 'undo': undo(); return;
      case 'ref-code': refPrompt(false); return;
      case 'ref-copy': refCopy(); return;
      case 'ref-share': refShare(); return;
      case 'ref-paste': refPaste(); return;
      case 'ref-notnow': Referrals.markPromptSeen(); Referrals.clearPrefill(); closeModal(); if (screen === 'invite') renderInvite(); return;
      case 'ref-use': refUse(); return;
      case 'reset-data':
        openModal('<h3>Reset everything?</h3><p><b>This cannot be undone.</b> It deletes all progress, coins, streak, saved boards and settings stored on this device' + (Cloud ? ' and its iCloud / Google Play Games backup' : '') + '. Store purchases can be restored later.</p><div class="actions">' +
          '<button class="btn green block" data-act="close-modal">Keep my progress</button>' +
          '<button class="btn danger sm block" data-act="reset-data-yes">Yes, delete everything</button></div>', 'danger-modal');
        return;
      case 'reset-data-yes':
        var wiping = Cloud ? Cloud.wipe() : Promise.resolve();
        try { Object.keys(localStorage).forEach(function (k) { if (k === KEY || (BRAND.legacyStorageKeys || []).indexOf(k) >= 0 || k.indexOf(KEY.split(':')[0]) === 0) localStorage.removeItem(k); }); } catch (e) {}
        Promise.race([wiping, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () { location.reload(); });
        return;
      case 'restore-iap': closeModal(); Monetize.restorePurchases().then(function (ok) { toast(ok ? 'Purchases restored' : 'Could not reach the store'); }); return;
      case 'privacy-options': closeModal(); Monetize.showPrivacyOptions(); return;
      case 'restart': case 'restart-close': closeModal(); restart(); return;
      case 'hint':
        if (busy) return;
        if ((save.hintTokens || 0) > 0) { if (doHint()) { save.hintTokens -= 1; persist(); setCnt('.power.hint .cnt', save.hintTokens); } return; }
        openModal('<h3>Hint</h3><p>Out of free hints. Spend coins or watch a short ad.</p><div class="actions">' +
          '<button class="btn block" data-act="hint-pay">' + Art.ticketSVG() + ' Spend ' + ECO.hintCost + '</button>' +
          '<button class="btn teal block" data-act="hint-ad">' + Art.icon('ad', '#fff') + ' Watch ad</button>' +
          '<button class="btn ghost block" data-act="close-modal">Cancel</button></div>');
        return;
      case 'hint-pay': closeModal(); if (spend(ECO.hintCost, 'a hint')) doHint(); return;
      case 'hint-ad': closeModal(); rewarded('hint', doHint); return;
      case 'loop-lane':
        if (busy) return;
        if ((save.laneTokens || 0) > 0) { save.laneTokens -= 1; persist(); doLoopLane(); return; }
        openModal('<h3>Loop +1</h3><p>Widen the loop road so one more car can circle it this level.</p><div class="actions">' +
          '<button class="btn block" data-act="lane-pay">' + Art.ticketSVG() + ' Spend ' + ECO.loopLaneCost + '</button>' +
          '<button class="btn teal block" data-act="lane-ad">' + Art.icon('ad', '#fff') + ' Watch ad</button>' +
          '<button class="btn ghost block" data-act="close-modal">Cancel</button></div>');
        return;
      case 'lane-pay': closeModal(); if (spend(ECO.loopLaneCost, 'Loop +1')) doLoopLane(); return;
      case 'lane-ad': closeModal(); rewarded('loop-lane', doLoopLane); return;
      case 'lane-ad-retry':
        closeModal();
        rewarded('loop-lane', function () { var ln = play.state.extraLanes || 0; if (play.history.length) play.state = play.history.pop(); if (ln > (play.state.extraLanes || 0)) play.state.extraLanes = ln; resetVisual(); doLoopLane(); });
        return;
      case 'undo-pay': closeModal(); if (spend(ECO.undoCost, 'undo') && modalRoot._undoApply) modalRoot._undoApply(); return;
      case 'undo-ad': closeModal(); rewarded('undo', function () { play.freeUndos += 2; if (modalRoot._undoApply) modalRoot._undoApply(); }); return;
      case 'close-modal': closeModal(); return;
      case 'next': afterWinNav('next'); return;
      case 'after-win-replay': afterWinNav('replay'); return;
      case 'after-win-levels': afterWinNav('levels'); return;
      case 'double-coins':
        if (play.doubled || !play.win) { toast('Already doubled'); return; }
        rewarded('double-coins', function () {
          if (play.doubled) return;
          play.doubled = true;
          var add = play.win.granted.total; /* exactly the amount shown in the dialog */
          var from = save.tickets;
          save.tickets += add; persist();
          var box = modalRoot.querySelector('[data-reward-lines]');
          if (box) box.innerHTML = rewardLines(play.win.granted.lines.concat([{ label: 'Ad bonus (doubles it)', amt: add, cls: 'dbl' }]));
          var rec = modalRoot.querySelector('[data-reward-total]');
          if (rec) rec.textContent = '+' + (add * 2);
          var btn = modalRoot.querySelector('[data-act="double-coins"]');
          if (btn) { btn.setAttribute('disabled', ''); btn.textContent = 'Doubled!'; }
          flyTickets(5, modalRoot.querySelector('.reward'));
          countChip(from, save.tickets, 200);
        });
        return;
      case 'skip':
        closeModal();
        if (play.mode === 'daily' || !spend(ECO.skipCost, 'a skip')) return;
        var sid = play.level.id;
        save.unlocked = Math.max(save.unlocked || 1, sid + 1); persist();
        maybeInterstitial(function () { startLevel(sid + 1); });
        return;
      case 'streak-save':
        closeModal();
        rewarded('streak-save', function () { save.streak.freeze = (save.streak.freeze || 0) + 1; persist(); toast('Streak freeze ready'); restart(); });
        return;
      case 'daily-play': startLevel('daily', 'daily', dailyTier()); return;
      case 'daily-tier-easy': case 'daily-tier-hard':
        save.dailyTier = act === 'daily-tier-easy' ? 'easy' : 'hard'; persist(); renderDaily(); return;
      case 'daily-share':
        var text = save.daily.result || (BRAND.name + ' Daily ' + utcToday());
        openModal('<h3>Share</h3><div class="share-box">' + text.replace(/</g, '') + '</div><div class="actions">' +
          '<button class="btn green block" data-act="copy-share">Copy</button><button class="btn ghost block" data-act="close-modal">Close</button></div>');
        modalRoot._share = text;
        return;
      case 'copy-share':
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(modalRoot._share || '').catch(function () {});
        toast('Copied'); closeModal(); return;
      case 'buy-freeze':
        if (spend(ECO.streakFreezeCost, 'a streak freeze')) { save.streak.freeze = (save.streak.freeze || 0) + 1; persist(); toast('Freeze added'); renderDaily(); }
        return;
      case 'claim-login':
        var amt = claimLogin(1);
        if (amt) { sfx('coin'); toast('+' + amt + ' coins'); renderRewards(); }
        return;
      case 'claim-pass':
        var pa = claimPassNow();
        if (pa) { sfx('coin'); toast('+' + pa + ' coins from your Harbor Pass'); if (screen === 'shop') renderShop(); else renderRewards(); }
        return;
      case 'claim-login-x2':
        rewarded('daily-double', function () { var a2 = claimLogin(2); if (a2) { sfx('coin'); toast('+' + a2 + ' coins (×2)'); renderRewards(); } });
        return;
      case 'watch-ad':
        rewarded('coins', function () { save.tickets += ECO.adReward.tickets; persist(); toast('+' + ECO.adReward.tickets + ' coins'); renderShop(); });
        return;
    }
  }

  document.addEventListener('click', onClick);
  document.addEventListener('pointerdown', function () { if (window.AudioFx) AudioFx.resume(); });

  /* Android back button (native, @capacitor/app): close a dialog, confirm leaving a level, go up a screen, or exit */
  (function () {
    var A = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App;
    if (!A || !A.addListener) return;
    A.addListener('appUrlOpen', function (e) { if (refOn() && e && Referrals.ingestLaunch({ url: e.url })) { screen = 'home'; render(); } });
    A.addListener('backButton', function () {
      if (modalRoot.className === 'open') { closeModal(); return; }
      if (screen === 'play') { leaveConfirm(play && play.mode === 'daily' ? 'daily' : 'levels'); return; }
      if (screen !== 'home') { screen = 'home'; render(); return; }
      if (A.exitApp) A.exitApp();
    });
  })();


  /* ---------------- invite a friend (optional; OFF unless referrals-config.js enables it) ---------------- */
  var Referrals = null, refPulledAt = 0;
  function refOn() { return !!(Referrals && Referrals.enabled()); }
  function refCanEnter() { var s = Referrals.status(); return !(s.redeemed && s.redeemed.state !== 'rejected') && !s.pendingCode; }
  function refGrant(amount, kind) {
    save.tickets += amount; persist();
    toast(kind === 'B' ? 'Your friend is still playing. You earned ' + amount + ' coins. Thank you for sharing.'
                      : 'Your friend finished their first games. You earned ' + amount + ' coins. Thank you for sharing.');
    sfx('coin');
    var el = document.querySelector('[data-tickets]'); if (el) el.textContent = save.tickets;
  }
  function refPull(force) {
    if (!refOn() || (screen === 'play' && play && !play.ended)) return;
    var n = Date.now();
    if (!force && n - refPulledAt < 20000) return;
    refPulledAt = n;
    Referrals.pullInboxAndGrant(refGrant).then(function (got) { if (got && got.length && screen === 'invite') renderInvite(); });
  }
  function refHomeHooks() {
    if (!refOn() || screen !== 'home' || modalRoot.className === 'open') return;
    refPull(false);
    var s = Referrals.status();
    if (!refCanEnter()) return;
    var fresh = Object.keys(save.cleared || {}).length < 3;
    if (s.prefill || (!s.seenPrompt && fresh)) refPrompt(!!s.prefill);
  }
  var REF_ERR = {
    format: 'Codes have 6 letters and numbers. Check it and try again.',
    invalid: 'That code did not work. Check it and try again.',
    self: 'That is your own code. Share it with a friend instead.',
    already: 'This device already has a friend code.',
    'device-used': 'This device already used a friend code.',
    limit: 'Too many tries for today. Please try again tomorrow.'
  };
  function refPrompt(prefilled) {
    var s = Referrals.status();
    openModal('<h3>Have a friend\'s code?</h3>' +
      '<p>' + (prefilled ? 'A friend shared this code with you. Confirm it, or skip.' : 'Totally optional. If a friend invited you, enter their code. You can play either way.') + '</p>' +
      '<input id="ref-code" class="ref-input" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="8" placeholder="AB3K9Q" value="' + (s.prefill || '') + '" aria-label="Friend code">' +
      '<p id="ref-msg" class="fine dark ref-msg" role="status"></p>' +
      '<div class="actions"><button class="btn green block" data-act="ref-use">' + (prefilled ? 'Confirm' : 'Use code') + '</button>' +
      '<button class="btn white block" data-act="ref-paste">Paste</button>' +
      '<button class="btn ghost block" data-act="ref-notnow">Not now</button></div>', 'ref-modal');
  }
  function refMsg(m) { var el = document.getElementById('ref-msg'); if (el) el.textContent = m || ''; }
  function refPaste() {
    var inp = document.getElementById('ref-code');
    if (!inp) return;
    if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (v) { inp.value = String(v || '').trim().slice(0, 8); }, function () { refMsg('Press and hold the box to paste.'); });
    else refMsg('Press and hold the box to paste.');
  }
  function refUse() {
    var inp = document.getElementById('ref-code');
    var r = Referrals.applyCode(inp ? inp.value : '');
    if (!r.ok) { refMsg(REF_ERR[r.reason] || 'That code did not work.'); return; }
    Referrals.markPromptSeen();
    closeModal();
    toast(r.queued ? 'Code saved. We\'ll link it when you\'re online.' : 'Code saved. Have fun!');
    if (screen === 'invite') renderInvite();
  }
  function refCopy() {
    var code = Referrals.myCode();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).catch(function () {});
    toast('Code copied: ' + code);
  }
  function refShare() {
    var text = Referrals.shareText(), title = 'Play ' + BRAND.name + ' with me', noop = function () {};
    var P = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Share;
    if (P && P.share) { P.share({ title: title, text: text, dialogTitle: 'Invite a friend' }).catch(noop); return; }
    if (navigator.share) { navigator.share({ title: title, text: text }).catch(noop); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(noop);
    toast('Invite copied. Paste it to a friend.');
  }
  function renderInvite() {
    var s = Referrals.status(), rd = s.redeemed, canEnter = refCanEnter();
    var linked = rd && rd.state !== 'rejected';
    view.innerHTML =
      '<div class="screen">' + sceneBits() + topbar('Invite a friend') +
      '<div class="panel invite-card"><p class="invite-lab">Your invite code</p>' +
        '<div class="invite-code" id="invite-code" aria-label="Your invite code">' + s.code + '</div>' +
        '<div class="invite-btns"><button type="button" class="btn white" data-act="ref-copy">Copy</button>' +
        '<button type="button" class="btn green" data-act="ref-share">Share</button></div></div>' +
      '<div class="panel invite-card"><h3>How it works</h3>' +
        '<p>Send your code or link to a friend you choose. When they have played a few levels, you earn ' + s.rewardA + ' ' + s.currencyName + ', and ' + s.rewardB + ' more when they keep playing. Up to ' + s.cap + ' friends.</p>' +
        '<p class="invite-prog" id="invite-prog"><b>' + s.successfulInvites + ' of ' + s.cap + '</b> invites used</p>' +
        ((s.queued || !s.online) && !s.online ? '<p class="fine dark">We\'ll add your invite reward when you\'re back online.</p>' : '') +
      '</div>' +
      (linked ? '<div class="panel invite-card"><p class="fine dark">You linked a friend\'s code' + (s.pendingCode ? '. We\'ll finish linking it when you\'re online.' : '.') + ' Thank you!</p></div>'
              : canEnter ? '<div class="panel invite-card"><h3>Have a friend\'s code?</h3><p>Optional. You can play either way.</p><button type="button" class="btn white block" data-act="ref-code">Enter a code</button></div>' : '') +
      '</div>';
  }
  function refStart() {
    var C = Object.assign({}, window.FJ_REFERRALS || {});
    if (window.__FJ_FORCE_STUB) { C.backend = 'stub'; C.forceStub = true; }
    if (!window.ReferralsModule) return;
    var useStub = !C.enabled || C.backend === 'stub' || C.forceStub || C.backend !== 'firebase';
    Referrals = ReferralsModule.create({
      cfg: C,
      getState: function () { if (!save.referrals || typeof save.referrals !== 'object') save.referrals = {}; return save.referrals; },
      persist: persist,
      stubDb: C.enabled === true && useStub ? (function () {
        try { var k = KEY + '-referrals-stub', db = JSON.parse(localStorage.getItem(k) || 'null') || ReferralsModule.newStubDb(); db.down = false; db.onWrite = function () { try { localStorage.setItem(k, JSON.stringify(db)); } catch (e) {} }; return db; } catch (e) { return undefined; }
      })() : undefined
    });
    if (!Referrals.enabled()) return;
    var url = ''; try { url = location.href; } catch (e) {}
    Referrals.ingestLaunch({ url: url });
    var IR = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.InstallReferrer; /* optional native helper, Android only, first launch */
    if (IR && IR.getReferrer && !Referrals.status().seenPrompt) IR.getReferrer().then(function (r) { if (r && Referrals.ingestLaunch({ playReferrer: r.referrer || r.installReferrer })) refHomeHooks(); }, function () {});
    Referrals.init();
    window.addEventListener('online', function () { Referrals.flush(); refPull(true); });
  }

  save = load();
  if (window.CloudSave) {
    Cloud = CloudSave.create({ save: function () { return save; }, persist: persist, toast: toast,
      onChange: function () { applyMute(); if (screen !== 'play') render(); } });
    if (!Cloud.active()) Cloud = null; else Cloud.init();
  }
  refStart();
  (function () {
    var hadPass = !!save.harborPass, hadWindow = save.adFreeUntil != null;
    if (Entitlements.sync(save, Date.now())) {
      persist();
      var msg = hadPass && !save.harborPass ? 'Your Harbor Pass has ended. Between-level ads are back.' : hadWindow && save.adFreeUntil == null ? 'Your 7-day ad-free window has ended. Between-level ads are back.' : '';
      if (msg) setTimeout(function () { toast(msg); }, 600);
    }
  })();
  syncStreakOnOpen();
  ensureDailyMeta();
  rollQuests();
  applyMute();
  if (window.AudioFx) AudioFx.preload();
  render();
})();
