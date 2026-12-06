/* Build/runtime configuration. The iOS and Android RevenueCat public SDK keys are live.
 * AdMob uses the real app/unit IDs; official Google TEST units are substituted automatically
 * in web and native debug builds so we never request live ads while testing. */
(function (root) {
  'use strict';
  var TEST_UNITS = { android: {}, ios: {} };
  root.SUNPLOP_CONFIG = {
    version: '1.0.1',                              // keep in sync with android versionName / iOS MARKETING_VERSION
    versionCode: 6,                                // Android versionCode (keep in sync); native copies get the platform's real build number from tools/stamp-build.py
    build: '99320f5',                                  // git short hash, stamped into the build copies by tools/stamp-build.py (web + native)
    brand: 'Sunplop',
    copyrightYear: 2026,
    supportEmail: 'jonidge@yahoo.com',
    // Hosted policy pages on jonidge.com. Bundled copies in www/legal/ are used when policyBase is null (offline).
    policyBase: 'https://jonidge.com/sunplop/',
    // Cloud save (shared Jonidge spec /workspace/cloud-save/SPEC.md, see CLOUD_SAVE.md): iCloud key-value storage on iOS,
    // Play Games Services v2 Saved Games on Android, nothing on the web. No accounts, no servers. OFF until Jonathan has
    // enabled the iCloud capability and Play Games Services (CLOUD_SAVE.md "Enable later"). While false: no plugin call,
    // nothing extra stored. Restore purchases works independently of this flag.
    CLOUD_SAVE_ENABLED: false,
    cloudSave: {
      backend: 'auto',                             // 'auto' = native plugin on iOS / Android, none on the web; 'stub' = local test stub only
      debounceMs: 5000                             // currency changes are pushed at most every 5 s
    },
    purchases: {
      // 'auto': RevenueCat when this platform has a real public key. If the key is still a placeholder: simulated
      // test mode in web / native debug only; native release shows the shop as unavailable (never free grants).
      // 'mock' is also forced to unavailable in a native release build. 'store': require RevenueCat or show unavailable.
      mode: 'mock',
      revenueCatKeyIOS: '',
      revenueCatKeyAndroid: '',
      noAdsEntitlement: 'no_ads'
    },
    ads: {
      // 'auto': official test units + isTesting in web / native debug (Capacitor.DEBUG !== false).
      // Native release builds (Capacitor.DEBUG === false) use the live units below. Set true/false to force either mode.
      useTestAds: true,
      units: { android: {}, ios: {} },
      testUnits: TEST_UNITS,
      maxAdContentRating: 'General',
      consentDebugGeography: null,                 // 'EEA' or 'US' to test the UMP forms (debug builds only), null = real location
      testDeviceIds: []
    },
    // Invite a friend (shared Jonidge spec /workspace/referrals/SPEC.md). OFF: no UI, nothing stored, no network.
    // The free Firebase Spark project jonidge-referrals exists and its rules are published. Turn on only together with the
    // store privacy labels / Data safety update, and only on Jonathan's go-ahead (see REFERRALS.md).
    // backend 'stub': local only (code shown, everything queued, no network). backend 'firestore': Firestore REST API with the
    // web config in js/firebase-config.js (no Firebase SDK). Both are ignored while enabled is false.
    referrals: {
      enabled: false,
      backend: 'stub',                             // 'stub' | 'firestore'
      gameId: 'sunplop', slug: 'sunplop', linkBase: 'https://jonidge.com/i/',
      packageName: 'com.sunplop.game', iosAppStoreId: '6837958710', currencyName: 'Rays',
      rewardA: 50,                                 // Rays to the inviter when the friend qualifies (= welcome gift)
      rewardB: 150,                                // Rays to the inviter at the bonus milestone (= one Streak Joker)
      cap: 10,                                     // friends who can earn the inviter rewards
      qualifyUnits: 3, qualifyDays: 2,             // qualify: 3 solved dailies / levels, or a 2nd local calendar day
      bonusUnits: 10, bonusDays: 3,                // bonus: 10 play units, or 3 distinct days
      maxAttemptsPerDay: 8
    }
  };
})(typeof self !== 'undefined' ? self : this);
