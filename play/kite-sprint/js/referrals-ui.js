/* Invite-a-friend screens: Invite sheet, "Have a friend's code?" card (first launch + Settings), reward toasts. All of it is hidden when
 * KC_CONFIG.referrals.mode is 'off' (the default): every html helper then returns '' and nothing is wired. Optional, skippable, never blocks play. */
(function (root) {
  'use strict';
  var R = root.KCReferrals, doc = root.document;
  var $ = function (id) { return doc.getElementById(id); };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function Store() { return root.KCStore; }
  function click() { try { root.Sfx.unlock(); root.Sfx.play('click', 0.5); } catch (e) {} }
  function on() { return !!(R && R.enabled()); }
  var N = root.KiteNative || null;

  var REASON = {
    invalid: 'That code didn\u2019t work. Please check it and try again.',
    self: 'That\u2019s your own code, so it can\u2019t be used. A friend can use it.',
    already: 'You have already used a friend\u2019s code on this device.',
    used: 'You have already used a friend\u2019s code on this device.',
    rate: 'Too many tries for today. Please try again tomorrow.',
    off: 'Invites are not available right now.', error: 'Something went wrong. You can keep playing and try again later.'
  };

  // ---------- start-up (called once from app.js after the save is loaded) ----------
  function start() {
    if (!R) return;
    try {
      R.init({ grant: function (n) { Store().addBreeze(n); refreshWallet(); } });
      if (!on()) return;
      R.ingestLaunch({ url: root.location.href });
      nativeLaunch();
      R.recordDayOpen(); R.sync().then(function () { toastNew(); });
      root.addEventListener('online', function () { R.sync().then(function () { toastNew(); }); });
      doc.addEventListener('visibilitychange', function () { if (!doc.hidden) R.sync().then(function () { toastNew(); }); });
    } catch (e) {}
  }
  /** Native only, and only if those optional bridge pieces exist in this build: deep link + Android Play install referrer (read once). */
  function nativeLaunch() {
    if (!(N && N.isNative)) return;
    try {
      if (N.App && N.App.getLaunchUrl) N.App.getLaunchUrl().then(function (r) { if (r && r.url) { R.ingestLaunch({ url: r.url }); maybeFirstLaunch(); } }).catch(function () {});
      if (N.App && N.App.addListener) N.App.addListener('appUrlOpen', function (e) { if (e && e.url && R.ingestLaunch({ url: e.url }).ok) maybeFirstLaunch(); });
      if (N.platform === 'android' && N.InstallReferrer && N.InstallReferrer.getReferrer && !R.referrerRead()) {
        R.referrerRead(true);
        N.InstallReferrer.getReferrer().then(function (r) { R.ingestLaunch({ playReferrer: r && (r.referrer || r.installReferrer) }); maybeFirstLaunch(); }).catch(function () {});
      }
    } catch (e) {}
  }
  function refreshWallet() {
    try { Array.prototype.forEach.call(doc.querySelectorAll('.breeze'), function (el) { if (/🌬️/.test(el.textContent)) el.textContent = '🌬️ ' + Store().data.breeze; }); } catch (e) {}
  }

  // ---------- toasts for rewards ----------
  function copyFor(n) {
    var cur = R.config().currencyName;
    return (n.kind === 'B' ? 'Your friend is still playing.' : 'Your friend finished their first games.') + ' You earned ' + n.amount + ' ' + cur + '. Thank you for sharing.';
  }
  function toast(msg) {
    var t = doc.createElement('div'); t.className = 'ref-toast'; t.setAttribute('role', 'status'); t.textContent = msg; doc.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, 5200);
  }
  function toastNew() {
    if (!on()) return;
    var unseen = R.status().inbox.filter(function (n) { return !n.seen; });
    if (!unseen.length || $('invite')) return;
    toast(copyFor(unseen[unseen.length - 1]) + (unseen.length > 1 ? ' (+' + (unseen.length - 1) + ' more)' : ''));
    R.markNoticesSeen(); var b = $('b-invite'); if (b) b.classList.remove('dot');
  }

  // ---------- Home / Settings entries ----------
  function unseenCount() { return R.status().inbox.filter(function (n) { return !n.seen; }).length; }
  function homeHtml() { return on() ? '<div class="row2"><button class="btn mini invite' + (unseenCount() ? ' dot' : '') + '" id="b-invite">🎁 Invite a friend</button></div>' : ''; }
  function wireHome() { var b = $('b-invite'); if (b) b.onclick = function () { click(); openInvite(); }; maybeFirstLaunch(); }
  function settingsHtml() {
    if (!on()) return '';
    var s = R.status();
    return '<div class="ref-set"><button class="btn mini" id="b-invite2">🎁 Invite a friend</button>' + (s.redeemed ? '' : '<button class="btn mini" id="b-havecode">Have a friend\u2019s code?</button>') + '</div>';
  }
  function wireSettings(m) {
    var a = $('b-invite2'), b = $('b-havecode');
    if (a) a.onclick = function () { click(); m.remove(); openInvite(); };
    if (b) b.onclick = function () { click(); m.remove(); openCode(false); };
  }

  // ---------- Invite sheet ----------
  function shareNow(btn) {
    var text = R.shareText(), done = function (label) { if (btn) { btn.textContent = label; setTimeout(function () { btn.textContent = 'Share'; }, 1800); } };
    try {
      if (N && N.isNative && N.Share) { N.Share.share({ text: text, dialogTitle: 'Invite a friend' }).catch(function () {}); return; }   // system share sheet: the player picks one person and one channel
      if (root.navigator.share) { root.navigator.share({ text: text }).catch(function () {}); return; }
      copyText(text).then(function (ok) { done(ok ? 'Link copied!' : 'Copy the code above'); });
    } catch (e) {}
  }
  function copyText(t) {
    if (root.navigator.clipboard && root.navigator.clipboard.writeText) return root.navigator.clipboard.writeText(t).then(function () { return true; }, function () { return legacyCopy(t); });
    return Promise.resolve(legacyCopy(t));
  }
  function legacyCopy(t) { try { var a = doc.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; doc.body.appendChild(a); a.select(); var ok = doc.execCommand('copy'); a.remove(); return !!ok; } catch (e) { return false; } }
  function inviteBody() {
    var s = R.status(), cur = s.currency, used = s.successfulInvites, pct = Math.round(100 * used / s.cap);
    var offline = (s.lastSyncOk === false) || (root.navigator && root.navigator.onLine === false);
    var rec = s.inbox.slice(-3).reverse().map(function (n) { return '<li>' + esc(copyFor(n)) + '</li>'; }).join('');
    var mine = s.redeemed ? '<p class="fine left">You joined with a friend\u2019s code (' + esc(s.redeemed.code) + '). ' + (s.redeemed.courtesy ? 'Enjoy the game!' : 'Thanks for playing!') + '</p>' : '';
    return '<div class="card invite-card"><h2>Invite a friend</h2>' +
      '<div class="ref-code" id="ref-code" aria-label="Your invite code">' + esc(s.code) + '</div>' +
      '<div class="row2"><button class="btn" id="ref-copy">Copy</button><button class="btn primary" id="ref-share">Share</button></div>' +
      '<div class="ref-prog"><div class="bar"><i style="width:' + pct + '%"></i></div><small id="ref-count">' + used + ' of ' + s.cap + ' invites used</small></div>' +
      (rec ? '<ul class="ref-recent">' + rec + '</ul>' : '') +
      (offline ? '<p class="ref-offline" id="ref-offline">We\u2019ll add your invite reward when you\u2019re back online.</p>' : '') +
      '<h3>How it works</h3><ol class="ref-how"><li>Send your code or link to a friend you choose.</li><li>They play a few runs of ' + esc(root.KC_CONFIG.title) + '.</li><li>You get ' + s.rewardA + ' ' + esc(cur) + ', and ' + s.rewardB + ' more if they keep playing. Up to ' + s.cap + ' friends.</li></ol>' +
      '<p class="fine left">Inviting is optional and the game never needs it. Your friend gets nothing extra for installing. No contacts are read.</p>' + mine +
      '<button class="btn primary" id="ref-close">Done</button></div>';
  }
  function openInvite() {
    if (!on()) return; var old = $('invite'); if (old) old.remove();
    var m = doc.createElement('div'); m.className = 'modal invite'; m.id = 'invite'; m.innerHTML = inviteBody(); doc.body.appendChild(m);
    R.markNoticesSeen(); var hb = $('b-invite'); if (hb) hb.classList.remove('dot');
    m.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.id) { if (t === m) m.remove(); return; }
      if (t.id === 'ref-close') { click(); m.remove(); }
      else if (t.id === 'ref-copy') { click(); copyText(R.shareText()).then(function (ok) { t.textContent = ok ? 'Copied!' : 'Select the code'; setTimeout(function () { t.textContent = 'Copy'; }, 1600); }); }
      else if (t.id === 'ref-share') { click(); shareNow(t); }
    });
    R.sync().then(function () { var c = $('invite'); if (c && c === m) { var s = R.status(); var n = $('ref-count'); if (n) n.textContent = s.successfulInvites + ' of ' + s.cap + ' invites used'; var bar = m.querySelector('.ref-prog i'); if (bar) bar.style.width = Math.round(100 * s.successfulInvites / s.cap) + '%'; var o = $('ref-offline'); if (o && s.lastSyncOk) o.remove(); } });
  }

  // ---------- "Have a friend's code?" card ----------
  function openCode(first) {
    if (!on() || $('refcode')) return;
    var s = R.status(), pre = s.pendingCode;
    var m = doc.createElement('div'); m.className = 'modal refcode'; m.id = 'refcode';
    m.innerHTML = '<div class="card"><h2>Have a friend\u2019s code?</h2>' +
      '<p class="fine left">' + (pre ? 'We found this code from your friend\u2019s link. Confirm it, or skip.' : 'Optional. Type the code your friend sent you. You can skip this and play right away.') + '</p>' +
      '<input id="ref-input" class="ref-input" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="12" placeholder="AB3K9Q" value="' + esc(pre) + '" aria-label="Friend\u2019s invite code">' +
      '<p class="ref-msg" id="ref-msg" role="status"></p>' +
      '<div class="row2"><button class="btn" id="ref-paste">Paste</button><button class="btn primary" id="ref-ok">' + (pre ? 'Confirm' : 'Use code') + '</button></div>' +
      '<button class="btn" id="ref-skip">Not now</button>' +
      '<p class="fine">Your friend is thanked after you\u2019ve played a few runs. You don\u2019t get anything extra for entering a code.</p></div>';
    doc.body.appendChild(m); R.markFirstShown();
    var inp = $('ref-input'), msg = $('ref-msg');
    function say(t, good) { msg.textContent = t; msg.className = 'ref-msg' + (good ? ' good' : ' bad'); }
    function close() { m.remove(); }
    m.addEventListener('click', function (e) {
      var id = e.target && e.target.id;
      if (id === 'ref-skip') { click(); R.dismissPending(); close(); }
      else if (id === 'ref-paste') { click(); try { root.navigator.clipboard.readText().then(function (t) { inp.value = R.normalizeCode(t).slice(0, 12); }, function () { say('Paste isn\u2019t allowed here. Please type the code.'); }); } catch (er) { say('Paste isn\u2019t allowed here. Please type the code.'); } }
      else if (id === 'ref-ok') {
        click(); var r = R.applyCode(inp.value);
        if (r.ok) { say('Thanks! Your friend will be thanked once you\u2019ve played a few runs.', true); setTimeout(close, 1500); }
        else say(REASON[r.reason] || REASON.invalid);
      }
    });
    inp.addEventListener('input', function () { inp.value = inp.value.toUpperCase(); });
  }
  var waiting = null;
  /** First-launch card. Waits until the welcome card / tutorial are out of the way, shows once (or whenever a link pre-filled a code), never blocks. */
  function maybeFirstLaunch() {
    if (!on() || waiting) return;
    var s = R.status();
    if (s.redeemed || $('refcode')) return;
    if (s.firstShown && !s.pendingCode) return;
    var tries = 0;
    waiting = setInterval(function () {
      tries++;
      if (tries > 240) { clearInterval(waiting); waiting = null; return; }                          // give up after ~2 minutes; the next Home visit tries again
      var u = doc.getElementById('ui'); if (!u || !u.classList.contains('home')) return;           // not on Home (in a run, tutorial...): keep waiting
      if ($('welcome') || $('settings') || $('sheet') || $('refcode') || $('invite')) return;      // another card is open: wait
      clearInterval(waiting); waiting = null; openCode(true);
    }, 500);
  }
  function playUnit() { try { if (on()) { R.recordPlayUnit(); } } catch (e) {} }

  root.KCReferralsUI = { start: start, enabled: on, homeHtml: homeHtml, wireHome: wireHome, settingsHtml: settingsHtml, wireSettings: wireSettings, maybeFirstLaunch: maybeFirstLaunch, playUnit: playUnit, openInvite: openInvite, openCode: openCode, toastNew: toastNew, REASON: REASON };
})(typeof self !== 'undefined' ? self : this);
