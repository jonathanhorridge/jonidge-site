/* Hexglen in-app purchases: cosmetic, non-consumable products only (tile sets, "no ad prompts", Founder bundle), through the free
   cordova-plugin-purchase (CdvPurchase) which talks to Google Play Billing / StoreKit directly: no third-party backend or account.
   - Off in the browser (flag iap:'native').
   - mode 'auto': real store billing in the app (Google Play license testers / Apple sandbox accounts = sandbox).
     mode 'mock': simulated purchase sheet for development; refused in a native release build, so nobody ever gets a free grant.
   - Ownership is cached on the device (so skins work offline) and re-read from the store on every start and on "Restore purchases".
   - Purchases are not server-verified (no backend yet): documented in docs/release-signing.md. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = { create: factory };
  else root.HHIap = factory(root.HEXGLEN_CONFIG, root.HHPlatform, root.HHOffers, root.HHStore, root);
})(typeof self !== 'undefined' ? self : this, function (CFG, P, O, ST, root) {
  'use strict';
  CFG = CFG || {}; P = P || { native: false, os: 'web' }; root = root || {};
  var flag = (CFG.flags || {}).iap, mode = (CFG.iap || {}).mode || 'auto', OS = P.os;
  var Iap = { ready: false, owned: [], prices: {}, log: [], _cb: [] };
  var CDV = null, platform = null;

  function releaseNative() { var cap = root.Capacitor; return !!(P.native && cap && cap.DEBUG === false); }
  function effectiveMode() {
    if (mode === 'off') return 'off';
    if (mode === 'mock') return releaseNative() ? 'off' : 'mock';
    return 'store';
  }
  Iap.enabled = function () { if (effectiveMode() === 'off') return false; return flag === true || (flag === 'native' && !!P.native) || (flag === 'mock-web' && effectiveMode() === 'mock'); };
  Iap.mode = effectiveMode;
  Iap.products = function () { return O.shipped(); };
  Iap.isOwned = function (id) { return O.expandOwned(Iap.owned).indexOf(id) >= 0; };
  Iap.ownedSkins = function () { return O.ownedSkins(Iap.owned); };
  Iap.noAds = function () { return O.hasNoAds(Iap.owned); };
  Iap.onChange = function (fn) { Iap._cb.push(fn); };
  function setOwned(ids) {
    var next = Object.keys(ids.reduce(function (a, i) { a[i] = 1; return a; }, {})).filter(function (i) { return !!O.product(i); }).sort();
    var changed = next.join() !== Iap.owned.slice().sort().join(); Iap.owned = next;
    if (ST) ST.set('iap.owned', next);
    if (changed) Iap._cb.forEach(function (f) { try { f(next); } catch (e) {} });
  }
  /* ownership that came back from the player's own cloud save (same platform). The store re-checks on every start and on Restore. */
  Iap.grantOwned = function (ids) { setOwned(Iap.owned.concat((ids || []).filter(function (i) { var p = O.product(i); return !!p; }))); };
  Iap.price = function (id) { return Iap.prices[id] || null; };

  /* device cache first (works offline), then the store */
  Iap.init = function () {
    if (ST) Iap.owned = (ST.get('iap.owned', []) || []).filter(function (i) { return !!O.product(i); });
    if (!Iap.enabled()) return Promise.resolve(Iap);
    if (effectiveMode() === 'mock') { Iap.ready = true; Iap.products().forEach(function (p) { Iap.prices[p.id] = '$' + p.usd.toFixed(2) + ' (test)'; }); return Promise.resolve(Iap); }
    if (Iap._init) return Iap._init;
    Iap._init = waitForPlugin().then(function (cdv) {
      if (!cdv) { Iap.log.push('purchase plugin missing'); return Iap; }
      CDV = cdv; var st = cdv.store;
      platform = OS === 'ios' ? cdv.Platform.APPLE_APPSTORE : cdv.Platform.GOOGLE_PLAY;
      st.register(Iap.products().map(function (p) { return { id: p.id, type: cdv.ProductType.NON_CONSUMABLE, platform: platform }; }));
      st.when().approved(function (t) { t.finish(); }).productUpdated(sync).receiptUpdated(sync).finished(sync);
      st.error(function (e) { Iap.log.push('store error ' + (e && (e.code + ' ' + e.message))); });
      return st.initialize([platform]).then(function () { Iap.ready = true; sync(); return Iap; });
    }).catch(function (e) { Iap.log.push('init error ' + (e && e.message)); return Iap; });
    return Iap._init;
  };
  function waitForPlugin() {
    return new Promise(function (res) {
      var n = 0; (function poll() { if (root.CdvPurchase) return res(root.CdvPurchase); if (++n > 20) return res(null); setTimeout(poll, 300); })();
    });
  }
  function sync() {
    if (!CDV) return;
    var st = CDV.store, ids = Iap.owned.slice();
    Iap.products().forEach(function (p) {
      var pr = st.get(p.id, platform);
      if (pr) { var off = pr.getOffer && pr.getOffer(); if (off && off.pricing && off.pricing.price) Iap.prices[p.id] = off.pricing.price; }
      if (st.owned && st.owned({ id: p.id, platform: platform }) && ids.indexOf(p.id) < 0) ids.push(p.id);
    });
    setOwned(ids);
  }
  /* Resolves { ok, cancelled, reason } */
  Iap.buy = function (id) {
    var p = O.product(id);
    if (!p || !p.shipped) return Promise.resolve({ ok: false, reason: 'unknown-product' });
    if (!Iap.enabled()) return Promise.resolve({ ok: false, reason: 'disabled' });
    if (Iap.isOwned(id)) return Promise.resolve({ ok: true, reason: 'already-owned' });
    if (effectiveMode() === 'mock') {
      var confirm = root.confirm ? root.confirm.bind(root) : function () { return true; };
      if (!confirm('TEST PURCHASE (no money): ' + p.title + ' for ' + Iap.price(id) + '?')) return Promise.resolve({ ok: false, cancelled: true });
      setOwned(Iap.owned.concat([id])); return Promise.resolve({ ok: true });
    }
    return Iap.init().then(function () {
      if (!CDV) return { ok: false, reason: 'unavailable' };
      var pr = CDV.store.get(id, platform), offer = pr && pr.getOffer && pr.getOffer();
      if (!offer) return { ok: false, reason: 'unavailable' };
      return Promise.resolve(CDV.store.order(offer)).then(function (err) {
        if (err) return { ok: false, cancelled: !!(CDV.ErrorCode && err.code === CDV.ErrorCode.PAYMENT_CANCELLED), reason: String(err.message || err.code) };
        return new Promise(function (res) {
          var n = 0; (function poll() { sync(); if (Iap.isOwned(id)) return res({ ok: true }); if (++n > 30) return res({ ok: false, reason: 'pending' }); setTimeout(poll, 500); })();
        });
      });
    }).catch(function (e) { return { ok: false, reason: String(e && e.message) }; });
  };
  Iap.restore = function () {
    if (!Iap.enabled()) return Promise.resolve({ ok: false, reason: 'disabled' });
    if (effectiveMode() === 'mock') return Promise.resolve({ ok: true, owned: Iap.owned.slice() });
    return Iap.init().then(function () {
      if (!CDV) return { ok: false, reason: 'unavailable' };
      return Promise.resolve(CDV.store.restorePurchases()).then(function () { sync(); return { ok: true, owned: Iap.owned.slice() }; });
    }).catch(function (e) { return { ok: false, reason: String(e && e.message) }; });
  };
  return Iap;
});
