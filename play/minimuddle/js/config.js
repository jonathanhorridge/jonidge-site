/* Build/runtime configuration (same shape as Pocket Burrow / Sunplop config.js).
 *
 * RENAMING: the display name lives ONLY in `brand` below (plus capacitor.config.json appName and the native string files,
 * which tools/rename.sh rewrites in one go). Working title until the studio owner picks: Minimuddle.
 *
 * BUNDLE ID: PLACEHOLDER `com.jonidge.minimuddle` (capacitor.config.json, android/app/build.gradle, iOS project).
 * Change it to the final name BEFORE the first store upload (it is permanent after that): bash tools/rename.sh <Name> <bundleid>
 *
 * FEATURE FLAGS (native app only; the web build is always a clearly labelled, simulated test mode):
 *   features.ads       false = no ad SDK calls at all. The STORE profile (tools/apply-profile.js, run by the Capacitor/APK build) sets it true, with Google's test ids only
 *   features.purchases false = no Remove-ads purchase in the app. The STORE profile sets it true; with no RevenueCat key a debug build uses the labelled test purchase and a release build shows it unavailable (nothing is ever granted or charged)
 *   features.referrals false = no invite-a-friend UI, no stored invite data, no network (default until the Firebase backend exists
 *                      and the studio owner approves). On + empty firebase-config.js = local-only stub (code shown, events queued, no network).
 *                      Spec: /workspace/referrals/SPEC.md, notes: docs/REFERRALS.md
 * Ad unit ids: `testUnits` are Google's OFFICIAL PUBLIC TEST ids (developers.google.com/admob/android/test-ads and
 * .../ios/test-ads). Real ids go into `units` only when the studio owner has an AdMob account. No live key lives in this repo. */
(function (root) {
  'use strict';
  root.MG_CONFIG = {
    version: '0.1.0',
    build: '6a4260f',                              // git short hash, stamped in by tools/stamp-build.sh at build time (empty in the source tree)
    brand: 'Minimuddle',                    // <- the ONE display-name value (locked)
    tagline: 'a muddle of tiny games',
    slug: 'minimuddle',                     // web path jonidge.com/play/minimuddle/ and legal path jonidge.com/minimuddle/
    bundleId: 'com.jonidge.minimuddle',
    publisher: 'Jonidge',
    storageKey: 'minigames:v1',             // kept from the pre-lock builds so existing testers keep their coins
    supportEmail: 'jonidge@yahoo.com',
    legalUrl: 'https://jonidge.com/minimuddle/',
    CLOUD_SAVE_ENABLED: false,              // cloud save (iCloud key-value on iOS, Play Games Saved Games on Android). OFF until the owner enables the capabilities (docs/CLOUD_SAVE.md)
    webSim: false,                           // true: the web page shows simulated (labelled) test ads and a test purchase (dev server, tests). The hosted play page and the store apps are built by tools/apply-profile.js: web = webSim false (no ads, no purchase), store = features.ads and features.purchases true with test ids only
    features: { ads: false, purchases: false, batch2: true, referrals: false },   // referrals: invite-a-friend, OFF until the backend exists    // batch2: Last Leaf + Pebble Paper Snip, unhidden 5 Dec 2026
    ads: {
      useTestAds: null,                     // null = automatic: test ads everywhere except a native RELEASE build with real units
      testUnits: {
        android: { appId: 'ca-app-pub-3940256099942544~3347511713', rewarded: 'ca-app-pub-3940256099942544/5224354917', interstitial: 'ca-app-pub-3940256099942544/1033173712' },
        ios:     { appId: 'ca-app-pub-3940256099942544~1458002511', rewarded: 'ca-app-pub-3940256099942544/1712485313', interstitial: 'ca-app-pub-3940256099942544/4411468910' }
      },
      units: { android: { rewarded: '', interstitial: '' }, ios: { rewarded: '', interstitial: '' } },
      maxAdContentRating: 'General',
      consentDebugGeography: '',
      testDeviceIds: [],
      loadTimeoutMs: 8000,
      caps: {                               // see MONETIZATION.md
        rewardedPerDay: 10,
        interstitialEveryRounds: 5,         // at most 1 interstitial per 5 finished rounds
        interstitialMinGapSec: 180,         // AND at least 3 minutes apart
        interstitialMaxPerDay: 6,
        sessionGraceSec: 180,               // none in the first 3 minutes of a session
        afterRewardedGapSec: 90
      }
    },
    referrals: {                            // shared Jonidge invite system (SPEC.md / GAMES.md). Inviter-only, coins only, never a paid item
      gameId: 'minimuddle', slug: 'minimuddle', gameName: 'Minimuddle', packageName: 'com.jonidge.minimuddle', iosAppStoreId: '',
      currencyName: 'coins', rewardA: 40, rewardB: 100, cap: 10, qualifyUnits: 3, qualifyDays: 2, bonusUnits: 10, bonusDays: 3, unitsPerDay: 0,
      storageKey: 'minimuddle:ref:v1'
    },
    purchases: {
      revenueCatKeyIOS: '', revenueCatKeyAndroid: '',   // RevenueCat PUBLIC SDK keys, from the studio owner's RevenueCat project
      removeAds: { sku: 'remove_ads', usd: 2.99 },
      noAdsEntitlement: 'no_ads'
    }
  };
})(typeof self !== 'undefined' ? self : this);
