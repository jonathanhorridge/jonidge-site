/* App shell shared by every minigame: hub, game sheet, play loop, countdown, pause, results, coins, cosmetics shop,
 * settings, sound, ads (rewarded + capped interstitial) and the Remove-ads purchase. Games register with MG.register(). */
(function (root) {
  'use strict';
  var CFG = root.MG_CONFIG, U = root.MG_U, A = root.MG_AUDIO, ADS = root.MG_ADS, IAP = root.MG_IAP, PL = root.MG_PLATFORM;
  var Q = new URLSearchParams(location.search), $ = function (s) { return document.querySelector(s); };
  var INV = function () { return root.MG_INVITE || null; };
  var CS = root.MG_CLOUD || null, CLOUD = null;   // cloud save (iCloud key-value / Play Games snapshots): null unless CLOUD_SAVE_ENABLED on a native build (or the web ?cloudstub=1 test hook)
  var cloudNow = function () { if (CLOUD) CLOUD.flush(); };
  function rid() { var a = '0123456789abcdefghjkmnpqrstvwxyz', o = ''; for (var i = 0; i < 12; i++) o += a[Math.floor(Math.random() * a.length)]; return o; }
  var GAMES = [], BY = {}, S = null, session = Q.get('adgrace') === '0' ? 0 : Date.now();  // ?adgrace=0 is a test hook (skips the 3-minute grace)

  /* ---------- cosmetics catalogue (coins only; nothing changes gameplay) ---------- */
  var SHOP = {
    theme:  { label: 'Themes',  items: [['dusk', 'Dusk', 0], ['meadow', 'Meadow', 150], ['ember', 'Ember', 250], ['deep', 'Deep Sea', 250], ['paper', 'Paper Snow', 400]] },
    piece:  { label: 'Pebbles', items: [['round', 'Round', 0], ['star', 'Star', 120], ['heart', 'Heart', 160], ['flower', 'Flower', 200], ['gem', 'Gem', 300]] },
    effect: { label: 'Win burst', items: [['dot', 'Sparks', 0], ['confetti', 'Confetti', 100], ['star', 'Stars', 150], ['heart', 'Hearts', 150], ['bubble', 'Bubbles', 200]] },
    hat:    { label: 'Critter hats', items: [['none', 'No hat', 0], ['leaf', 'Leaf', 120], ['beanie', 'Beanie', 180], ['crown', 'Crown', 500]] }
  };
  var UNLOCK_COST = 150, WELCOME = 100;

  function fresh() {
    return { v: 2, coins: WELCOME, owned: { theme: { dusk: 1 }, piece: { round: 1 }, effect: { dot: 1 }, hat: { none: 1 } },
      eq: { theme: 'dusk', piece: 'round', effect: 'dot', hat: 'none' }, unlocked: {}, best: {}, plays: {},
      settings: { sfx: true, music: true, haptics: true }, ads: { day: '', rewardedToday: 0, interToday: 0, roundsSinceInter: 0, lastInterAt: 0, lastRewardAt: 0 },
      diff: {}, noAds: false, created: Date.now(), deviceId: '', cloudTs: 0, cloudHash: '', cloudSeen: false };
  }
  function load() {
    if (Q.get('reset') === '1') PL.Store.clear();
    var raw = PL.Store.read(), s = null; try { s = raw && JSON.parse(raw); } catch (e) {}
    var f = fresh(); if (!s || (s.v !== 1 && s.v !== 2)) { f.deviceId = rid(); f.cloudHash = CS ? CS.hash(f) : ''; return f; }   // untouched new install: cloudTs stays 0 until the player changes something
    // v1 saves came from pre-release test builds: keep coins/looks/unlocks, but start stats from zero
    if (s.v === 1) { s.best = {}; s.plays = {}; s.diff = {}; s.v = 2; }
    Object.keys(f).forEach(function (k) { if (s[k] == null) s[k] = f[k]; });
    ['owned', 'eq', 'settings', 'ads', 'diff'].forEach(function (k) { if (!s[k] || typeof s[k] !== 'object') s[k] = f[k]; Object.keys(f[k]).forEach(function (j) { if (s[k][j] == null) s[k][j] = f[k][j]; }); });
    if (!s.deviceId) s.deviceId = rid();
    return s;
  }
  function save() {
    if (CS) { var h = CS.hash(S); if (h !== S.cloudHash) { S.cloudHash = h; S.cloudTs = Math.max(Date.now(), (+S.cloudTs || 0) + 1); } }   // cloudTs = when the synced part last changed
    PL.Store.write(JSON.stringify(S)); if (CLOUD) CLOUD.changed();
  }
  /** a merged save arrived from the cloud (or a restore): adopt it without bumping the update time */
  function applyRemote(m, info) {
    var f = fresh(); S = m;
    Object.keys(f.eq).forEach(function (t) { if (!S.eq[t]) S.eq[t] = f.eq[t]; });
    Object.keys(f.owned).forEach(function (t) { S.owned[t] = Object.assign({}, f.owned[t], S.owned[t] || {}); });
    S.cloudHash = CS.hash(S); PL.Store.write(JSON.stringify(S));
    applyTheme(); coinsUI(false); if ($('#hub').classList.contains('on')) renderHub();
    if (info && info.fresh) toast('Progress restored');
  }
  function lowerMap() { var m = {}; GAMES.forEach(function (g) { if (g.lowerIsBetter) m[g.id] = 1; }); return m; }
  function cloudInit() {
    if (!CS) return;
    var N = root.MGNative, native = !!(N && N.isNative), auto = !!(root.MG_TEST_MODE || (root.navigator && root.navigator.webdriver)), stub = !native && Q.get('cloudstub') === '1', backend = null;
    if (CFG.CLOUD_SAVE_ENABLED === true && native && N.CloudSave && !auto) backend = CS.nativeBackend(N.CloudSave);   // real iCloud / Play Games: never in test mode
    else if (stub) backend = CS.stubBackend(null, { read: function () { return localStorage.getItem('minimuddle:cloudstub'); }, write: function (j) { localStorage.setItem('minimuddle:cloudstub', j); } });   // web test hook, local only
    if (!backend) return;
    CLOUD = CS.create({ backend: backend, getState: function () { return S; }, apply: applyRemote, lowerIsBetter: lowerMap, canApply: function () { return !run; }, debounceMs: stub ? (+Q.get('clouddebounce') || 5000) : 5000 });
    document.addEventListener('visibilitychange', function () { if (document.hidden) CLOUD.flush(); else CLOUD.sync({ why: 'resume' }); });
    if (native && N.App && N.App.addListener) { try { N.App.addListener('appStateChange', function (st) { if (st && st.isActive) CLOUD.sync({ why: 'resume' }); else CLOUD.flush(); }); } catch (e) {} }
    CLOUD.sync({ why: 'launch', force: true });
  }
  function theme() { return U.THEMES[S.eq.theme] || U.THEMES.dusk; }
  function applyTheme() {
    var t = theme(), r = document.documentElement.style;
    r.setProperty('--bg1', t.bg[0]); r.setProperty('--bg2', t.bg[1]); r.setProperty('--panel', t.panel); r.setProperty('--ink', t.ink);
    r.setProperty('--soft', t.soft); r.setProperty('--gold', t.gold); r.setProperty('--line', t.line);
    document.body.classList.toggle('light', !!t.dark);
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t.bg[0];
  }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 2200); }
  function coinsUI(bump) { $('#coins').textContent = S.coins; if (bump) { var b = $('#coinsBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }
  function addCoins(n) { S.coins = Math.max(0, S.coins + n); save(); coinsUI(true); if (n > 0) A.play('coin'); }
  function buzz(ms) { if (S.settings.haptics) PL.buzz(ms || 12); }
  function sfx(n, a) { A.play(n, a); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function isUnlocked(g) { return !g.lockCost || S.unlocked[g.id] || Q.get('unlockall') === '1'; }
  var DIFFS = ['easy', 'medium', 'hard'], DIFF_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  function gameDiff(g) {
    var q = Q.get('diff'); if (q && DIFFS.indexOf(q) >= 0) return q;
    var d = (S.diff && S.diff[g.id]) || S.lastDiff || 'medium';   // unplayed games inherit the last difficulty used
    return DIFFS.indexOf(d) >= 0 ? d : 'medium';
  }
  function setGameDiff(g, d) { if (DIFFS.indexOf(d) < 0) return; S.diff[g.id] = d; S.lastDiff = d; save(); }

  /* ---------- layered sheets ---------- */
  function openLayer(html, opt) {
    opt = opt || {};
    var v = document.createElement('div'); v.className = 'veil' + (opt.center ? ' center' : '');
    v.innerHTML = '<div class="sheet">' + (opt.noClose ? '' : '<button class="x" aria-label="Close">×</button>') + html + '</div>';
    $('#layer').appendChild(v);
    v.addEventListener('click', function (e) { if (e.target === v && !opt.modal) close(); });
    var x = v.querySelector('.x'); if (x) x.onclick = function () { sfx('soft'); close(); };
    function close() { if (v.parentNode) v.parentNode.removeChild(v); if (opt.onClose) opt.onClose(); }
    v.close = close; return v;
  }
  function closeAll() { $('#layer').innerHTML = ''; }

  /* ---------- simulated ads (web build only; labelled, no network) ---------- */
  function simAd(kind, done) {
    var d = document.createElement('div'), secs = Q.get('fastad') === '1' ? 1 : kind === 'rewarded' ? 5 : 3;
    d.className = 'adsim';
    d.innerHTML = '<span class="lbl">TEST AD · SIMULATED</span><h2>' + (kind === 'rewarded' ? 'Rewarded test ad' : 'Between-rounds test ad') + '</h2>' +
      '<p>Web test build: this stands in for a Google AdMob ' + kind + ' ad. Nothing is loaded from any network.</p><div class="cnt">' + secs + '</div>';
    // the Collect/Close button is laid out from the start (hidden) so the text doesn't jump when it appears
    var b = document.createElement('button'); b.className = 'adbtn'; b.textContent = kind === 'rewarded' ? 'Collect reward' : 'Close'; b.style.visibility = 'hidden'; b.disabled = true; d.appendChild(b);
    b.onclick = function () { if (b.disabled) return; d.remove(); done(true); };
    $('#layer').appendChild(d);
    var iv = setInterval(function () {
      secs--; d.querySelector('.cnt').textContent = Math.max(0, secs);
      if (secs <= 0) { clearInterval(iv); b.style.visibility = 'visible'; b.disabled = false; }
    }, 1000);
    if (kind === 'rewarded') { var sk = document.createElement('button'); sk.textContent = 'Skip (no reward)'; sk.style.cssText = 'position:absolute;bottom:calc(var(--sb) + 24px);background:transparent;color:#aaa'; sk.onclick = function () { clearInterval(iv); d.remove(); done(false); }; d.appendChild(sk); }
  }
  /* iOS only, ads live: Apple's tracking question, asked once after a short explainer (never before). */
  function ensureATT(cb) {
    if (ADS.mode !== 'live' || PL.os !== 'ios' || S.settings.attAsked) return cb();
    ADS.start().then(function () {
      if (!ADS.attPending) return cb();
      var v = openLayer('<h2>A quick question</h2><p class="sub">' + esc(CFG.brand) + ' is free thanks to ads. Next, your iPhone asks whether ads may use your device\'s advertising ID to be more relevant. Every game, coin and reward works the same whichever you choose.</p><button class="btn" id="attOk">Continue</button>', { center: true, modal: true, noClose: true });
      v.querySelector('#attOk').onclick = function () { v.close(); S.settings.attAsked = true; save(); ADS.requestTracking().then(function () { cb(); }); };
    });
  }
  function rewardedOK() { return ADS.available() && ADS.policy.canRewarded(S.ads, Date.now()); }
  function watchRewarded(cb) {
    if (!rewardedOK()) { toast('No more reward videos today'); return; }
    if (ADS.mode === 'live' && PL.os === 'ios' && !S.settings.attAsked) return ensureATT(function () { watchRewarded(cb); });
    A.music(false);
    ADS.showRewarded(function (res) { simAd('rewarded', res); }, function (why) { toast(why === 'consent' ? 'Ads are off in your privacy choices' : 'No video ready, try again soon'); })
      .then(function (ok) { if (ok) { ADS.policy.noteRewarded(S.ads, Date.now()); save(); cb(); } });
  }
  function maybeInterstitial(next) {
    if (Q.get('noads') === '1' || !ADS.available() || !ADS.policy.canInterstitial(S.ads, Date.now(), session, S.noAds)) return next();
    ADS.showInterstitial(function (res) { simAd('interstitial', res); }).then(function (shown) { if (shown) { ADS.policy.noteInterstitial(S.ads, Date.now()); save(); } next(); });
  }

  /* ---------- hub ---------- */
  var filter = 'all';
  function renderHub() {
    $('#brand').textContent = CFG.brand; $('#tagline').textContent = CFG.tagline; document.title = CFG.brand;
    coinsUI(); var grid = $('#grid'); grid.innerHTML = '';
    GAMES.filter(function (g) { return filter === 'all' || (filter === 'duo' ? !!g.duo : true); }).forEach(function (g) {
      var b = document.createElement('button'), lk = !isUnlocked(g);
      b.className = 'card' + (lk ? ' locked' : ''); b.dataset.id = g.id;
      b.innerHTML = '<canvas></canvas><div class="badges">' + (g.duo ? '<span class="badge duo">2P ' + (g.duo === 'split' ? 'face-off' : 'turns') + '</span>' : '<span class="badge">Solo</span>') + '</div>' +
        (lk ? '<span class="lock"><i class="coin"></i>' + g.lockCost + '</span>' : '') + '<h3>' + esc(g.name) + '</h3><p>' + esc(g.tagline) + '</p>';
      grid.appendChild(b); drawIcon(b.querySelector('canvas'), g);
      b.onclick = function () { A.unlock(); sfx('tap'); openGame(g); };
    });
    $('#foot').textContent = CFG.brand + ' ' + CFG.version + (CFG.build ? ' (' + CFG.build + ')' : '') + ' · ' + CFG.publisher + (ADS.simulated ? ' · web test build (ads and purchases are simulated)' : '');
  }
  function drawIcon(cv, g) {
    var s = 160, d = Math.min(2, root.devicePixelRatio || 1); cv.width = s * d; cv.height = s * d;
    var c = cv.getContext('2d'); c.scale(d, d); var t = theme();
    var gr = c.createLinearGradient(0, 0, s, s); gr.addColorStop(0, g.color || '#5A4BA0'); gr.addColorStop(1, U.shade(g.color || '#5A4BA0', -40)); c.fillStyle = gr; c.fillRect(0, 0, s, s);
    try { g.icon(c, s, { theme: t, piece: S.eq.piece, hat: S.eq.hat }); } catch (e) { console.error(e); }
  }

  function openGame(g) {
    if (!isUnlocked(g)) return openUnlock(g);
    var best = S.best[g.id], plays = S.plays[g.id] || 0;
    var soloLabel = g.solo === 'cpu' ? '1 Player <small>vs computer</small>' : '1 Player <small>' + esc(g.soloNote || 'beat your best') + '</small>';
    var curD = g.solo === 'cpu' ? gameDiff(g) : null;
    var diffHtml = g.solo === 'cpu' ? '<p class="diff-label">Computer difficulty</p><div class="diffpick" role="radiogroup" aria-label="Computer difficulty">' +
      DIFFS.map(function (d) { return '<button type="button" class="diffbtn' + (d === curD ? ' on' : '') + '" data-d="' + d + '" role="radio" aria-checked="' + (d === curD) + '">' + DIFF_LABEL[d] + '</button>'; }).join('') + '</div>' : '';
    var html = '<h2>' + esc(g.name) + '</h2><p class="sub">' + esc(g.tagline) + '</p><ul class="rules">' + g.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<div class="best"><div>Best<b>' + (best != null ? esc(g.bestFmt ? g.bestFmt(best) : best) : '–') + '</b></div><div>Played<b>' + plays + '</b></div></div>' +
      diffHtml +
      '<div class="row"><button class="btn p1" id="goSolo"><span class="stack">' + soloLabel + '</span></button>' +
      (g.duo ? '<button class="btn duo" id="goDuo"><span class="stack">2 Players <small>' + (g.duo === 'split' ? 'face to face' : 'take turns') + '</small></span></button>' : '') + '</div>' +
      (g.duo ? '<p class="mode-note">' + (g.duo === 'split' ? 'Lay the phone flat between you. Each player gets one half of the screen.' : (g.duoNote || 'Pass the phone back and forth, one move at a time.')) + '</p>' : '');
    var v = openLayer(html);
    v.querySelectorAll('.diffbtn').forEach(function (b) { b.onclick = function () { setGameDiff(g, b.dataset.d); curD = b.dataset.d; v.querySelectorAll('.diffbtn').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); sfx('soft'); }; });
    v.querySelector('#goSolo').onclick = function () { v.close(); start(g, 'solo'); };
    var d = v.querySelector('#goDuo'); if (d) d.onclick = function () { v.close(); start(g, 'duo'); };
  }
  function openUnlock(g) {
    var can = S.coins >= g.lockCost;
    var v = openLayer('<h2>' + esc(g.name) + '</h2><p class="sub">' + esc(g.tagline) + '</p><ul class="rules">' + g.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<button class="btn" id="unC"' + (can ? '' : ' style="opacity:.5"') + '><i class="coin"></i> Unlock for ' + g.lockCost + '</button>' +
      (rewardedOK() ? '<button class="btn ad" id="unA">▶ Watch a short video to unlock</button>' : '') +
      '<p class="mode-note">Coins come from playing any game. Every game can be unlocked for free.</p>');
    v.querySelector('#unC').onclick = function () {
      if (S.coins < g.lockCost) { sfx('bad'); toast('You need ' + (g.lockCost - S.coins) + ' more coins'); return; }
      addCoins(-g.lockCost); done();
    };
    var a = v.querySelector('#unA'); if (a) a.onclick = function () { watchRewarded(done); };
    function done() { S.unlocked[g.id] = 1; save(); cloudNow(); sfx('win'); toast(g.name + ' unlocked!'); v.close(); renderHub(); openGame(g); }
  }

  /* ---------- shop ---------- */
  function openShop(tab) {
    tab = tab || 'theme';
    var cat = SHOP[tab];
    var html = '<h2>Shop</h2><p class="sub">Looks only. Nothing here changes how a game plays or scores.</p><div class="tabs">' +
      Object.keys(SHOP).map(function (k) { return '<button data-t="' + k + '"' + (k === tab ? ' class="on"' : '') + '>' + SHOP[k].label + '</button>'; }).join('') + '</div><div class="items">' +
      cat.items.map(function (it) { var own = S.owned[tab][it[0]], eq = S.eq[tab] === it[0];
        return '<button class="item' + (eq ? ' eq' : '') + '" data-i="' + it[0] + '"><canvas></canvas>' + esc(it[1]) +
          (own ? '<div class="tagx">' + (eq ? 'Equipped' : 'Tap to use') + '</div>' : '<div class="price"><i class="coin"></i>' + it[2] + '</div>') + '</button>'; }).join('') + '</div>' +
      (IAP.visible() ? '<div class="iapbox"><h3>Remove ads</h3><p>' + (S.noAds ? 'Thank you! Between-round ads are off. Reward videos stay optional.' : 'One-time purchase. Turns off the between-round ads for good. Reward videos stay optional.') + '</p>' +
        (S.noAds ? '' : '<button class="btn" id="buyNoAds">Remove ads · ' + esc(IAP.price() || '') + '</button>') + (IAP.simulated ? '<p class="note">Web test build: purchases are simulated and nothing is ever charged.</p>' : '') + '</div>' : '') +
      '<p class="note">Coins: ' + S.coins + '</p>';
    var v = openLayer(html);
    v.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { sfx('soft'); v.close(); openShop(b.dataset.t); }; });
    v.querySelectorAll('.item').forEach(function (b) {
      var id = b.dataset.i, it = cat.items.filter(function (x) { return x[0] === id; })[0];
      drawSwatch(b.querySelector('canvas'), tab, id);
      b.onclick = function () {
        if (!S.owned[tab][id]) { if (S.coins < it[2]) { sfx('bad'); toast('You need ' + (it[2] - S.coins) + ' more coins'); return; } addCoins(-it[2]); S.owned[tab][id] = 1; sfx('win'); }
        else sfx('tap');
        S.eq[tab] = id; save(); cloudNow(); if (tab === 'theme') applyTheme(); renderHub(); v.close(); openShop(tab);
      };
    });
    var bn = v.querySelector('#buyNoAds'); if (bn) bn.onclick = function () {
      IAP.buy(function (res) {
        var c = openLayer('<h2>Test purchase</h2><p class="sub">This is the web test build. In the app, the App Store or Google Play would ask you to confirm. Nothing is charged here.</p><div class="row"><button class="btn ghost" id="no">Cancel</button><button class="btn" id="yes">Simulate purchase</button></div>', { center: true, modal: true, noClose: true });
        c.querySelector('#yes').onclick = function () { c.close(); res(true); }; c.querySelector('#no').onclick = function () { c.close(); res(false); };
      }).then(function (r) { if (r.ok) { S.noAds = true; save(); cloudNow(); sfx('win'); toast('Ads removed. Thank you!'); v.close(); openShop(tab); } else if (!r.cancelled) toast('Purchase not available right now'); });
    };
  }
  function drawSwatch(cv, tab, id) {
    var s = 90, d = 2; cv.width = s * d; cv.height = s * d; var c = cv.getContext('2d'); c.scale(d, d);
    if (tab === 'theme') { var t = U.THEMES[id]; U.bg(c, s, s, t); U.piece(c, 'round', s * .35, s * .55, 13, U.P1); U.piece(c, 'round', s * .65, s * .45, 13, U.P2); return; }
    U.bg(c, s, s, theme());
    if (tab === 'piece') { U.piece(c, id, s / 2, s / 2, 24, U.P1); }
    else if (tab === 'effect') { var P = U.Particles(); P.burst(s / 2, s / 2, [U.P1, U.P2, '#FFC94A', '#9B8CFF'], 22, 70, id); for (var i = 0; i < 18; i++) P.update(.016); P.draw(c); }
    else if (tab === 'hat') { U.blob(c, s / 2, s * .58, 24, '#F7A541', 'happy', { hat: id === 'none' ? null : id }); }
  }

  /* ---------- settings ---------- */
  function openSettings() {
    var sw = function (k, label) { return '<div class="set">' + label + '<button class="sw' + (S.settings[k] ? ' on' : '') + '" data-k="' + k + '" aria-label="' + label + '"></button></div>'; };
    var L = CFG.legalUrl;
    var html = '<h2>Settings</h2>' + sw('sfx', 'Sound effects') + sw('music', 'Music') + sw('haptics', 'Vibration') +
      '<div class="links"><a href="' + L + 'privacy" target="_blank" rel="noopener">Privacy policy</a><a href="' + L + 'terms" target="_blank" rel="noopener">Terms</a>' +
      '<a href="mailto:' + CFG.supportEmail + '">Contact ' + CFG.publisher + '</a>' + (IAP.visible() || CLOUD ? '<button id="restore">Restore purchases</button>' : '') +
      (ADS.privacyRequired ? '<button id="privacy">Ad privacy choices</button>' : '') + (INV() && INV().on() ? '<button id="inviteBtn">Invite a friend</button>' : '') + '<button id="resetBtn">Reset progress</button></div>' +
      '<p class="note">' + CFG.brand + ' ' + CFG.version + (CFG.build ? ' (' + CFG.build + ')' : '') + ' · © ' + new Date().getFullYear() + ' ' + CFG.publisher + '<br>Plays fully offline. No account, no sign-up.' + (CLOUD ? '<br>' + (PL.os === 'ios' ? 'Progress is backed up to your iCloud.' : PL.os === 'android' ? 'Progress is backed up to your Google Play Games account.' : 'Progress backup (test).') + ' We cannot see it.' : '') + (ADS.simulated ? '<br>Web test build: ads and purchases are simulated.' : '') + '</p>';
    var v = openLayer(html);
    v.querySelectorAll('.sw').forEach(function (b) { b.onclick = function () { var k = b.dataset.k; S.settings[k] = !S.settings[k]; save(); b.classList.toggle('on', S.settings[k]); A.set(k, S.settings[k]); if (k === 'music' && S.settings.music) A.music(true); sfx('tap'); }; });
    var r = v.querySelector('#restore'); if (r) r.onclick = function () {
      // Restore purchases (RevenueCat, keyless/off by default) re-grants remove-ads from the store, then pulls the cloud backup when it is on
      var got = false;
      IAP.restore().then(function (own) { if (own) { got = true; S.noAds = true; save(); cloudNow(); } return CLOUD ? CLOUD.sync({ why: 'manual', force: true }) : null; }).then(function (cr) {
        if (cr && cr.merged && cr.changed) toast(cr.fresh ? 'Progress restored' : 'Progress synced'); else if (got) toast('Purchase restored');
        else if (!IAP.visible()) toast(CLOUD ? 'Backup is up to date' : 'Nothing to restore'); else toast(IAP.simulated ? 'Web test build: nothing to restore' : 'No purchase found'); });
    };
    // Native app: show the offline in-app copy (legal/app, bundled by tools/bundle-legal.sh) with the online link above it.
    if (PL.native) v.querySelectorAll('.links a[target]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); var pg = /terms/.test(a.href) ? 'terms' : 'privacy';
      openLayer('<h2>' + a.textContent + '</h2><p class="sub"><a href="' + a.href + '" target="_blank" rel="noopener">Open the online version</a></p><iframe class="legal" src="legal/' + pg + '.html" title="' + a.textContent + '"></iframe>'); }; });
    var p = v.querySelector('#privacy'); if (p) p.onclick = function () { ADS.showPrivacyOptions(); };
    var ib = v.querySelector('#inviteBtn'); if (ib) ib.onclick = function () { sfx('tap'); v.close(); INV().open(); };
    v.querySelector('#resetBtn').onclick = function () {
      var c = openLayer('<h2>Reset progress?</h2><p class="sub">Coins, unlocks, cosmetics and best scores on this device' + (CLOUD ? ' and in your backup' : '') + ' will be deleted. A Remove-ads purchase can be restored afterwards.</p><div class="row"><button class="btn ghost" id="no">Keep</button><button class="btn p1" id="yes">Reset</button></div>', { center: true });
      c.querySelector('#no').onclick = c.close; c.querySelector('#yes').onclick = function () { PL.Store.clear(); if (INV()) INV().reset(); S = fresh(); S.deviceId = rid(); save(); cloudNow(); applyTheme(); closeAll(); renderHub(); toast('Progress reset'); };
    };
  }

  /* ---------- play loop ---------- */
  var cv, g2, run = null, lastT = 0, pointers = {};
  function sizeCanvas() {
    var d = Math.min(3, root.devicePixelRatio || 1), w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); run && (run.fit = fit(w, h)); return d;
  }
  function fit(w, h) { var s = Math.min(w / run.W, h / run.H); return { s: s, ox: (w - run.W * s) / 2, oy: (h - run.H * s) / 2 }; }
  function safe() { var e = $('#safe'), cs = getComputedStyle(e); return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 }; }

  function start(g, mode) {
    closeAll(); A.music(false);
    $('#hub').classList.remove('on'); $('#play').classList.add('on');
    $('#pauseBtn').classList.toggle('mid', mode === 'duo' && g.duo === 'split');
    var sf = safe();
    var diff = (mode === 'solo' && g.solo === 'cpu') ? gameDiff(g) : null;
    if (diff && !Q.get('diff')) { S.diff[g.id] = diff; S.lastDiff = diff; }
    run = { g: g, mode: mode, diff: diff, W: cv.clientWidth || innerWidth, H: cv.clientHeight || innerHeight, cd: g.countdown === false ? 0 : 3.2, paused: false, ended: false, continued: false, t: 0, P: U.Particles() };
    var seed = Q.get('seed') ? +Q.get('seed') : (Math.random() * 1e9) | 0;
    var api = {
      W: run.W, H: run.H, mode: mode, duo: mode === 'duo', diff: diff, diffN: diff === 'hard' ? 2 : diff === 'easy' ? 0 : 1,
      safeTop: Math.max(sf.top, 8), safeBottom: Math.max(sf.bottom, 8),
      theme: theme(), piece: S.eq.piece, hat: S.eq.hat === 'none' ? null : S.eq.hat, effect: S.eq.effect,
      rng: U.rng(seed), sfx: sfx, buzz: buzz, P: run.P,
      celebrate: function (x, y, c) { run.P.burst(x, y, c || [U.P1, U.P2, '#FFC94A', '#9B8CFF', '#fff'], 36, 260, S.eq.effect === 'dot' ? 'dot' : S.eq.effect); },
      best: S.best[g.id], end: function (res) { finish(res); }
    };
    run.api = api; run.inst = g.create(api); sizeCanvas();
    if (run.inst.start) run.inst.start();
    lastT = performance.now(); pointers = {};
    if (!start._loop) { start._loop = true; requestAnimationFrame(loop); }
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (!run) return;
    var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (!run.paused) {
      if (run.cd > 0) { var before = Math.ceil(run.cd); run.cd -= dt; var after = Math.ceil(run.cd); if (after !== before && before <= 3) sfx('count', after <= 0); }
      else run.inst.update && run.inst.update(dt);
      run.t += dt; run.P.update(dt);
    }
    var vw = cv.clientWidth || innerWidth, vh = cv.clientHeight || innerHeight, d = cv.width / vw, f = run.fit || (run.fit = fit(vw, vh));
    g2.setTransform(d, 0, 0, d, 0, 0); g2.fillStyle = theme().bg[0]; g2.fillRect(0, 0, vw, vh);
    g2.setTransform(d * f.s, 0, 0, d * f.s, d * f.ox, d * f.oy);
    U.bg(g2, run.W, run.H, theme());
    try { run.inst.draw(g2); } catch (e) { console.error(e); }
    run.P.draw(g2);
    if (run.cd > 0) drawCountdown(g2);
    if (run.flash && run.ended) drawFlash(g2, dt);
  }
  function flashText(res, mode) {
    if (res.winner === 0) return mode === 'duo' ? 'Draw!' : res.title || 'Draw!';
    if (mode === 'duo') return res.winner ? 'Player ' + res.winner + ' wins!' : res.title || 'Done!';
    if (res.winner === 1) return 'You win!'; if (res.winner === 2) return 'Computer wins';
    return res.title || 'Done!';
  }
  function drawFlash(g, dt) {
    var F = run.flash, W = run.W, H = run.H; F.t += dt || 0;
    var a = Math.max(0, 1 - F.t * 1.4), txt = flashText(F.res, run.mode), w = F.res.winner;
    var col = w === 1 ? U.P1 : w === 2 ? U.P2 : '#FFC94A', sc = 1 + Math.max(0, .35 - F.t) * 1.2;
    if (a > 0) { g.globalAlpha = a * .32; g.fillStyle = col; if (F.split && (w === 1 || w === 2)) g.fillRect(0, w === 1 ? H / 2 : 0, W, H / 2); else g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    var one = function (y, rot) { g.save(); g.translate(W / 2, y); if (rot) g.rotate(Math.PI); g.scale(sc, sc); g.fillStyle = 'rgba(14,8,36,.78)'; g.font = U.font(38, 900); var tw = g.measureText(txt).width; U.rr(g, -tw / 2 - 24, -34, tw + 48, 68, 34); g.fill(); U.text(g, txt, 0, 0, 38, '#fff', 'center', 900); g.restore(); };
    g.globalAlpha = U.clamp(2.2 - F.t * 1.5, 0, 1); if (F.split) { one(H * .72, false); one(H * .28, true); } else one(H * .5, false); g.globalAlpha = 1;
  }
  function drawCountdown(g) {
    var n = Math.ceil(run.cd), W = run.W, H = run.H, k = run.cd % 1, lbl = n > 3 ? '' : n <= 0 ? 'Go!' : String(n);
    if (n > 3) return;
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, W, H);
    var sz = 90 * (0.8 + 0.4 * k);
    var flip = run.mode === 'duo' && run.g.duo === 'split';
    var disc = function (y) { g.fillStyle = 'rgba(14,8,36,.82)'; U.circle(g, W / 2, y, 70); g.fill(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; g.stroke(); };
    if (flip) { disc(H * .25); disc(H * .75); } else disc(H / 2);
    if (flip) { U.textFlip(g, lbl, W / 2, H * .25, sz, '#fff', true, 900); U.text(g, lbl, W / 2, H * .75, sz, '#fff', 'center', 900); }
    else U.text(g, lbl, W / 2, H / 2, sz, '#fff', 'center', 900);
  }
  function toLocal(e) {
    // client px -> canvas CSS px (handles a CSS-scaled host page / iframe frame), then -> game units
    var r = cv.getBoundingClientRect(), cw = cv.clientWidth || innerWidth, ch = cv.clientHeight || innerHeight, f = run.fit;
    var kx = r.width ? cw / r.width : 1, ky = r.height ? ch / r.height : 1;
    return { x: ((e.clientX - r.left) * kx - f.ox) / f.s, y: ((e.clientY - r.top) * ky - f.oy) / f.s };
  }
  function bindInput() {
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); A.unlock(); if (!run || run.paused || run.cd > 0 || run.ended) return; var p = toLocal(e); pointers[e.pointerId] = 1; try { cv.setPointerCapture(e.pointerId); } catch (x) {} run.inst.down && run.inst.down(e.pointerId, p.x, p.y); });
    cv.addEventListener('pointermove', function (e) { if (!run || run.paused) return; if (!pointers[e.pointerId]) { if (e.pointerType === 'mouse' && run.inst.hover && run.cd <= 0 && !run.ended) { var hp = toLocal(e); run.inst.hover(hp.x, hp.y); } return; } var p = toLocal(e); run.inst.move && run.inst.move(e.pointerId, p.x, p.y); });
    var up = function (e) { if (!run || !pointers[e.pointerId]) return; delete pointers[e.pointerId]; var p = toLocal(e); run.inst.up && run.inst.up(e.pointerId, p.x, p.y); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    var pb = $('#pauseBtn'), holdT = null;
    pb.onclick = function () { if (!run || run.ended || pb.classList.contains('mid')) return; sfx('soft'); pause(); };
    // split-screen: hold to pause so a stray thumb near the corner can't pause the match
    var holdEnd = function () { clearTimeout(holdT); holdT = null; pb.classList.remove('holding'); };
    pb.addEventListener('pointerdown', function (e) { if (!pb.classList.contains('mid') || !run || run.ended) return; e.preventDefault(); holdEnd(); pb.classList.add('holding'); holdT = setTimeout(function () { holdEnd(); if (run && !run.ended && !run.paused) { sfx('soft'); pause(); } }, 450); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (k) { pb.addEventListener(k, holdEnd); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && run && !run.ended && !run.paused) pause(); });
  }
  function pause() {
    run.paused = true;
    var v = openLayer('<h2>Paused</h2><p class="sub">' + esc(run.g.name) + '</p><button class="btn" id="res">Resume</button><div class="row"><button class="btn ghost" id="rst">Restart</button><button class="btn ghost" id="quit">Menu</button></div>', { center: true, modal: true, noClose: true });
    v.querySelector('#res').onclick = function () { v.close(); run.paused = false; lastT = performance.now(); };
    v.querySelector('#rst').onclick = function () { v.close(); start(run.g, run.mode); };
    v.querySelector('#quit').onclick = function () { v.close(); toHub(); };
  }
  function toHub() { run = null; $('#play').classList.remove('on'); $('#hub').classList.add('on'); closeAll(); renderHub(); if (S.settings.music) A.music(true); if (INV()) INV().onHub(); if (CLOUD) CLOUD.onHub(); }

  /* ---------- results ---------- */
  function finish(res) {
    if (!run || run.ended) return;
    run.ended = true; var g = run.g, mode = run.mode, solo = mode === 'solo';
    var newBest = false;
    if (res.score != null && solo) { var b = S.best[g.id], better = b == null || (g.lowerIsBetter ? res.score < b : res.score > b); if (better) { S.best[g.id] = res.score; newBest = b != null || res.score > 0; } }
    var coins = res.coins != null ? res.coins : solo ? (res.winner === 1 ? 30 : res.winner === 0 ? 15 : 10) : 20;
    if (solo && res.winner === 1 && run.diff === 'hard') coins += 10;   // cosmetic-only bonus
    coins = Math.max(0, Math.min(60, Math.round(coins)));
    // one play = one round for the ad pacing, even if a rewarded continue lets it end twice
    if (!run.counted) { run.counted = true; S.plays[g.id] = (S.plays[g.id] || 0) + 1; ADS.policy.noteRound(S.ads); if (solo && INV()) INV().playUnit(); }
    save(); cloudNow();   // a finished round: back up progress now
    if (res.winner === 1 || (solo && newBest) || (!solo && res.winner)) sfx('win'); else if (solo && res.winner === 2) sfx('lose');
    if (!g.ownFlash) run.flash = { res: res, t: 0, split: mode === 'duo' && g.duo === 'split' };   // instant win flash while results come in
    var r = run;
    setTimeout(function () { if (run !== r) return; ensureATT(function () { showResults(res, coins, newBest); }); }, res.delay != null ? res.delay : 900);
  }
  function showResults(res, coins, newBest) {
    var g = run.g, mode = run.mode, solo = mode === 'solo', split = !solo && g.duo === 'split';
    var title = res.title || (solo ? (res.winner === 1 ? 'You win!' : res.winner === 2 ? 'Computer wins' : res.winner === 0 ? 'Draw!' : 'Nice round!') : res.winner === 1 ? 'Player 1 wins!' : res.winner === 2 ? 'Player 2 wins!' : 'Draw!');
    var col = !solo && res.winner === 2 ? 'var(--p2)' : !solo && res.winner === 1 ? 'var(--p1)' : 'var(--ink)';
    var canCont = solo && res.canContinue && !run.continued && rewardedOK();
    var canDouble = coins > 0 && rewardedOK();
    var html = '<div class="res">' + (split ? '<div class="flipcopy" style="color:' + col + '">' + esc(title) + '</div>' : '') +
      '<div class="big" style="color:' + col + '">' + esc(title) + '</div><p class="sub">' + esc(res.detail || '') + (newBest ? '<span class="nb">NEW BEST</span>' : '') + '</p>' +
      '<div class="earn"><i class="coin"></i>+<span id="earnN">' + coins + '</span></div>' +
      (canCont ? '<button class="btn ad" id="cont">▶ Watch a video to continue</button>' : '') +
      (canDouble ? '<button class="btn ad" id="dbl" style="' + (canCont ? 'background:rgba(255,201,74,.25);color:var(--ink)' : '') + '">▶ Watch a video: double to ' + coins * 2 + '</button>' : '') +
      '<div class="row"><button class="btn ghost" id="menu">Menu</button><button class="btn ' + (solo ? 'p1' : 'duo') + '" id="again">' + (solo ? 'Play again' : 'Rematch') + '</button></div></div>';
    var granted = false;
    function grant(n) { if (granted) return; granted = true; addCoins(n); }
    var v = openLayer(html, { center: true, modal: true, noClose: true });
    var c = v.querySelector('#cont'); if (c) c.onclick = function () { watchRewarded(function () { run.continued = true; run.ended = false; run.flash = null; v.close(); run.inst.onContinue && run.inst.onContinue(); }); };
    var d = v.querySelector('#dbl'); if (d) d.onclick = function () { watchRewarded(function () { v.querySelector('#earnN').textContent = coins * 2; d.remove(); grant(coins * 2); }); };
    v.querySelector('#again').onclick = function () { grant(coins); sfx('tap'); v.close(); var gg = run.g, mm = run.mode; maybeInterstitial(function () { start(gg, mm); }); };
    v.querySelector('#menu').onclick = function () { grant(coins); sfx('soft'); v.close(); maybeInterstitial(toHub); };
  }

  /* ---------- boot ---------- */
  var MG = {
    U: U, games: GAMES, logic: {},
    defs: GAMES,
    register: function (def) { if (def.batch === 2 && !(CFG.features.batch2 || /[?&]batch2=1/.test(location.search))) return; GAMES.push(def); BY[def.id] = def; },
    state: function () { return S; }, cloud: function () { return CLOUD; }, save: save, run: function () { return run; },
    ui: { openLayer: function (h, o) { return openLayer(h, o); }, toast: function (m) { toast(m); }, addCoins: function (n) { addCoins(n); }, esc: function (x) { return esc(x); }, closeAll: function () { closeAll(); } },
    open: function (id, mode, d) { if (d) setGameDiff(BY[id], d); start(BY[id], mode || 'solo'); }, hub: toHub, shop: openShop, settings: openSettings, card: function (id) { openGame(BY[id]); },
    boot: function () {
      PL.Store.whenReady(function () {
        S = load();
        if (Q.get('coins')) S.coins = +Q.get('coins');
        save(); applyTheme();
        A.set('sfx', S.settings.sfx); A.set('music', false); on();
        cv = $('#cv'); g2 = cv.getContext('2d'); bindInput();
        addEventListener('resize', function () { if (run) sizeCanvas(); });
        document.querySelectorAll('#filters button').forEach(function (b) { b.onclick = function () { filter = b.dataset.f; document.querySelectorAll('#filters button').forEach(function (x) { x.classList.toggle('on', x === b); }); sfx('soft'); renderHub(); }; });
        $('#shopBtn').onclick = function () { A.unlock(); sfx('tap'); openShop(); };
        $('#setBtn').onclick = function () { A.unlock(); sfx('tap'); openSettings(); };
        $('#coinsBtn').onclick = function () { A.unlock(); sfx('tap'); openShop(); };
        document.addEventListener('pointerdown', function first() { document.removeEventListener('pointerdown', first); A.unlock(); A.set('music', S.settings.music); if (S.settings.music && !run) A.music(true); }, { once: true });
        renderHub();
        ADS.start(); IAP.onChange = function (own) { if (own) { S.noAds = true; save(); cloudNow(); } }; IAP.init();
        var N = root.MGNative; if (N && N.isNative) { try { N.SplashScreen.hide(); N.App.addListener('backButton', function () { if ($('#layer').children.length) { var vv = $('#layer').lastChild; if (vv.close && !vv.querySelector('#again')) vv.close(); } else if (run && !run.ended) pause(); else if (run) toHub(); else N.App.minimizeApp(); }); } catch (e) {} }
        if (INV()) INV().init(MG);   // invite-a-friend: no-op unless features.referrals is on
        cloudInit();   // cloud save: no-op unless CLOUD_SAVE_ENABLED on a native build
        if (Q.get('game')) start(BY[Q.get('game')], Q.get('mode') || 'solo');
        root.__MG_READY = true;
      });
      function on() {}
    }
  };
  root.MG = MG;
})(typeof self !== 'undefined' ? self : this);
