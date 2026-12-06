/* Ads and IAP, gated by CCBrand.flags.
 * Default is 'simulated': no network, nothing is charged, preview grants for testing the shop.
 * 'test' uses Google's official AdMob TEST unit ids and Play/StoreKit sandbox product ids
 * when the native SDKs are present. 'live' is reserved for signed store builds once
 * Jonathan has filled in real AdMob / RevenueCat ids — empty keys stay simulated.
 * You can never buy troop power. */
(function (root) {
  'use strict';
  var B = root.CCBrand || { flags: { ads: 'simulated', iap: 'simulated' }, ads: {}, iap: { products: [] } };
  var P = root.Platform || (function () {
    var cap = root.Capacitor, native = !!(cap && ((cap.isNativePlatform && cap.isNativePlatform()) || (cap.platform && cap.platform !== 'web')));
    return { native: native, os: native ? ((cap.getPlatform && cap.getPlatform()) || cap.platform) : 'web' };
  })();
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

  function iapKey() {
    var iap = B.iap || {};
    return ((P.os === 'ios' ? iap.revenueCatKeyIOS : iap.revenueCatKeyAndroid) || '').trim();
  }
  function productList() { return (B.iap && B.iap.products) || []; }
  // game sku ('remove_ads') <-> store product id ('com.jonidge.pinchshore.remove_ads')
  function storeIdFor(sku) {
    var p = productList().filter(function (x) { return x.sku === sku || x.storeId === sku; })[0];
    return (p && p.storeId) || sku;
  }
  function toGameSku(id) {
    if (!id) return id;
    var p = productList().filter(function (x) { return x.storeId === id || x.sku === id || x.entitlement === id; })[0];
    if (p) return p.sku;
    var ent = (B.iap && B.iap.noAdsEntitlement) || 'no_ads';
    if (id === ent) return 'remove_ads';
    var prefix = ((B.iap && B.iap.productPrefix) || 'com.jonidge.pinchshore') + '.';
    if (id.indexOf(prefix) === 0) return id.slice(prefix.length);
    return id;
  }

  var configured = false;
  // Purchases.configure({ apiKey }) must run once before any purchase or restore. No-op on the web, when the
  // IAP flag is 'simulated', when the plugin is missing, or when the key placeholders are still empty.
  // Never invent or hard-code a key: only CCBrand.iap.revenueCatKeyIOS / revenueCatKeyAndroid.
  function configurePurchases() {
    var mode = iapMode();
    if (configured) return Promise.resolve({ ok: true, already: true, mode: mode });
    if (!P.native) return Promise.resolve({ ok: false, reason: 'web', mode: mode });
    if (mode === 'simulated') return Promise.resolve({ ok: false, reason: 'simulated', mode: mode });
    if (!Purchases || typeof Purchases.configure !== 'function') return Promise.resolve({ ok: false, reason: 'no-plugin', mode: mode });
    var key = iapKey();
    if (!key) return Promise.resolve({ ok: false, reason: 'no-key', mode: mode });
    if (mode === 'live' && key.indexOf('appl_') !== 0 && key.indexOf('goog_') !== 0) {
      return Promise.resolve({ ok: false, reason: 'bad-key', mode: mode });
    }
    return Purchases.configure({ apiKey: key }).then(function () {
      configured = true; IAP.LIVE = mode === 'live';
      return { ok: true, mode: mode };
    }).catch(function (err) { return { ok: false, reason: (err && err.message) || String(err), mode: mode }; });
  }

  var IAP = {
    LIVE: false,
    mode: function () { return iapMode(); },
    products: productList(),
    storeIdFor: storeIdFor,
    toGameSku: toGameSku,
    configure: configurePurchases,
    configured: function () { return configured; },
    purchase: function (sku) {
      var mode = iapMode();
      return configurePurchases().then(function () {
        if (mode === 'simulated' || !Purchases) {
          return { ok: false, reason: 'simulated', sku: sku, mode: mode };
        }
        IAP.LIVE = mode === 'live';
        var tesSku = (B.iap && B.iap.androidTestSku) || 'android.test.purchased';
        var product = (mode === 'test' && P.os === 'android') ? tesSku : storeIdFor(sku);
        return Purchases.purchaseStoreProduct({ productIdentifier: product })
          .then(function (res) { return { ok: true, mode: mode, sku: sku, storeId: product, res: res }; })
          .catch(function (err) { return { ok: false, reason: (err && err.message) || String(err), mode: mode, sku: sku }; });
      });
    },
    // Restore Purchases (Apple requires the button for non-consumables). Returns the product ids / entitlements the
    // store says this player owns. Consumable currency is never restorable from the stores; cloud save covers it.
    // iOS: RevenueCat restorePurchases (StoreKit restore + current entitlements). Android: RevenueCat queries the
    // Play purchases (queryPurchasesAsync). Simulated: a local test stub list, never a network call.
    restore: function (opts) { return restoreOrQuery(opts && opts.silent ? 'getCustomerInfo' : 'restorePurchases'); },
    // silent check on start (Android queryPurchasesAsync / iOS currentEntitlements equivalent)
    ownedOnStart: function () { return restoreOrQuery('getCustomerInfo'); },
    available: function () { return !!(P.native || stubOn()); }
  };
  function stubOn() { try { return root.localStorage && localStorage.getItem('pinchshore-iap-stub') === '1'; } catch (e) { return false; } }
  function stubOwned() { try { return JSON.parse(localStorage.getItem('pinchshore-iap-stub-owned') || '[]'); } catch (e) { return []; } }
  function skusFrom(info) {
    var ci = (info && (info.customerInfo || info)) || {}, raw = [];
    (ci.allPurchasedProductIdentifiers || []).forEach(function (p) { if (raw.indexOf(p) < 0) raw.push(p); });
    Object.keys((ci.entitlements && ci.entitlements.active) || {}).forEach(function (e) { if (raw.indexOf(e) < 0) raw.push(e); });
    (ci.nonSubscriptionTransactions || []).forEach(function (t) { var p = t && (t.productIdentifier || t.productId); if (p && raw.indexOf(p) < 0) raw.push(p); });
    var out = [];
    raw.forEach(function (id) {
      var sku = toGameSku(id);
      if (out.indexOf(sku) < 0) out.push(sku);
      if (id !== sku && out.indexOf(id) < 0) out.push(id);
    });
    return out;
  }
  function restoreOrQuery(call) {
    var mode = iapMode();
    if (mode === 'simulated' || !Purchases) {
      if (stubOn()) return Promise.resolve({ ok: true, mode: 'stub', skus: stubOwned() });
      return Promise.resolve({ ok: !P.native, mode: mode, skus: [], reason: P.native ? 'store_not_set_up' : 'web' });
    }
    return configurePurchases().then(function () {
      if (typeof Purchases[call] !== 'function') return { ok: false, mode: mode, skus: [], reason: 'no_' + call };
      return Purchases[call]().then(function (info) { return { ok: true, mode: mode, skus: skusFrom(info) }; })
        .catch(function (err) { return { ok: false, mode: mode, skus: [], reason: (err && err.message) || String(err) }; });
    });
  }

  // Kick off configure on load. It is a no-op until a real key is in brand.js, so this never talks to RevenueCat in the shipping default.
  configurePurchases();

  root.Ads = Ads;
  root.IAP = IAP;
})(typeof window !== 'undefined' ? window : globalThis);
