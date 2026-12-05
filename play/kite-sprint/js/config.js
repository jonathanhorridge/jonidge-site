/* Build/runtime config. Display name lives here. */
(function (root) {
  'use strict';
  root.KC_CONFIG = {
    version: '0.1.0',
    title: 'Kite Sprint',            // final name, chosen by the studio 2026-11-28 (see docs/NAME-CHECK.md). Internal seed namespace stays 'gustrally-' on purpose, see docs/DESIGN.md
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
    // Real ids the studio must create are listed in launch/IDS-NEEDED.md. Only Google's public sample ids are in this file.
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
    // Invite-a-friend referrals (spec: /workspace/referrals/SPEC.md). Client side only; the Firebase backend does not exist yet.
    //  mode: 'off' (default: module inert, all invite UI hidden) | 'mock' (browser test only, ?referrals=mock, fake server in localStorage) | 'firebase' (needs the firebase block below; without it the module runs local-only: shows the code, queues, no network)
    //  Rewards go to the INVITER only, in Breeze (the earned soft currency), after the friend finished 3 runs, or 1 run plus a 2nd-day open (A), and 10 runs, or 1 run plus 3 days (B); the published Firestore rules require >= 1 play unit for both. Cap 10 rewarded invites.
    referrals: {
      mode: 'off', gameId: 'kite-sprint', slug: 'kite-sprint', packageName: 'com.jonidge.kitesprint', iosAppStoreId: '', linkBase: 'https://jonidge.com/i/',
      currencyName: 'Breeze', rewardA: 50, rewardB: 150, playUnitName: 'finished run', qualifyUnits: 3, bonusUnits: 10, cap: 10,
      firebase: { apiKey: 'AIzaSyDhsU47fsRBVTf8qocTm0C7rzMjHBHPRW0', authDomain: 'jonidge-referrals.firebaseapp.com', projectId: 'jonidge-referrals', storageBucket: 'jonidge-referrals.firebasestorage.app', messagingSenderId: '1016224533613', appId: '1:1016224533613:web:343735acda0f1bf2a10364', sdkVersion: '13.4.0' }   // public web client config of the shared jonidge-referrals project (not a secret; copy in firebase/web-config.json). Inert while mode is 'off'. Tests never use it.
    },
    // Cloud save + restore (spec: /workspace/cloud-save/SPEC.md). OFF until the store capabilities exist: iOS needs the iCloud "Key-value storage" capability on the app id,
    // Android needs Play Games Services configured in Play Console for the package (see native/cloud-save/README.md and launch/IDS-NEEDED.md). No accounts, no servers of ours.
    // The web build never syncs. ?cloud=mock enables a pretend cloud in browser tests only.
    CLOUD_SAVE_ENABLED: false,
    cloudSave: { pluginName: 'KiteCloudSave', debounceMs: 5000 },
    backend: { mode: 'local', url: '' }   // online ghosts/leaderboard stay OFF until mode='worker' AND url is the deployed kite-sprint-api Worker (server/README.md)
  };
})(this);
