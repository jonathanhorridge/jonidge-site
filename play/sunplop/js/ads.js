/* Ads: Google AdMob via @capacitor-community/admob in the app, with Google UMP consent (EEA/UK/CH + US states) and
 * iOS App Tracking Transparency. In a plain browser (web build, tests) the same API shows placeholder ads.
 * Order (legal/guides/ads-consent.md): age signal -> UMP consent info (every launch) -> consent form if required ->
 * only if canRequestAds: initialise the Mobile Ads SDK and load ads. The game never waits for any of this. */
(function (root) {
  'use strict';
  var P = root.Platform || { native: false, os: 'web' }, CFG = (root.SUNPLOP_CONFIG || {}).ads || {}, N = P.N;
  var AdMob = P.native && N ? N.AdMob : null, OS = P.os;
  var listeners = [];
  /** Live ads only in a native release build (Capacitor.DEBUG === false). Web, tests and debug builds use official test units. */
  function testing() {
    var flag = CFG.useTestAds;
    if (flag === true || flag === false) return flag;
    var cap = root.Capacitor;
    return !(P.native && cap && cap.DEBUG === false);
  }
  function units() {
    var set = testing() && CFG.testUnits ? CFG.testUnits : (CFG.units || {});
    return set[OS] || {};
  }
  function on(ev, fn) { if (AdMob) AdMob.addListener(ev, fn).then(function (h) { listeners.push(h); }); }

  var Ads = {
    enabled: true,               // banner slot visible (hidden after the "No ads" purchase)
    native: !!AdMob,
    started: false, sdkReady: false, canRequest: false, consentStatus: 'UNKNOWN', privacyRequired: false,
    child: false, minor: false, att: 'unknown', lastDialogAt: 0,
    interstitialLoaded: false, rewardedLoaded: false, bannerShown: false, bannerWanted: false, bannerPaused: 0,
    bannerFails: 0, _bannerTimer: null, onStrip: null,   // consecutive banner load failures (backoff) / pending retry timer / hook: the strip height changed
    bannerH: 0, bannerMarginUsed: null,   // reserved strip height and the margin the native banner was placed with (CSS px = dp = pt)
    log: [],
    _logErr: function (where, e) {
      var code = e && (e.code != null ? e.code : (e.data && e.data.code));
      var msg = (e && e.message) || (e ? String(e) : 'unknown');
      var line = where + (code != null && code !== '' ? ' code ' + code : '') + ' ' + msg;
      Ads.log.push(line); if (Ads.log.length > 60) Ads.log.shift();
      if (root.console && console.warn) console.warn('[Sunplop ads] ' + line);
    },

    /** Call once at app start. Resolves when consent is settled (the game is already playable). */
    start: function () {
      if (!AdMob) return Promise.resolve(Ads);
      if (Ads._start) return Ads._start;
      Ads.started = true;
      Ads._start = P.Age.check().then(function (flag) {
        Ads.child = flag === 'child'; Ads.minor = flag === 'minor';
        var req = { tagForUnderAgeOfConsent: Ads.child || Ads.minor };
        if (testing() && CFG.consentDebugGeography) req.debugGeography = CFG.consentDebugGeography === 'EEA' ? 1 : CFG.consentDebugGeography === 'US' ? 3 : 0;
        if (testing() && CFG.testDeviceIds && CFG.testDeviceIds.length) req.testDeviceIdentifiers = CFG.testDeviceIds;
        return AdMob.requestConsentInfo(req);
      }).then(function (info) {
        if (info && info.status === 'REQUIRED' && info.isConsentFormAvailable) { Ads.lastDialogAt = Date.now(); return AdMob.showConsentForm(); }
        return info;
      }).then(function (info) { Ads._consent(info); return Ads._initSdk(); })
        .catch(function (e) { Ads._logErr('consent', e); })
        .then(function () { return Ads; });
      return Ads._start;
    },
    _consent: function (info) {
      if (!info) return;
      Ads.consentStatus = info.status; Ads.canRequest = !!info.canRequestAds;
      Ads.privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
    },
    _initSdk: function () {
      if (!Ads.canRequest || Ads.sdkReady || Ads._initing) return Promise.resolve();
      Ads._initing = true;   // set synchronously: two callers in the same tick must not both initialise and register the listeners twice
      // iOS: no ad SDK start (and so no ad request) while the ATT question is still open for a user we will ask.
      // The ATT explainer comes after the first completed level; requestTracking() starts the SDK afterwards.
      var gate = (OS === 'ios' && !Ads.child && !Ads.minor)
        ? AdMob.trackingAuthorizationStatus().then(function (r) { Ads.att = r.status; return r.status !== 'notDetermined'; }).catch(function () { return true; })
        : Promise.resolve(true);
      return gate.then(function (go) {
        Ads.attPending = !go;
        if (!go) { Ads._initing = false; return; }
        return Ads._initNow();
      });
    },
    _initNow: function () {
      return AdMob.initialize({
        initializeForTesting: testing(), testingDevices: testing() ? (CFG.testDeviceIds || []) : [],
        tagForChildDirectedTreatment: Ads.child, tagForUnderAgeOfConsent: Ads.child || Ads.minor,
        maxAdContentRating: CFG.maxAdContentRating || 'General'
      }).then(function () {
        Ads.sdkReady = true;
        if (Ads._listening) { Ads._loadInterstitial(); Ads._loadRewarded(); if (Ads.bannerWanted) Ads._showBanner(); return; }   // listeners are registered exactly once per app run
        Ads._listening = true;
        on('interstitialAdDismissed', function () { Ads.interstitialLoaded = false; Ads._fire('interstitialDone'); Ads._loadInterstitial(); });
        on('interstitialAdFailedToShow', function (err) { Ads.interstitialLoaded = false; Ads._logErr('interstitial FailedToShow', err); Ads._fire('interstitialDone'); });
        on('interstitialAdFailedToLoad', function (err) { Ads.interstitialLoaded = false; Ads._logErr('interstitial FailedToLoad', err); });
        // Reward: counted once per show session (a stray or repeated event cannot grant twice, and an event with no session is ignored).
        on('onRewardedVideoAdReward', function () { var r = Ads._rewardRun; if (r && r.shown && !r.earned) r.earned = true; else Ads._logErr('rewarded Reward', { code: 'ignored', message: r ? 'duplicate reward event' : 'reward event without a running request' }); });
        // Dismissed / failed to show end the session and PRELOAD the next ad. They never show anything.
        on('onRewardedVideoAdDismissed', function () { Ads.rewardedLoaded = false; Ads._fire('rewardedDone'); Ads._loadRewarded(); });
        on('onRewardedVideoAdFailedToShow', function (err) { Ads.rewardedLoaded = false; Ads._logErr('rewarded FailedToShow', err); Ads._fire('rewardedDone'); });
        on('onRewardedVideoAdFailedToLoad', function (err) { Ads.rewardedLoaded = false; Ads._logErr('rewarded FailedToLoad', err); });
        Ads._loadInterstitial(); Ads._loadRewarded();
        // Reserved strip = the banner's real (adaptive) height once it has an ad; 0 on no fill. hideBanner() also reports
        // 0 x 0: ignore that while a popup has it paused, so the page does not jump under the popup.
        on('bannerAdSizeChanged', function (sz) { if (Ads.bannerShown && Ads.bannerPaused === 0 && !Ads._hidden) Ads._strip(sz && sz.height > 0 ? sz.height : 0); });
        on('bannerAdLoaded', function () {
          Ads.bannerFails = 0; clearTimeout(Ads._bannerTimer); Ads._bannerTimer = null; Ads.log.push('banner loaded'); if (Ads.log.length > 60) Ads.log.shift();
          if (Ads.bannerShown && !Ads._hidden && !Ads.bannerH && Ads._lastSize) Ads._strip(Ads._lastSize);
        });
        // No fill / load error: the plugin has already destroyed the native view, so forget it (bannerShown = false), give the strip
        // back (0 px, no gap) and try again later with backoff. A later screen change or popup close also asks again.
        on('bannerAdFailedToLoad', function (err) { Ads._logErr('banner FailedToLoad', err); Ads._bannerGone(); Ads._bannerRetry(); });
        if (Ads.bannerWanted) Ads._showBanner();
      }).catch(function (e) { Ads._logErr('init', e); })
        .then(function () { Ads._initing = false; });
    },
    _waiters: {},
    _fire: function (k) { var w = Ads._waiters[k]; Ads._waiters[k] = null; if (w) w(); },
    _opts: function (id) { return { adId: id, isTesting: testing(), npa: Ads.child || Ads.minor }; },
    _loadInterstitial: function () {
      if (!Ads.sdkReady || !units().interstitial) return Promise.resolve(false);
      return AdMob.prepareInterstitial(Ads._opts(units().interstitial)).then(function () { Ads.interstitialLoaded = true; return true; })
        .catch(function (e) { Ads.interstitialLoaded = false; Ads._logErr('prepareInterstitial', e); return false; });
    },
    /** Load one rewarded ad. Resolves true if it is ready. Concurrent calls share the in-flight promise. */
    _loadRewarded: function () {
      if (!Ads.sdkReady || !units().rewarded) return Promise.resolve(false);
      if (Ads._loadingRewarded) return Ads._loadingRewarded;
      Ads._loadingRewarded = new Promise(function (res) {
        var settled = false, ms = (CFG.loadTimeoutMs != null ? CFG.loadTimeoutMs : 8000);
        var timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          if (!Ads.rewardedLoaded) Ads._logErr('prepareRewardVideoAd', { code: 'timeout', message: 'load timed out' });
          res(!!Ads.rewardedLoaded);
        }, ms);
        AdMob.prepareRewardVideoAd(Ads._opts(units().rewarded)).then(function () {
          if (settled) { Ads.rewardedLoaded = true; return; }
          settled = true; clearTimeout(timer); Ads.rewardedLoaded = true; res(true);
        }).catch(function (e) {
          if (settled) return;
          settled = true; clearTimeout(timer); Ads.rewardedLoaded = false; Ads._logErr('prepareRewardVideoAd', e); res(false);
        });
      }).then(function (ok) { Ads._loadingRewarded = null; return ok; });
      return Ads._loadingRewarded;
    },
    /** Try to have a rewarded ad ready. `tries` is the number of load attempts (2 = one retry). */
    _ensureRewarded: function (tries) {
      if (OS === 'ios' && Ads.attPending) return Promise.resolve(false);
      var run = function () {
        if (OS === 'ios' && Ads.attPending) return false;
        if (!Ads.sdkReady) return false;
        if (Ads.rewardedLoaded) return true;
        var n = tries || 2;
        var attempt = function (left) {
          return Ads._loadRewarded().then(function (ok) {
            if (ok || Ads.rewardedLoaded) return true;
            if (left <= 1) return false;
            return attempt(left - 1);
          });
        };
        return attempt(n);
      };
      if (Ads.sdkReady) return Promise.resolve().then(run);
      return Ads._initSdk().then(run);
    },
    /** Show the loaded rewarded ad for the running request (run). Called at most once per request: run.shown. */
    _presentRewarded: function (run) {
      if (run.shown) { Ads._logErr('showRewardVideoAd', { code: 'duplicate', message: 'second show for the same request blocked' }); return Promise.resolve(false); }
      run.shown = true; Ads.bannerPause(true);
      return new Promise(function (res) {
        var wd = setTimeout(function () { Ads._logErr('rewarded', { code: 'watchdog', message: 'no dismiss event after ' + Ads.showTimeoutMs + ' ms' }); Ads._fire('rewardedDone'); }, Ads.showTimeoutMs);
        Ads._waiters.rewardedDone = function () { clearTimeout(wd); Ads.bannerPause(false); res(!!run.earned); };
        AdMob.showRewardVideoAd().catch(function (e) {
          Ads._logErr('showRewardVideoAd', e);
          // "already showing" means another ad owns the screen: leave it alone (its own events end the request)
          if (e && (e.code === 'REWARDED_AD_ALREADY_SHOWING')) return;
          Ads._fire('rewardedDone');
        });
      });
    },
    showTimeoutMs: 180000,
    /** True while a rewarded request (loading or showing) is running. */
    rewardBusy: function () { return !!Ads._rewardRun; },

    /** Rewarded video (always user-initiated, reward stated before). Resolves true only if the reward was earned.
     *  ui(placement) = placeholder used in the browser build. unavailable(reason) is called if no ad can be shown
     *  ('att' on iOS before the tracking prompt, otherwise 'unavailable'). loading() is called when a load/retry starts. */
    showRewarded: function (placement, ui, unavailable, loading) {
      if (!AdMob) return ui ? ui(placement) : Promise.resolve(true);
      // In-flight guard: one request at a time. A second tap while one is loading or showing does nothing (no second load chain,
      // no second show), so a single request can never turn into several ads.
      if (Ads._rewardRun) { Ads._logErr('showRewarded', { code: 'busy', message: 'ignored: a rewarded request is already running (' + placement + ')' }); return Promise.resolve(false); }
      var run = Ads._rewardRun = { placement: placement, shown: false, earned: false };
      var begin = function () {
        if (OS === 'ios' && Ads.attPending) { if (unavailable) unavailable('att'); return false; }
        if (Ads.sdkReady && Ads.rewardedLoaded) return Ads._presentRewarded(run);
        if (loading) loading();
        return Ads._ensureRewarded(2).then(function (ok) {
          if (OS === 'ios' && Ads.attPending) { if (unavailable) unavailable('att'); return false; }
          if (!ok || !Ads.rewardedLoaded) { if (unavailable) unavailable('unavailable'); return false; }
          return Ads._presentRewarded(run);
        });
      };
      var end = function (ok) { if (Ads._rewardRun === run) Ads._rewardRun = null; return !!ok; };
      return (Ads._start || Ads.start()).then(begin).then(end, function (e) { Ads._logErr('showRewarded', e); return end(false); });
    },
    /** Interstitial between levels only (never in the daily, never on launch / mid-puzzle / right after a purchase or a
     *  consent or tracking dialog). Resolves when dismissed or immediately when nothing is shown. */
    showInterstitial: function (placement, ui) {
      if (!AdMob) return ui ? ui(placement) : Promise.resolve();
      if (!Ads.sdkReady || !Ads.interstitialLoaded || Date.now() - Ads.lastDialogAt < 30000) { Ads._loadInterstitial(); return Promise.resolve(); }
      Ads.bannerPause(true);
      return new Promise(function (res) {
        Ads._waiters.interstitialDone = function () { Ads.bannerPause(false); res(); };
        AdMob.showInterstitial().catch(function (e) { Ads._logErr('showInterstitial', e); Ads._fire('interstitialDone'); });
      });
    },

    // ---------- banner: anchored adaptive banner at BOTTOM_CENTER, directly above the tab bar ----------
    // #ad-banner is a strip in the bottom dock (index.html: strip, then the tab bar). Its height is the banner's real height
    // while an ad is showing and 0 otherwise (no fill, "No ads", no consent / SDK not started), so there is never empty space
    // and page content (and the puzzle board) never sits under the ad. The native view is placed with
    //   position BOTTOM_CENTER, margin = tab bar height above the safe area. Not shown (held hidden, strip 0) in a puzzle,
    //   and not on the very first screen of the very first session.
    // The plugin measures that margin from the bottom safe-area edge itself (Android: adds the remaining navigation-bar
    // inset; iOS: anchored to safeAreaLayoutGuide, above the home indicator), so the safe area must NOT be in the margin.
    // Units: CSS px = dp in the Android WebView (device-width viewport, no zoom) and = pt in WKWebView, the plugin's units.
    _syncDock: function () {
      var app = root.document && document.getElementById('app'), dock = document.getElementById('dock');
      // offsetHeight = CSS px: on tablets (html zoom 1.5) getBoundingClientRect() is in zoomed px and would over-reserve by 50%
      if (app) app.style.setProperty('--dock-h', (dock ? dock.offsetHeight : 0) + 'px');
    },
    _strip: function (h) {
      h = Math.max(0, Math.round(h || 0)); if (h) Ads._lastSize = h;
      Ads.bannerH = h;
      var s = root.document && document.getElementById('ad-banner');
      if (s) { s.style.height = h + 'px'; s.classList.toggle('filled', h > 0); }
      Ads._syncDock();
      if (Ads.onStrip) { try { Ads.onStrip(h); } catch (e) {} }
    },
    /** The native banner view is gone (load failed, plugin destroyed it): forget it and give the reserved strip back. */
    _bannerGone: function () {
      Ads.bannerShown = false; Ads._hidden = false; Ads.bannerMarginUsed = null; Ads._lastSize = 0; Ads.bannerFails++;
      Ads._strip(0);
    },
    /** Ask for a new banner later: 30 s, 60 s, 2 min, then every 5 min (CFG.bannerRetryMs overrides). Only while a banner is wanted. */
    _bannerRetry: function () {
      if (Ads._bannerTimer || !Ads.bannerWanted || Ads.bannerShown) return;
      var steps = CFG.bannerRetryMs || [30000, 60000, 120000, 300000];
      var delay = steps[Math.min(Math.max(Ads.bannerFails, 1) - 1, steps.length - 1)];
      Ads._bannerTimer = setTimeout(function () {
        Ads._bannerTimer = null;
        if (Ads.bannerWanted && !Ads.bannerShown) Ads._showBanner();
      }, delay);
    },
    _safeBottom: function () {
      var d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:0;padding-bottom:var(--safe-b);visibility:hidden;pointer-events:none';
      document.body.appendChild(d); var h = d.getBoundingClientRect().height; d.remove(); return h;
    },
    /** Bottom margin for the native banner: the visible tab bar's height minus its safe-area padding; 0 when it is hidden. */
    bannerMargin: function () {
      var tb = document.getElementById('tabbar');
      if (!tb || getComputedStyle(tb).display === 'none') return 0;
      return Math.max(0, Math.round(tb.getBoundingClientRect().height - Ads._safeBottom()));
    },
    /** want: show the banner here. hold: not here, but keep the loaded banner hidden for later (a puzzle is open, or the
     *  first screen of the very first session). Neither: remove it ("No ads", ads disabled). */
    setBanner: function (want, hold) {
      Ads.bannerWanted = !!want;
      if (!want && Ads._bannerTimer) { clearTimeout(Ads._bannerTimer); Ads._bannerTimer = null; }
      var slot = root.document && document.getElementById('ad-banner');
      if (!AdMob) { Ads._strip(want && slot && !slot.classList.contains('hidden') ? 50 : 0); return; }   // browser: 320x50 placeholder
      if (want) {
        if (!Ads.bannerShown) return Ads._showBanner();
        if (Ads._hidden) { Ads._hidden = false; if (Ads.bannerPaused === 0) { AdMob.resumeBanner().catch(function () {}); Ads._strip(Ads._lastSize || 0); } }
        Ads.layoutBanner();   // re-measure every render (tab bar, insets, rotation) and move the banner if needed
      } else if (hold) {
        Ads._strip(0);
        if (Ads.bannerShown && !Ads._hidden) { Ads._hidden = true; AdMob.hideBanner().catch(function () {}); }
      } else {
        Ads._strip(0); Ads._hidden = false;
        if (Ads.bannerShown) { Ads.bannerShown = false; Ads.bannerMarginUsed = null; AdMob.removeBanner().catch(function () {}); }
      }
    },
    _showBanner: function () {
      if (!Ads.sdkReady || !units().banner || Ads.bannerShown || Ads.bannerPaused > 0 || Ads._bannerTimer) return;   // _bannerTimer: waiting out the retry backoff
      var slot = document.getElementById('ad-banner'); if (!slot || slot.classList.contains('hidden')) return;
      Ads.bannerShown = true; Ads.bannerMarginUsed = Ads.bannerMargin();
      var o = Ads._opts(units().banner); o.adSize = 'ADAPTIVE_BANNER'; o.position = 'BOTTOM_CENTER'; o.margin = Ads.bannerMarginUsed;
      AdMob.showBanner(o).catch(function (e) { Ads._logErr('showBanner', e); Ads._bannerGone(); Ads._bannerRetry(); });
    },
    /** Screen change (tab bar shown/hidden): move the native banner so it stays right on top of the strip. */
    layoutBanner: function () {
      Ads._syncDock();
      if (!AdMob || !Ads.bannerShown || Ads._hidden || Ads.bannerPaused > 0) return;
      var m = Ads.bannerMargin(); if (m === Ads.bannerMarginUsed) return;
      Ads.bannerMarginUsed = m;
      var o = Ads._opts(units().banner); o.adSize = 'ADAPTIVE_BANNER'; o.position = 'BOTTOM_CENTER'; o.margin = m;
      AdMob.showBanner(o).catch(function (e) { Ads._logErr('moveBanner', e); });
    },
    /** Popups and full-screen ads must never sit under the native banner: hide it while they are open. */
    bannerPause: function (pause) {
      Ads.bannerPaused = Math.max(0, Ads.bannerPaused + (pause ? 1 : -1));
      if (!AdMob || !Ads.sdkReady) return;
      if (Ads.bannerPaused > 0 && Ads.bannerShown && !Ads._hidden) AdMob.hideBanner().catch(function () {});
      else if (Ads.bannerPaused === 0 && Ads.bannerWanted) { if (Ads.bannerShown) { if (!Ads._hidden) { AdMob.resumeBanner().catch(function () {}); Ads._strip(Ads._lastSize || Ads.bannerH); Ads.layoutBanner(); } } else Ads._showBanner(); }
    },

    /** Settings -> Manage privacy choices / Do Not Sell or Share (UMP privacy options form). */
    showPrivacyOptions: function () {
      if (!AdMob) return Promise.resolve(false);
      Ads.lastDialogAt = Date.now();
      Ads.bannerPause(true);
      return AdMob.showPrivacyOptionsForm().then(function () { return AdMob.requestConsentInfo({ tagForUnderAgeOfConsent: Ads.child || Ads.minor }); })
        .then(function (info) { Ads._consent(info); return Ads._initSdk(); }).then(function () { return true; }).catch(function () { return false; })
        .then(function (ok) { Ads.bannerPause(false); return ok; });
    },

    // ---------- iOS App Tracking Transparency (B4) ----------
    /** True when the app may ask (iOS, consent settled, status not determined, not a known minor). */
    canAskTracking: function () {
      if (!AdMob || OS !== 'ios') return Promise.resolve(false);
      // Wait for age + UMP to settle so we never ask a known under-13 (or other minor) and never ask before consent.
      return (Ads._start || Ads.start()).then(function () {
        if (Ads.child || Ads.minor) return false;
        return AdMob.trackingAuthorizationStatus().then(function (r) { Ads.att = r.status; return r.status === 'notDetermined'; }).catch(function () { return false; });
      });
    },
    requestTracking: function () {
      Ads.lastDialogAt = Date.now();
      return AdMob.requestTrackingAuthorization().then(function () { return AdMob.trackingAuthorizationStatus(); })
        .then(function (r) { Ads.att = r.status; Ads.lastDialogAt = Date.now(); return r.status; }).catch(function () { return 'error'; })
        .then(function (st) { return Ads._initSdk().then(function () { return st; }); });   // ads start only now (see _initSdk)
    },
    state: function () { return { native: Ads.native, sdkReady: Ads.sdkReady, attPending: !!Ads.attPending, canRequest: Ads.canRequest, consent: Ads.consentStatus, privacyRequired: Ads.privacyRequired, child: Ads.child, minor: Ads.minor, att: Ads.att, banner: Ads.bannerShown, bannerHidden: !!Ads._hidden, bannerH: Ads.bannerH, bannerMargin: Ads.bannerMarginUsed, log: Ads.log.slice() }; }
  };
  root.Ads = Ads;
})(typeof self !== 'undefined' ? self : this);
