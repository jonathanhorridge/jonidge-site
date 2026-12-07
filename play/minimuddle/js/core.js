/* App shell shared by every minigame: hub, game sheet, play loop, countdown, pause, results, coins, cosmetics shop,
 * settings, sound, ads (rewarded + capped interstitial) and the Remove-ads purchase. Games register with MG.register(). */
(function (root) {
  'use strict';
  var CFG = root.MG_CONFIG, U = root.MG_U, A = root.MG_AUDIO, ADS = root.MG_ADS, IAP = root.MG_IAP, PL = root.MG_PLATFORM;
  var META = root.MG_META, JU = root.MG_JUICE, ACH = root.MG_ACH, PARTY = root.MG_PARTY;
  // URL test hooks (?coins ?unlockall ?reset ?noads ?seed ?day ...) work only on a local dev server or a file:// copy, never on
  // jonidge.com and never inside the native app (Capacitor serves it from https://localhost, so native is excluded explicitly).
  var LOCALDEV = (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname || '') || location.protocol === 'file:') && !(root.MGNative && root.MGNative.isNative);
  var Q = new URLSearchParams(LOCALDEV ? location.search : ''), $ = function (s) { return document.querySelector(s); };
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
  // earned hats: never for sale, they come from stars and daily stickers (listed after the coin hats, price = null)
  META.REWARD_HATS.forEach(function (h) { SHOP.hat.items.push([h.id, h.name, null, h]); });
  var UNLOCK_COST = 150, WELCOME = 100;

  function fresh() {
    return { v: 2, coins: WELCOME, owned: { theme: { dusk: 1 }, piece: { round: 1 }, effect: { dot: 1 }, hat: { none: 1 } },
      eq: { theme: 'dusk', piece: 'round', effect: 'dot', hat: 'none' }, unlocked: {}, best: {}, plays: {},
      settings: { sfx: true, music: true, haptics: true, sfxVol: 0.8, musicVol: 0.6 }, ads: { day: '', rewardedToday: 0, interToday: 0, roundsSinceInter: 0, lastInterAt: 0, lastRewardAt: 0 },
      diff: {}, noAds: false, created: Date.now(), deviceId: '', cloudTs: 0, cloudHash: '', cloudSeen: false,
      stars: {}, stickers: {}, streak: { n: 0, best: 0, last: '', lastAt: 0 }, daily: { day: '', i: 0, pts: [], scores: [], complete: false, best: 0 }, dailyDone: 0, hinted: {}, tips: {}, gmode: {}, hardRun: {}, ach: {}, stat: {} };
  }
  function load() {
    if (Q.get('reset') === '1') PL.Store.clear();
    var raw = PL.Store.read(), s = null; try { s = raw && JSON.parse(raw); } catch (e) {}
    var f = fresh(); if (!s || (s.v !== 1 && s.v !== 2)) { f.deviceId = rid(); f.cloudHash = CS ? CS.hash(f) : ''; return f; }   // untouched new install: cloudTs stays 0 until the player changes something
    // v1 saves came from pre-release test builds: keep coins/looks/unlocks, but start stats from zero
    if (s.v === 1) { s.best = {}; s.plays = {}; s.diff = {}; s.v = 2; }
    if (!s.stars || typeof s.stars !== 'object') s.stars = META.starsFromBests(s.best || {});   // saves from before stars: credit the bests they already have
    if (!s.hinted || typeof s.hinted !== 'object') { s.hinted = {}; Object.keys(s.plays || {}).forEach(function (id) { if (s.plays[id] > 0) s.hinted[id] = 1; }); }   // no first-play hint for games already played
    Object.keys(f).forEach(function (k) { if (s[k] == null) s[k] = f[k]; });
    ['owned', 'eq', 'settings', 'ads', 'diff', 'streak', 'daily'].forEach(function (k) { if (!s[k] || typeof s[k] !== 'object') s[k] = f[k]; Object.keys(f[k]).forEach(function (j) { if (s[k][j] == null) s[k][j] = f[k][j]; }); });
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
  function lowerMap() { var m = {}; GAMES.forEach(function (g) { if (g.lowerIsBetter) { m[g.id] = 1; (g.modes || []).forEach(function (x) { m[g.id + ':' + x.id] = 1; }); } }); return m; }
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
    document.body.classList.toggle('light', !!t.dark); U.light = !!t.dark;
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t.bg[0];
  }
  /** reduced motion: the player's own switch wins, else the system setting */
  function reducedMotion() { if (S && S.settings.reduceMotion != null) return !!S.settings.reduceMotion; return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  /** accessibility looks: body.rm (no animation) and body.cb (colour-blind palette: blue/orange player colours + markers) */
  function applyA11y() { document.body.classList.toggle('rm', reducedMotion()); document.body.classList.toggle('cb', !!S.settings.cb); document.body.classList.toggle('xltext', (S.settings.textScale || 1) >= 1.2); U.setPalette(!!S.settings.cb); var r = document.documentElement.style; r.setProperty('--p1', U.P1); r.setProperty('--p2', U.P2); r.setProperty('--ts', String(S.settings.textScale || 1)); if (run) run.reduced = reducedMotion(); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 2200); }
  function coinsUI(bump) { $('#coins').textContent = META.short(S.coins); $('#coinsBtn').setAttribute('aria-label', S.coins + ' coins'); if (bump) { var b = $('#coinsBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }
  function addCoins(n) { S.coins = Math.max(0, S.coins + n); save(); coinsUI(true); if (n > 0) A.play('coin'); }
  function haptic(kind) { if (S.settings.haptics && PL.haptic) PL.haptic(kind); if (run) run.haptics = (run.haptics || 0) + 1; }
  function buzz(ms) { haptic(JU.gradeFor(ms)); }   // legacy api.buzz(ms) -> graded haptics
  function sfx(n, a) { A.play(n, a); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function unlockCost(g) { return META.unlockCost(g, Object.keys(S.unlocked || {}).length); }   // the first locked games are cheaper (50, 80, 120)
  function isUnlocked(g) { return !g.lockCost || S.unlocked[g.id] || Q.get('unlockall') === '1'; }
  var DIFFS = ['easy', 'medium', 'hard'], DIFF_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  function gameDiff(g) {
    var q = Q.get('diff'); if (q && DIFFS.indexOf(q) >= 0) return q;
    var d = (S.diff && S.diff[g.id]) || 'medium';   // GT P8: a game never played starts on Medium (it no longer inherits the last difficulty used)
    return DIFFS.indexOf(d) >= 0 ? d : 'medium';
  }
  /* M2 game modes: a def may list modes [{id, name, note}]; the first is the classic game. Bests for other modes are kept
   * under "id:mode" so classic records, stars and the daily never change meaning. */
  function modeOf(g) {
    if (!g.modes) return null; var ids = g.modes.map(function (m) { return m.id; }), q = LOCALDEV ? Q.get('gmode') : null;
    if (q && ids.indexOf(q) >= 0) return q; var m = S.gmode && S.gmode[g.id]; return ids.indexOf(m) >= 0 ? m : ids[0];
  }
  function bestKey(g, gm) { return gm && g.modes && gm !== g.modes[0].id ? g.id + ':' + gm : g.id; }
  function modeDef(g, m) { return g.modes && g.modes.filter(function (x) { return x.id === m; })[0] || null; }
  function rulesOf(g, m) { var md = modeDef(g, m); return (md && md.rules) || g.rules; }
  function soloNoteOf(g, m) { var md = modeDef(g, m); return (md && md.soloNote) || g.soloNote || 'beat your best'; }
  function soloLabelOf(g, m) { return g.solo === 'cpu' ? '1 Player <small>vs computer</small>' : '1 Player <small>' + esc(soloNoteOf(g, m)) + '</small>'; }
  function rulesHtml(g, m) { return rulesOf(g, m).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join(''); }
  function setGameDiff(g, d) { if (DIFFS.indexOf(d) < 0) return; S.diff[g.id] = d; S.lastDiff = d; save(); }

  /* ---------- layered sheets ---------- */
  var dlgN = 0;
  function openLayer(html, opt) {
    opt = opt || {};
    var v = document.createElement('div'); v.className = 'veil' + (opt.center ? ' center' : '');
    v.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">' + (opt.noClose ? '' : '<button class="x" aria-label="Close">×</button>') + html + '</div>';
    var sh = v.firstChild, hd = sh.querySelector('h1,h2,h3'); if (hd) { hd.id = hd.id || 'dlg' + (++dlgN); sh.setAttribute('aria-labelledby', hd.id); } else sh.setAttribute('aria-label', document.title);
    v._noEsc = !!(opt.noClose || opt.modal); $('#layer').appendChild(v);
    v.addEventListener('click', function (e) { if (e.target === v && !opt.modal) close(); });
    var x = v.querySelector('.x'); if (x) x.onclick = function () { sfx('soft'); close(); };
    function close() { if (v.parentNode) v.parentNode.removeChild(v); if (opt.onClose) opt.onClose(); }
    v.close = close; return v;
  }
  /** modal behaviour for every sheet in #layer: the page behind is inert, focus moves into the sheet and comes back, Tab stays inside, Escape closes */
  function initModal() {
    var layer = $('#layer'), prev = null, behind = ['#hub', '#play'];
    function sync() {
      var open = layer.querySelectorAll('.veil').length > 0;
      behind.forEach(function (q) { var e = $(q); if (e) { if (open) e.setAttribute('inert', ''); else e.removeAttribute('inert'); } });
      return open;
    }
    new MutationObserver(function (list) {
      var added = null; list.forEach(function (m) { for (var i = 0; i < m.addedNodes.length; i++) if (m.addedNodes[i].classList && m.addedNodes[i].classList.contains('veil')) added = m.addedNodes[i]; });
      var was = !!prev, open = sync();
      if (added) { if (!was) prev = document.activeElement; var sh = added.querySelector('.sheet'); if (sh) setTimeout(function () { try { sh.focus({ preventScroll: true }); } catch (e) {} }, 0); }
      else if (!open && was) { var p = prev; prev = null; if (p && document.contains(p) && p.focus) { try { p.focus({ preventScroll: true }); } catch (e) {} } }
    }).observe(layer, { childList: true });
    document.addEventListener('keydown', function (e) {
      var vs = layer.querySelectorAll('.veil'), top = vs[vs.length - 1]; if (!top) return;
      if (e.key === 'Escape' && !top._noEsc && top.close) { e.preventDefault(); top.close(); return; }
      if (e.key !== 'Tab') return;
      var f = [].slice.call(top.querySelectorAll('button:not([disabled]),a[href],select,input,[tabindex]:not([tabindex="-1"])')).filter(function (x) { return x.offsetParent !== null; }); if (!f.length) return;
      var a = document.activeElement, i = f.indexOf(a);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0 && !top.contains(a))) { e.preventDefault(); f[0].focus(); }
    });
  }
  /** choice buttons that show their state with the "on" class also tell assistive tech (aria-pressed) */
  var PRESSED = '#filters button, .modebtn, .diffbtn, .pbtn';
  function initPressed() {
    function one(e) { if (e.matches && e.matches(PRESSED)) e.setAttribute('aria-pressed', e.classList.contains('on') ? 'true' : 'false'); }
    function all(n) { if (n.nodeType !== 1) return; one(n); [].forEach.call(n.querySelectorAll(PRESSED), one); }
    all(document.body);
    new MutationObserver(function (list) { list.forEach(function (m) { if (m.type === 'attributes') one(m.target); else for (var i = 0; i < m.addedNodes.length; i++) all(m.addedNodes[i]); }); })
      .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  }
  function closeAll() { $('#layer').innerHTML = ''; }

  /* ---------- simulated ads (web build only; labelled, no network) ---------- */
  function simAd(kind, done) {
    var d = document.createElement('div'), secs = Q.get('fastad') === '1' ? 1 : kind === 'rewarded' ? 5 : 3;
    d.className = 'adsim';
    d.innerHTML = '<span class="lbl">TEST AD · SIMULATED</span><h2>' + (kind === 'rewarded' ? 'Rewarded test ad' : 'Between-rounds test ad') + '</h2>' +
      '<p>Web test build: this stands in for a Google AdMob ' + kind + ' ad. Nothing is loaded from any network.</p><div class="cnt">' + secs + '</div>';
    // the Collect/Close button is laid out from the start (hidden) so the text doesn't jump when it appears
    // GT M3.1: only the rewarded ad has a centre button (Collect reward); the between-rounds ad has just the one corner Close
    var b = document.createElement('button'); b.className = 'adbtn'; b.textContent = 'Collect reward'; b.style.visibility = 'hidden'; b.disabled = true; if (kind === 'rewarded') d.appendChild(b);
    b.onclick = function () { if (b.disabled) return; d.remove(); done(true); };
    // skip (rewarded, no reward) / close (between-rounds, once the count ends) sits in the top corner, far from Play again,
    // and nothing on the overlay reacts for the first 0.6 s so a quick double tap on "Watch a video" can't press it
    var sk = document.createElement('button'); sk.className = 'adskip'; sk.textContent = kind === 'rewarded' ? 'Skip ✕' : 'Close ✕'; sk.disabled = true; sk.setAttribute('aria-label', kind === 'rewarded' ? 'Skip, no reward' : 'Close ad');
    sk.onclick = function () { if (sk.disabled) return; clearInterval(iv); d.remove(); done(kind !== 'rewarded'); }; d.appendChild(sk);
    $('#layer').appendChild(d);
    if (kind === 'rewarded') setTimeout(function () { sk.disabled = false; }, 600);
    var iv = setInterval(function () {
      secs--; d.querySelector('.cnt').textContent = Math.max(0, secs);
      if (secs <= 0) { clearInterval(iv); b.style.visibility = 'visible'; b.disabled = false; sk.disabled = false; }
    }, 1000);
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
  var adBusy = false;
  function watchRewarded(cb) {
    if (adBusy) return;   // a second tap while the first video is opening does nothing
    if (!rewardedOK()) { toast('No more reward videos today'); return; }
    if (ADS.mode === 'live' && PL.os === 'ios' && !S.settings.attAsked) return ensureATT(function () { watchRewarded(cb); });
    A.music(false); adBusy = true;
    ADS.showRewarded(function (res) { simAd('rewarded', res); }, function (why) { toast(why === 'consent' ? 'Ads are off in your privacy choices' : 'No video ready, try again soon'); })
      .then(function (ok) { adBusy = false; if (S.settings.music) A.music(run ? 'round' : true); if (ok) { ADS.policy.noteRewarded(S.ads, Date.now()); save(); cb(); } }, function () { adBusy = false; if (S.settings.music) A.music(run ? 'round' : true); });
  }
  function maybeInterstitial(next) {
    if (Q.get('noads') === '1' || !ADS.available() || !ADS.policy.canInterstitial(S.ads, Date.now(), session, S.noAds)) return next();
    ADS.showInterstitial(function (res) { simAd('interstitial', res); }).then(function (shown) { if (shown) { ADS.policy.noteInterstitial(S.ads, Date.now()); save(); } next(); });
  }

  /* ---------- hub ---------- */
  var filter = 'all';
  function renderHub() {
    $('#brand').textContent = CFG.brand; $('#tagline').textContent = CFG.tagline; document.title = CFG.brand;
    coinsUI(); renderDaily(); renderStrip(); awardsBtn(); var grid = $('#grid'); grid.innerHTML = '';
    GAMES.filter(function (g) { return filter === 'all' || (filter === 'duo' ? !!g.duo : true); }).forEach(function (g) {
      var b = document.createElement('button'), lk = !isUnlocked(g);
      b.className = 'card' + (lk ? ' locked' : ''); b.dataset.id = g.id; accent(b, g); b.style.setProperty('--ianim', ICON_ANIMS[iconAnimIdx(g)]); b.style.setProperty('--idelay', (-(GAMES.indexOf(g) * 0.37) % 3).toFixed(2) + 's');
      b.innerHTML = '<canvas></canvas><div class="badges">' + (g.duo ? '<span class="badge duo">2P ' + (g.duo === 'split' ? 'face-off' : 'turns') + '</span>' : '<span class="badge">Solo</span>') + '</div>' +
        (lk ? '<span class="lock"><i class="coin"></i>' + unlockCost(g) + '</span>' : '') + '<h3>' + esc(g.name) + '</h3><p>' + esc(g.tagline) + '</p>' +
        '<div class="cstars" aria-label="' + (S.stars[g.id] || 0) + ' of 3 stars">' + starHtml(S.stars[g.id] || 0) + '</div><p class="goal">' + esc(META.nextGoal(g, S.stars[g.id] || 0)) + '</p>';
      grid.appendChild(b); drawIcon(b.querySelector('canvas'), g);
      b.onclick = function () { A.unlock(); sfx('tap'); openGame(g); };
    });
    $('#foot').textContent = CFG.brand + ' ' + CFG.version + (CFG.build ? ' (' + CFG.build + ')' : '') + ' · ' + CFG.publisher + (ADS.simulated ? ' · web test build (ads and purchases are simulated)' : !PL.native ? ' · web test build' : '');
  }
  function starHtml(n) { var h = ''; for (var i = 0; i < 3; i++) h += '<i class="st' + (i < n ? ' on' : '') + '">★</i>'; return h; }
  function fmt(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function renderStrip() {
    var tot = META.totalStars(S.stars), nx = META.nextStarHat(tot), nsk = Object.keys(S.stickers || {}).length, ns = META.nextStickerHat(nsk);
    var goal = nx ? META.short(nx.need) + (nx.need === 1 ? ' star' : ' stars') + ' from the ' + nx.hat.name : ns ? (ns.need === 1 ? '1 sticker' : ns.need + ' stickers') + ' from the ' + ns.hat.name : 'every reward hat earned';
    $('#strip').innerHTML = '<span class="sg"><i class="st on">★</i>' + tot + '<small>/' + GAMES.length * 3 + '</small></span><span class="sx">' + esc(goal) + '</span><span class="chev">›</span>' +
      // GT P6: the reward hats themselves, earned ones lit, so the goal is visible on the hub
      '<span class="shats" aria-label="Reward hats: ' + META.REWARD_HATS.filter(function (h) { return S.owned.hat[h.id]; }).length + ' of ' + META.REWARD_HATS.length + ' earned">' +
      META.REWARD_HATS.map(function (h) { var own = !!S.owned.hat[h.id], nextH = !own && nx && nx.hat.id === h.id; return '<canvas class="sh' + (own ? ' on' : '') + (nextH ? ' next' : '') + '" data-h="' + h.id + '" title="' + esc(h.name) + '"></canvas>'; }).join('') + '</span>';
    $('#strip').querySelectorAll('.sh').forEach(function (c) { drawSwatch(c, 'hat', c.dataset.h); });
  }
  /* ---------- achievements (earned by playing; badges only: no coins, nothing sold, nothing changes gameplay) ---------- */
  function twistTotal() { var n = 0; GAMES.forEach(function (g) { if (g.modes) n += g.modes.length - 1; }); return n; }
  function achCtx() { return ACH.context(S, { games: GAMES.length, twists: twistTotal(), rewardHats: META.REWARD_HATS.length, rewardHatIds: META.REWARD_HATS.map(function (h) { return h.id; }) }); }
  /** apply a finished round (or null = just re-check) and record any newly earned achievements; returns their ids */
  function checkAch(r) { if (!S.stat) S.stat = {}; if (!S.ach) S.ach = {}; if (r) ACH.noteRound(S.stat, r); var nw = ACH.fresh(S.ach, achCtx()); nw.forEach(function (id) { S.ach[id] = today(); }); return nw; }
  function achLine(ids) { return '<i class="trophy"></i> Award' + (ids.length > 1 ? 's' : '') + ' earned: ' + ids.map(function (id) { return esc(ACH.byId(id).name); }).join(', '); }
  var CAT_COL = { play: '#6BCB77', win: '#FF6F61', star: '#FFC94A', daily: '#F2A93B', twist: '#9B8CFF', party: '#E36FA6', look: '#35C6C0' };
  function achHtml(a, ctx) {
    var on = !!S.ach[a.id], pr = ACH.progress(a, ctx), pct = Math.round(100 * pr.cur / pr.goal);
    return '<div class="ach' + (on ? ' on' : '') + '" data-a="' + a.id + '"><span class="ab" style="--c:' + CAT_COL[a.cat] + '">' + esc(a.glyph) + '</span><span class="at"><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small>' +
      (on ? '<em>Earned ' + esc(dateLabel(S.ach[a.id])) + '</em>' : a.goal > 1 ? '<span class="apb" aria-hidden="true"><i style="width:' + pct + '%"></i></span><em>' + fmt(pr.cur) + ' / ' + fmt(pr.goal) + '</em>' : '') + '</span></div>';
  }
  function achCount() { return ACH.LIST.filter(function (a) { return S.ach[a.id]; }).length; }
  function openAwards() {
    var ctx = achCtx(), n = achCount(), tot = ACH.LIST.length, nx = ACH.nextUp(S.ach, ctx);
    var body = ACH.CATS.map(function (c) { var l = ACH.LIST.filter(function (a) { return a.cat === c.id; }), got = l.filter(function (a) { return S.ach[a.id]; }).length;
      return '<h3 class="sec">' + esc(c.name) + ' · ' + got + ' of ' + l.length + '</h3><div class="achs">' + l.map(function (a) { return achHtml(a, ctx); }).join('') + '</div>'; }).join('');
    openLayer('<h2>Awards</h2><p class="sub">' + n + ' of ' + tot + ' earned. Every award comes from playing: nothing here can be bought, and none changes how a game plays.</p>' +
      '<div class="apb big" aria-hidden="true"><i style="width:' + Math.round(100 * n / tot) + '%"></i></div>' + (nx ? '<p class="goal">Closest: ' + esc(nx.name) + ' · ' + esc(nx.desc) + '</p>' : '<p class="goal">Every award earned!</p>') + body);
  }
  function awardsBtn() { var b = $('#awardsBtn'); if (b) b.querySelector('b').textContent = achCount() + '/' + ACH.LIST.length; }

  /* ---------- Muddle of the Day (device date only; no account, no network) ---------- */
  function today() { var k = Q.get('day'); return META.validKey(k) ? k : META.dayKey(new Date()); }   // ?day=YYYY-MM-DD: local test hook
  function nowMs() { var k = Q.get('day'); return META.validKey(k) ? new Date(k + 'T12:00:00').getTime() + (+Q.get('hour') || 0) * 3600000 : Date.now(); }
  function dailyKey() { return META.dailyDayFor(S.daily, today(), nowMs()); }   // today, or the unfinished run that began before midnight
  function dailyState() { var k = dailyKey(); if (!S.daily || S.daily.day !== k) S.daily = { day: k, i: 0, pts: [], scores: [], complete: false, best: 0 }; return S.daily; }
  function dailyGames() { return META.dailyPick(dailyKey(), GAMES.map(function (g) { return g.id; })); }
  /** the day's twist for a daily pick: { name, note } of its mode, or null for a classic pick */
  function twistOf(pk) { var g = BY[pk.id], md = pk.mode && pk.mode !== 'classic' && g && modeDef(g, pk.mode); return md ? { name: md.name, note: md.note } : null; }
  function dateLabel(k) { var p = k.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] + ' ' + d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]; }
  function sum(a) { return (a || []).reduce(function (x, y) { return x + (+y || 0); }, 0); }
  function renderDaily() {
    var d = dailyState(), picks = dailyGames(), k = d.day, streak = META.streakNow(S.streak, today(), nowMs());
    var status = d.complete ? 'Done today · ' + fmt(d.best) + ' points' : d.i > 0 ? 'Game ' + (d.i + 1) + ' of 3 · ' + (k !== today() ? 'finish last night\'s run' : 'tap to carry on') : picks.map(function (x) { var tw = twistOf(x); return BY[x.id].name + (tw ? ' ✦' : ''); }).join(' · ');   // ✦ = today's twist
    $('#dailyCard').classList.toggle('done', !!d.complete);
    $('#dailyCard').innerHTML = '<span class="dday"><small>' + dateLabel(k).split(' ')[0] + '</small>' + (+k.slice(8)) + '</span><span class="dtxt"><b>Muddle of the Day</b><small>' + esc(status) + '</small></span>' +
      '<span class="streak' + (streak ? ' on' : '') + '" aria-label="' + streak + ' day streak"><i class="flame"></i>' + streak + '</span>';
  }
  function openDaily() {
    var d = dailyState(), picks = dailyGames(), k = d.day, streak = META.streakNow(S.streak, today(), nowMs());
    var rows = picks.map(function (p, i) { var g = BY[p.id], pts = d.pts[i], tw = twistOf(p); return '<li class="drow' + (i === d.i && !d.complete ? ' cur' : '') + (tw ? ' tw' : '') + '"><span class="dn">' + (i + 1) + '</span><span class="dg"><b>' + esc(g.name) + (tw ? ' <em class="twist">✦ ' + esc(tw.name) + '</em>' : '') + '</b><small>' + esc(tw ? tw.note : g.tagline) + '</small></span><span class="dp">' + (pts != null ? fmt(pts) : '–') + '</span></li>'; }).join('');
    var v = openLayer('<h2>Muddle of the Day</h2><p class="sub">' + dateLabel(k) + (k !== today() ? ' (started before midnight, finish it here)' : '') + ' · the same three games for everyone today, up to 1,000 points each. ✦ marks today\'s twist: one game plays a special mode.</p><ol class="dlist">' + rows + '</ol>' +
      '<div class="best"><div>Streak<b>' + U.pl(streak, 'day') + '</b></div><div>Today<b>' + (d.complete ? fmt(d.best) : d.i ? fmt(sum(d.pts)) + '…' : '–') + '</b></div><div>Stickers<b>' + Object.keys(S.stickers).length + '/' + META.STICKERS.length + '</b></div></div>' +
      '<button class="btn p1" id="dGo">' + (d.complete ? 'Play again (just for fun)' : d.i ? 'Carry on · game ' + (d.i + 1) + ' of 3' : 'Start today\'s Muddle') + '</button>' +
      '<button class="btn ghost" id="dCol">Stickers and hats</button>' +
      '<p class="mode-note">Finish all three games to keep your streak going (+' + META.DAILY_BONUS + ' coins, once a day). Miss a day and the streak starts again. No reward videos or continues here: everyone gets the same run.</p>');
    v.querySelector('#dGo').onclick = function () { if (d.complete) { d.i = 0; d.pts = []; d.scores = []; save(); } v.close(); startDailyGame(); };
    v.querySelector('#dCol').onclick = function () { sfx('tap'); openCollection(); };
  }
  function startDailyGame() { var d = dailyState(), p = dailyGames()[d.i]; if (!p) return openDaily(); start(BY[p.id], 'solo', { daily: { day: d.day, i: d.i, seed: p.seed, mode: p.mode || 'classic' } }); }
  /** the third daily game finished: total, streak, bonus and stickers (bonus/streak only on the first finish of that day) */
  function completeDaily(D) {
    var total = sum(D.pts); D.complete = true; D.best = Math.max(D.best || 0, total);
    var r = META.streakComplete(S.streak, D.day, nowMs()), bonus = 0;
    if (r.counted) { S.streak = r.st; S.dailyDone = (S.dailyDone || 0) + 1; bonus = META.DAILY_BONUS; }
    var nw = META.newStickers(S.stickers, { done: S.dailyDone || 0, streak: S.streak.n, score: total, pts: D.pts.slice() });
    nw.forEach(function (id) { S.stickers[id] = D.day; });
    return { total: total, bonus: bonus, stickers: nw, counted: r.counted, streak: S.streak.n, best: D.best };
  }
  /** own every earned hat (stars / stickers). Returns the ids that are new. */
  function grantHats() { var out = []; META.hatsEarned(META.totalStars(S.stars), Object.keys(S.stickers || {}).length).forEach(function (id) { if (!S.owned.hat[id]) { S.owned.hat[id] = 1; out.push(id); } }); return out; }
  function hatName(id) { var h = META.REWARD_HATS.filter(function (x) { return x.id === id; })[0]; return h ? h.name : id; }
  var STK_COL = { first: '#FF6F61', streak3: '#F2A93B', streak7: '#E36FA6', streak14: '#9B8CFF', streak30: '#35C6C0', done10: '#6BCB77', done25: '#3E8FD0', high: '#FFC94A', perfect: '#FFD45A' };
  var STK_GLYPH = { first: '1', streak3: '3', streak7: '7', streak14: '14', streak30: '30', done10: '10', done25: '25', high: '★', perfect: '✦' };
  function stickerHtml(st, on) { return '<div class="stk' + (on ? ' on' : '') + '"><span class="sb" style="--c:' + STK_COL[st.id] + '">' + STK_GLYPH[st.id] + '</span><b>' + esc(st.name) + '</b><small>' + esc(st.desc) + '</small></div>'; }
  function openCollection() {
    var tot = META.totalStars(S.stars), nsk = Object.keys(S.stickers).length;
    var hats = META.REWARD_HATS.map(function (h) { var own = !!S.owned.hat[h.id]; return '<div class="rh' + (own ? ' on' : '') + '" data-h="' + h.id + '"><canvas></canvas><b>' + esc(h.name) + '</b><small>' + (own ? 'Earned' : h.stars ? '★ ' + tot + ' / ' + h.stars : U.pl(nsk, 'sticker') + ' / ' + h.stickers) + '</small></div>'; }).join('');
    var v = openLayer('<h2>Stickers and hats</h2><p class="sub">Stars come from every game (solo and vs computer). Stickers come from Muddle of the Day. Both unlock hats you cannot buy.</p>' +
      '<h3 class="sec">Reward hats</h3><div class="rhats">' + hats + '</div><h3 class="sec">Stickers · ' + nsk + ' of ' + META.STICKERS.length + '</h3><div class="stks">' + META.STICKERS.map(function (st) { return stickerHtml(st, !!S.stickers[st.id]); }).join('') + '</div>');
    v.querySelectorAll('.rh').forEach(function (e) { var cv2 = e.querySelector('canvas'); drawSwatch(cv2, 'hat', e.dataset.h); });
  }
  function openDailyDone(f) {
    var v = openLayer('<div class="res"><div class="big">' + fmt(f.total) + '</div><p class="sub">points in today\'s Muddle' + (f.total >= f.best && f.counted === false && f.best > 0 ? '' : '') + '</p>' +
      (f.counted ? '<p class="dline"><i class="flame"></i> ' + U.pl(f.streak, 'day') + ' in a row · +' + f.bonus + ' coins</p>' : '<p class="dline">Best today: ' + fmt(f.best) + '. Your streak already counts for today.</p>') +
      (f.stickers.length ? '<h3 class="sec">New sticker' + (f.stickers.length > 1 ? 's' : '') + '</h3><div class="stks">' + META.STICKERS.filter(function (st) { return f.stickers.indexOf(st.id) >= 0; }).map(function (st) { return stickerHtml(st, true); }).join('') + '</div>' : '') +
      (f.ach && f.ach.length ? '<p class="dline ach">' + achLine(f.ach) + '</p>' : '') +
      (f.hats && f.hats.length ? '<p class="dline">New hat: ' + f.hats.map(hatName).map(esc).join(', ') + ' (Shop › Critter hats)</p>' : '') +
      '<p class="mode-note">A new Muddle arrives tomorrow.</p><button class="btn p1" id="dOk">Back to the games</button></div>', { center: true });
    v.querySelector('#dOk').onclick = function () { v.close(); };
  }
  /* per-game accent colour (g.color) and a gentle animated icon on the hub card (CSS, off for reduced motion and locked cards) */
  var ICON_ANIMS = ['ic-bob', 'ic-wiggle', 'ic-pulse', 'ic-tilt'];
  function iconAnimIdx(g) { if (g.iconAnim != null) return g.iconAnim; var h = 0; for (var i = 0; i < g.id.length; i++) h = (h * 31 + g.id.charCodeAt(i)) >>> 0; return h % ICON_ANIMS.length; }
  function accent(el, g) { var c = g.color || '#5A4BA0'; el.style.setProperty('--acc', U.accentOn(c, theme().panel, 3.2)); el.style.setProperty('--acc-dk', U.shade(c, -55)); }   // the stripe is lifted to >= 3:1 on the current theme's panel
  function drawIcon(cv, g) {
    var s = 160, d = Math.min(2, root.devicePixelRatio || 1); cv.width = s * d; cv.height = s * d;
    var c = cv.getContext('2d'); c.scale(d, d); var t = theme();
    var gr = c.createLinearGradient(0, 0, s, s); gr.addColorStop(0, g.color || '#5A4BA0'); gr.addColorStop(1, U.shade(g.color || '#5A4BA0', -40)); c.fillStyle = gr; c.fillRect(0, 0, s, s);
    try { g.icon(c, s, { theme: t, piece: S.eq.piece, hat: S.eq.hat }); } catch (e) { console.error(e); }
  }

  function openGame(g) {
    if (!isUnlocked(g)) return openUnlock(g);
    var curM = modeOf(g), best = S.best[bestKey(g, curM)], plays = S.plays[g.id] || 0;
    var modeHtml = g.modes ? '<p class="diff-label">Mode</p><div class="diffpick modepick" role="radiogroup" aria-label="Mode">' + g.modes.map(function (m) { return '<button type="button" class="modebtn' + (m.id === curM ? ' on' : '') + '" data-m="' + m.id + '" role="radio" aria-checked="' + (m.id === curM) + '">' + esc(m.name) + '</button>'; }).join('') + '</div><p class="mode-note" id="modeNote">' + esc((g.modes.filter(function (m) { return m.id === curM; })[0] || {}).note || '') + '</p>' : '';
    var soloLabel = soloLabelOf(g, curM);
    var curD = g.solo === 'cpu' ? gameDiff(g) : null;
    var diffHtml = g.solo === 'cpu' ? '<p class="diff-label">Computer difficulty</p><div class="diffpick" role="radiogroup" aria-label="Computer difficulty">' +
      DIFFS.map(function (d) { return '<button type="button" class="diffbtn' + (d === curD ? ' on' : '') + '" data-d="' + d + '" role="radio" aria-checked="' + (d === curD) + '">' + DIFF_LABEL[d] + '</button>'; }).join('') + '</div>' : '';
    var html = '<h2>' + esc(g.name) + '</h2><p class="sub">' + esc(g.tagline) + '</p><ul class="rules" id="rulesList">' + rulesHtml(g, curM) + '</ul>' +
      '<div class="best"><div>Best<b id="bestV">' + (best != null ? esc(g.bestFmt ? g.bestFmt(best) : best) : '–') + '</b></div><div>Played<b>' + plays + '</b></div></div>' +
      modeHtml + diffHtml +
      '<div class="row"><button class="btn p1" id="goSolo"><span class="stack">' + soloLabel + '</span></button>' +
      (g.duo ? '<button class="btn duo" id="goDuo"><span class="stack">2 Players <small>' + (g.duo === 'split' ? 'face to face' : 'take turns') + '</small></span></button>' : '') + '</div>' +
      (g.duo ? '<p class="mode-note">' + (g.duo === 'split' ? 'Lay the phone flat between you. Each player gets one half of the screen.' : (g.duoNote || 'Pass the phone back and forth, one move at a time.')) + '</p>' : '');
    var v = openLayer(html); accent(v, g); v.classList.add('gsheet');
    v.querySelectorAll('.diffbtn').forEach(function (b) { b.onclick = function () { setGameDiff(g, b.dataset.d); curD = b.dataset.d; v.querySelectorAll('.diffbtn').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); sfx('soft'); }; });
    v.querySelectorAll('.modebtn').forEach(function (b) { b.onclick = function () { var m = b.dataset.m; S.gmode[g.id] = m; save(); v.querySelectorAll('.modebtn').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
      var md = modeDef(g, m); v.querySelector('#modeNote').textContent = (md && md.note) || ''; var bv = S.best[bestKey(g, m)]; v.querySelector('#bestV').textContent = bv != null ? (g.bestFmt ? g.bestFmt(bv) : bv) : '–'; v.querySelector('#rulesList').innerHTML = rulesHtml(g, m); var sl = v.querySelector('#goSolo .stack'); if (sl) sl.innerHTML = soloLabelOf(g, m); sfx('soft'); }; });
    v.querySelector('#goSolo').onclick = function () { v.close(); start(g, 'solo'); };
    var d = v.querySelector('#goDuo'); if (d) d.onclick = function () { v.close(); start(g, 'duo'); };
  }
  function openUnlock(g) {
    var cost = unlockCost(g), can = S.coins >= cost;
    var v = openLayer('<h2>' + esc(g.name) + '</h2><p class="sub">' + esc(g.tagline) + '</p><ul class="rules">' + g.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<button class="btn" id="unC"' + (can ? '' : ' style="opacity:.5"') + '><i class="coin"></i> Unlock for ' + cost + '</button>' +
      (rewardedOK() ? '<button class="btn ad" id="unA">▶ Watch a short video to unlock</button>' : '') +
      '<p class="mode-note">Coins come from playing any game. Every game can be unlocked for free.</p>');
    v.querySelector('#unC').onclick = function () {
      if (S.coins < cost) { sfx('bad'); toast('You need ' + (cost - S.coins) + ' more coins'); return; }
      addCoins(-cost); done();
    };
    var a = v.querySelector('#unA'); if (a) a.onclick = function () { watchRewarded(done); };
    function done() { S.unlocked[g.id] = 1; save(); cloudNow(); sfx('win'); toast(g.name + ' unlocked!'); v.close(); renderHub(); openGame(g); }
  }

  /* ---------- shop ---------- */
  function openShop(tab) {
    tab = tab || 'theme';
    var cat = SHOP[tab];
    var html = '<h2>Shop</h2><p class="sub">Looks only. Nothing here changes how a game plays or scores.</p><div class="tabwrap"><div class="tabs">' +
      Object.keys(SHOP).map(function (k) { return '<button data-t="' + k + '"' + (k === tab ? ' class="on"' : '') + '>' + SHOP[k].label + '</button>'; }).join('') + '</div></div><div class="items">' +
      cat.items.map(function (it) { var own = S.owned[tab][it[0]], eq = S.eq[tab] === it[0];
        return '<button class="item' + (eq ? ' eq' : '') + '" data-i="' + it[0] + '"><canvas></canvas>' + esc(it[1]) +
          (own ? '<div class="tagx">' + (eq ? 'Equipped' : 'Tap to use') + '</div>' : it[2] == null ? '<div class="price earned">' + (it[3].stars ? '★ ' + it[3].stars + ' stars' : U.pl(it[3].stickers, 'sticker')) + '</div>' : '<div class="price"><i class="coin"></i>' + it[2] + '</div>') + '</button>'; }).join('') + '</div>' +
      (tab === 'hat' ? '<p class="note">Hats marked ★ or sticker are earned, never sold: collect stars in the games and stickers in Muddle of the Day.</p>' : '') +
      (IAP.visible() ? '<div class="iapbox"><h3>Remove ads</h3><p>' + (S.noAds ? 'Thank you! Between-round ads are off. Reward videos stay optional.' : 'One-time purchase. Turns off the between-round ads for good. Reward videos stay optional.') + '</p>' +
        (S.noAds ? '' : '<button class="btn" id="buyNoAds">Remove ads · ' + esc(IAP.price() || '') + '</button>') + (IAP.simulated ? '<p class="note">Web test build: purchases are simulated and nothing is ever charged.</p>' : '') + '</div>' : '') +
      '<p class="note">Coins: ' + S.coins + '</p>';
    var v = openLayer(html);
    v.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { sfx('soft'); v.close(); openShop(b.dataset.t); }; });
    // the tab row scrolls on narrow phones: a right-edge fade says there is more, and the open tab is scrolled into view
    var tw = v.querySelector('.tabwrap'), tr = v.querySelector('.tabs'), on = tr.querySelector('.on');
    var edge = function () { tw.classList.toggle('more', tr.scrollLeft + tr.clientWidth < tr.scrollWidth - 4); tw.classList.toggle('less', tr.scrollLeft > 4); };
    if (on && on.offsetLeft + on.offsetWidth > tr.clientWidth) tr.scrollLeft = on.offsetLeft - 16; tr.addEventListener('scroll', edge); edge();
    v.querySelectorAll('.item').forEach(function (b) {
      var id = b.dataset.i, it = cat.items.filter(function (x) { return x[0] === id; })[0];
      drawSwatch(b.querySelector('canvas'), tab, id);
      b.onclick = function () {
        if (!S.owned[tab][id] && it[2] == null) { sfx('bad'); toast(it[3].stars ? 'Earn ' + it[3].stars + ' stars to wear the ' + it[1] : 'Collect ' + U.pl(it[3].stickers, 'sticker') + ' in Muddle of the Day for the ' + it[1]); return; }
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
    var sw = function (k, label, val) { var on = val == null ? S.settings[k] : val; return '<div class="set">' + label + '<button class="sw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-k="' + k + '" aria-label="' + label + '"></button></div>'; };
    var langRow = '<div class="set"><label for="langSel">Language</label><select id="langSel" aria-label="Language"><option value="auto">Auto (device language)</option>' + (root.MG_I18N ? root.MG_I18N.LANGS : []).map(function (l) { return '<option value="' + l[0] + '">' + l[1] + '</option>'; }).join('') + '</select></div>';
    var tsRow = '<div class="set"><label for="tsSel">Text size</label><select id="tsSel" aria-label="Text size"><option value="1">Normal</option><option value="1.15">Large</option><option value="1.3">Extra large</option></select></div>';
    var L = CFG.legalUrl;
    var sl = function (k, label) { var v = Math.round((S.settings[k] == null ? .7 : S.settings[k]) * 100); return '<div class="set vol">' + label + '<input type="range" min="0" max="100" step="5" value="' + v + '" data-v="' + k + '" aria-label="' + label + '"></div>'; };
    var html = '<h2>Settings</h2>' + sw('sfx', 'Sound effects') + sl('sfxVol', 'Effects volume') + sw('music', 'Music') + sl('musicVol', 'Music volume') + sw('haptics', 'Vibration') + sw('reduceMotion', 'Reduce motion', reducedMotion()) + sw('cb', 'Colour-blind friendly colours') + tsRow + langRow +
      '<div class="links"><a href="' + L + 'privacy" target="_blank" rel="noopener">Privacy policy</a><a href="' + L + 'terms" target="_blank" rel="noopener">Terms</a>' +
      '<a href="mailto:' + CFG.supportEmail + '">Contact ' + CFG.publisher + '</a>' + (IAP.visible() || CLOUD ? '<button id="restore">Restore purchases</button>' : '') +
      (ADS.privacyRequired ? '<button id="privacy">Ad privacy choices</button>' : '') + (INV() && INV().on() ? '<button id="inviteBtn">Invite a friend</button>' : '') + '<button id="resetBtn">Reset progress</button></div>' +
      '<p class="note">' + CFG.brand + ' ' + CFG.version + (CFG.build ? ' (' + CFG.build + ')' : '') + ' · © ' + new Date().getFullYear() + ' ' + CFG.publisher + '<br>Plays fully offline. No account, no sign-up.' + (CLOUD ? '<br>' + (PL.os === 'ios' ? 'Progress is backed up to your iCloud.' : PL.os === 'android' ? 'Progress is backed up to your Google Play Games account.' : 'Progress backup (test).') + ' We cannot see it.' : '') + (ADS.simulated ? '<br>Web test build: ads and purchases are simulated.' : '') + '</p>';
    var v = openLayer(html);
    v.querySelectorAll('.sw').forEach(function (b) { b.onclick = function () { var k = b.dataset.k; S.settings[k] = !b.classList.contains('on'); save(); b.classList.toggle('on', S.settings[k]); b.setAttribute('aria-checked', S.settings[k] ? 'true' : 'false'); if (k === 'reduceMotion' || k === 'cb') applyA11y(); else A.set(k, S.settings[k]); sfx('tap'); if (k === 'haptics' && S.settings.haptics) haptic('medium'); }; });
    v.querySelectorAll('input[data-v]').forEach(function (r) { r.oninput = function () { var k = r.dataset.v; S.settings[k] = Math.max(0, Math.min(1, (+r.value || 0) / 100)); A.volume(k === 'sfxVol' ? 'sfx' : 'music', S.settings[k]); }; r.onchange = function () { save(); if (r.dataset.v === 'sfxVol') sfx('score'); }; });
    var ts = v.querySelector('#tsSel'); if (ts) { ts.value = String(S.settings.textScale || 1); ts.onchange = function () { S.settings.textScale = +ts.value; save(); applyA11y(); sfx('tap'); }; }
    var ls = v.querySelector('#langSel'); if (ls) { ls.value = S.settings.lang || 'auto'; ls.onchange = function () { S.settings.lang = ls.value; save(); root.MG_I18N.setLang(ls.value); sfx('tap'); var h = $('#hub'); if (h.classList.contains('on')) renderHub(); }; }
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

  function start(g, mode, opt) {
    opt = opt || {}; closeAll(); A.mood(g.id); A.music(S.settings.music ? 'round' : false);
    $('#hub').classList.remove('on'); $('#play').classList.add('on');
    var split = mode === 'duo' && g.duo === 'split';
    $('#pauseBtn').classList.toggle('mid', split); $('#pauseBtn2').classList.toggle('on', split); hideTip(); ['#pauseBtn', '#pauseBtn2'].forEach(function (q) { $(q).style.setProperty('--pin', (split && g.pillInset ? g.pillInset : 8) + 'px'); });   // GT P2: games with a drawn border keep the Hold pills inside it
    var sf = safe();
    var diff = (mode === 'solo' && g.solo === 'cpu') ? gameDiff(g) : null;
    if (diff && !Q.get('diff')) { S.diff[g.id] = diff; S.lastDiff = diff; }
    run = { g: g, mode: mode, diff: diff, W: cv.clientWidth || innerWidth, H: cv.clientHeight || innerHeight, cd: g.countdown === false ? 0 : 3.2, paused: false, ended: false, continued: false, t: 0, P: U.Particles(),
      reduced: reducedMotion() };
    run.J = JU.create({ reducedMotion: run.reduced });
    var seed = opt.party ? opt.party.seed : opt.daily ? opt.daily.seed : Q.get('seed') ? +Q.get('seed') : (Math.random() * 1e9) | 0;   // daily: the same seed for everyone today
    run.daily = opt.daily || null; run.party = opt.party || null; run.gm = g.modes ? (run.party ? g.modes[0].id : run.daily ? (modeDef(g, run.daily.mode) ? run.daily.mode : g.modes[0].id) : modeOf(g)) : null;   // the daily plays the day's seeded mode (one twist a day, else classic); a party always plays classic
    if (run.daily && g.modes && run.gm !== g.modes[0].id) setTimeout(function () { if (run && run.daily && run.g === g) toast('Today\'s twist: ' + modeDef(g, run.gm).name); }, 250);
    // first-play hint: one line on a player's first round of each game (mirrored for the far player in split screen)
    var hint = run.party ? (opt.party.p === 0 ? META.HINTS[g.id] : null) : !S.hinted[g.id] && !(S.plays[g.id] > 0) ? META.HINTS[g.id] : null;   // party: the first player of a round sees the one-liner, and it never marks the game as hinted
    if (hint) { if (!run.party) { S.hinted[g.id] = 1; save(); } run.hint = { t: 0 }; }
    showHint(hint, split, g);
    if (split && !S.tips.hold) { S.tips.hold = 1; save(); run.holdTip = true; if (run.cd <= 0) holdTipNow(); }   // shown at Go, after the hint
    var myRun = run;   // GT M4 (P13): an old round's timers or late calls (a computer move 450 ms after Menu) must never touch the next round
    var api = {
      W: run.W, H: run.H, mode: mode, duo: mode === 'duo', diff: diff, reduced: run.reduced,   // reduced: the player's reduced-motion setting, for any game that draws its own shake diffN: diff === 'hard' ? 2 : diff === 'easy' ? 0 : 1,
      safeTop: Math.max(sf.top, 8), safeBottom: Math.max(sf.bottom, 8),
      theme: theme(), piece: S.eq.piece, hat: S.eq.hat === 'none' ? null : S.eq.hat, effect: S.eq.effect,
      rng: U.rng(seed), sfx: sfx, buzz: buzz, haptic: haptic, P: run.P,
      // juice: shake(magnitude px, seconds), hitstop(seconds, capped at 0.12), popText(text, x, y, {color,size,flip})
      shake: function (m, d) { if (run === myRun) run.J.shake(m, d); }, hitstop: function (s) { if (run === myRun) run.J.hitstop(s); },
      popText: function (t, x, y, o) { if (run === myRun) run.J.pop(t, x, y, o); },
      /** a game's own timer: it is dropped when the round has ended or the player has left (instead of firing into the menu or the next game) */
      later: function (fn, ms) { setTimeout(function () { if (run === myRun) fn(); }, ms); },
      /** one call for a hit: shake + optional hit-stop + haptic grade */
      impact: function (k) { if (run !== myRun) return; var L = { light: [3, .12, 0], medium: [6, .2, .035], heavy: [11, .3, .07] }[k] || [3, .12, 0]; run.J.shake(L[0], L[1]); if (L[2]) run.J.hitstop(L[2]); haptic(k in { light: 1, medium: 1, heavy: 1 } ? k : 'light'); },
      music: function (x) { if (A.intensity) A.intensity(x); },
      celebrate: function (x, y, c) { if (run !== myRun) return; run.P.burst(x, y, c || [U.P1, U.P2, '#FFC94A', '#9B8CFF', '#fff'], 36, 260, S.eq.effect === 'dot' ? 'dot' : S.eq.effect); },
      gmode: run.gm || 'classic', best: S.best[bestKey(g, run.gm)], end: function (res) { if (run === myRun) finish(res); }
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
      var gdt = run.J.step(dt);   // hit-stop freezes the game (and its particles) for a few frames
      if (run.cd > 0) { var before = Math.ceil(run.cd); run.cd -= dt; var after = Math.ceil(run.cd); if (after !== before && before <= 3) sfx('count', after <= 0); if (run.cd <= 0 && run.hint) hideHint(); /* the hint lives in the countdown only, never over a running clock */ if (run.cd <= 0 && run.holdTip) holdTipNow(); }
      else if (gdt > 0) run.inst.update && run.inst.update(gdt);
      run.t += dt; if (gdt > 0) run.P.update(gdt);
      if (!run.ended && run.cd <= 0 && (run.tq = (run.tq || 0) + dt) > .25) { run.tq = 0; var tn = 0; try { tn = run.inst.tension ? run.inst.tension() : 0; } catch (e) {} run.tension = tn; A.intensity(tn); }
    }
    var vw = cv.clientWidth || innerWidth, vh = cv.clientHeight || innerHeight, d = cv.width / vw, f = run.fit || (run.fit = fit(vw, vh));
    g2.setTransform(d, 0, 0, d, 0, 0); g2.fillStyle = theme().bg[0]; g2.fillRect(0, 0, vw, vh);
    g2.setTransform(d * f.s, 0, 0, d * f.s, d * f.ox, d * f.oy); U.stage = { W: run.W, a: d * f.s, e: d * f.ox };
    U.bg(g2, run.W, run.H, theme());
    if (run.J.ox || run.J.oy) { g2.save(); g2.translate(run.J.ox, run.J.oy); }
    try { run.inst.draw(g2); } catch (e) { console.error(e); }
    run.P.draw(g2); run.J.draw(g2, U);
    if (run.J.ox || run.J.oy) g2.restore();
    if (run.cd > 0) drawCountdown(g2);
    if (run.flash && run.ended) drawFlash(g2, dt);
    if (run.hint && run.cd <= 0 && !run.paused) { run.hint.t += dt; if (run.hint.t > 7) hideHint(); }
  }
  // GT M1-retest M2: the bubble sits low (in the free strip above the bottom edge, clear of every top HUD); games without a
  // countdown may move it with def.hintBottom (px above the safe bottom). With a countdown it is dismissed at Go.
  function showHint(txt, split, g) {
    var h = $('#hint'); h.style.bottom = ''; h.style.top = ''; h.style.transform = ''; if (!txt) { h.className = 'hint'; h.innerHTML = ''; return; }
    h.innerHTML = (split ? '<span class="flip">' + esc(txt) + '</span>' : '') + '<span>' + esc(txt) + '</span>'; h.className = 'hint on' + (split ? ' split' : ' low');
    if (!split && g && g.hintBottom != null) h.style.bottom = 'calc(var(--sb) + ' + g.hintBottom + 'px)';
    if (!split && g && g.hintY != null) { h.style.top = (g.hintY * 100) + '%'; h.style.bottom = 'auto'; h.style.transform = 'translateY(-50%)'; }   // hintY: the hint's vertical centre as a fraction of the screen (Plunkpot: over the empty pond, off Toss/Bank)
  }
  function hideHint() { if (run) run.hint = null; var h = $('#hint'); if (h.classList.contains('on')) { h.classList.add('out'); setTimeout(function () { if (!run || !run.hint) { h.className = 'hint'; h.innerHTML = ''; } }, 300); } }
  var tipT = null, tipT2 = null;
  function holdTipNow() { if (!run) return; run.holdTip = false; setTimeout(function () { if (run && !run.ended && !run.paused) { showTip($('#pauseBtn'), 3000); showTip($('#pauseBtn2'), 3000); } }, 150); }
  function tipEl(p2) { var id = p2 ? 'ptip2' : 'ptip', e = $('#' + id); if (!e) { e = document.createElement('div'); e.id = id; e.className = 'ptip'; $('#ptip').parentNode.appendChild(e); } return e; }
  function hideTip() { clearTimeout(tipT); clearTimeout(tipT2); ['#ptip', '#ptip2'].forEach(function (q) { var t = $(q); if (t) t.className = 'ptip'; }); }
  /** a short tap on a split-screen pause pill says "Hold to pause" next to that pill (upside down for the far player).
   *  GT P4: also shown once, next to both pills, at the start of the player's first split-screen game. */
  function showTip(btn, ms) {
    var p2 = btn.id === 'pauseBtn2', t = tipEl(p2), r = btn.getBoundingClientRect();
    t.textContent = 'Hold to pause'; t.className = 'ptip on' + (p2 ? ' flip' : '');
    if (p2) { t.style.left = 'auto'; t.style.right = Math.round(innerWidth - r.right) + 'px'; t.style.top = Math.round(r.bottom + 8) + 'px'; t.style.bottom = 'auto'; }
    else { t.style.right = 'auto'; t.style.left = Math.round(r.left) + 'px'; t.style.bottom = Math.round(innerHeight - r.top + 8) + 'px'; t.style.top = 'auto'; }
    var hide = function () { t.className = 'ptip'; };
    if (p2) { clearTimeout(tipT2); tipT2 = setTimeout(hide, ms || 1800); } else { clearTimeout(tipT); tipT = setTimeout(hide, ms || 1800); }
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
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); A.unlock(); if (!run || run.paused || run.cd > 0 || run.ended) return; if (run.hint && run.hint.t > .4) hideHint(); var p = toLocal(e); pointers[e.pointerId] = 1; run.api.tapAt = e.timeStamp || performance.now(); /* when the tap really happened (timing games) */ try { cv.setPointerCapture(e.pointerId); } catch (x) {} run.inst.down && run.inst.down(e.pointerId, p.x, p.y); });
    cv.addEventListener('pointermove', function (e) { if (!run || run.paused) return; if (!pointers[e.pointerId]) { if (e.pointerType === 'mouse' && run.inst.hover && run.cd <= 0 && !run.ended) { var hp = toLocal(e); run.inst.hover(hp.x, hp.y); } return; } var p = toLocal(e); run.inst.move && run.inst.move(e.pointerId, p.x, p.y); });
    var up = function (e) { if (!run || !pointers[e.pointerId]) return; delete pointers[e.pointerId]; var p = toLocal(e); run.inst.up && run.inst.up(e.pointerId, p.x, p.y); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    var pb = $('#pauseBtn'), pb2 = $('#pauseBtn2'), holdT = null;
    pb.onclick = function () { if (!run || run.ended || pb.classList.contains('mid')) return; sfx('soft'); pause(); };
    // split-screen: hold to pause so a stray thumb near the corner can't pause the match. Each player has a pill in their own
    // bottom-left corner (P2's is mirrored at the top); a short tap shows "Hold to pause" next to it.
    var holdEnd = function () { clearTimeout(holdT); holdT = null; pb.classList.remove('holding'); pb2.classList.remove('holding'); };
    [pb, pb2].forEach(function (b) {
      b.addEventListener('pointerdown', function (e) { if (!b.classList.contains('mid') || !run || run.ended) return; e.preventDefault(); holdEnd(); hideTip(); b.classList.add('holding'); holdT = setTimeout(function () { holdT = null; holdEnd(); if (run && !run.ended && !run.paused) { sfx('soft'); pause(); } }, 450); });
      b.addEventListener('pointerup', function () { var early = !!holdT; holdEnd(); if (early && run && !run.ended && !run.paused) showTip(b); });
      ['pointercancel', 'pointerleave'].forEach(function (k) { b.addEventListener(k, holdEnd); });
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden && run && !run.ended && !run.paused) pause(); });
  }
  /* mute in pause: one switch for effects + music (the Settings switches follow); unmute restores what was on before */
  function isMuted() { return !S.settings.sfx && !S.settings.music; }
  function setMuted(m) {
    var st = S.settings;
    if (m) { st.mutedFrom = { sfx: !!st.sfx, music: !!st.music }; st.sfx = false; st.music = false; }
    else { var f = st.mutedFrom && (st.mutedFrom.sfx || st.mutedFrom.music) ? st.mutedFrom : { sfx: true, music: true }; st.sfx = !!f.sfx; st.music = !!f.music; delete st.mutedFrom; }
    save(); A.set('sfx', st.sfx); A.set('music', st.music);
  }
  function pause() {
    run.paused = true;
    run.paused = true; hideTip(); if (run.hint) hideHint();
    var v = openLayer('<h2>Paused</h2><p class="sub">' + esc(run.g.name) + (run.daily ? ' · Muddle of the Day ' + (run.daily.i + 1) + '/3' : run.party ? ' · Party · ' + partyName(run.party.p) + ' · round ' + (run.party.round + 1) + '/' + party.rounds : '') + '</p><button class="btn" id="res">Resume</button><button class="btn ghost" id="mute"></button><div class="row prow"><button class="btn ghost" id="rules">Rules</button>' + (run.party ? '' : '<button class="btn ghost" id="rst">Restart</button>') + '<button class="btn ghost" id="quit">' + (run.party ? 'Quit party' : 'Menu') + '</button></div>', { center: true, modal: true, noClose: true });
    v.querySelector('#rules').onclick = function () { sfx('soft'); var g = run.g, md = modeDef(g, run.gm), title = esc(g.name) + (md && md.name && md.id !== (g.modes && g.modes[0].id) ? ' · ' + esc(md.name) : ''); openLayer('<h2>How to play ' + title + '</h2><ul class="rules">' + rulesHtml(g, run.gm) + '</ul>' + (META.HINTS[g.id] ? '<p class="mode-note">Tip: ' + esc(META.HINTS[g.id]) + '</p>' : ''), { center: true }); };
    v.querySelector('#res').onclick = function () { v.close(); run.paused = false; lastT = performance.now(); };
    var mb = v.querySelector('#mute'); function muteLabel() { mb.textContent = isMuted() ? 'Sound is off · tap to unmute' : 'Mute sound'; mb.setAttribute('aria-pressed', isMuted() ? 'true' : 'false'); }
    muteLabel(); mb.onclick = function () { setMuted(!isMuted()); muteLabel(); if (!isMuted()) sfx('tap'); };
    var rb = v.querySelector('#rst'); if (rb) rb.onclick = function () { v.close(); start(run.g, run.mode, run.daily ? { daily: run.daily } : null); };
    v.querySelector('#quit').onclick = function () { v.close(); toHub(); };
  }
  function toHub() { run = null; party = null; showHint(null); hideTip(); $('#pauseBtn2').classList.remove('on'); $('#play').classList.remove('on', 'partyend'); $('#pauseBtn').style.visibility = ''; $('#hub').classList.add('on'); closeAll(); renderHub(); if (S.settings.music) A.music(true); if (INV()) INV().onHub(); if (CLOUD) CLOUD.onHub(); }


  /* ---------- party mode: pass-and-play mini-tournament, 2-4 players, same device (nothing here touches stars, bests, coins or ads) ---------- */
  var party = null, partyPrefs = { players: 2, rounds: 5 };
  function partyName(p) { return 'Player ' + (p + 1); }
  function pdot(p) { return '<i class="pdot" style="background:' + PARTY.COLORS[p] + '"></i>'; }
  function scoreText(g, sc) { return sc == null ? '–' : g.bestFmt ? g.bestFmt(sc) : String(sc); }
  function openParty() {
    var pp = partyPrefs;
    var pick = function (id, label, vals, cur, fmtv) { return '<p class="diff-label">' + label + '</p><div class="diffpick" id="' + id + '" role="radiogroup" aria-label="' + label + '">' + vals.map(function (x) { return '<button type="button" class="diffbtn pbtn' + (x === cur ? ' on' : '') + '" data-v="' + x + '" role="radio" aria-checked="' + (x === cur) + '">' + fmtv(x) + '</button>'; }).join('') + '</div>'; };
    var v = openLayer('<h2>Party mode</h2><p class="sub">Pass the phone around. Everyone plays the same game with the same setup, one after another, then the scoreboard ranks you. Placement points: 1st gets the most.</p>' +
      pick('pPlayers', 'Players', [2, 3, 4], pp.players, function (x) { return x; }) + pick('pRounds', 'Games', PARTY.ROUND_CHOICES, pp.rounds, function (x) { return x; }) +
      '<button class="btn p1" id="pStart">Start the party</button><p class="mode-note">Party games are short solo games, picked at random. Nothing here changes your stars, best scores or coins, and there are no videos or continues.</p>');
    [['#pPlayers', 'players'], ['#pRounds', 'rounds']].forEach(function (a) { v.querySelectorAll(a[0] + ' .pbtn').forEach(function (b) { b.onclick = function () { partyPrefs[a[1]] = +b.dataset.v; v.querySelectorAll(a[0] + ' .pbtn').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); sfx('soft'); }; }); });
    v.querySelector('#pStart').onclick = function () { v.close(); startParty(); };
  }
  function startParty(id) {
    var avail = GAMES.map(function (g) { return g.id; }), id2 = id || (+Q.get('partyid') | 0) || ((Math.random() * 1e9) | 0) + 1;   // ?partyid=N: local test hook (fixed games)
    party = PARTY.create({ players: partyPrefs.players, rounds: partyPrefs.rounds, id: id2, rng: META.rng(id2), pool: META.DAILY_POOL.filter(function (x) { return avail.indexOf(x) >= 0; }) });
    partyIntro();
  }
  function boardHtml(upto) {
    var st = PARTY.standings(party), last = upto != null ? PARTY.roundResult(party, upto) : null;
    return '<ol class="pboard">' + st.map(function (x) { var rr = last && last[x.p];
      return '<li><span class="pk">' + x.rank + '</span>' + pdot(x.p) + '<b>' + partyName(x.p) + '</b>' + (rr ? '<small>' + scoreText(BY[party.games[upto]], rr.score) + ' · +' + rr.place + '</small>' : '') + '<span class="pt">' + x.place + '</span></li>'; }).join('') + '</ol>';
  }
  function partyIntro() {
    var g = BY[party.games[party.round]], p = party.p, first = p === 0 && party.round === 0 && !party.turns[0][0];
    var v = openLayer('<div class="res pint"><p class="sub">Game ' + (party.round + 1) + ' of ' + party.rounds + ' · ' + esc(g.name) + '</p><div class="big" style="color:' + PARTY.COLORS[p] + '">' + partyName(p) + '</div><p class="sub">' + (p === 0 ? 'You are up first. ' : 'Pass the phone to ' + partyName(p) + '. ') + esc(META.HINTS[g.id] || g.tagline) + '</p>' +
      (party.round || p ? '<p class="goal">Score so far</p>' + boardHtml() : '') +
      '<button class="btn p1" id="pGo">I\'m ready</button><button class="btn ghost" id="pQuit">Quit party</button></div>', { center: true, modal: true, noClose: true });
    v.querySelector('#pGo').onclick = function () { v.close(); sfx('tap'); start(g, 'solo', { party: { seed: PARTY.seedFor(party, party.round), p: p, round: party.round } }); };
    v.querySelector('#pQuit').onclick = function () { sfx('soft'); v.close(); party = null; toHub(); };
  }
  function finishParty(g, res) {
    var pr = run.party, sc = res.score, pts = META.dailyPoints(g.id, sc), r = run, rd = pr.round;
    if (!g.ownFlash) run.flash = { res: { title: scoreText(g, sc) }, t: 0, split: false };
    sfx('score'); haptic('medium'); A.intensity && A.intensity(0);
    var out = PARTY.submit(party, sc, pts, !!g.lowerIsBetter);
    setTimeout(function () { if (run !== r || !party) return; showPartyTurn(g, rd, pr.p, sc, pts, out); }, res.delay != null ? res.delay : 900);
  }
  function showPartyTurn(g, rd, p, sc, pts, out) {
    var html, wait = null;
    if (!out.roundDone) {
      html = '<div class="res pint"><div class="big" style="color:' + PARTY.COLORS[p] + '">' + scoreText(g, sc) + '</div><p class="sub">' + partyName(p) + ' · ' + esc(g.name) + ' · ' + fmt(pts) + ' game points</p>' +
        '<button class="btn p1" id="pNext">Pass to ' + partyName(party.p) + '</button><button class="btn ghost" id="pQuit">Quit party</button></div>'; wait = 'turn';
    } else if (!out.partyDone) {
      html = '<div class="res pint"><p class="sub">Game ' + (rd + 1) + ' of ' + party.rounds + ' · ' + esc(g.name) + '</p><div class="big">Scoreboard</div>' + boardHtml(rd) + '<p class="mode-note">Right-hand number: placement points so far. Small text: this game\'s score and points won.</p>' +
        '<button class="btn p1" id="pNext">Next game ▶</button><button class="btn ghost" id="pQuit">Quit party</button></div>'; wait = 'round';
    } else { return partyFinal(g, rd); }
    var v = openLayer(html, { center: true, modal: true, noClose: true });
    v.querySelector('#pNext').onclick = function () { sfx('tap'); v.close(); toHubKeepParty(); partyIntro(); };
    v.querySelector('#pQuit').onclick = function () { sfx('soft'); v.close(); party = null; toHub(); };
  }
  /** back to a neutral screen between turns without dropping the party (toHub clears it) */
  function toHubKeepParty() { var pt = party; toHub(); party = pt; }
  function partyFinal(g, rd) {
    $('#play').classList.add('partyend'); $('#pauseBtn').style.visibility = 'hidden'; $('#pauseBtn2').classList.remove('on');
    var st = PARTY.standings(party), win = PARTY.winners(party), tie = PARTY.tiedAtTop(party), n = party.n;
    S.stat = ACH.noteParty(S.stat || {}, { players: n, rounds: party.rounds, tie: tie }); var nw = checkAch(null); save(); cloudNow();
    sfx('win'); haptic('success');
    var html = '<div class="res pint"><p class="sub">' + party.rounds + ' games · ' + n + ' players</p><div class="big" style="color:' + PARTY.COLORS[win[0]] + '">' + (win.length > 1 ? 'It\'s a tie!' : partyName(win[0]) + ' wins!') + '</div>' +
      '<p class="sub">' + (win.length > 1 ? win.map(partyName).join(' and ') + ' finish level on placement points and game points.' : tie ? 'A photo finish: level on placement points, decided by game points.' : 'Most placement points after ' + party.rounds + ' games.') + '</p>' + boardHtml() +
      (nw.length ? '<p class="dline ach">' + achLine(nw) + '</p>' : '') +
      '<div class="row"><button class="btn ghost" id="pMenu">Menu</button><button class="btn duo" id="pAgain">Play again</button></div></div>';
    var v = openLayer(html, { center: true, modal: true, noClose: true });
    v.querySelector('#pAgain').onclick = function () { sfx('tap'); v.close(); var pt = party; toHub(); party = pt; startParty(); };
    v.querySelector('#pMenu').onclick = function () { sfx('soft'); v.close(); toHub(); };
  }

  /* ---------- results ---------- */
  function finish(res) {
    if (!run || run.ended) return;
    run.ended = true; var g = run.g, mode = run.mode, solo = mode === 'solo'; if (run.hint) hideHint(); hideTip();
    if (run.party) return finishParty(g, res);
    var newBest = false;
    var bk = bestKey(g, run.gm), classic = bk === g.id;
    var hadBest = S.best[bk] != null; run.hadBest = hadBest;   // awards: "beat your own best" needs an earlier best to beat
    if (res.score != null && solo) { var b = S.best[bk], better = b == null || (g.lowerIsBetter ? res.score < b : res.score > b); if (better) { S.best[bk] = res.score; newBest = b != null || res.score > 0; } }
    var coins = res.coins != null ? res.coins : solo ? (res.winner === 1 ? 30 : res.winner === 0 ? 15 : 10) : 20;
    if (solo && res.winner === 1 && run.diff === 'hard') coins += 10;   // cosmetic-only bonus
    coins = Math.max(0, Math.min(60, Math.round(coins)));
    // one play = one round for the ad pacing, even if a rewarded continue lets it end twice
    if (!run.counted) { run.counted = true; S.plays[g.id] = (S.plays[g.id] || 0) + 1; ADS.policy.noteRound(S.ads); if (solo && INV()) INV().playUnit(); }
    // stars: the best a player has done in solo / vs computer (kept as a max)
    var hr = (S.hardRun && S.hardRun[g.id]) | 0;
    if (solo && g.solo === 'cpu' && run.diff === 'hard') S.hardRun[g.id] = res.winner === 1 ? hr + 1 : 0;   // Hard wins in a row (GT P8 streak stars)
    var st = classic || g.solo === 'cpu' ? META.roundStars(g, res, mode, run.diff, { hardRun: hr }) : 0, had = S.stars[g.id] || 0; run.stars = st; run.starHad = had; run.starUp = st > had; if (run.starUp) S.stars[g.id] = st;
    // Muddle of the Day: this round's points (only once per round, and only for the run it belongs to)
    if (run.daily && !run.dailyDone) { run.dailyDone = true; var D = S.daily;
      if (D && D.day === run.daily.day && D.i === run.daily.i) { run.dailyPts = META.dailyPoints(g.id, res.score, run.gm); D.pts[D.i] = run.dailyPts; D.scores[D.i] = res.score == null ? null : res.score; D.i++; D.at = nowMs(); if (D.i >= 3) run.dailyFinal = completeDaily(D); } }
    run.newHats = grantHats(); if (run.dailyFinal) run.dailyFinal.hats = run.newHats;
    if (!run.achDone) { run.achDone = true; run.newAch = checkAch({ game: g.id, mode: mode, cpu: g.solo === 'cpu', winner: res.winner, diff: run.diff, newBest: newBest && hadBest, score: res.score, twist: g.modes && run.gm && run.gm !== g.modes[0].id ? run.gm : null }); if (run.dailyFinal) run.dailyFinal.ach = run.newAch; }
    save(); cloudNow();   // a finished round: back up progress now
    if (res.winner === 1 || (solo && newBest) || (!solo && res.winner)) { sfx('win'); haptic('success'); } else if (solo && res.winner === 2) { sfx('lose'); haptic('fail'); }
    A.intensity && A.intensity(0);
    if (!g.ownFlash) run.flash = { res: res, t: 0, split: mode === 'duo' && g.duo === 'split' };   // instant win flash while results come in
    var r = run;
    setTimeout(function () { if (run !== r) return; ensureATT(function () { showResults(res, coins, newBest); }); }, res.delay != null ? res.delay : 900);
  }
  function showResults(res, coins, newBest) {
    var g = run.g, mode = run.mode, solo = mode === 'solo', split = !solo && g.duo === 'split';
    var title = res.title || (solo ? (res.winner === 1 ? 'You win!' : res.winner === 2 ? 'Computer wins' : res.winner === 0 ? 'Draw!' : 'Nice round!') : res.winner === 1 ? 'Player 1 wins!' : res.winner === 2 ? 'Player 2 wins!' : 'Draw!');
    var col = !solo && res.winner === 2 ? 'var(--p2)' : !solo && res.winner === 1 ? 'var(--p1)' : 'var(--ink)';
    var canCont = solo && res.canContinue && !run.continued && !run.daily && rewardedOK();   // no continues in the daily: same run for everyone
    var dly = run.daily, dlast = dly && S.daily && S.daily.i >= 3;
    var won = solo ? res.winner === 1 : !!res.winner;
    var canDouble = coins > 0 && rewardedOK() && (won || run.starUp || (newBest && run.hadBest && (run.stars || 0) > 0));   // win, new star, or a new best that already has a star — never a 0-star loss, including a first play
    var html = '<div class="res">' + (split ? '<div class="flipcopy" style="color:' + col + '">' + esc(title) + '</div>' : '') +
      '<div class="big" style="color:' + col + '">' + esc(title) + '</div><p class="sub">' + esc(res.detail || '') + (newBest ? '<span class="nb">NEW BEST</span>' : '') + '</p>' +
      (solo ? '<div class="rstars" aria-label="' + (run.stars || 0) + ' of 3 stars this round">' + starHtml(run.stars || 0) + (run.starUp ? '<span class="nb">NEW STAR' + (run.stars - run.starHad > 1 ? 'S' : '') + '</span>' : '') + '</div><p class="goal">' + esc(META.nextGoal(g, S.stars[g.id] || 0)) + '</p>' : '') +
      (dly ? '<p class="dline">Muddle of the Day · game ' + (dly.i + 1) + ' of 3' + (run.gm && g.modes && run.gm !== g.modes[0].id ? ' · ✦ ' + esc(modeDef(g, run.gm).name) : '') + ' · <b>+' + fmt(run.dailyPts || 0) + '</b> points</p>' : '') +
      (run.newAch && run.newAch.length && !dlast ? '<p class="dline ach">' + achLine(run.newAch) + '</p>' : '') +
      (run.newHats && run.newHats.length && !dlast ? '<p class="dline">New hat earned: ' + run.newHats.map(hatName).map(esc).join(', ') + '</p>' : '') +
      '<div class="earn"><i class="coin"></i>+<span id="earnN">' + coins + '</span></div>' +
      (canCont ? '<button class="btn ad" id="cont">▶ Watch a video to continue</button>' : '') +
      (canDouble ? '<button class="btn ad" id="dbl" style="' + (canCont ? 'background:rgba(255,201,74,.25);color:var(--ink)' : '') + '">▶ Watch a video: double to ' + coins * 2 + '</button>' : '') +
      '<div class="row"><button class="btn ghost" id="menu">Menu</button><button class="btn ' + (solo ? 'p1' : 'duo') + '" id="again">' + (dly ? (dlast ? 'See today\'s score' : 'Next game ▶') : solo ? 'Play again' : 'Rematch') + '</button></div></div>';
    var granted = false;
    function grant(n) { if (granted) return; granted = true; addCoins(n); }
    var v = openLayer(html, { center: true, modal: true, noClose: true });
    var c = v.querySelector('#cont'); if (c) c.onclick = function () { watchRewarded(function () { run.continued = true; run.ended = false; run.flash = null; v.close(); run.inst.onContinue && run.inst.onContinue(); }); };
    var d = v.querySelector('#dbl'); if (d) d.onclick = function () { watchRewarded(function () { v.querySelector('#earnN').textContent = coins * 2; d.remove(); grant(coins * 2); }); };
    var fin = run.dailyFinal;
    function dailyBonus() { if (fin && fin.bonus && !fin.paid) { fin.paid = true; addCoins(fin.bonus); } }
    v.querySelector('#again').onclick = function () { grant(coins); dailyBonus(); sfx('tap'); v.close(); var gg = run.g, mm = run.mode;
      if (dly) { if (dlast) maybeInterstitial(function () { toHub(); openDailyDone(fin || { total: sum(S.daily.pts), best: S.daily.best, bonus: 0, stickers: [], counted: false, streak: S.streak.n }); }); else maybeInterstitial(startDailyGame); return; }
      maybeInterstitial(function () { start(gg, mm); }); };
    v.querySelector('#menu').onclick = function () { grant(coins); dailyBonus(); sfx('soft'); v.close(); maybeInterstitial(function () { toHub(); if (dlast && fin) openDailyDone(fin); }); };
  }

  /* ---------- boot ---------- */
  var MG = {
    U: U, games: GAMES, logic: {},
    defs: GAMES,
    register: function (def) { if (root.MG_I18N) root.MG_I18N.keep(def.name); if (def.batch === 2 && !(CFG.features.batch2 || Q.get('batch2') === '1')) return; GAMES.push(def); BY[def.id] = def; },
    state: function () { return S; }, cloud: function () { return CLOUD; }, save: save, run: function () { return run; },
    ui: { openLayer: function (h, o) { return openLayer(h, o); }, toast: function (m) { toast(m); }, addCoins: function (n) { addCoins(n); }, esc: function (x) { return esc(x); }, closeAll: function () { closeAll(); } },
    open: function (id, mode, d, gm) { if (d) setGameDiff(BY[id], d); if (gm) S.gmode[id] = gm; start(BY[id], mode || 'solo'); }, modeOf: function (id) { return modeOf(BY[id]); }, hub: toHub, shop: openShop, settings: openSettings, card: function (id) { openGame(BY[id]); },
    daily: { open: function () { openDaily(); }, games: function () { return dailyGames(); }, today: function () { return today(); }, play: function () { startDailyGame(); }, collection: function () { openCollection(); } },
    party: { open: function () { openParty(); }, state: function () { return party; }, logic: PARTY },
    ach: { open: function () { openAwards(); }, count: function () { return achCount(); }, check: function () { var n = checkAch(null); save(); return n; } },
    meta: META, localDev: LOCALDEV,
    boot: function () {
      PL.Store.whenReady(function () {
        S = load();
        if (root.MG_I18N) root.MG_I18N.setLang((LOCALDEV && Q.get('lang')) || S.settings.lang || 'auto');   // device language unless the player picked one in Settings
        if (Q.get('coins')) S.coins = +Q.get('coins');
        save(); applyTheme(); applyA11y(); initModal(); initPressed();
        A.set('sfx', S.settings.sfx); A.volume('sfx', S.settings.sfxVol); A.volume('music', S.settings.musicVol); A.set('music', false); on();
        cv = $('#cv'); g2 = cv.getContext('2d'); bindInput();
        addEventListener('resize', function () { if (run) sizeCanvas(); });
        document.querySelectorAll('#filters button').forEach(function (b) { b.onclick = function () { filter = b.dataset.f; document.querySelectorAll('#filters button').forEach(function (x) { x.classList.toggle('on', x === b); }); sfx('soft'); renderHub(); }; });
        $('#shopBtn').onclick = function () { A.unlock(); sfx('tap'); openShop(); };
        $('#setBtn').onclick = function () { A.unlock(); sfx('tap'); openSettings(); };
        $('#coinsBtn').onclick = function () { A.unlock(); sfx('tap'); openShop(); };
        $('#partyCard').onclick = function () { A.unlock(); sfx('tap'); openParty(); };
        $('#awardsBtn').onclick = function () { A.unlock(); sfx('tap'); openAwards(); };
        $('#dailyCard').onclick = function () { A.unlock(); sfx('tap'); openDaily(); };
        $('#strip').onclick = function () { A.unlock(); sfx('tap'); openCollection(); };
        ACH.seedStat(S);
        var hatsNow = grantHats(), achNow = checkAch(null); if (hatsNow.length || achNow.length) save();   // hats and awards the save already qualifies for (do not short-circuit: both must run)
        document.addEventListener('pointerdown', function first() { document.removeEventListener('pointerdown', first); A.unlock(); A.volume('sfx', S.settings.sfxVol); A.volume('music', S.settings.musicVol); A.set('music', S.settings.music); if (S.settings.music) A.music(run ? 'round' : true); }, { once: true });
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
