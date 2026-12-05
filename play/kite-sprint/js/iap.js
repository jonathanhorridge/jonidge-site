/* In-app purchases: ONE optional COSMETIC pack (no currency, no gameplay effect). OFF by default: KC_CONFIG.purchases.mode === 'off'.
 * Same structure as Sunplop's iap.js: RevenueCat (@revenuecat/purchases-capacitor), ANONYMOUS app user id only (no login, no email),
 * mock only in web/debug (never a free grant in a native release build).
 *  - 'off':   shop shows nothing to buy.
 *  - 'mock':  browser / native-debug test only (?iap=mock). A simulated purchase, nothing is charged.
 *  - 'store': RevenueCat. Needs the public SDK key for the platform AND the product created identically in App Store Connect,
 *             Play Console and RevenueCat (purchases.products[].storeId). Without a key, store mode degrades to 'off'.
 * Packs unlock fixed cosmetics; every item is also earnable with Breeze, so nothing is exclusive to money. */
(function (root) {
  'use strict';
  var C = (root.KC_CONFIG || {}).purchases || {}, N = root.KiteNative || null, native = !!(N && N.isNative);
  var qs = null; try { qs = new URLSearchParams(root.location.search).get('iap'); } catch (e) {}
  var release = !!(native && root.Capacitor && root.Capacitor.DEBUG === false);
  var key = native ? (N.platform === 'ios' ? C.revenueCatKeyIOS : C.revenueCatKeyAndroid) : '';
  var RC = native && N.Purchases && key ? N.Purchases : null;
  var MODE = RC && C.mode === 'store' ? 'store' : (!native && qs === 'mock') ? 'mock' : (C.mode === 'mock' && !release) ? 'mock' : 'off';
  // EEA/UK/CH storefronts (alpha-2 + alpha-3): show the withdrawal-right waiver note before buying (see legal Terms section 5).
  var EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE ISL LIE NOR GBR CHE';
  var EU_SET = {}; EU.split(' ').forEach(function (c) { EU_SET[c] = 1; });
  var PACKS = [{ sku: 'cosmetic_pack_sky', name: 'Sky Pack', blurb: 'Aurora kite, Stars tail, Rainbow trail', items: [['kite', 'aurora'], ['tail', 'stars'], ['trail', 'rainbow']] }];
  // Mock mode only: the pretend "store account" survives clearing the game save, so Restore purchases can be tested end to end.
  function mockOwned() { try { return JSON.parse(root.localStorage.getItem('kitesprint:iapmock') || '[]'); } catch (e) { return []; } }
  function mockOwn(sku) { try { var a = mockOwned(); if (a.indexOf(sku) < 0) { a.push(sku); root.localStorage.setItem('kitesprint:iapmock', JSON.stringify(a)); } } catch (e) {} }
  var IAP = {
    mode: MODE, PACKS: PACKS, ready: false, products: {}, storefront: null, error: null,
    /** Optional hook: function (packSku) {} called when the store reports an owned pack (restore / entitlement refresh). */
    onOwned: null,
    enabled: function () { return MODE !== 'off'; },
    storeId: function (p) { var c = (C.products || []).filter(function (x) { return x.sku === p.sku; })[0]; return (c && c.storeId) || p.sku; },
    skuFor: function (storeId) { var c = (C.products || []).filter(function (x) { return x.storeId === storeId; })[0]; return c ? c.sku : null; },
    init: function () {
      if (!RC || MODE !== 'store') { IAP.ready = MODE === 'mock'; return Promise.resolve(IAP); }
      return RC.configure({ apiKey: key }).then(function () {
        RC.addCustomerInfoUpdateListener(function (info) { IAP._owned(info); });
        var ids = PACKS.map(IAP.storeId);
        return Promise.all([
          RC.getProducts({ productIdentifiers: ids, type: N.PRODUCT_CATEGORY.NON_SUBSCRIPTION }).then(function (r) { (r.products || []).forEach(function (sp) { IAP.products[sp.identifier] = sp; }); }),
          RC.getStorefront().then(function (s) { IAP.storefront = s && s.countryCode ? String(s.countryCode).toUpperCase() : null; }).catch(function () {})
        ]);
      }).then(function () { IAP.ready = true; return RC.getCustomerInfo(); })
        .then(function (r) { IAP._owned(r.customerInfo); return IAP; })
        .catch(function (e) { IAP.error = (e && e.message) || String(e); return IAP; });
    },
    /** Reads owned packs out of a RevenueCat customerInfo (non-consumable transactions + entitlement). */
    _owned: function (info) {
      if (!info || !IAP.onOwned) return;
      var seen = {};
      (info.nonSubscriptionTransactions || []).forEach(function (t) { var s = IAP.skuFor(t.productIdentifier || t.productId); if (s) seen[s] = 1; });
      (info.allPurchasedProductIdentifiers || []).forEach(function (id) { var s = IAP.skuFor(id); if (s) seen[s] = 1; });
      if (info.entitlements && info.entitlements.active && C.entitlement && info.entitlements.active[C.entitlement]) seen[C.entitlement] = 1;
      Object.keys(seen).forEach(function (s) { IAP.onOwned(s); });
    },
    /** Store-provided, localised, tax-inclusive price string (null until loaded / in mock). */
    priceLabel: function (p) { var sp = IAP.products[IAP.storeId(p)]; return sp ? sp.priceString : null; },
    needsWithdrawalNote: function () { return !!(IAP.storefront && EU_SET[IAP.storefront]); },
    /** Resolves { ok, cancelled, pending, alreadyOwned, mock, error } */
    purchase: function (p, confirmMock) {
      if (MODE === 'mock') return Promise.resolve(confirmMock ? confirmMock() : true).then(function (ok) { if (ok) mockOwn(p.sku); return { ok: !!ok, cancelled: !ok, mock: true }; });
      if (MODE !== 'store' || !RC) return Promise.resolve({ ok: false, error: 'unavailable' });
      var sp = IAP.products[IAP.storeId(p)]; if (!sp) return Promise.resolve({ ok: false, error: 'product_not_loaded' });
      return RC.purchaseStoreProduct({ product: sp }).then(function (r) { return { ok: true, customerInfo: r.customerInfo }; }).catch(function (e) {
        var code = e && String(e.code);
        return { ok: false, cancelled: code === '1' || !!(e && e.userCancelled), pending: code === '20', alreadyOwned: code === '6', error: (e && e.message) || 'error' };
      });
    },
    /** "Restore purchases" (required by App Store review). Non-consumables are always re-granted from the store, independent of the cloud save.
     * Resolves true when the request succeeded; IAP.lastRestored lists the pack skus the store reported (also for packs already owned). */
    restore: function () {
      IAP.lastRestored = [];
      var hook = IAP.onOwned;
      function collect(fn) { IAP.onOwned = function (s) { if (IAP.lastRestored.indexOf(s) < 0) IAP.lastRestored.push(s); if (hook) hook(s); }; return fn().then(function (v) { IAP.onOwned = hook; return v; }, function (e) { IAP.onOwned = hook; throw e; }); }
      if (MODE === 'mock') { mockOwned().forEach(function (s) { if (IAP.lastRestored.indexOf(s) < 0) IAP.lastRestored.push(s); if (hook) hook(s); }); return Promise.resolve(true); }   // the pretend store remembers mock buys, like a real store account does after a reinstall
      if (!RC || MODE !== 'store') return Promise.resolve(false);   // flag off: never touch the store SDK
      return collect(function () { return RC.restorePurchases().then(function (r) { IAP._owned(r.customerInfo); return true; }); }).catch(function () { return false; });
    },
    /** Re-read what the store says the player owns (on launch and when the app comes back to the foreground). Silent. */
    refresh: function () {
      if (MODE !== 'store' || !RC || !IAP.ready) return Promise.resolve(false);
      return RC.getCustomerInfo().then(function (r) { IAP._owned(r.customerInfo); return true; }).catch(function () { return false; });
    }
  };
  root.IAP = IAP;
})(typeof self !== 'undefined' ? self : this);
