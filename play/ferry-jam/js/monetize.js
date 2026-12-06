/* Native monetization (AdMob + in-app purchases) behind feature flags.
 *
 * - Web build: nothing here runs. window.Ads / window.IAP stay the harmless stubs from ads.js
 *   (no SDK, no network, no charges).
 * - Native build (Capacitor Android/iOS): when the flags below are on, Ads.showRewarded /
 *   Ads.showInterstitial use @capacitor-community/admob and IAP.purchase uses cordova-plugin-purchase.
 *
 * Every id below is a GOOGLE PUBLIC TEST ad unit or a PLACEHOLDER product id. Swap them for the real
 * ids from Jonidge's AdMob account / App Store Connect / Play Console before release (docs/RELEASE.md).
 */
(function (root) {
  'use strict';

  var FLAGS = root.FJ_FLAGS = Object.assign({
    nativeAds: true,      /* real AdMob on native builds */
    nativeIap: true,      /* real store billing on native builds */
    adTesting: true,      /* MUST stay true until the real ad unit ids are in; test ads only */
    consentDebugEEA: false /* force the UMP form in testing (pretend the device is in the EEA) */
  }, root.FJ_FLAGS || {});

  /* Google's public test ad units (https://developers.google.com/admob/android/test-ads, .../ios/test-ads) */
  var AD_UNITS = {
    android: { rewarded: 'ca-app-pub-3940256099942544/5224354917', interstitial: 'ca-app-pub-3940256099942544/1033173712' },
    ios:     { rewarded: 'ca-app-pub-3940256099942544/1712485313', interstitial: 'ca-app-pub-3940256099942544/4411468910' }
  };
  /* Placeholder store product ids: create the same ids in App Store Connect and Play Console. */
  var PRODUCT_PREFIX = ((window.BRAND && BRAND.appId) || 'com.jonidge.convoycove') + '.';
  var PRODUCT_TYPES = {
    tickets_100: 'CONSUMABLE', tickets_550: 'CONSUMABLE', tickets_1200: 'CONSUMABLE', tickets_2500: 'CONSUMABLE',
    remove_ads: 'NON_CONSUMABLE', starter_pack: 'NON_CONSUMABLE',
    skin_car_taxi: 'NON_CONSUMABLE', skin_ferry_stripe: 'NON_CONSUMABLE',
    harbor_pass: 'NON_RENEWING_SUBSCRIPTION'
  };

  var Cap = root.Capacitor;
  var isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  var platform = isNative ? Cap.getPlatform() : 'web';
  var Monetize = root.Monetize = {
    flags: FLAGS, native: isNative, platform: platform,
    adsReady: false, canRequestAds: false, privacyOptionsRequired: false, iapReady: false,
    showPrivacyOptions: function () { return Promise.resolve(false); },
    restorePurchases: function () { return Promise.resolve(false); },
    onEntitlement: null /* set by app.js: function (productId) for restored non-consumables */
  };
  if (!isNative) return; /* web: keep the stubs */
  document.documentElement.classList.add('native');

  var plugins = Cap.Plugins || {};
  var stubAds = root.Ads, stubIap = root.IAP;
  /* Native ship build: the web placeholder screens must never appear. Until (and unless) the real AdMob / store code
     below is wired up, ads simply do not show and purchases report "store unavailable". */
  root.Ads = {
    lastFailed: false,
    lastRewardedAt: stubAds.lastRewardedAt,
    showRewarded: function () { root.Ads.lastFailed = true; return Promise.resolve(false); },
    showInterstitial: function () { return Promise.resolve(true); }
  };
  root.IAP = { purchase: function () { return Promise.resolve({ ok: false, error: 'The store is not available right now.' }); } };

  /* ---------------- AdMob: UMP consent -> ATT (iOS) -> initialize ---------------- */
  var AdMob = plugins.AdMob;
  if (FLAGS.nativeAds && AdMob) {
    var units = AD_UNITS[platform] || AD_UNITS.android;
    var ready = (async function () {
      try {
        var info = await AdMob.requestConsentInfo(FLAGS.consentDebugEEA ? { debugGeography: 1 /* EEA */ } : {});
        if (info.status === 'REQUIRED' && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
        Monetize.canRequestAds = !!info.canRequestAds;
        Monetize.privacyOptionsRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
      } catch (e) { Monetize.canRequestAds = true; /* UMP unavailable: non-EEA path, non-personalized fallback below */ }
      if (platform === 'ios') {
        try {
          var st = await AdMob.trackingAuthorizationStatus();
          if (st && st.status === 'notDetermined') await AdMob.requestTrackingAuthorization();
        } catch (e) { /* ATT not available: ads stay non-personalized */ }
      }
      if (!Monetize.canRequestAds) return false;
      await AdMob.initialize({ initializeForTesting: FLAGS.adTesting, tagForUnderAgeOfConsent: false, maxAdContentRating: 'ParentalGuidance' });
      Monetize.adsReady = true;
      return true;
    })().catch(function () { return false; });

    Monetize.showPrivacyOptions = function () {
      return AdMob.showPrivacyOptionsForm().then(function () { return true; }, function () { return false; });
    };

    root.Ads = Object.assign({}, root.Ads, {
      showRewarded: function () {
        root.Ads.lastFailed = false;
        return ready.then(function (ok) {
          if (!ok) { root.Ads.lastFailed = true; return false; }
          return AdMob.prepareRewardVideoAd({ adId: units.rewarded, isTesting: FLAGS.adTesting })
            .then(function () { return AdMob.showRewardVideoAd(); })
            .then(function (item) { return !!item; }, function () { root.Ads.lastFailed = true; return false; });
        });
      },
      showInterstitial: function () {
        return ready.then(function (ok) {
          if (!ok) return true;
          return AdMob.prepareInterstitial({ adId: units.interstitial, isTesting: FLAGS.adTesting })
            .then(function () { return AdMob.showInterstitial(); })
            .then(function () { return true; }, function () { return true; }); /* never block the game on an ad error */
        });
      }
    });
  }

  /* ---------------- In-app purchases: cordova-plugin-purchase (CdvPurchase) ---------------- */
  function setupIap() {
    var C = root.CdvPurchase;
    if (!FLAGS.nativeIap || !C || !C.store) return;
    var store = C.store, P = C.ProductType;
    var plat = platform === 'ios' ? C.Platform.APPLE_APPSTORE : C.Platform.GOOGLE_PLAY;
    var pending = {}; /* productId -> resolve */
    store.register(Object.keys(PRODUCT_TYPES).map(function (id) {
      return { id: PRODUCT_PREFIX + id, type: P[PRODUCT_TYPES[id]], platform: plat };
    }));
    store.when()
      .approved(function (tx) { tx.verify(); })      /* local verification only (no receipt server yet, see docs/RELEASE.md) */
      .verified(function (receipt) { receipt.finish(); })
      .finished(function (tx) {
        (tx.products || []).forEach(function (p) {
          var id = String(p.id).replace(PRODUCT_PREFIX, '');
          if (pending[id]) { pending[id]({ ok: true, productId: id }); delete pending[id]; }
          else if (PRODUCT_TYPES[id] !== 'CONSUMABLE' && Monetize.onEntitlement) Monetize.onEntitlement(id); /* restore */
        });
      });
    store.error(function (err) {
      Object.keys(pending).forEach(function (id) { pending[id]({ ok: false, error: err && err.message }); delete pending[id]; });
    });
    store.initialize([plat]).then(function () { Monetize.iapReady = true; });

    root.IAP = Object.assign({}, root.IAP, {
      purchase: function (productId) {
        return new Promise(function (resolve) {
          var p = store.get(PRODUCT_PREFIX + productId, plat), offer = p && p.getOffer();
          if (!offer) { resolve({ ok: false, error: 'Store not ready, try again in a moment.' }); return; }
          pending[productId] = resolve;
          offer.order().then(function (err) {
            if (err && pending[productId]) { delete pending[productId]; resolve({ ok: false, cancelled: err.code === C.ErrorCode.PAYMENT_CANCELLED, error: err.message }); }
          });
        });
      },
      priceOf: function (productId) {
        var p = store.get(PRODUCT_PREFIX + productId, plat);
        return p && p.pricing ? p.pricing.price : null; /* localized store price string */
      }
    });
    Monetize.restorePurchases = function () { return store.restorePurchases().then(function () { return true; }, function () { return false; }); };
  }
  if (root.CdvPurchase) setupIap(); else document.addEventListener('deviceready', setupIap, { once: true });
})(typeof self !== 'undefined' ? self : this);
