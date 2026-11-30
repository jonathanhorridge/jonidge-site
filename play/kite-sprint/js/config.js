/* Build/runtime config. Display name lives here. */
(function (root) {
  'use strict';
  root.KC_CONFIG = {
    version: '0.1.0',
    title: 'Kite Sprint',            // final name, chosen by Jonathan 2026-11-28 (see docs/NAME-CHECK.md). Internal seed namespace stays 'gustrally-' on purpose, see docs/DESIGN.md
    appId: 'com.jonidge.kitesprint',
    brand: 'Jonidge',
    supportEmail: 'jonidge@yahoo.com',
    copyrightYear: 2026,
    storageKey: 'kitesprint:v1',
    legacyStorageKeys: ['gustrally:v1'],   // saves from the pre-rename builds are copied to storageKey on first start (seeds are unchanged, so ghosts carry over)
    // Monetisation plumbing. EVERYTHING IS OFF by default; nothing is requested from any ad or store service until a flag is flipped.
    //  ads.mode:       'off' (default) | 'mock' (browser/debug test only, simulated ad, nothing requested) | 'live' (Google AdMob rewarded via @capacitor-community/admob + UMP consent)
    //  ads.useTestAds: 'auto' (default) = Google's official TEST ad units in web/debug builds AND in any release build that has no real unit id yet; true = always test; false = real units in release builds
    //  purchases.mode: 'off' (default) | 'mock' (browser/debug test only) | 'store' (RevenueCat; needs the public SDK keys + the product created in both stores)
    // Real ids Jonathan must create are listed in launch/IDS-NEEDED.md. Only Google's public sample ids are in this file.
    ads: {
      mode: 'off', useTestAds: 'auto', maxRewardedPerDay: 3, maxAdContentRating: 'General',
      treatAsUnderAge: false,        // true => child-directed + under-age-of-consent tags (use if the age rating/audience is ever changed to kids)
      askTracking: true,             // iOS ATT prompt, only after UMP consent, only in live mode, never for a minor
      consentDebugGeography: null,   // 'EEA' | 'US' (debug builds only) to preview the UMP forms
      testDeviceIds: [],
      appIds: { android: '', ios: '' },   // real AdMob APP ids live in strings.xml / Info.plist (currently Google's sample app ids)
      units: { android: { rewarded: '' }, ios: { rewarded: '' } },   // real rewarded unit ids (empty => test units are used)
      testUnits: { android: { rewarded: 'ca-app-pub-3940256099942544/5224354917' }, ios: { rewarded: 'ca-app-pub-3940256099942544/1712485313' } }   // Google's official sample rewarded units
    },
    purchases: {
      mode: 'off', revenueCatKeyIOS: '', revenueCatKeyAndroid: '',    // public SDK keys (appl_... / goog_...), empty until the RevenueCat project exists
      entitlement: 'cosmetic_pack_sky',                               // RevenueCat entitlement id (optional; ownership is also read from transactions)
      products: [{ sku: 'cosmetic_pack_sky', storeId: 'com.jonidge.kitesprint.cosmetic_pack_sky' }]   // PLACEHOLDER store product id (non-consumable); create it identically in App Store Connect + Play Console
    },
    // Public legal pages (hosted by App boss, 2026-11-28). Extensionless paths; .html and trailing-slash forms also work.
    // In-app / web bundled copies under legal/*.html stay as an offline fallback (see openLegal in app.js).
    legal: { base: 'https://jonidge.com/kite-sprint', privacy: 'privacy', terms: 'terms', support: 'support', deletion: 'data-deletion' },
    backend: { mode: 'local', url: '' }   // online ghosts/leaderboard stay OFF until mode='worker' AND url is the deployed kite-sprint-api Worker (server/README.md)
  };
})(this);
