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
    log: [],
    _logErr: function (where, e) {
      var code = e && (e.code != null ? e.code : (e.data && e.data.code));
      var msg = (e && e.message) || (e ? String(e) : 'unknown');
      var line = where + (code != null && code !== '' ? ' code ' + code : '') + ' ' + msg;
      Ads.log.push(line);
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
      // iOS: no ad SDK start (and so no ad request) while the ATT question is still open for a user we will ask.
      // The ATT explainer comes after the first completed level; requestTracking() starts the SDK afterwards.
      var gate = (OS === 'ios' && !Ads.child && !Ads.minor)
        ? AdMob.trackingAuthorizationStatus().then(function (r) { Ads.att = r.status; return r.status !== 'notDetermined'; }).catch(function () { return true; })
        : Promise.resolve(true);
      return gate.then(function (go) {
        Ads.attPending = !go;
        if (!go) return;
        Ads._initing = true;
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
        on('interstitialAdDismissed', function () { Ads.interstitialLoaded = false; Ads._fire('interstitialDone'); Ads._loadInterstitial(); });
        on('interstitialAdFailedToShow', function (err) { Ads.interstitialLoaded = false; Ads._logErr('interstitial FailedToShow', err); Ads._fire('interstitialDone'); });
        on('interstitialAdFailedToLoad', function (err) { Ads.interstitialLoaded = false; Ads._logErr('interstitial FailedToLoad', err); });
        on('onRewardedVideoAdReward', function () { Ads._rewardEarned = true; });
        on('onRewardedVideoAdDismissed', function () { Ads.rewardedLoaded = false; Ads._fire('rewardedDone'); Ads._loadRewarded(); });
        on('onRewardedVideoAdFailedToShow', function (err) { Ads.rewardedLoaded = false; Ads._logErr('rewarded FailedToShow', err); Ads._fire('rewardedDone'); });
        on('onRewardedVideoAdFailedToLoad', function (err) { Ads.rewardedLoaded = false; Ads._logErr('rewarded FailedToLoad', err); });
        Ads._loadInterstitial(); Ads._loadRewarded();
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
    _presentRewarded: function () {
      Ads._rewardEarned = false; Ads.bannerPause(true);
      return new Promise(function (res) {
        Ads._waiters.rewardedDone = function () { Ads.bannerPause(false); res(!!Ads._rewardEarned); };
        AdMob.showRewardVideoAd().catch(function (e) { Ads._logErr('showRewardVideoAd', e); Ads._fire('rewardedDone'); });
      });
    },

    /** Rewarded video (always user-initiated, reward stated before). Resolves true only if the reward was earned.
     *  ui(placement) = placeholder used in the browser build. unavailable(reason) is called if no ad can be shown
     *  ('att' on iOS before the tracking prompt, otherwise 'unavailable'). loading() is called when a load/retry starts. */
    showRewarded: function (placement, ui, unavailable, loading) {
      if (!AdMob) return ui ? ui(placement) : Promise.resolve(true);
      var begin = function () {
        if (OS === 'ios' && Ads.attPending) { if (unavailable) unavailable('att'); return false; }
        if (Ads.sdkReady && Ads.rewardedLoaded) return Ads._presentRewarded();
        if (loading) loading();
        return Ads._ensureRewarded(2).then(function (ok) {
          if (OS === 'ios' && Ads.attPending) { if (unavailable) unavailable('att'); return false; }
          if (!ok || !Ads.rewardedLoaded) { if (unavailable) unavailable('unavailable'); return false; }
          return Ads._presentRewarded();
        });
      };
      return (Ads._start || Ads.start()).then(begin);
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

    // ---------- banner: native view drawn over the reserved 50 px slot (#ad-banner) ----------
    setBanner: function (want) {
      Ads.bannerWanted = !!want;
      if (!AdMob) return;
      if (want) Ads._showBanner(); else if (Ads.bannerShown) { Ads.bannerShown = false; AdMob.removeBanner().catch(function () {}); }
    },
    _showBanner: function () {
      if (!Ads.sdkReady || !units().banner || Ads.bannerShown || Ads.bannerPaused > 0) return;
      var slot = document.getElementById('ad-banner'); if (!slot || slot.classList.contains('hidden')) return;
      var margin = Math.max(0, Math.round(root.innerHeight - slot.getBoundingClientRect().bottom));
      Ads.bannerShown = true;
      var o = Ads._opts(units().banner); o.adSize = 'BANNER'; o.position = 'BOTTOM_CENTER'; o.margin = margin;
      AdMob.showBanner(o).catch(function (e) { Ads.bannerShown = false; Ads._logErr('showBanner', e); });
    },
    /** Popups and full-screen ads must never sit under the native banner: hide it while they are open. */
    bannerPause: function (pause) {
      Ads.bannerPaused = Math.max(0, Ads.bannerPaused + (pause ? 1 : -1));
      if (!AdMob || !Ads.sdkReady) return;
      if (Ads.bannerPaused > 0 && Ads.bannerShown) AdMob.hideBanner().catch(function () {});
      else if (Ads.bannerPaused === 0 && Ads.bannerWanted) { if (Ads.bannerShown) AdMob.resumeBanner().catch(function () {}); else Ads._showBanner(); }
    },

    /** Settings -> Manage privacy choices / Do Not Sell or Share (UMP privacy options form). */
    showPrivacyOptions: function () {
      if (!AdMob) return Promise.resolve(false);
      Ads.lastDialogAt = Date.now();
      return AdMob.showPrivacyOptionsForm().then(function () { return AdMob.requestConsentInfo({ tagForUnderAgeOfConsent: Ads.child || Ads.minor }); })
        .then(function (info) { Ads._consent(info); return Ads._initSdk(); }).then(function () { return true; }).catch(function () { return false; });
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
    state: function () { return { native: Ads.native, sdkReady: Ads.sdkReady, attPending: !!Ads.attPending, canRequest: Ads.canRequest, consent: Ads.consentStatus, privacyRequired: Ads.privacyRequired, child: Ads.child, minor: Ads.minor, att: Ads.att, banner: Ads.bannerShown, log: Ads.log.slice() }; }
  };
  root.Ads = Ads;
})(typeof self !== 'undefined' ? self : this);
