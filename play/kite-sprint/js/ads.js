/* Rewarded ads (opt-in "double Breeze" after a run). OFF by default: KC_CONFIG.ads.mode === 'off'.
 * Same structure as Sunplop's ads.js (Google AdMob via @capacitor-community/admob + Google UMP consent + iOS ATT).
 *  - 'off':  nothing is requested, available() is false, the button stays disabled.
 *  - 'mock': browser / native-debug test only (?ads=mock). Simulated placeholder "ad". No network, no SDK.
 *  - 'live': AdMob rewarded. Uses Google's official TEST units unless this is a native RELEASE build with a real unit id and useTestAds !== true.
 * Order (live): UMP consent info -> consent form if required -> only if canRequestAds: init the Mobile Ads SDK -> (iOS) ATT -> load a rewarded ad.
 * Rewarded only, always user-initiated, never forced or required, capped per day (ads.maxRewardedPerDay). The game never waits for any of this. */
(function (root) {
  'use strict';
  var C = (root.KC_CONFIG || {}).ads || {}, N = root.KiteNative || null, native = !!(N && N.isNative);
  var qs = null; try { qs = new URLSearchParams(root.location.search).get('ads'); } catch (e) {}
  // ?ads=mock only works in a browser (never in the native app), so release builds can't be switched on by URL.
  var mode = (!native && qs === 'mock') ? 'mock' : (C.mode || 'off');
  if (!native && mode === 'live') mode = 'off';   // live needs the native plugin
  var AdMob = native && N.AdMob ? N.AdMob : null, OS = native ? N.platform : 'web';
  var release = !!(native && root.Capacitor && root.Capacitor.DEBUG === false);
  function realUnit() { var u = (C.units || {})[OS] || {}; return u.rewarded || ''; }
  /** Test ads unless: native release build + a real unit id + useTestAds is not forced on. */
  function testing() { if (C.useTestAds === true) return true; if (C.useTestAds === false) return !(release && realUnit()); return !(release && realUnit()); }
  function unit() { var set = testing() ? (C.testUnits || {}) : (C.units || {}); return (set[OS] || {}).rewarded || ''; }
  function under() { return !!C.treatAsUnderAge; }
  var Ads = {
    mode: mode, native: !!AdMob,
    sdkReady: false, canRequest: false, consentStatus: 'UNKNOWN', privacyRequired: false, att: 'unknown',
    rewardedLoaded: false, log: [], _earned: false, _waiter: null, _start: null,
    testing: testing, unitId: unit,
    available: function () {
      if (mode === 'mock') return true;
      if (mode === 'live') return !!(AdMob && unit() && Ads.sdkReady && Ads.rewardedLoaded);
      return false;
    },
    /** Call once at app start. No-op unless mode === 'live'. Resolves when consent is settled (the game is already playable). */
    start: function () {
      if (mode !== 'live' || !AdMob) return Promise.resolve(Ads);
      if (Ads._start) return Ads._start;
      var req = { tagForUnderAgeOfConsent: under() };
      if (testing() && C.consentDebugGeography) req.debugGeography = C.consentDebugGeography === 'EEA' ? 1 : C.consentDebugGeography === 'US' ? 3 : 0;
      if (testing() && C.testDeviceIds && C.testDeviceIds.length) req.testDeviceIdentifiers = C.testDeviceIds;
      Ads._start = AdMob.requestConsentInfo(req).then(function (info) {
        if (info && info.status === 'REQUIRED' && info.isConsentFormAvailable) return AdMob.showConsentForm();
        return info;
      }).then(function (info) { Ads._consent(info); return Ads._initSdk(); })
        .catch(function (e) { Ads.log.push('consent error ' + (e && e.message)); })
        .then(function () { return Ads; });
      return Ads._start;
    },
    _consent: function (info) {
      if (!info) return;
      Ads.consentStatus = info.status; Ads.canRequest = !!info.canRequestAds;
      Ads.privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
    },
    _initSdk: function () {
      if (!Ads.canRequest || Ads.sdkReady) return Promise.resolve();
      var tracking = (OS === 'ios' && C.askTracking !== false && !under()) ? Ads._askTracking() : Promise.resolve();
      return tracking.then(function () {
        return AdMob.initialize({
          initializeForTesting: testing(), testingDevices: testing() ? (C.testDeviceIds || []) : [],
          tagForChildDirectedTreatment: under(), tagForUnderAgeOfConsent: under(),
          maxAdContentRating: C.maxAdContentRating || 'General'
        });
      }).then(function () {
        Ads.sdkReady = true;
        AdMob.addListener('onRewardedVideoAdReward', function () { Ads._earned = true; });
        AdMob.addListener('onRewardedVideoAdDismissed', function () { Ads.rewardedLoaded = false; Ads._done(!!Ads._earned); Ads._load(); });
        AdMob.addListener('onRewardedVideoAdFailedToShow', function () { Ads.rewardedLoaded = false; Ads._done(false); });
        return Ads._load();
      }).catch(function (e) { Ads.log.push('init error ' + (e && e.message)); });
    },
    _done: function (ok) { if (Ads._waiter) { var w = Ads._waiter; Ads._waiter = null; w(ok); } },
    /** iOS App Tracking Transparency: asked once, only after UMP consent allows ads, only if still undetermined. */
    _askTracking: function () {
      return AdMob.trackingAuthorizationStatus().then(function (r) {
        Ads.att = r.status;
        if (r.status !== 'notDetermined') return;
        return AdMob.requestTrackingAuthorization().then(function () { return AdMob.trackingAuthorizationStatus(); }).then(function (r2) { Ads.att = r2.status; });
      }).catch(function () {});
    },
    _load: function () {
      if (!AdMob || !Ads.sdkReady || !unit()) return Promise.resolve();
      return AdMob.prepareRewardVideoAd({ adId: unit(), isTesting: testing(), npa: under() }).then(function () { Ads.rewardedLoaded = true; }).catch(function () { Ads.rewardedLoaded = false; });
    },
    /** Resolves true only if the reward was earned. ui(placement) = placeholder used in 'mock' mode. */
    showRewarded: function (placement, ui) {
      if (mode === 'mock') return ui ? ui(placement) : Promise.resolve(true);
      if (!Ads.available()) { Ads._load(); return Promise.resolve(false); }
      Ads._earned = false;
      return new Promise(function (res) { Ads._waiter = res; AdMob.showRewardVideoAd().catch(function () { Ads._done(false); }); });
    },
    /** Settings -> "Privacy choices" (UMP privacy options form). Only meaningful in live mode when the region requires it. */
    showPrivacyOptions: function () {
      if (mode !== 'live' || !AdMob) return Promise.resolve(false);
      return AdMob.showPrivacyOptionsForm().then(function () { return AdMob.requestConsentInfo({ tagForUnderAgeOfConsent: under() }); })
        .then(function (info) { Ads._consent(info); return Ads._initSdk(); }).then(function () { return true; }).catch(function () { return false; });
    },
    state: function () { return { mode: mode, native: Ads.native, testing: testing(), unit: unit(), sdkReady: Ads.sdkReady, canRequest: Ads.canRequest, consent: Ads.consentStatus, privacyRequired: Ads.privacyRequired, att: Ads.att, log: Ads.log.slice() }; }
  };
  root.Ads = Ads;
})(typeof self !== 'undefined' ? self : this);
