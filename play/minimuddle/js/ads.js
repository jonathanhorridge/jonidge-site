/* Ads (Google AdMob via @capacitor-community/admob), modelled on Pocket Burrow's ads.js, plus a light, CAPPED interstitial.
 *   rewarded      always started by the player, reward stated first, max caps.rewardedPerDay a day
 *   interstitial  only between rounds; caps in MG_CONFIG.ads.caps (see MONETIZATION.md and Policy below); never for remove-ads owners
 * Modes:
 *   'sim'  web build / browser tests: a labelled "test ad" screen, nothing is requested from any network.
 *   'off'  native app with features.ads === false, or the hosted web build (config webSim:false, see tools/apply-profile.js): no SDK call, no ad screen.
 *   'live' native app with features.ads === true: Google UMP consent first, then the Mobile Ads SDK (after ATT on iOS).
 *          Test units are used unless this is a native RELEASE build with real units set. */
(function (root) {
  'use strict';
  var CFG = root.MG_CONFIG || {}, C = CFG.ads || {}, F = CFG.features || {}, CAPS = C.caps || {};
  var N = root.MGNative || null, NATIVE = !!(N && N.isNative), OS = NATIVE ? N.platform : 'web';
  var AdMob = NATIVE && N.AdMob ? N.AdMob : null;
  var MODE = !NATIVE ? (CFG.webSim === false ? 'off' : 'sim') : (F.ads === true && AdMob) ? 'live' : 'off';   // webSim false = the hosted web build (jonidge.com/play): no ads at all
  function release() { return !!(NATIVE && root.Capacitor && root.Capacitor.DEBUG === false); }
  function real(kind) { return ((C.units || {})[OS] || {})[kind] || ''; }
  function testing() {
    if (C.useTestAds === true || C.useTestAds === false) return C.useTestAds || !real('rewarded');
    return !(release() && real('rewarded'));
  }
  function unit(kind) { return testing() ? (((C.testUnits || {})[OS] || {})[kind] || '') : real(kind); }
  function on(ev, fn) { AdMob.addListener(ev, fn).catch(function () {}); }
  function today(now) { var d = new Date(now); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  /** Pure frequency-cap rules (unit-tested in tests/logic.test.js). a = persisted ad counters, s = session start ms. */
  var Policy = {
    caps: CAPS,
    roll: function (a, now) { var t = today(now); if (a.day !== t) { a.day = t; a.rewardedToday = 0; a.interToday = 0; } return a; },
    canRewarded: function (a, now) { Policy.roll(a, now); return a.rewardedToday < (CAPS.rewardedPerDay || 10); },
    noteRewarded: function (a, now) { Policy.roll(a, now); a.rewardedToday++; a.lastRewardAt = now; },
    noteRound: function (a) { a.roundsSinceInter = (a.roundsSinceInter || 0) + 1; },
    canInterstitial: function (a, now, sessionStart, noAds) {
      Policy.roll(a, now);
      if (noAds) return false;
      if (now - sessionStart < (CAPS.sessionGraceSec || 180) * 1000) return false;
      if ((a.roundsSinceInter || 0) < (CAPS.interstitialEveryRounds || 5)) return false;
      if (a.lastInterAt && now - a.lastInterAt < (CAPS.interstitialMinGapSec || 180) * 1000) return false;
      if (a.lastRewardAt && now - a.lastRewardAt < (CAPS.afterRewardedGapSec || 90) * 1000) return false;
      return (a.interToday || 0) < (CAPS.interstitialMaxPerDay || 6);
    },
    noteInterstitial: function (a, now) { Policy.roll(a, now); a.interToday = (a.interToday || 0) + 1; a.lastInterAt = now; a.roundsSinceInter = 0; }
  };

  var Ads = {
    mode: MODE, native: NATIVE, simulated: MODE === 'sim', policy: Policy,
    sdkReady: false, canRequest: false, consentStatus: 'UNKNOWN', privacyRequired: false,
    att: 'unknown', attPending: false, rewardedLoaded: false, interLoaded: false, log: [],
    testing: testing, unit: unit,
    _err: function (where, e) { var line = where + ' ' + ((e && e.message) || String(e)); Ads.log.push(line); if (root.console) console.warn('[ads] ' + line); },
    available: function () { return MODE !== 'off'; },
    start: function () {
      if (MODE !== 'live') return Promise.resolve(Ads);
      if (Ads._start) return Ads._start;
      var req = { tagForUnderAgeOfConsent: false };
      if (testing() && C.consentDebugGeography) req.debugGeography = C.consentDebugGeography === 'EEA' ? 1 : C.consentDebugGeography === 'US' ? 3 : 0;
      if (testing() && C.testDeviceIds && C.testDeviceIds.length) req.testDeviceIdentifiers = C.testDeviceIds;
      Ads._start = AdMob.requestConsentInfo(req).then(function (info) {
        if (info && info.status === 'REQUIRED' && info.isConsentFormAvailable) return AdMob.showConsentForm();
        return info;
      }).then(function (info) { Ads._consent(info); return Ads._init(); })
        .catch(function (e) { Ads._err('consent', e); }).then(function () { return Ads; });
      return Ads._start;
    },
    _consent: function (info) {
      if (!info) return;
      Ads.consentStatus = info.status; Ads.canRequest = !!info.canRequestAds;
      Ads.privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
    },
    _init: function () {
      if (!Ads.canRequest || Ads.sdkReady || Ads._initing) return Promise.resolve();
      var gate = OS === 'ios'
        ? AdMob.trackingAuthorizationStatus().then(function (r) { Ads.att = r.status; return r.status !== 'notDetermined'; }).catch(function () { return true; })
        : Promise.resolve(true);
      return gate.then(function (go) {
        Ads.attPending = !go; if (!go) return;
        Ads._initing = true;
        return AdMob.initialize({ initializeForTesting: testing(), testingDevices: testing() ? (C.testDeviceIds || []) : [], tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false, maxAdContentRating: C.maxAdContentRating || 'General' })
          .then(function () {
            Ads.sdkReady = true;
            on('onRewardedVideoAdReward', function () { Ads._earned = true; });
            on('onRewardedVideoAdDismissed', function () { Ads.rewardedLoaded = false; Ads._done(); Ads._load(); });
            on('onRewardedVideoAdFailedToShow', function (e) { Ads.rewardedLoaded = false; Ads._err('FailedToShow', e); Ads._done(); });
            on('onRewardedVideoAdFailedToLoad', function (e) { Ads.rewardedLoaded = false; Ads._err('FailedToLoad', e); });
            on('interstitialAdDismissed', function () { Ads.interLoaded = false; Ads._interDone(); Ads._loadInter(); });
            on('interstitialAdFailedToShow', function (e) { Ads.interLoaded = false; Ads._err('InterFailedToShow', e); Ads._interDone(); });
            return Promise.all([Ads._load(), Ads._loadInter()]);
          }).catch(function (e) { Ads._err('init', e); }).then(function () { Ads._initing = false; });
      });
    },
    _load: function () {
      if (!Ads.sdkReady || !unit('rewarded')) return Promise.resolve(false);
      if (Ads._loading) return Ads._loading;
      Ads._loading = new Promise(function (res) {
        var settled = false, t = setTimeout(function () { if (!settled) { settled = true; res(Ads.rewardedLoaded); } }, C.loadTimeoutMs || 8000);
        AdMob.prepareRewardVideoAd({ adId: unit('rewarded'), isTesting: testing() }).then(function () { Ads.rewardedLoaded = true; if (!settled) { settled = true; clearTimeout(t); res(true); } })
          .catch(function (e) { Ads._err('prepare', e); if (!settled) { settled = true; clearTimeout(t); res(false); } });
      }).then(function (ok) { Ads._loading = null; return ok; });
      return Ads._loading;
    },
    _loadInter: function () {
      if (!Ads.sdkReady || !unit('interstitial')) return Promise.resolve(false);
      return AdMob.prepareInterstitial({ adId: unit('interstitial'), isTesting: testing() }).then(function () { Ads.interLoaded = true; return true; })
        .catch(function (e) { Ads._err('prepareInter', e); return false; });
    },
    _done: function () { var w = Ads._waiter; Ads._waiter = null; if (w) w(!!Ads._earned); },
    _interDone: function () { var w = Ads._interWaiter; Ads._interWaiter = null; if (w) w(true); },

    /** Rewarded video. Resolves true only if earned. sim(resolve) draws the web test screen. */
    showRewarded: function (sim, unavailable) {
      if (MODE === 'sim') return new Promise(function (res) { if (sim) sim(res); else res(true); });
      if (MODE !== 'live') { if (unavailable) unavailable('unavailable'); return Promise.resolve(false); }
      return Ads.start().then(function () {
        if (OS === 'ios' && Ads.attPending) { if (unavailable) unavailable('att'); return false; }
        if (!Ads.canRequest) { if (unavailable) unavailable('consent'); return false; }
        return (Ads.rewardedLoaded ? Promise.resolve(true) : Ads._load()).then(function (ok) {
          if (!ok) { if (unavailable) unavailable('unavailable'); return false; }
          Ads._earned = false;
          return new Promise(function (res) { Ads._waiter = res; AdMob.showRewardVideoAd().catch(function (e) { Ads._err('show', e); Ads._done(); }); });
        });
      });
    },
    /** Interstitial between rounds. The caller checks Policy.canInterstitial first. Never blocks play if not loaded. */
    showInterstitial: function (sim) {
      if (MODE === 'sim') return new Promise(function (res) { if (sim) sim(res); else res(true); });
      if (MODE !== 'live' || !Ads.sdkReady || !Ads.interLoaded) return Promise.resolve(false);
      return new Promise(function (res) { Ads._interWaiter = res; AdMob.showInterstitial().catch(function (e) { Ads._err('showInter', e); Ads._interDone(); }); });
    },
    showPrivacyOptions: function () {
      if (MODE !== 'live') return Promise.resolve(false);
      return AdMob.showPrivacyOptionsForm().then(function () { return AdMob.requestConsentInfo({ tagForUnderAgeOfConsent: false }); })
        .then(function (info) { Ads._consent(info); return Ads._init(); }).then(function () { return true; }).catch(function () { return false; });
    },
    requestTracking: function () {
      if (MODE !== 'live' || OS !== 'ios') return Promise.resolve('n/a');
      return AdMob.requestTrackingAuthorization().then(function () { return AdMob.trackingAuthorizationStatus(); })
        .then(function (r) { Ads.att = r.status; return r.status; }).catch(function () { return 'error'; })
        .then(function (s) { return Ads._init().then(function () { return s; }); });
    },
    state: function () { return { mode: MODE, testing: testing(), rewarded: unit('rewarded'), interstitial: unit('interstitial'), sdkReady: Ads.sdkReady, canRequest: Ads.canRequest, consent: Ads.consentStatus, log: Ads.log.slice() }; }
  };
  root.MG_ADS = Ads;
})(typeof self !== 'undefined' ? self : this);
