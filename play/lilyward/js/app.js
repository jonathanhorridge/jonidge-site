/* Lilyward - app shell: screens, HUD, input, save, monetization flow. */
(function () {
  'use strict';
  var D = window.GameData, E = window.Engine, R = window.Render, Ads = window.Ads, IAP = window.IAP, Sfx = window.Sfx;
  var $ = function (q) { return document.querySelector(q); };
  var SAVE_KEY = 'lilyward-v1';
  var ICON = {
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.3-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.7-8 11-8 11z" fill="#FF5A6E" stroke="#8C1D2C" stroke-width="1.5"/><ellipse cx="8.5" cy="8.5" rx="2" ry="1.2" fill="#fff" opacity=".6"/></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#FFD23F" stroke="#B8860B" stroke-width="1.8"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#E0A800" stroke-width="1.5"/><ellipse cx="9" cy="8.5" rx="2" ry="1.2" fill="#fff" opacity=".7"/></svg>',
    fly: '<svg viewBox="0 0 24 24"><ellipse cx="7.5" cy="9" rx="5" ry="3.2" fill="#DDF4FF" stroke="#7AA9C2" transform="rotate(-25 7.5 9)"/><ellipse cx="16.5" cy="9" rx="5" ry="3.2" fill="#DDF4FF" stroke="#7AA9C2" transform="rotate(25 16.5 9)"/><ellipse cx="12" cy="14" rx="3.4" ry="5" fill="#33363F"/><circle cx="10.6" cy="10.5" r="1.3" fill="#E63946"/><circle cx="13.4" cy="10.5" r="1.3" fill="#E63946"/></svg>',
    pearl: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="#F3E9FF" stroke="#9C7FD1" stroke-width="1.6"/><circle cx="9.5" cy="9" r="2.6" fill="#fff"/><circle cx="14" cy="15" r="3" fill="#E1D0FA" opacity=".8"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="#fff"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="#fff"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFD23F" stroke="#B8860B" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    starOff: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="rgba(0,0,0,.25)" stroke="rgba(255,255,255,.35)" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="#cfd8dc"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#cfd8dc" stroke-width="2.5"/></svg>',
    note: '<svg viewBox="0 0 24 24"><path d="M9 17V5l11-2v12" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="2.8" fill="#fff"/><circle cx="17.5" cy="15.5" r="2.8" fill="#fff"/></svg>',
    noteOff: '<svg viewBox="0 0 24 24"><path d="M9 17V5l11-2v12" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" opacity=".55"/><circle cx="6.5" cy="17.5" r="2.8" fill="#fff" opacity=".55"/><circle cx="17.5" cy="15.5" r="2.8" fill="#fff" opacity=".55"/><path d="M5 6l14 12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path d="M16 9l5 6M21 9l-5 6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z" fill="#fff"/></svg>',
    gift: '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2" fill="#FF5FA2"/><rect x="3" y="7" width="18" height="4" rx="1.5" fill="#FF8FC8"/><rect x="11" y="7" width="2" height="13" fill="#FFE14D"/><path d="M12 7c-2-4-6-3-5 0zM12 7c2-4 6-3 5 0z" fill="#FFE14D"/></svg>'
  };
  function ic(n, cls) { return '<span class="ic ' + (cls || '') + '">' + ICON[n] + '</span>'; }
  function versionLabel() {
    var v = window.LILYWARD_VERSION || '1.0.1', b = window.LILYWARD_BUILD;
    return b ? 'Lilyward ' + v + ' \u00B7 ' + b : 'Lilyward ' + v;
  }
  function isWebBuild() {
    try {
      var C = window.Capacitor;
      if (C && typeof C.isNativePlatform === 'function' && C.isNativePlatform()) return false;
      if (C && C.getPlatform && C.getPlatform() !== 'web') return false;
    } catch (e) {}
    return true;
  }
  function todayKey() {
    var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }


  // ---------- save ----------
  var defaults = { v: 1, ads: {}, stars: [], flies: 0, pearls: 0, up: { coins: 0, lives: 0, power: 0, chorus: 0 }, hats: { none: 1 }, hat: 'none', removeAds: false, starter: false, muted: false, stats: { levelEnds: 0, lastInterstitial: 0, plays: 0 }, daily: '', tut: false, seen: {}, lastWorld: null };
  var save = load();
  function load() { try { var s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1) return Object.assign({}, JSON.parse(JSON.stringify(defaults)), s); } catch (e) {} return JSON.parse(JSON.stringify(defaults)); }
  function persist(opts) {
    opts = opts || {};
    if (!opts.fromCloud) save.updatedAt = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
    if (!opts.fromCloud && window.CloudSaveRuntime && window.CloudSaveRuntime.schedulePush) {
      window.CloudSaveRuntime.schedulePush(save);
    }
  }
  function unlockedLevels() { return Math.min(D.LEVELS.length, save.stars.filter(function (x) { return x > 0; }).length + 1); }
  Ads.removed = save.removeAds; if (Ads.init) Ads.init(); Sfx.setMuted(save.muted); Sfx.setMusic(save.music !== false); R.hat = save.hat;

  // Invite-a-friend. No-op while Ads.flags.referralsEnabled is false (default). Stub backend if no Firebase config.
  var REF_KEY = 'lilyward-referrals-v1';
  var refState = {};
  try { refState = JSON.parse(localStorage.getItem(REF_KEY) || '{}') || {}; } catch (e) { refState = {}; }
  function persistRef() { try { localStorage.setItem(REF_KEY, JSON.stringify(refState)); } catch (e) {} }
  var flags = (Ads && Ads.flags) || {};
  var Ref = window.ReferralsModule && window.ReferralsModule.create({
    cfg: {
      referralsEnabled: flags.referralsEnabled === true,
      firebase: flags.firebase || (typeof window !== 'undefined' && window.LILYWARD_FIREBASE_CONFIG) || null,
      gameId: 'lilyward', slug: 'lilyward', name: 'Lilyward',
      packageName: 'com.jonidge.lilyward', currencyName: 'pearls', playUnitName: 'finished level',
      rewardA: 20, rewardB: 60
    },
    getState: function () { return refState; },
    persist: persistRef
  });
  function applyCloudBlob(blob, meta) {
    if (!blob || !window.CloudSave) return;
    window.CloudSave.applyBlob(save, blob);
    Ads.removed = save.removeAds;
    Sfx.setMuted(save.muted);
    Sfx.setMusic(save.music !== false);
    R.hat = save.hat;
    persist({ fromCloud: true });
    if (screen === 'title') showTitle();
    else if (screen === 'map') showMap();
    else if (screen === 'shop') showShop();
    else if (screen === 'upgrades') showUpgrades();
  }
  var CloudSaveRuntime = window.CloudSave && window.CloudSave.create({
    enabled: flags.cloudSaveEnabled === true,
    debounceMs: (window.CloudSave && window.CloudSave.DEBOUNCE_MS) || 5000
  });
  window.CloudSaveRuntime = CloudSaveRuntime;
  if (CloudSaveRuntime) {
    if (!save.deviceId) { save.deviceId = window.CloudSave.newDeviceId(); persist({ fromCloud: true }); }
    CloudSaveRuntime.attach({
      getSave: function () { return save; },
      applySave: applyCloudBlob,
      persist: persist,
      toast: function (msg) { toast(msg); }
    });
    CloudSaveRuntime.sync(save);
  }
  function flushCloud(reason) {
    if (CloudSaveRuntime && CloudSaveRuntime.flush) CloudSaveRuntime.flush(save);
  }
  function refOn() { return !!(Ref && Ref.enabled && Ref.enabled()); }
  var REF_ERR = { self: 'That is your own code.', format: 'Please check the code and try again.', invalid: 'That code is not valid.', already: 'This device has already used a code.', limit: 'Please try again tomorrow.', 'device-used': 'This device has already used a code.' };
  function grantInviteReward(n, kind) {
    save.pearls += n; persist();
    var msg = kind === 'A'
      ? 'Your friend finished their first games. You earned ' + n + ' pearls. Thank you for sharing.'
      : 'Your friend kept playing. You earned ' + n + ' pearls. Thank you for sharing.';
    toast(msg);
  }
  function syncInvites() {
    if (!refOn()) return;
    Ref.flush();
    Ref.pullInboxAndGrant(grantInviteReward);
  }
  function openCodePrompt() {
    if (!refOn()) return;
    var pre = (Ref.status().prefill || Ref.status().pendingCode || '') + '';
    var m = modal('<h2>Have a friend\u2019s code?</h2><p class="invite-note">If a friend invited you, enter their code. This is optional \u2014 you can play without it.</p>' +
      '<input id="inv-in" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="AB3K9Q" value="' + pre.replace(/"/g, '') + '">' +
      '<p class="err" id="inv-err" hidden></p>' +
      '<button class="btn green big" data-a="use">' + (pre ? 'Confirm' : 'Use code') + '</button>' +
      '<button class="btn blue" data-a="paste">Paste</button>' +
      '<button class="btn blue" data-a="skip">Not now</button>');
    var inp = $('#inv-in');
    m.onclick = function (ev) {
      var a = ev.target.closest('[data-a]'); if (!a) return; a = a.dataset.a;
      if (a === 'use') {
        var r = Ref.applyCode(inp.value);
        if (!r.ok) { var e = $('#inv-err'); e.hidden = false; e.textContent = REF_ERR[r.reason] || 'That code can\u2019t be used right now.'; return; }
        closeModal(); toast('Code saved. Enjoy the pond!'); Ref.flush();
      }
      if (a === 'paste') {
        if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (x) { inp.value = String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); }, function () { toast('Paste it into the box instead.'); });
        else toast('Paste it into the box instead.');
      }
      if (a === 'skip') { Ref.markPromptSeen(); Ref.clearPrefill(); closeModal(); }
    };
    Ref.markPromptSeen();
  }
  function openInvite() {
    if (!refOn()) return;
    var stt = Ref.status(), cap = stt.cap, n = stt.successfulInvites;
    var capped = n >= cap;
    var m = modal('<h2>Invite a friend</h2><p class="invite-note">Share your code with someone you choose. Totally optional.</p>' +
      '<div class="invite-code" id="inv-code">' + stt.code + '</div>' +
      '<button class="btn green big" data-a="share">Share</button>' +
      '<button class="btn blue" data-a="copy">Copy code</button>' +
      (stt.redeemed ? '' : '<button class="btn blue" data-a="have">Have a friend\u2019s code?</button>') +
      '<p class="invite-prog">' + (capped ? cap + ' of ' + cap + ' invites used' : n + ' of ' + cap + ' invites used') + '</p>' +
      '<ol class="invite-how"><li>Your friend opens Lilyward and enters your code (or uses your link).</li>' +
      '<li>When they have finished at least one level, and either a few levels or come back another day, you earn 20 pearls.</li>' +
      '<li>If they keep playing (more levels, or three different days), you earn 60 more pearls. Up to 10 friends.</li></ol>' +
      '<p class="invite-note">' + (stt.queued ? 'We\u2019ll add your invite reward when you\u2019re back online.' : 'You never need to invite anyone, or enter a code, to play.') + '</p>' +
      '<button class="btn blue" data-a="close">Close</button>');
    m.onclick = function (ev) {
      var a = ev.target.closest('[data-a]'); if (!a) return; a = a.dataset.a;
      if (a === 'close') closeModal();
      if (a === 'copy') Ref.copyCode().then(function (r) { toast(r.ok ? 'Code copied!' : 'Could not copy. Long-press the code instead.'); });
      if (a === 'share') {
        Ref.share().then(function (r) {
          if (r.ok && r.method === 'copy') toast('Invite message copied. Paste it to a friend!');
          else if (!r.ok && r.reason !== 'cancelled') toast('Could not open the share sheet. Try Copy code.');
        });
      }
      if (a === 'have') openCodePrompt();
    };
  }
  function maybeFirstLaunchInvite() {
    if (!refOn()) return;
    var stt = Ref.status();
    if (stt.redeemed) return;
    if (stt.prefill || !stt.seenPrompt) setTimeout(openCodePrompt, 400);
  }
  function recordFinishedLevel() {
    if (!refOn() || !G || G.refCounted) return;
    G.refCounted = true;
    Ref.recordPlayUnit();
    Ref.flush();
  }


  // ---------- canvas ----------
  var cv = $('#game'), ctx = cv.getContext('2d'), dpr = 1, W = 0, H = 0;
  function safeTop() { return parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0; }
  function resize() {
    dpr = Math.min(3, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    R.layout(W, H, 64 + safeTop(), 104);
  }
  window.addEventListener('resize', resize); resize();

  // ---------- game session ----------
  var G = null, speed = 1, sel = null, paused = false, lastT = 0, acc = 0;
  function meta() { return save.up; }
  function startLevel(i) {
    G = E.create(i, meta()); G.winHandled = false; G.deadHandled = false; R.reset(); sel = null; speed = 1; paused = false; acc = 0;
    save.lastWorld = (D.LEVELS[i] && D.LEVELS[i].world) || 0; save.stats.plays++; persist();
    closeModal(); show('game'); closeSheet(); updateHud(true);
    var L = D.LEVELS[i], news = [];
    D.TOWER_ORDER.forEach(function (k) { if (D.TOWERS[k].unlock === i + 1 && i > 0) news.push('New frog: <b>' + D.TOWERS[k].name + '</b> \u2014 ' + D.TOWERS[k].desc); });
    if (i === 0 && !save.tut) { tutStep = 'place'; coach('Tap a glowing <b>lily pad</b> to place a frog', 2500); }
    else if (news.length) coach(news[0], 2000);
    else coach('Level ' + (i + 1) + ': ' + L.name, 2000);
  }
  var coachT = null, tutStep = null;
  function coach(html, ms) {
    var el = $('#coach'); el.innerHTML = html; el.hidden = false; el.classList.remove('out');
    clearTimeout(coachT); if (ms) coachT = setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.hidden = true; }, 300); }, ms);
  }
  function hideCoach() { clearTimeout(coachT); var el = $('#coach'); el.classList.add('out'); el.hidden = true; }
  document.addEventListener('pointerdown', function (ev) {
    var el = $('#coach');
    if (!el || el.hidden) return;
    if (ev.target && ev.target.closest && ev.target.closest('#modal-root, #ad')) return;
    hideCoach();
  }, true);

  function frame(t) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    if (!G || screen !== 'game') return;
    maybeAutoWaveIntro();
    if (!paused && !modalOpen && !adShowing() && !bugCardOpen()) {
      acc += dt * speed;
      var n = 0; while (acc >= 1 / 60 && n < 10) { E.step(G, 1 / 60); acc -= 1 / 60; n++; }
      if (n === 10) acc = 0;
    }
    R.consume(G);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R.draw(ctx, G, paused || bugCardOpen() ? 0 : dt * (modalOpen || adShowing() ? 1 : speed), selView(), dpr);
    updateHud();
    if (!adShowing() && !bugCardOpen()) {
      if (G.status === 'won' && !modalOpen) onWin();
      else if (G.status === 'dead' && !modalOpen) onDead();
    }
  }
  requestAnimationFrame(frame);
  function selView() {
    if (!sel) return null;
    if (sel.tower) return { pad: sel.tower.pad, x: sel.tower.x, y: sel.tower.y, range: D.TOWERS[sel.tower.type].eco ? 0 : E.towerStats(sel.tower).range };
    var p = G.pads[sel.pad]; return { pad: sel.pad, x: p.x, y: p.y, range: sel.preview || 0 };
  }

  // ---------- HUD ----------
  var hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function updateHud(force) {
    if (force) hudCache = {};
    setText('#h-lives', String(G.lives)); setText('#h-coins', String(G.coins));
    setText('#h-wave', 'Wave ' + Math.max(1, G.wave) + '/' + G.waves.length);
    setText('#h-speed', speed + 'x');
    var ch = $('#chorus'), pct = Math.round(G.chorus * 100);
    if (hudCache.ch !== pct) {
      hudCache.ch = pct; ch.style.setProperty('--p', pct + '%'); ch.classList.toggle('ready', G.chorus >= 1);
      var lbl = ch.querySelector('.lbl'); if (lbl) lbl.textContent = G.chorus >= 1 ? 'CROAK' : (pct + '%');
    }
    var sw = $('#send'), can = E.canSendWave(G), label;
    if (G.status === 'ready') label = 'Start wave';
    else if (!can) label = G.wave >= G.waves.length ? 'Final wave!' : 'Wave ' + G.wave + '\u2026';
    else { var bonus = E.waveSendBonus(G); label = 'Next wave' + (bonus > 0 ? ' +' + bonus : ''); }
    setText('#send-label', label);
    if (hudCache.can !== can) { hudCache.can = can; sw.disabled = !can; sw.classList.toggle('pulse', can); }
    if (sel && $('#sheet').dataset.kind) refreshSheetAfford();
  }

  // ---------- input ----------
  cv.addEventListener('pointerdown', function (ev) {
    if (!G || screen !== 'game' || modalOpen || adShowing() || bugCardOpen()) return;
    Sfx.unlock();
    var p = R.toTile(ev.clientX, ev.clientY);
    var pi = -1, bd = 0.5 * 0.5;
    G.pads.forEach(function (pd, i) { var dd = (pd.x - p.x) * (pd.x - p.x) + (pd.y - p.y) * (pd.y - p.y); if (dd < bd) { bd = dd; pi = i; } });
    if (pi >= 0) {
      var pad = G.pads[pi];
      Sfx.play('tap');
      if (pad.tower) openTowerSheet(pad.tower); else openBuildSheet(pi);
      return;
    }
    if (E.tap(G, p.x, p.y)) return;
    closeSheet();
  });

  // ---------- bottom sheet ----------
  function closeSheet() {
    sel = null;
    var s = $('#sheet'); s.classList.remove('open', 'side-left', 'side-right'); s.dataset.kind = ''; s.dataset.pad = '';
    hideSheetPointer();
    if (G) G.holdWave = false;
  }
  function openBuildSheet(pi) {
    sel = { pad: pi, preview: 0 };
    var html = '<div class="sheet-title">Build a frog<button class="x" data-act="close">\u2715</button></div><div class="cards">';
    D.TOWER_ORDER.forEach(function (k) {
      var T = D.TOWERS[k], locked = T.unlock > unlockedLevels(), bc = E.buildCost(G, k);
      var copies = G.towers.filter(function (tw) { return tw.type === k; }).length;
      var costHtml = ic('coin') + bc + (copies ? '<i>copy ' + (copies + 1) + '</i>' : '');
      html += '<button class="card' + (locked ? ' locked' : '') + '" data-build="' + k + '" data-cost="' + bc + '"' + (locked ? ' disabled' : '') + '>' +
        (locked ? '<span class="lockic">' + ICON.lock + '</span><span class="cmeta"><span class="cname">Level ' + T.unlock + '</span></span>' :
          '<canvas class="ficon sm" data-type="' + k + '"></canvas><span class="cmeta"><span class="cname">' + T.name + '</span><span class="cost' + (bc > T.cost ? ' up' : '') + '">' + costHtml + '<em class="need" hidden></em></span></span>') + '</button>';
    });
    html += '</div><div class="sheet-hint">Each extra copy of the same frog costs a bit more — mix your frogs!</div>';
    showSheet('build', html, pi);
  }
  function openTowerSheet(t) {
    sel = { tower: t, pad: t.pad };
    var T = D.TOWERS[t.type], st = E.towerStats(t), nx = T.lv[t.lvl + 1], cost = E.upgradeCost(t);
    function stat(cur, n, label, fmt) { fmt = fmt || function (x) { return x; }; return '<span class="st"><i>' + label + '</i>' + fmt(cur) + (n != null && n !== cur ? ' <em>\u2192 ' + fmt(n) + '</em>' : '') + '</span>'; }
    var stats = T.eco ? stat(st.coins, nx && nx.coins, 'Coins') + stat(st.every, nx && nx.every, 'Every', function (x) { return x + 's'; })
      : stat(st.dmg, nx && nx.dmg, 'Damage') + stat(st.range, nx && nx.range, 'Range') + stat((1 / st.rate).toFixed(1), nx && (1 / nx.rate).toFixed(1), 'Speed') +
        (st.slow ? stat(Math.round(st.slow * 100) + '%', nx && Math.round(nx.slow * 100) + '%', 'Slow') : '') + (st.chain ? stat(st.chain, nx && nx.chain, 'Chain') : '') + (st.poison ? stat(st.poison, nx && nx.poison, 'Poison') : '');
    var html = '<div class="sheet-title"><canvas class="ficon sm" data-type="' + t.type + '"></canvas>' + T.name + ' <span class="lvl">Lv ' + (t.lvl + 1) + '</span><button class="x" data-act="close">\u2715</button></div>' +
      '<div class="stats">' + stats + '</div><div class="row">' +
      (cost != null ? '<button class="btn green" data-act="upgrade" data-cost="' + cost + '">Upgrade ' + ic('coin') + cost + '</button>' : '<button class="btn gold" disabled>Max level</button>') +
      '<button class="btn red" data-act="sell">Sell +' + E.sellValue(t) + '</button></div>';
    showSheet('tower', html, t.pad);
  }
  function showSheet(kind, html, padIndex) {
    var s = $('#sheet'); s.innerHTML = html; s.dataset.kind = kind;
    if (padIndex != null) s.dataset.pad = String(padIndex);
    s.classList.remove('side-left', 'side-right');
    var pad = G && padIndex != null ? G.pads[padIndex] : null;
    s.style.left = ''; s.style.right = '';
    s.classList.add('open', pad && pad.x < D.COLS / 2 ? 'side-right' : 'side-left');
    if (G) G.holdWave = true;
    s.querySelectorAll('canvas.ficon').forEach(function (c) { c.width = c.clientWidth * 2 || 96; c.height = c.clientHeight * 2 || 96; R.drawFrogIcon(c, c.dataset.type, save.hat); });
    refreshSheetAfford();
    scheduleSheetPointer(s, pad);
  }
  function clampSheet(s) {
    if (!s || !s.classList.contains('open')) return;
    var r = s.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, m = 8;
    var left = r.left, top = r.top;
    if (r.right > vw - m) left = Math.max(m, vw - r.width - m);
    if (left < m) left = m;
    if (Math.abs(left - r.left) > 0.5) { s.style.left = left + 'px'; s.style.right = 'auto'; }
    r = s.getBoundingClientRect();
    if (r.bottom > vh - m || r.top < m) {
      var maxH = Math.max(80, vh - 2 * m);
      if (r.height > maxH) s.style.maxHeight = maxH + 'px';
    }
  }
  function hideSheetPointer() {
    var ptr = $('#sheet-ptr');
    if (ptr) {
      ptr.hidden = true; ptr.className = '';
      ptr.style.transform = ''; ptr.style.transformOrigin = '';
      ptr.style.left = ''; ptr.style.top = ''; ptr.style.margin = '';
    }
    if (sheetPtrTimer) { clearTimeout(sheetPtrTimer); sheetPtrTimer = 0; }
    if (R) R.selPtr = null;
  }
  var sheetPtrTimer = 0;
  function scheduleSheetPointer(sheet, pad) {
    hideSheetPointer();
    if (!sheet || !pad) return;
    function go() {
      if (!sheet.classList.contains('open')) return;
      clampSheet(sheet);
      placeSheetPointer(sheet, pad);
    }
    requestAnimationFrame(function () { requestAnimationFrame(go); });
    sheetPtrTimer = setTimeout(go, 220);
    if (!sheet._ptrBound) {
      sheet._ptrBound = true;
      sheet.addEventListener('transitionend', function (ev) {
        if (ev.propertyName && ev.propertyName !== 'transform' && ev.propertyName !== 'opacity') return;
        var pi = sheet.dataset.pad === '' ? NaN : +sheet.dataset.pad;
        var p = G && pi === pi ? G.pads[pi] : null;
        if (p) placeSheetPointer(sheet, p);
      });
    }
  }
  window.addEventListener('resize', function () {
    var s = $('#sheet');
    if (!s || !s.classList.contains('open') || !G) return;
    var pi = s.dataset.pad === '' ? NaN : +s.dataset.pad, p = pi === pi ? G.pads[pi] : null;
    if (p) { clampSheet(s); placeSheetPointer(s, p); }
  });
  function placeSheetPointer(sheet, pad) {
    var ptr = $('#sheet-ptr');
    if (!ptr) return;
    if (!sheet || !sheet.classList.contains('open') || !pad || !G) { hideSheetPointer(); return; }
    var sr = sheet.getBoundingClientRect(), v = R.view;
    var px = v.ox + pad.x * v.ts, py = v.oy + pad.y * v.ts;
    var vw = window.innerWidth, vh = window.innerHeight;
    var TIP = 14, HALF = 11, MARGIN = 2;
    function closestOnRect(x, y, r) {
      var cx = Math.max(r.left, Math.min(r.right, x));
      var cy = Math.max(r.top, Math.min(r.bottom, y));
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        var dl = x - r.left, dr = r.right - x, dt = y - r.top, db = r.bottom - y, m = Math.min(dl, dr, dt, db);
        if (m === dl) cx = r.left;
        else if (m === dr) cx = r.right;
        else if (m === dt) cy = r.top;
        else cy = r.bottom;
      }
      return { x: cx, y: cy };
    }
    function outward(ax, ay, r) {
      var dx = px - ax, dy = py - ay, len = Math.sqrt(dx * dx + dy * dy);
      if (len < 4) return false;
      var tx = ax + dx / len * TIP, ty = ay + dy / len * TIP, inset = 4;
      return !(tx > r.left + inset && tx < r.right - inset && ty > r.top + inset && ty < r.bottom - inset);
    }
    function verts(ax, ay, ang) {
      var c = Math.cos(ang), s = Math.sin(ang);
      return [
        { x: ax + c * TIP, y: ay + s * TIP },
        { x: ax - s * HALF, y: ay + c * HALF },
        { x: ax + s * HALF, y: ay - c * HALF }
      ];
    }
    function fullyVisible(vs) {
      var i, p;
      for (i = 0; i < vs.length; i++) {
        p = vs[i];
        if (p.x < MARGIN || p.y < MARGIN || p.x > vw - MARGIN || p.y > vh - MARGIN) return false;
      }
      return true;
    }
    function perimeter(r, step) {
      var pts = [], x, y;
      for (x = r.left; x <= r.right; x += step) { pts.push({ x: x, y: r.top }); pts.push({ x: x, y: r.bottom }); }
      for (y = r.top + step; y < r.bottom; y += step) { pts.push({ x: r.left, y: y }); pts.push({ x: r.right, y: y }); }
      return pts;
    }
    var anchor = closestOnRect(px, py, sr), ang = Math.atan2(py - anchor.y, px - anchor.x), picked = null, peri, i, a, a2, score, best;
    if (outward(anchor.x, anchor.y, sr) && fullyVisible(verts(anchor.x, anchor.y, ang))) {
      picked = { x: anchor.x, y: anchor.y, ang: ang };
    } else {
      peri = perimeter(sr, 4); best = -1;
      for (i = 0; i < peri.length; i++) {
        a = peri[i]; a2 = Math.atan2(py - a.y, px - a.x);
        if (!outward(a.x, a.y, sr) || !fullyVisible(verts(a.x, a.y, a2))) continue;
        score = 1000 - Math.sqrt((a.x - anchor.x) * (a.x - anchor.x) + (a.y - anchor.y) * (a.y - anchor.y));
        if (score > best) { best = score; picked = { x: a.x, y: a.y, ang: a2 }; }
      }
    }
    if (!picked) { hideSheetPointer(); return; }
    // Pad centre under (or on) the sheet: the only legal tip may sit far along an edge and read as
    // pointing at the wrong row. If it is more than ~20 px off the pad's row/axis, hide it; the ring marks the pad.
    var padUnder = px >= sr.left - 2 && px <= sr.right + 2 && py >= sr.top - 2 && py <= sr.bottom + 2;
    if (padUnder) {
      var onSide = Math.abs(picked.x - sr.left) <= 3 || Math.abs(picked.x - sr.right) <= 3;
      var onCap = Math.abs(picked.y - sr.top) <= 3 || Math.abs(picked.y - sr.bottom) <= 3;
      var offAxis = onSide && !onCap ? Math.abs(picked.y - py) : (onCap && !onSide ? Math.abs(picked.x - px) : Math.hypot(picked.x - anchor.x, picked.y - anchor.y));
      if (offAxis > 20) { hideSheetPointer(); return; }
    }
    ptr.hidden = false;
    ptr.className = 'ptr-aim';
    ptr.style.left = Math.round(picked.x) + 'px';
    ptr.style.top = Math.round(picked.y) + 'px';
    ptr.style.margin = '0';
    ptr.style.transformOrigin = '0 50%';
    ptr.style.transform = 'rotate(' + picked.ang + 'rad) translateY(-50%)';
    R.selPtr = { x: picked.x, y: picked.y, px: px, py: py, ang: picked.ang };
  }
  function refreshSheetAfford() {
    $('#sheet').querySelectorAll('[data-cost]').forEach(function (b) {
      if (b.classList.contains('locked')) return;
      var cost = +b.dataset.cost, poor = G.coins < cost;
      b.classList.toggle('poor', poor);
      var need = b.querySelector('.need');
      if (!need) return;
      if (poor) { need.hidden = false; need.textContent = 'need ' + (cost - G.coins) + ' more'; }
      else { need.hidden = true; need.textContent = ''; }
    });
  }
  $('#sheet').addEventListener('click', function (ev) {
    if (adShowing() || bugCardOpen()) return;
    var b = ev.target.closest('button'); if (!b || !G) return;
    if (b.dataset.act === 'close') return closeSheet();
    if (b.dataset.build) {
      var pi = sel && sel.pad != null ? sel.pad : +$('#sheet').dataset.pad;
      if (pi !== pi) { toast('Pick a lily pad first'); return; }
      if (G.coins < E.buildCost(G, b.dataset.build)) { toast('Not enough coins'); Sfx.play('leak'); return; }
      var t = E.build(G, pi, b.dataset.build);
      if (t) {
        closeSheet();
        if (tutStep === 'place' || !save.tut) { tutStep = 'start'; save.tut = true; persist(); coach('Great! Now tap <b>Start wave</b>', 0); }
      } else toast('Could not place that frog');
    } else if (b.dataset.act === 'upgrade') {
      if (E.upgrade(G, sel.tower)) { Sfx.play('upgrade'); closeSheet(); }
      else toast('Not enough coins');
    } else if (b.dataset.act === 'sell') { E.sell(G, sel.tower); closeSheet(); }
  });
  $('#sheet').addEventListener('pointerover', function (ev) {
    var b = ev.target.closest('[data-build]'); if (b && sel && sel.pad != null && !sel.tower) sel.preview = D.TOWERS[b.dataset.build].lv[0].range || 0;
  });

  $('#send').addEventListener('click', function () {
    if (adShowing() || bugCardOpen()) return;
    Sfx.unlock();
    trySendWave();
  });
  function unseenTypesInWave(s, waveIndex) {
    var w = s && s.waves[waveIndex], seen = save.seen || {}, out = [], got = {};
    (w || []).forEach(function (sp) {
      var ty = sp.type;
      if (ty && D.ENEMIES[ty] && !seen[ty] && !got[ty]) { got[ty] = 1; out.push(ty); }
    });
    return out;
  }
  function suggestedCounter(type) {
    var prefs = (D.ENEMIES[type] && D.ENEMIES[type].counter) || ['tongue'], un = unlockedLevels(), i;
    for (i = 0; i < prefs.length; i++) if (D.TOWERS[prefs[i]] && D.TOWERS[prefs[i]].unlock <= un) return prefs[i];
    return prefs[0];
  }
  function bugCardOpen() { var el = $('#bug-card'); return !!(el && !el.hidden); }
  var bugQueue = [], bugAfter = null;
  function openBugCards(types, after) {
    bugQueue = (types || []).slice();
    bugAfter = after || null;
    if (G) G.holdWave = true;
    showNextBugCard();
  }
  function showNextBugCard() {
    var el = $('#bug-card');
    if (!el) { if (bugAfter) bugAfter(); bugAfter = null; return; }
    if (!bugQueue.length) {
      el.hidden = true; el.innerHTML = '';
      if (G) G.holdWave = false;
      var fn = bugAfter; bugAfter = null;
      if (fn) fn();
      if (G && R && R.consume) R.consume(G);
      if (R && R.flushEarlyBonus) R.flushEarlyBonus();
      return;
    }
    var k = bugQueue.shift(), en = D.ENEMIES[k], ck = suggestedCounter(k), T = D.TOWERS[ck];
    var trait = en.trait || en.tip || '';
    el.innerHTML = '<div class="bug-card">' +
      '<p class="bug-kicker">' + (en.boss ? 'New boss!' : 'New bug!') + '</p>' +
      '<div class="bug-row"><canvas class="bug-icon" data-bug="' + k + '" width="88" height="88" style="width:44px;height:44px"></canvas>' +
      '<div class="bug-copy"><b>' + en.name + '</b><span>' + trait + '</span>' +
      (T ? '<div class="bug-counter"><canvas class="ficon sm" data-type="' + ck + '"></canvas><span>Best frog: <b>' + T.name + '</b></span></div>' : '') +
      '</div><button class="btn green" data-act="gotit">Got it</button></div></div>';
    el.hidden = false;
    var bc = el.querySelector('canvas.bug-icon');
    if (bc && R.drawBugIcon) { bc.width = 88; bc.height = 88; R.drawBugIcon(bc, k); }
    el.querySelectorAll('canvas.ficon').forEach(function (c) { c.width = (c.clientWidth || 40) * 2; c.height = (c.clientHeight || 40) * 2; R.drawFrogIcon(c, c.dataset.type, save.hat); });
    if (!save.seen) save.seen = {};
    save.seen[k] = 1; persist();
  }
  if ($('#bug-card')) $('#bug-card').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act="gotit"]') || ev.target.closest('.bug-card');
    if (!b) return;
    ev.stopPropagation();
    showNextBugCard();
  });
  function trySendWave() {
    if (!G || !E.canSendWave(G)) return;
    var bonus = E.waveSendBonus(G);
    var news = unseenTypesInWave(G, G.wave);
    if (news.length) { openBugCards(news, function () { finishSend(bonus); }); return; }
    finishSend(bonus);
  }
  function finishSend(bonus) {
    if (!G) return;
    if (E.sendWave(G, bonus)) {
      updateHud(true);
      if (tutStep === 'start') { tutStep = null; hideCoach(); }
      else if (tutStep !== 'place') hideCoach();
    }
  }
  function maybeAutoWaveIntro() {
    if (!G || !G.autoWave || bugCardOpen() || paused || modalOpen || adShowing()) return;
    if (!E.canSendWave(G) || !(G.breakT > 0) || G.breakT > 1.1) return;
    var news = unseenTypesInWave(G, G.wave);
    if (!news.length) return;
    var bonus = E.waveSendBonus(G);
    openBugCards(news, function () { finishSend(bonus); });
  }
  $('#chorus').addEventListener('click', function () { if (adShowing()) return; if (E.chorus(G)) { coach('<b>CROAK!</b> The whole pond sings!', 1500); } else toast('Chorus charges as you squash bugs'); });
  $('#h-speed').addEventListener('click', function () { if (adShowing()) return; speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; updateHud(); });
  $('#h-pause').addEventListener('click', function () { if (adShowing()) return; openPause(); });

  // ---------- modals ----------
  var modalOpen = false, adOpen = false;
  function adShowing() { return adOpen || ($('#ad') && !$('#ad').hidden); }
  function modal(html, cls) {
    modalOpen = true; var m = $('#modal'); m.className = 'modal ' + (cls || ''); m.innerHTML = '<div class="panel">' + html + '</div>'; $('#modal-root').hidden = false;
    return m;
  }
  function closeModal() { modalOpen = false; $('#modal-root').hidden = true; $('#modal').innerHTML = ''; }
  function openPause() {
    paused = true;
    var m = modal('<h2>Paused</h2><button class="btn green big" data-a="resume">' + ic('play') + 'Resume</button><button class="btn blue" data-a="restart">Restart level</button><button class="btn blue" data-a="sound">' + (save.muted ? 'Sound: off' : 'Sound: on') + '</button><button class="btn blue" data-a="music">' + (save.music === false ? 'Music: off' : 'Music: on') + '</button><button class="btn red" data-a="quit">Quit to map</button>' + legalLinks() + '<p class="build-ver" id="build-ver">' + versionLabel() + '</p>');
    m.onclick = function (ev) {
      var a = ev.target.closest('[data-a]'); if (!a) return; a = a.dataset.a;
      if (a === 'resume') { closeModal(); paused = false; }
      if (a === 'restart') { closeModal(); startLevel(G.level); }
      if (a === 'sound') { save.muted = !save.muted; Sfx.setMuted(save.muted); persist(); closeModal(); openPause(); }
      if (a === 'music') { save.music = save.music === false; Sfx.setMusic(save.music); persist(); closeModal(); openPause(); }
      if (a === 'quit') { closeModal(); paused = false; G = null; showMap(); }
    };
  }
  function fliesFor(level, stars, first) { var b = 20 + 8 * level + stars * 6; if (first) return Math.max(30, b); return Math.ceil(b / 2); }
  function showVictory(lv, flies, pearls, stars) {
    var st = ''; for (var i = 0; i < 3; i++) st += '<span class="bigstar ' + (i < stars ? 'on' : '') + '" style="animation-delay:' + (0.15 + i * 0.25) + 's">' + (i < stars ? ICON.star : ICON.starOff) + '</span>';
    var last = lv >= D.LEVELS.length - 1;
    var m = modal('<h2 class="win">' + (last ? 'Pond saved!' : 'Victory!') + '</h2><div class="stars">' + st + '</div>' +
      '<div class="reward">' + ic('fly') + '<b id="w-flies">+' + flies + '</b> flies' + (pearls ? ' &nbsp; ' + ic('pearl') + '<b>+' + pearls + '</b>' : '') + '</div>' +
      '<button class="btn gold" data-a="double">' + ic('play', 'tv') + 'Watch ad: double flies</button>' +
      (last ? '<p class="small">You cleared the pond! More levels coming.</p>' : '<button class="btn green big" data-a="next">Next level</button>') +
      '<button class="btn blue" data-a="map">Map</button>', 'win');
    m.onclick = function (ev) {
      if (adShowing()) return;
      var a = ev.target.closest('[data-a]'); if (!a) return; var k = a.dataset.a;
      if (k === 'double') { a.disabled = true; Ads.showRewarded('double_flies').then(function (ok) { if (ok) { save.flies += flies; persist(); $('#w-flies').textContent = '+' + flies * 2; a.textContent = 'Doubled!'; Sfx.play('coin'); } else a.disabled = false; }); }
      if (k === 'next') afterLevel(function () { startLevel(lv + 1); });
      if (k === 'map') afterLevel(showMap);
    };
  }
  function onWin() {
    if (!G || G.winHandled) return;
    G.winHandled = true;
    var lv = G.level, prev = save.stars[lv] || 0, stars = G.stars, first = prev === 0, flies = fliesFor(lv, stars, first), pearls = 0;
    if (stars === 3 && prev < 3) pearls += 5;
    if (first && D.LEVELS[lv].boss) pearls += 20;
    save.stars[lv] = Math.max(prev, stars); save.flies += flies; save.pearls += pearls; save.stats.levelEnds++; persist(); flushCloud('level');
    recordFinishedLevel();
    Sfx.play('win'); R.spawnParticles(W / 2, H * 0.35, 80, '#FFE14D', 400, 5, { up: 200, g: 500 });
    showVictory(lv, flies, pearls, stars);
    var now = Date.now() / 1000;
    if (Ads.shouldShowInterstitial(save.stats, now, lv)) {
      save.stats.lastInterstitial = now; persist();
      Ads.showInterstitial('level_end').then(function () {
        if (G && G.status === 'won' && !modalOpen) showVictory(lv, flies, pearls, stars);
      });
    }
  }
  function onDead() {
    if (!G || G.deadHandled) return;
    G.deadHandled = true;
    Sfx.play('lose');
    var canRevive = !G.revived, waveAtDeath = G.wave;
    var m = modal('<h2 class="lose">The bugs got in!</h2><p>Wave ' + G.wave + ' of ' + G.waves.length + '</p>' +
      (canRevive ? '<button class="btn gold big revive-btn" data-a="revive">' + ic('play', 'tv') + '<span class="revive-copy"><b>Watch ad to continue</b><small>+5 lives</small></span></button>' : '') +
      '<button class="btn green" data-a="retry">Try again</button><button class="btn blue" data-a="map">Map</button>' +
      '<p class="small">Tip: spend flies on <b>Upgrades</b> to get stronger.</p>', 'lose');
    m.onclick = function (ev) {
      if (adShowing()) return;
      var a = ev.target.closest('[data-a]'); if (!a) return; var k = a.dataset.a;
      if (k === 'revive') {
        a.disabled = true;
        Ads.showRewarded('revive').then(function (ok) {
          if (ok && G && E.revive(G)) {
            G.deadHandled = false;
            closeModal();
            coach('Second chance! Bugs are dazed. Wave ' + waveAtDeath + ' continues.', 2000);
          } else { a.disabled = false; }
        });
      }
      if (k === 'retry') { recordFinishedLevel(); save.stats.levelEnds++; persist(); var l = G.level; afterLevel(function () { startLevel(l); }); }
      if (k === 'map') { recordFinishedLevel(); save.stats.levelEnds++; persist(); afterLevel(showMap); }
    };
  }
  function afterLevel(next) {
    closeModal();
    next();
  }

  // mock ad / purchase UI (browser + test mode only)
  Ads.setMockUi(function (kind, info) {
    if (kind !== 'purchase') Sfx.duck(true);
    return new Promise(function (resolve) {
      var root = $('#ad'), fast = window.__FAST_ADS, settled = false;
      adOpen = true;
      function finish(v) {
        if (settled) return;
        settled = true; adOpen = false; root.hidden = true; root.onclick = null; Sfx.duck(false); resolve(v);
      }
      if (kind === 'purchase') {
        root.innerHTML = '<div class="adbox"><div class="adtag">TEST MODE \u00B7 no real payment</div><h3>' + info.name + '</h3><p>' + info.desc + '</p><p class="price">' + info.price + '</p><button class="btn green" data-r="1">Buy (simulated)</button><button class="btn blue" data-r="0">Cancel</button></div>';
        root.hidden = false;
        root.onclick = function (ev) { ev.stopPropagation(); var b = ev.target.closest('[data-r]'); if (!b) return; finish(b.dataset.r === '1'); };
        return;
      }
      var secs = window.__AD_SECS != null ? window.__AD_SECS : (fast ? 0.2 : kind === 'rewarded' ? 3 : 2);
      root.innerHTML = '<div class="adbox fake"><div class="adtag">Test ad \u00B7 ' + (kind === 'rewarded' ? 'reward after video' : 'interstitial') + '</div><div class="adart"><canvas class="ficon big" data-type="tongue"></canvas></div><h3>Your ad here</h3><p>Real ads (AdMob) appear in the store build.</p><div class="adcount" id="adcount">' + Math.ceil(secs) + '</div></div>';
      root.hidden = false;
      root.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
      var c = root.querySelector('canvas'); c.width = 160; c.height = 160; R.drawFrogIcon(c, 'tongue', 'crown');
      var left = secs, iv = setInterval(function () {
        left -= 0.1; var el = $('#adcount'); if (el) el.textContent = Math.max(0, Math.ceil(left));
        if (left <= 0) { clearInterval(iv); finish(true); }
      }, fast ? 20 : 100);
    });
  });

  // ---------- screens ----------
  var screen = 'title';
  var mapWorld = 0;
  var navLock = 0;
  function show(name) {
    if (screen !== name) navLock = Date.now();
    screen = name; document.body.dataset.screen = name;
    ['title', 'map', 'upgrades', 'shop'].forEach(function (n) { $('#scr-' + n).hidden = n !== name; });
    var g = name === 'game'; $('#hud').hidden = !g; $('#bottom').hidden = !g; $('#sheet').hidden = !g; cv.style.visibility = g ? 'visible' : 'hidden';
    if (!g) { hideCoach(); closeSheet(); }
    $('#bg').hidden = g;
  }
  function wallet() { return '<div class="wallet"><span>' + ic('fly') + save.flies + '</span><span>' + ic('pearl') + save.pearls + '</span></div>'; }
  function openExternal(url) {
    if (!url) return;
    try {
      var C = window.Capacitor, P = C && C.Plugins;
      if (P && P.Browser && typeof P.Browser.open === 'function') return P.Browser.open({ url: url });
      if (P && P.App && typeof P.App.openUrl === 'function') return P.App.openUrl({ url: url });
    } catch (e) {}
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  function legalLinks() {
    var L = (window.MONETIZATION && window.MONETIZATION.legal) || {};
    var html = '<nav class="legal">' +
      '<a href="' + L.privacy + '" data-url="' + L.privacy + '">Privacy Policy</a>' +
      '<a href="' + L.terms + '" data-url="' + L.terms + '">Terms</a>' +
      '<a href="' + L.support + '" data-url="' + L.support + '">Support</a>';
    if (Ads.canManageConsent && Ads.canManageConsent()) {
      html += '<button type="button" class="consent" data-consent="1">Manage ad consent</button>';
    }
    return html + '</nav>';
  }
  function openSettings(from) {
    var src = from || screen;
    var restoreBtn = isWebBuild() ? '' : '<button class="btn blue" data-a="restore">Restore purchases</button>';
    var m = modal('<h2>Settings</h2>' +
      '<button class="btn blue" data-a="sound">' + (save.muted ? 'Sound: off' : 'Sound: on') + '</button>' +
      '<button class="btn blue" data-a="music">' + (save.music === false ? 'Music: off' : 'Music: on') + '</button>' +
      restoreBtn +
      legalLinks() +
      '<p class="build-ver" id="build-ver">' + versionLabel() + '</p>' +
      '<button class="btn green" data-a="close">Done</button>');
    m.onclick = function (ev) {
      var a = ev.target.closest('[data-a]'); if (!a) return;
      var k = a.dataset.a;
      if (k === 'sound') { save.muted = !save.muted; Sfx.setMuted(save.muted); persist(); a.textContent = save.muted ? 'Sound: off' : 'Sound: on'; }
      else if (k === 'music') { save.music = save.music === false; Sfx.setMusic(save.music !== false); persist(); a.textContent = save.music === false ? 'Music: off' : 'Music: on'; }
      else if (k === 'restore') { restorePurchases(); }
      else if (k === 'close') { closeModal(); if (src === 'title') showTitle(); else if (src === 'game') updateHud(true); }
    };
    if (isWebBuild()) {
      var ver = document.getElementById('build-ver');
      if (ver) {
        ver.style.cursor = 'pointer';
        ver.title = 'QA';
        ver.onclick = function (ev) {
          ev.stopPropagation();
          var now = Date.now();
          if (now - (openSettings._tapAt || 0) > 2000) openSettings._taps = 0;
          openSettings._tapAt = now;
          openSettings._taps = (openSettings._taps || 0) + 1;
          if (openSettings._taps >= 5) { openSettings._taps = 0; qaUnlockAll(); }
        };
      }
    }
  }
  function showTitle() {
    var today = todayKey(), daily = save.daily !== today;
    $('#scr-title').innerHTML = '<div class="logo"><h1>Lily<span>ward</span></h1><p class="tag">Frog Pond Defense</p></div>' +
      '<div class="menu"><button class="btn green huge" data-go="map">' + ic('play') + 'Play</button>' +
      '<div class="row"><button class="btn blue" data-go="upgrades">Upgrades</button><button class="btn pink" data-go="shop">Shop</button></div>' +
      (daily
        ? '<button class="btn gold" data-go="daily">' + ic('gift') + 'Daily gift</button>'
        : '<button class="btn" data-go="daily" disabled>Gift claimed — back tomorrow</button>') +
      (refOn() ? '<button class="btn blue" data-go="invite">Invite a friend</button>' : '') +
      '<button class="btn blue" data-go="settings">Settings</button></div>' +
      '<div class="foot"><button class="iconbtn" data-go="sound" aria-label="Sound">' + (save.muted ? ICON.mute : ICON.sound) + '</button><button class="iconbtn' + (save.music === false ? ' off' : '') + '" data-go="music" aria-label="Music">' + (save.music === false ? ICON.noteOff : ICON.note) + '</button><span>\u00A9 2026 Jonidge \u00B7 jonidge@yahoo.com</span></div>' +
      legalLinks();
    show('title'); drawIcons('#scr-title');
  }
  function worldUnlocks() {
    var un = unlockedLevels(), first = [];
    D.LEVELS.forEach(function (L, i) { if (first[L.world] == null) first[L.world] = i; });
    return first.map(function (start) { return un > start; });
  }
  function continueLevelIndex() {
    var un = unlockedLevels(), i, unbeaten = -1, under = -1;
    for (i = 0; i < D.LEVELS.length && i < un; i++) {
      var st = save.stars[i] || 0;
      if (st <= 0 && unbeaten < 0) unbeaten = i;
      if (st < 3 && under < 0) under = i;
    }
    if (unbeaten >= 0) return unbeaten;
    if (under >= 0) return under;
    return Math.max(0, Math.min(un, D.LEVELS.length) - 1);
  }
  function showMap(worldIdx) {
    var un = unlockedLevels(), total = save.stars.reduce(function (a, b) { return a + (b || 0); }, 0);
    var open = worldUnlocks();
    var continueAt = continueLevelIndex();
    if (worldIdx == null) {
      mapWorld = (D.LEVELS[continueAt] && D.LEVELS[continueAt].world) || 0;
    } else mapWorld = worldIdx;
    if (!open[mapWorld]) mapWorld = open.lastIndexOf(true); if (mapWorld < 0) mapWorld = 0;
    var W = D.WORLDS[mapWorld] || { name: 'Willow Pond' };
    var tabs = '', nodes = '', ni = 0;
    (D.WORLDS || []).forEach(function (w, wi) {
      var wLocked = !open[wi], wStars = 0, wMax = 0;
      D.LEVELS.forEach(function (L, i) { if (L.world === wi) { wMax += 3; wStars += save.stars[i] || 0; } });
      tabs += '<button class="wtab' + (wi === mapWorld ? ' on' : '') + (wLocked ? ' locked' : '') + '" data-world="' + wi + '"' + (wLocked ? ' disabled' : '') + '>' +
        '<b>' + w.name + '</b><span>' + (wLocked ? 'Clear ' + ((D.WORLDS[wi - 1] || {}).name || ('World ' + wi)) + ' first' : (wStars + '/' + wMax + ' stars')) + '</span></button>';
    });
    D.LEVELS.forEach(function (L, i) {
      if ((L.world || 0) !== mapWorld) return;
      var locked = i >= un, s = save.stars[i] || 0, st = '', num = (L.stage != null ? L.stage : i) + 1;
      for (var k = 0; k < 3; k++) st += k < s ? ICON.star : ICON.starOff;
      nodes += '<button class="node ' + (locked ? 'locked' : '') + (L.boss ? ' boss' : '') + (i === un - 1 && !s ? ' current' : '') + (i === continueAt ? ' continue' : '') + '" data-level="' + i + '" style="--i:' + (ni++) + '"' + (locked ? ' disabled' : '') + '>' +
        '<span class="num">' + (locked ? ICON.lock : num) + '</span><span class="ntext"><span class="nname">' + L.name + '</span><span class="nstars">' + st + '</span></span></button>';
    });
    var dailyOpen = save.daily !== todayKey();
    $('#scr-map').innerHTML = '<div class="top"><button class="iconbtn" data-go="title">' + ICON.back + '</button><h2>' + W.name + '</h2>' + wallet() + '</div>' +
      '<div class="wtabs">' + tabs + '</div>' +
      '<div class="worldinfo">' + ic('star') + total + ' / ' + D.LEVELS.length * 3 + '</div><div class="nodes">' + nodes + '</div>' +
      '<div class="row map-foot"><button class="btn blue" data-go="upgrades">Upgrades</button><button class="btn pink" data-go="shop">Shop</button>' +
      (dailyOpen ? '<button class="btn gold" data-go="daily">' + ic('gift') + 'Daily gift</button>' : '') + '</div>';
    show('map');
  }
  function showUpgrades() {
    var html = '<div class="top"><button class="iconbtn" data-go="back">' + ICON.back + '</button><h2>Pond Upgrades</h2>' + wallet() + '</div><div class="list">';
    Object.keys(D.UPGRADES).forEach(function (k) {
      var U = D.UPGRADES[k], lv = save.up[k] || 0, max = lv >= U.max, cost = U.cost[lv], pips = '';
      for (var i = 0; i < U.max; i++) pips += '<i class="' + (i < lv ? 'on' : '') + '"></i>';
      html += '<div class="item"><div class="info"><b>' + U.name + '</b><span>' + U.desc + '</span><div class="pips">' + pips + '</div></div>' +
        (max ? '<button class="btn gold" disabled>Max</button>' : '<button class="btn green' + (save.flies < cost ? ' poor' : '') + '" data-up="' + k + '">' + ic('fly') + cost + '</button>') + '</div>';
    });
    html += '</div><p class="small center">Earn flies by winning levels. Replays give half.</p>';
    $('#scr-upgrades').innerHTML = html; show('upgrades');
  }
  function showShop() {
    var html = '<div class="top"><button class="iconbtn" data-go="back">' + ICON.back + '</button><h2>Shop</h2>' + wallet() + '</div><div class="list">';
    var today = new Date().toISOString().slice(0, 10);
    ['daily_pearls', 'free_flies'].forEach(function (pl) {
      var L = window.MONETIZATION.rewardedLimits[pl], st = adState(pl);
      html += '<div class="item free"><div class="info"><b>' + (pl === 'daily_pearls' ? ic('pearl') + 'Free pearls' : ic('fly') + 'Free flies') + '</b><span>Watch a short video: +' + L.amount + ' ' + (pl === 'daily_pearls' ? 'pearls' : 'flies') + '</span>' +
        '<span class="left" data-left="' + pl + '">' + st.left + ' of ' + L.perDay + ' left today</span></div><button class="btn gold" data-shop="' + pl + '" data-wait="' + pl + '"' + (st.left && !st.wait ? '' : ' disabled') + '>' + adLabel(st) + '</button></div>';
    });
    IAP.products.forEach(function (p) {
      var owned = (p.sku === 'remove_ads' && save.removeAds) || (p.sku === 'starter_pack' && save.starter);
      html += '<div class="item ' + (p.sku === 'starter_pack' ? 'hot' : '') + '"><div class="info"><b>' + p.name + '</b><span>' + p.desc + '</span></div><button class="btn pink" data-iap="' + p.sku + '"' + (owned ? ' disabled' : '') + '>' + (owned ? 'Owned' : p.price) + '</button></div>';
    });
    html += '<h3 class="sec">Frog hats</h3><div class="hats">';
    Object.keys(D.HATS).forEach(function (k) {
      var h = D.HATS[k], own = !!save.hats[k], on = save.hat === k;
      var price = own ? (on ? 'Wearing' : 'Wear') : h.flies ? ic('fly') + h.flies : ic('pearl') + h.price;
      html += '<button class="hat ' + (on ? 'on' : '') + '" data-hat="' + k + '"><canvas class="ficon" data-type="tongue" data-hat="' + k + '"></canvas><span>' + h.name + '</span><em>' + price + '</em></button>';
    });
    html += '</div>';
    if (!isWebBuild()) html += '<button class="btn blue small shop-note" data-shop="restore">Restore purchases</button>';
    html += '<p class="small center shop-note">Optional rewards and purchases. The campaign is fully playable without them.</p></div>';
    $('#scr-shop').innerHTML = html; show('shop'); drawIcons('#scr-shop');
  }
  function drawIcons(root) { document.querySelectorAll(root + ' canvas.ficon').forEach(function (c) { c.width = (c.clientWidth || 48) * 2; c.height = (c.clientHeight || 48) * 2; R.drawFrogIcon(c, c.dataset.type, c.dataset.hat || save.hat); }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  /** rewarded-video budget per placement: N per local day + short cooldown */
  function adState(pl) {
    var L = window.MONETIZATION.rewardedLimits[pl]; save.ads = save.ads || {};
    var a = save.ads[pl]; if (!a || a.day !== today()) a = save.ads[pl] = { day: today(), count: 0, last: 0 };
    var wait = Math.max(0, Math.ceil((a.last + L.cooldownSec * 1000 - Date.now()) / 1000));
    return { left: Math.max(0, L.perDay - a.count), wait: wait };
  }
  function adLabel(st) { return !st.left ? 'Tomorrow' : st.wait ? 'Ready in ' + st.wait + 's' : ic('play', 'tv') + 'Watch'; }
  setInterval(function () {
    if (screen !== 'shop') return;
    document.querySelectorAll('[data-wait]').forEach(function (b) {
      var st = adState(b.dataset.wait), lbl = adLabel(st);
      if (b.dataset.lbl !== lbl) { b.dataset.lbl = lbl; b.innerHTML = lbl; b.disabled = !(st.left && !st.wait); }
    });
  }, 500);
  var backTo = 'map';
  document.body.addEventListener('click', function (ev) {
    Sfx.unlock();
    if (adShowing() && !ev.target.closest('#ad')) return;
    var link = ev.target.closest('[data-url]');
    if (link) { ev.preventDefault(); openExternal(link.getAttribute('data-url')); return; }
    var consent = ev.target.closest('[data-consent]');
    if (consent) { ev.preventDefault(); if (Ads.showPrivacyOptions) Ads.showPrivacyOptions(); return; }
    var b = ev.target.closest('[data-go],[data-level],[data-world],[data-up],[data-iap],[data-hat],[data-shop]'); if (!b || b.disabled) return;
    Sfx.play('tap');
    var go = b.dataset.go;
    if (go && Date.now() - navLock < 280) return;
    if (go === 'map') showMap();
    else if (go === 'title') showTitle();
    else if (go === 'upgrades') { backTo = screen; showUpgrades(); }
    else if (go === 'shop') { backTo = screen; showShop(); }
    else if (go === 'invite') openInvite();
    else if (go === 'settings') openSettings('title');
    else if (go === 'back') { if (backTo === 'title') showTitle(); else showMap(); }
    else if (go === 'sound') { save.muted = !save.muted; Sfx.setMuted(save.muted); persist(); showTitle(); }
    else if (go === 'music') { save.music = save.music === false; Sfx.setMusic(save.music); persist(); showTitle(); }
    else if (go === 'daily') {
      if (save.daily === todayKey()) { toast('Come back tomorrow for another gift'); return; }
      save.daily = todayKey(); save.flies += 30; save.pearls += 3; persist();
      toast('Daily gift: +30 flies, +3 pearls!'); Sfx.play('upgrade');
      b.disabled = true; b.classList.remove('gold'); b.innerHTML = 'Gift claimed!';
    }
    else if (b.dataset.world != null) showMap(+b.dataset.world);
    else if (b.dataset.level != null) startLevel(+b.dataset.level);
    else if (b.dataset.up) {
      var k = b.dataset.up, U = D.UPGRADES[k], c = U.cost[save.up[k] || 0];
      if (save.flies < c) { toast('Need more flies \u2014 win levels!'); return; }
      save.flies -= c; save.up[k] = (save.up[k] || 0) + 1; persist(); Sfx.play('upgrade'); showUpgrades();
    } else if (b.dataset.iap) {
      IAP.purchase(b.dataset.iap).then(function (r) {
        if (!r.ok) return; var p = IAP.find(r.sku);
        if (p.sku === 'remove_ads') { save.removeAds = true; Ads.removed = true; }
        if (p.sku === 'starter_pack') { save.starter = true; save.hats.crown = 1; }
        save.pearls += p.pearls || 0; save.flies += p.flies || 0; persist(); flushCloud('purchase'); toast('Thank you! ' + p.name + ' unlocked'); Sfx.play('win'); showShop();
      });
    } else if (b.dataset.hat) {
      var hk = b.dataset.hat, h = D.HATS[hk];
      if (!save.hats[hk]) {
        if (h.flies) { if (save.flies < h.flies) return toast('Need ' + h.flies + ' flies'); save.flies -= h.flies; }
        else { if (save.pearls < h.price) return toast('Need ' + h.price + ' pearls'); save.pearls -= h.price; }
        save.hats[hk] = 1; Sfx.play('upgrade');
      }
      save.hat = hk; R.hat = hk; persist(); showShop();
    } else if (b.dataset.shop === 'daily_pearls' || b.dataset.shop === 'free_flies') {
      var pl = b.dataset.shop, LIM = window.MONETIZATION.rewardedLimits[pl], st0 = adState(pl);
      if (!st0.left || st0.wait) return;
      b.disabled = true;
      Ads.showRewarded(pl).then(function (ok) {
        if (!ok) { showShop(); return; }
        var a = save.ads[pl]; a.count++; a.last = Date.now();
        if (pl === 'daily_pearls') save.pearls += LIM.amount; else save.flies += LIM.amount;
        persist(); toast('+' + LIM.amount + (pl === 'daily_pearls' ? ' pearls!' : ' flies!')); Sfx.play('coin'); showShop();
      });
    } else if (b.dataset.shop === 'restore') { restorePurchases(); }
  });

  function grantRestored(skus) {
    var names = [];
    (skus || []).forEach(function (id) {
      var p = IAP.find(id);
      if (id === 'remove_ads') { save.removeAds = true; Ads.removed = true; names.push((p && p.name) || 'Remove Ads'); }
      if (id === 'starter_pack' && !save.starter) {
        save.starter = true; save.hats.crown = 1;
        if (p) { save.pearls += p.pearls || 0; save.flies += p.flies || 0; }
        names.push((p && p.name) || 'Starter Pond Pack');
      }
    });
    persist();
    flushCloud('restore');
    if (screen === 'shop') showShop();
    return names;
  }
  function restorePurchases() {
    return IAP.restore().then(function (r) {
      if (!r || !r.ok) { toast('Could not restore purchases'); return r; }
      var names = grantRestored(r.restored || []);
      if (names.length) toast('Restored: ' + names.join(', '));
      else toast('No purchases to restore');
      return r;
    });
  }
  var toastT = null;
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 1800); }
  // mobile-safe audio unlock: the first touch/click/key anywhere starts the audio context (and music)
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (evn) { document.addEventListener(evn, function () { Sfx.unlock(); }, { capture: true, passive: true }); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (G && screen === 'game' && !modalOpen) openPause();
      flushCloud('background');
    } else if (CloudSaveRuntime && CloudSaveRuntime.sync) {
      CloudSaveRuntime.sync(save);
    }
  });
  try {
    var CapApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (CapApp && CapApp.addListener) {
      CapApp.addListener('appStateChange', function (state) {
        if (state && state.isActive === false) flushCloud('background');
        else if (state && state.isActive && CloudSaveRuntime && CloudSaveRuntime.sync) CloudSaveRuntime.sync(save);
      });
    }
  } catch (eCap) {}


  function qaUnlockAll() {
    if (!isWebBuild()) return false;
    var i, pearls = save.pearls, flies = save.flies;
    for (i = 0; i < D.LEVELS.length; i++) save.stars[i] = Math.max(save.stars[i] || 0, 1);
    save.pearls = pearls; save.flies = flies;
    persist();
    toast('QA: all levels unlocked');
    if (screen === 'map' || screen === 'title') showMap();
    return true;
  }
  function applyQaParams() {
    if (!isWebBuild()) return;
    try {
      var q = new URLSearchParams(location.search || ''), lv, wr;
      if (q.get('qa') === 'unlockall') qaUnlockAll();
      lv = q.get('level');
      wr = q.get('world');
      if (lv != null && lv !== '') {
        lv = parseInt(lv, 10);
        if (lv === lv && lv >= 0 && lv < D.LEVELS.length) { startLevel(lv); return; }
      }
      if (wr != null && wr !== '') {
        wr = parseInt(wr, 10);
        if (wr === wr && wr >= 0 && wr < (D.WORLDS || []).length) showMap(wr);
      }
    } catch (e) {}
  }
  showTitle();
  applyQaParams();
  if (refOn()) {
    Ref.init();
    try { Ref.ingestLaunch({ url: location.href + (location.hash || '') }); } catch (e) {}
    try {
      var C = window.Capacitor, P = C && C.Plugins;
      if (P && P.App && P.App.getLaunchUrl) P.App.getLaunchUrl().then(function (r) { if (r && r.url) Ref.ingestLaunch({ url: r.url }); maybeFirstLaunchInvite(); });
      if (P && P.App && P.App.addListener) P.App.addListener('appUrlOpen', function (r) { if (r && r.url) { Ref.ingestLaunch({ url: r.url }); if (Ref.status().prefill) openCodePrompt(); } });
    } catch (e) {}
    syncInvites();
    maybeFirstLaunchInvite();
    window.addEventListener('online', function () { syncInvites(); });
  }
  // test hooks (harmless in production)
  window.__ll = {
    get state() { return G; }, get save() { return save; }, get screen() { return screen; },
    step: function (n) { for (var i = 0; i < n && G && G.status === 'play'; i++) E.step(G, 1 / 60); },
    start: startLevel, build: function (pi, type) { return E.build(G, pi, type); }, showMap: showMap, showShop: showShop,
    showUpgrades: showUpgrades, onWin: onWin, referrals: Ref,
    qaUnlock: qaUnlockAll, isWebBuild: isWebBuild
  };
})();
