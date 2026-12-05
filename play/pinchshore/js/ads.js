/* Ads and IAP, gated by CCBrand.flags.
 * Default is 'simulated': no network, nothing is charged, preview grants for testing the shop.
 * 'test' uses Google's official AdMob TEST unit ids and Play/StoreKit sandbox product ids
 * when the native SDKs are present. 'live' is reserved for signed store builds once
 * Jonathan has filled in real AdMob / RevenueCat ids — empty keys stay simulated.
 * You can never buy troop power. */
(function (root) {
  'use strict';
  var B = root.CCBrand || { flags: { ads: 'simulated', iap: 'simulated' }, ads: {}, iap: { products: [] } };
  var P = root.Platform || { native: false, os: 'web' };
  var N = P.N || (root.Capacitor && root.Capacitor.Plugins) || {};
  var AdMob = P.native && N.AdMob ? N.AdMob : null;
  var Purchases = P.native && N.Purchases ? N.Purchases : null;

  function adsMode() {
    var f = (B.flags && B.flags.ads) || 'simulated';
    if (f === 'live') {
      var cap = root.Capacitor;
      var isRelease = !!(P.native && cap && cap.DEBUG === false);
      var units = (B.ads && B.ads.units && B.ads.units[P.os || 'android']) || {};
      if (!isRelease || !units.rewarded) return 'simulated';
    }
    return f;
  }
  function iapMode() {
    var f = (B.flags && B.flags.iap) || 'simulated';
    if (f === 'live') {
      var key = (P.os === 'ios' ? (B.iap || {}).revenueCatKeyIOS : (B.iap || {}).revenueCatKeyAndroid) || '';
      var cap = root.Capacitor;
      var isRelease = !!(P.native && cap && cap.DEBUG === false);
      if (!isRelease || !key || key.indexOf('appl_') !== 0 && key.indexOf('goog_') !== 0) return 'simulated';
    }
    return f;
  }
  function testUnits() {
    var set = (B.ads && B.ads.testUnits) || {};
    return set[P.os || 'android'] || set.android || {};
  }

  var Ads = {
    LIVE: false,
    mode: function () { return adsMode(); },
    showRewarded: function (placement) {
      var mode = adsMode();
      if (mode === 'simulated' || !AdMob) {
        return Promise.resolve({ ok: true, placeholder: true, mode: mode, placement: placement });
      }
      var id = testUnits().rewarded || '';
      if (mode === 'live') {
        var live = ((B.ads.units || {})[P.os] || {}).rewarded;
        if (live) id = live;
      }
      if (!id) return Promise.resolve({ ok: false, reason: 'no_ad_unit', mode: mode });
      Ads.LIVE = mode === 'live';
      return AdMob.prepareRewardVideoAd({ adId: id, isTesting: mode !== 'live' })
        .then(function () { return AdMob.showRewardVideoAd(); })
        .then(function () { return { ok: true, mode: mode, placement: placement }; })
        .catch(function (err) { return { ok: false, reason: (err && err.message) || String(err), mode: mode }; });
    }
  };

  var IAP = {
    LIVE: false,
    mode: function () { return iapMode(); },
    products: (B.iap && B.iap.products) || [],
    purchase: function (sku) {
      var mode = iapMode();
      if (mode === 'simulated' || !Purchases) {
        return Promise.resolve({ ok: false, reason: 'simulated', sku: sku, mode: mode });
      }
      IAP.LIVE = mode === 'live';
      var tesSku = (B.iap && B.iap.androidTestSku) || 'android.test.purchased';
      var product = (mode === 'test' && P.os === 'android') ? tesSku : sku;
      return Purchases.purchaseStoreProduct({ productIdentifier: product })
        .then(function (res) { return { ok: true, mode: mode, sku: sku, res: res }; })
        .catch(function (err) { return { ok: false, reason: (err && err.message) || String(err), mode: mode, sku: sku }; });
    }
  };

  root.Ads = Ads;
  root.IAP = IAP;
})(typeof window !== 'undefined' ? window : globalThis);
