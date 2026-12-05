/* Hexglen ads: Google AdMob REWARDED ads only, via @capacitor-community/admob. No banners, no interstitials, ever.
   - Off in the browser (flag ads:'native'); every call then resolves "disabled" without touching anything.
   - Order: UMP consent info -> consent form if required -> only if canRequestAds: initialise the SDK -> load/show on demand.
     The game never waits for any of this; an ad is only requested after the player taps an offer.
   - Official Google TEST app/unit ids unless a live unit is configured AND this is a native release build (see config.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = { create: factory };
  else root.HHAds = factory(root.HEXGLEN_CONFIG, root.HHPlatform, root);
})(typeof self !== 'undefined' ? self : this, function (CFG, P, root) {
  'use strict';
  CFG = CFG || {}; P = P || { native: false, os: 'web', N: null }; root = root || {};
  var A = CFG.ads || {}, flag = (CFG.flags || {}).ads;
  var AdMob = P.native && P.N ? P.N.AdMob : null, OS = P.os;
  var handles = [], waiters = {};
  var Ads = { sdkReady: false, canRequest: false, consentStatus: 'UNKNOWN', privacyRequired: false, loaded: false, att: 'unknown', rewardEarned: false, log: [] };

  function enabled() { return flag === true || (flag === 'native' && !!P.native && !!AdMob); }
  function liveUnit() { return ((A.units || {})[OS] || {}).rewarded || ''; }
  /* true = Google sample ids. Live only: native release build + not forced to test + a live unit id exists. */
  function testing() {
    if (A.useTestAds === true) return true;
    if (A.useTestAds === false) return !liveUnit();
    var cap = root.Capacitor; var release = !!(P.native && cap && cap.DEBUG === false);
    return !(release && liveUnit());
  }
  function unitId() { return testing() ? ((A.testUnits || {})[OS] || {}).rewarded : liveUnit(); }
  function on(ev, fn) { if (AdMob && AdMob.addListener) Promise.resolve(AdMob.addListener(ev, fn)).then(function (h) { handles.push(h); }); }
  function fire(k, v) { var w = waiters[k]; waiters[k] = null; if (w) w(v); }

  Ads.enabled = enabled;
  Ads.testing = testing;
  Ads.unitId = unitId;
  Ads.appId = function () { return testing() ? (A.testAppIds || {})[OS] : null; };

  Ads.start = function () {
    if (!enabled()) return Promise.resolve(Ads.state());
    if (Ads._start) return Ads._start;
    var req = { tagForUnderAgeOfConsent: false };
    if (testing() && A.consentDebugGeography) req.debugGeography = A.consentDebugGeography === 'EEA' ? 1 : A.consentDebugGeography === 'US' ? 3 : 0;
    if (testing() && A.testDeviceIds && A.testDeviceIds.length) req.testDeviceIdentifiers = A.testDeviceIds;
    Ads._start = Promise.resolve(AdMob.requestConsentInfo(req)).then(function (info) {
      if (info && info.status === 'REQUIRED' && info.isConsentFormAvailable) return AdMob.showConsentForm();
      return info;
    }).then(function (info) { consent(info); return initSdk(); })
      .catch(function (e) { Ads.log.push('consent error ' + (e && e.message)); })
      .then(function () { return Ads.state(); });
    return Ads._start;
  };
  function consent(info) {
    if (!info) return; Ads.consentStatus = info.status; Ads.canRequest = !!info.canRequestAds;
    Ads.privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
  }
  function initSdk() {
    if (!Ads.canRequest || Ads.sdkReady) return Promise.resolve();
    return Promise.resolve(AdMob.initialize({ initializeForTesting: testing(), testingDevices: testing() ? (A.testDeviceIds || []) : [],
      tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false, maxAdContentRating: A.maxAdContentRating || 'General' })).then(function () {
      Ads.sdkReady = true;
      on('onRewardedVideoAdReward', function () { Ads.rewardEarned = true; });
      on('onRewardedVideoAdDismissed', function () { Ads.loaded = false; fire('dismissed'); });
      on('onRewardedVideoAdFailedToShow', function () { Ads.loaded = false; fire('dismissed'); });
      on('onRewardedVideoAdLoaded', function () { Ads.loaded = true; fire('loaded', true); });
      on('onRewardedVideoAdFailedToLoad', function () { Ads.loaded = false; fire('loaded', false); });
    }).catch(function (e) { Ads.log.push('init error ' + (e && e.message)); });
  }
  function prepare() {
    if (!Ads.sdkReady || !unitId()) return Promise.resolve(false);
    if (Ads.loaded) return Promise.resolve(true);
    return new Promise(function (res) {
      var timer = setTimeout(function () { waiters.loaded = null; res(false); }, 9000);
      waiters.loaded = function (ok) { clearTimeout(timer); res(!!ok); };
      Promise.resolve(AdMob.prepareRewardVideoAd({ adId: unitId(), isTesting: testing(), npa: false })).catch(function () { clearTimeout(timer); waiters.loaded = null; res(false); });
    });
  }
  /* iOS only, once, and only because the player just asked for a video: Apple's tracking prompt */
  function askTracking() {
    if (OS !== 'ios' || !AdMob || !AdMob.trackingAuthorizationStatus) return Promise.resolve();
    return Promise.resolve(AdMob.trackingAuthorizationStatus()).then(function (r) {
      Ads.att = r && r.status; if (r && r.status === 'notDetermined') return AdMob.requestTrackingAuthorization().then(function () { return AdMob.trackingAuthorizationStatus(); }).then(function (x) { Ads.att = x && x.status; });
    }).catch(function () {});
  }

  /* Always user-initiated. Resolves { shown, rewarded, reason }. rewarded is true only if the SDK reported the reward. */
  Ads.showRewarded = function (offerId) {
    if (!enabled()) return Promise.resolve({ shown: false, rewarded: false, reason: 'disabled' });
    return Ads.start().then(askTracking).then(function () {
      if (!Ads.canRequest || !Ads.sdkReady) return { shown: false, rewarded: false, reason: 'no-consent' };
      return prepare().then(function (ok) {
        if (!ok) return { shown: false, rewarded: false, reason: 'unavailable' };
        Ads.rewardEarned = false;
        return new Promise(function (res) {
          waiters.dismissed = function () { res({ shown: true, rewarded: !!Ads.rewardEarned, reason: Ads.rewardEarned ? 'ok' : 'closed-early', offer: offerId }); };
          Promise.resolve(AdMob.showRewardVideoAd()).catch(function () { fire('dismissed'); });
        });
      });
    });
  };
  /* Settings -> "Privacy choices" (UMP privacy options form). Resolves true if the form was shown. */
  Ads.showPrivacyOptions = function () {
    if (!enabled() || !AdMob.showPrivacyOptionsForm) return Promise.resolve(false);
    return Promise.resolve(AdMob.showPrivacyOptionsForm()).then(function () { return AdMob.requestConsentInfo({ tagForUnderAgeOfConsent: false }); })
      .then(function (info) { consent(info); return initSdk(); }).then(function () { return true; }).catch(function () { return false; });
  };
  Ads.state = function () { return { enabled: enabled(), testing: testing(), sdkReady: Ads.sdkReady, canRequest: Ads.canRequest, consent: Ads.consentStatus, privacyRequired: Ads.privacyRequired, att: Ads.att, log: Ads.log.slice() }; };
  return Ads;
});
