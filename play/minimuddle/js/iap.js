/* In-app purchase: ONE non-consumable "Remove ads" (removes interstitials; rewarded ads stay optional), through RevenueCat
 * with an anonymous app user id only (no login, no email). Modelled on Pocket Burrow's iap.js.
 * Modes: 'sim' web build (labelled test purchase, nothing is ever charged) | 'off' native with features.purchases false
 * (default) | 'store' native, flag on + real RevenueCat key | 'unavailable' native release without key (never grants free). */
(function (root) {
  'use strict';
  var CFG = root.MG_CONFIG || {}, C = CFG.purchases || {}, F = CFG.features || {};
  var N = root.MGNative || null, NATIVE = !!(N && N.isNative), OS = NATIVE ? N.platform : 'web';
  var key = OS === 'ios' ? C.revenueCatKeyIOS : OS === 'android' ? C.revenueCatKeyAndroid : '';
  var release = !!(NATIVE && root.Capacitor && root.Capacitor.DEBUG === false);
  var MODE = !NATIVE ? (CFG.webSim === false ? 'off' : 'sim') : F.purchases !== true ? 'off' : (N.Purchases && key) ? 'store' : release ? 'unavailable' : 'sim';
  var RC = MODE === 'store' ? N.Purchases : null, P = C.removeAds || { sku: 'remove_ads', usd: 2.99 };
  var IAP = {
    mode: MODE, simulated: MODE === 'sim', product: null, onChange: null,
    visible: function () { return MODE !== 'off'; },
    init: function () {
      if (!RC) return Promise.resolve(IAP);
      return RC.configure({ apiKey: key }).then(function () {
        RC.addCustomerInfoUpdateListener(function (info) { if (IAP.onChange) IAP.onChange(IAP.owns(info)); });
        return RC.getProducts({ productIdentifiers: [P.sku], type: N.PRODUCT_CATEGORY.NON_SUBSCRIPTION });
      }).then(function (r) { IAP.product = (r.products || [])[0] || null; return RC.getCustomerInfo(); })
        .then(function (r) { if (r && IAP.onChange) IAP.onChange(IAP.owns(r.customerInfo)); return IAP; })
        .catch(function () { return IAP; });
    },
    price: function () { return IAP.product ? IAP.product.priceString : MODE === 'sim' ? '$' + P.usd.toFixed(2) : null; },
    buy: function (simConfirm) {
      if (MODE === 'sim') return new Promise(function (res) { if (simConfirm) simConfirm(res); else res(true); }).then(function (ok) { return { ok: !!ok, mock: true }; });
      if (!RC || !IAP.product) return Promise.resolve({ ok: false, error: 'unavailable' });
      return RC.purchaseStoreProduct({ product: IAP.product }).then(function (r) { return { ok: IAP.owns(r.customerInfo) }; })
        .catch(function (e) { return { ok: false, cancelled: !!(e && (e.userCancelled || String(e.code) === '1')), error: (e && e.message) || 'error' }; });
    },
    restore: function () { if (!RC) return Promise.resolve(null); return RC.restorePurchases().then(function (r) { return IAP.owns(r.customerInfo); }).catch(function () { return null; }); },
    owns: function (info) {
      if (!info) return false;
      var e = info.entitlements && info.entitlements.active && info.entitlements.active[C.noAdsEntitlement || 'no_ads'];
      return !!e || (info.nonSubscriptionTransactions || []).some(function (t) { return t.productIdentifier === P.sku; });
    }
  };
  root.MG_IAP = IAP;
})(typeof self !== 'undefined' ? self : this);
