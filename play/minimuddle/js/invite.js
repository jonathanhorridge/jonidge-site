/* Minimuddle glue for the shared Jonidge invite-a-friend module (www/js/referrals.js, spec /workspace/referrals/SPEC.md).
 *
 * - OFF by default: MG_CONFIG.features.referrals === false -> nothing is shown, nothing is stored, no network. Play is unchanged.
 * - ON without a Firebase web config (www/js/firebase-config.js is null) -> the player's code is shown, code entry + play units
 *   queue locally, and no network call is made (stub / local-only mode).
 * - Inviter-only rewards in Minimuddle coins (Reward A 40, Reward B 100, cap 10 friends). The friend gets nothing extra.
 * - A play unit = one finished 1P round (solo or vs the computer). Two-player rounds never count, never show invite UI and
 *   never receive a reward mid-round: grants and the first-launch card wait until the player is back on the hub.
 * - Optional and never required: the first-launch card is skippable ("Not now"), and the code field also lives in Settings. */
(function (root) {
  'use strict';
  var CFG = root.MG_CONFIG || {}, PREF = root.MG_REF, N = root.MGNative || null;
  var KEY = ((CFG.referrals || {}).storageKey) || 'minimuddle:ref:v1';
  var REF = null, pendingGrants = [], refPrefillShown = null, MG = null;

  /** test mode = anything that is not a real player on a real install: the web ?referrals=1 hook (flag off), headless/automated
   *  browsers (navigator.webdriver: Playwright, screenshot scripts), localhost / file:// dev pages, or MG_TEST_MODE set by a test.
   *  In test mode no live Firebase connection can be created (also enforced in referrals.js and referrals-firebase.js). */
  function testMode() {
    if (root.MG_TEST_MODE || root.MG_REF_TEST_MODE) return true;
    if (!(CFG.features && CFG.features.referrals)) return true;
    if (root.navigator && root.navigator.webdriver) return true;
    var h = (root.location && root.location.hostname) || '', pr = (root.location && root.location.protocol) || '';
    if (!(N && N.isNative) && (pr === 'file:' || /^(localhost|127\.|0\.0\.0\.0|\[::1\]|10\.|192\.168\.)/.test(h))) return true;
    return false;
  }
  function LOCALHOST() { var l = root.location || {}; return l.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(l.hostname || ''); }   // GT P3: test hook only on a local dev server
  function on() { return !!PREF && !!((CFG.features && CFG.features.referrals) || (!(N && N.isNative) && LOCALHOST() && /[?&]referrals=1/.test(location.search))); }   // ?referrals=1: web-only test hook (local stub, still no network)
  /** localStorage with a Capacitor Preferences mirror (same pattern as platform.js) */
  function makeStore() {
    var NATIVE = !!(N && N.isNative), chain = Promise.resolve();
    return {
      whenReady: function (cb) { if (!NATIVE) return cb(); N.Preferences.get({ key: KEY }).then(function (r) { if (r && r.value != null) { try { localStorage.setItem(KEY, r.value); } catch (e) {} } }).catch(function () {}).then(function () { cb(); }); },
      read: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
      write: function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} if (NATIVE) chain = chain.then(function () { return N.Preferences.set({ key: KEY, value: v }); }).catch(function () {}); },
      clear: function () { try { localStorage.removeItem(KEY); } catch (e) {} if (NATIVE) chain = chain.then(function () { return N.Preferences.remove({ key: KEY }); }).catch(function () {}); }
    };
  }
  var store = null;
  function playing() { return !!(MG && MG.run()); }
  function ui() { return MG.ui; }
  function esc(s) { return ui().esc(s); }

  function grant(it) {
    // never during a round (and never inside a 2P round): hold the coins until the hub
    if (playing()) { pendingGrants.push(it); return; }
    var amt = it.kind === 'A' ? REF.cfg.rewardA : REF.cfg.rewardB;   // our own configured amounts, never the inbox item's number
    ui().addCoins(amt);
    ui().toast(it.kind === 'A' ? 'Your friend finished their first games. You earned ' + amt + ' coins. Thank you for sharing.' : 'Your friend keeps playing! You earned ' + amt + ' more coins. Thank you for sharing.');
  }
  function copy(text) {
    var nav = root.navigator;
    function old() { try { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = document.execCommand('copy'); t.remove(); return !!ok; } catch (e) { return false; } }
    if (nav && nav.clipboard && nav.clipboard.writeText) return nav.clipboard.writeText(text).then(function () { return true; }, function () { return old(); });
    return Promise.resolve(old());
  }
  var REASON = { format: "That doesn't look like a code (6 letters and numbers).", self: "That's your own code. Share it with a friend instead.", already: "You've already added a friend's code.", rate: 'Lots of tries today. Please try again tomorrow.', off: '' };
  var SAVED = "Code saved. Your friend gets a thank-you after you've played a few games.";

  function codeField(prefill) {
    return '<div class="row invrow"><input id="invIn" class="field" inputmode="text" autocomplete="off" autocapitalize="characters" maxlength="80" placeholder="Enter a code" aria-label="Friend\'s code" value="' + esc(prefill || '') + '">' +
      '<button class="btn ghost small" id="invPaste">Paste</button><button class="btn p1 small" id="invUse">Use</button></div><p class="note" id="invMsg"></p>';
  }
  function wireField(v, after) {
    var p = v.querySelector('#invPaste'), u = v.querySelector('#invUse'), msg = function (t) { var m = v.querySelector('#invMsg'); if (m) m.textContent = t; };
    if (p) p.onclick = function () { var nav = root.navigator; if (!(nav && nav.clipboard && nav.clipboard.readText)) return msg('Long-press the box to paste.');
      nav.clipboard.readText().then(function (t) { var i = v.querySelector('#invIn'); if (i) i.value = PREF.parseInput(t) || t || ''; }, function () { msg('Long-press the box to paste.'); }); };
    if (u) u.onclick = function () { var i = v.querySelector('#invIn'), res = REF.applyCode(i ? i.value : '');
      if (!res.ok) return msg(REASON[res.reason] || "That code didn't work.");
      REF.flush({ force: true }); ui().toast(SAVED); after && after(); };
  }
  /** Settings > Invite a friend */
  function openInvite() {
    if (!REF) return;
    var info = REF.status(), c = REF.cfg, rd = info.redeem;
    var html = '<h2>Invite a friend</h2><p class="sub">Totally optional. Share your code with a friend. When they have played a few games, you get coins.</p>' +
      '<div class="codebig" aria-label="Your invite code">' + esc(info.code) + '</div>' +
      '<div class="row"><button class="btn ghost" id="invCopy">Copy code</button><button class="btn p1" id="invShare">Share</button></div>' +
      '<p class="note"><b>' + info.successfulInvites + ' of ' + info.cap + '</b> invites used</p>' +
      '<p class="note">How it works: a friend enters your code and plays a few games. You get <b>' + c.rewardA + ' coins</b>, and <b>' + c.rewardB + ' more</b> once they keep playing. Up to ' + info.cap + ' friends. Your friend gets nothing extra for installing.</p>' +
      (info.waiting ? "<p class=\"note\">We'll add your invite reward when you're back online.</p>" : '') +
      '<h3 class="invh">Have a friend\'s code?</h3>' +
      (rd && rd.state !== 'rejected' ? '<p class="note">Code <b>' + esc(rd.code) + '</b> is saved. ' + (rd.state === 'queued' ? "We'll check it when you're online. " : '') + "Your friend gets a thank-you after you've played a few games.</p>"
        : (rd && rd.state === 'rejected' ? '<p class="note">' + (rd.reason === 'cap' ? "That friend's invite list is full, but thanks for trying." : "That code didn't work. You can try another.") + '</p>' : '') + codeField(info.prefill));
    var v = ui().openLayer(html);
    v.querySelector('#invCopy').onclick = function () { copy(REF.myCode()).then(function (ok) { ui().toast(ok ? 'Code copied. Paste it to a friend.' : 'Your code is ' + REF.myCode()); }); };
    v.querySelector('#invShare').onclick = function () {
      REF.share({ nativeShare: N && N.isNative && N.Share ? function (o) { return N.Share.share(o); } : null,
        webShare: root.navigator && root.navigator.share ? function (o) { return root.navigator.share(o); } : null, copy: copy }).then(function (r) {
        if (r.ok && r.via === 'copy') ui().toast('Invite text copied. Paste it to a friend.'); else if (!r.ok && !r.cancelled) ui().toast("Couldn't open sharing just now. Your code is " + REF.myCode());
      });
    };
    wireField(v, function () { v.close(); openInvite(); });
  }
  /** first-launch (or link pre-fill) card: skippable, never a gate, never during a round */
  function maybeCard() {
    if (!REF || playing() || document.querySelector('#layer').children.length) return;
    var info = REF.status();
    if (info.prefill && refPrefillShown !== info.prefill) {
      refPrefillShown = info.prefill; REF.markPromptSeen();
      var v = ui().openLayer("<h2>Have a friend's code?</h2><p class=\"sub\">A friend invited you. Add their code if you like. It's optional, and nothing changes for you.</p><div class=\"codebig\">" + esc(info.prefill) + '</div><div class="row"><button class="btn ghost" id="invNo">Not now</button><button class="btn p1" id="invOk">Confirm</button></div>', { center: true });
      v.querySelector('#invOk').onclick = function () { var r = REF.confirmPrefill(); if (r.ok) { REF.flush({ force: true }); ui().toast(SAVED); } v.close(); };
      v.querySelector('#invNo').onclick = function () { REF.dismissPrefill(); v.close(); };
      return;
    }
    if (!info.promptSeen && !info.redeem) {
      REF.markPromptSeen();
      var w = ui().openLayer("<h2>Have a friend's code?</h2><p class=\"sub\">Optional. If a friend gave you an invite code, add it here (or later in Settings). You won't get anything extra; your friend gets a small thank-you after you've played a few games.</p>" + codeField('') + '<button class="btn ghost" id="invNo">Not now</button>', { center: true });
      wireField(w, function () { w.close(); }); w.querySelector('#invNo').onclick = function () { w.close(); };
    }
  }
  var INV = {
    on: function () { return !!REF; },
    init: function (mg) {
      MG = mg; if (!on()) return;
      store = makeStore();
      store.whenReady(function () {
        // live Firebase only when the real flag is on AND this is not a test/automation/dev run; everything else gets the local stub (no network)
        if (testMode()) root.MG_REF_TEST_MODE = true;
        var backend = root.MG_REF_TEST_MODE ? null : PREF.backendFromConfig(root.MG_FIREBASE_CONFIG, root);
        REF = PREF.init(CFG.referrals || {}, { store: store, backend: backend, online: function () { return !root.navigator || root.navigator.onLine !== false; }, onGrant: grant });
        if (!REF.enabled) { REF = null; return; }
        var q = new URLSearchParams(location.search), link = q.get('invite'); if (link) REF.ingestLaunch({ url: '?invite=' + link });
        if (N && N.isNative && N.App && N.App.addListener) N.App.addListener('appUrlOpen', function (e) { if (e && e.url && REF.ingestLaunch({ url: e.url })) setTimeout(maybeCard, 300); });
        if (N && N.isNative && N.App && N.App.getLaunchUrl) N.App.getLaunchUrl().then(function (r) { if (REF && r && r.url && REF.ingestLaunch({ url: r.url })) setTimeout(maybeCard, 300); }).catch(function () {});   // cold start from https://jonidge.com/i/minimuddle/<code>
        REF.recordDayOpen(); REF.flush();
        root.addEventListener('online', function () { REF.flush({ force: true }); });
        document.addEventListener('visibilitychange', function () { if (!document.hidden && REF) { REF.recordDayOpen(); REF.flush(); } });
        setInterval(function () { if (REF && !playing() && REF.status().waiting) REF.flush(); }, 20000);
        if (!q.get('game')) setTimeout(maybeCard, 900);
      });
    },
    /** called by core once per finished 1P round (never for 2P) */
    playUnit: function () { if (REF) REF.recordPlayUnit(); },
    /** back on the hub: pay held rewards, flush the queue, maybe show the first-launch card */
    onHub: function () { if (!REF) return; var h = pendingGrants; pendingGrants = []; h.forEach(grant); REF.flush(); setTimeout(maybeCard, 600); },
    open: openInvite,
    reset: function () { if (store) store.clear(); REF = null; pendingGrants = []; if (on()) INV.init(MG); },
    ref: function () { return REF; }
  };
  root.MG_INVITE = INV;
})(typeof self !== 'undefined' ? self : this);
