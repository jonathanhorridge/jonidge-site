/* Build/runtime configuration (same shape as Pocket Burrow / Sunplop config.js).
 *
 * RENAMING: the display name lives ONLY in `brand` below (plus capacitor.config.json appName and the native string files,
 * which tools/rename.sh rewrites in one go). Working title until the studio owner picks: Minimuddle.
 *
 * BUNDLE ID: PLACEHOLDER `com.jonidge.minimuddle` (capacitor.config.json, android/app/build.gradle, iOS project).
 * Change it to the final name BEFORE the first store upload (it is permanent after that): bash tools/rename.sh <Name> <bundleid>
 *
 * FEATURE FLAGS (native app only; the web build is always a clearly labelled, simulated test mode):
 *   features.ads       false = no ad SDK calls at all (default until the studio owner approves)
 *   features.purchases false = no Remove-ads purchase in the app (default until the studio owner approves)
 * Ad unit ids: `testUnits` are Google's OFFICIAL PUBLIC TEST ids (developers.google.com/admob/android/test-ads and
 * .../ios/test-ads). Real ids go into `units` only when the studio owner has an AdMob account. No live key lives in this repo. */
(function (root) {
  'use strict';
  root.MG_CONFIG = {
    version: '0.1.0',
    brand: 'Minimuddle',                    // <- the ONE display-name value (locked)
    tagline: 'a muddle of tiny games',
    slug: 'minimuddle',                     // web path jonidge.com/play/minimuddle/ and legal path jonidge.com/minimuddle/
    bundleId: 'com.jonidge.minimuddle',
    publisher: 'Jonidge',
    storageKey: 'minigames:v1',             // kept from the pre-lock builds so existing testers keep their coins
    supportEmail: 'jonidge@yahoo.com',
    legalUrl: 'https://jonidge.com/minimuddle/',
    features: { ads: false, purchases: false, batch2: false },   // batch2: preview games (Last Leaf, Pebble Paper Snip); test with ?batch2=1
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
    purchases: {
      revenueCatKeyIOS: '', revenueCatKeyAndroid: '',   // RevenueCat PUBLIC SDK keys, from the studio owner's RevenueCat project
      removeAds: { sku: 'remove_ads', usd: 2.99 },
      noAdsEntitlement: 'no_ads'
    }
  };
})(typeof self !== 'undefined' ? self : this);
