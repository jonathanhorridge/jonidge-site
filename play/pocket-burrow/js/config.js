/* Build/runtime configuration (same shape as Sunplop's config.js). Display name and every monetisation switch live here.
 *
 * FEATURE FLAGS (native app only; the web build is always a clearly labelled, simulated test mode):
 *   features.ads       false = no ad SDK calls at all and no ad buttons in the app (default until Jonathan approves)
 *                      true  = Google AdMob rewarded ads, after Google UMP consent (and Apple ATT on iOS)
 *   features.purchases false = no Glowberry shop in the app (default until Jonathan approves)
 *                      true  = store billing through RevenueCat (needs the RevenueCat public SDK keys below)
 *   features.referrals false = no invite-a-friend UI, no stored invite data, no network (default until the backend exists and Jonathan approves)
 *                      true  = "Invite a friend" in More, a skippable first-launch "Have a friend's code?" card, inviter-only Glowberry rewards.
 *                              Without a Firebase web config (www/js/firebase-config.js) it stays local: the code is shown and everything queues,
 *                              with no network call. Spec: /workspace/referrals/SPEC.md, notes: docs/REFERRALS.md
 *
 * Ad unit ids: `testUnits` are Google's OFFICIAL PUBLIC TEST ids (https://developers.google.com/admob/android/test-ads,
 * .../ios/test-ads). They are used by the web build, debug builds and any build where useTestAds is true. The real ids go
 * into `units` only when Jonathan has an AdMob account (docs/RELEASE.md). No live key lives in this repo. */
(function (root) {
  'use strict';
  root.PB_CONFIG = {
    version: '0.4.0',                       // keep in sync with android versionName / iOS MARKETING_VERSION
    brand: 'Pocket Burrow',
    publisher: 'Jonidge',
    storageKey: 'pocketburrow:v1',
    supportEmail: 'jonidge@yahoo.com',
    legalUrl: 'https://jonidge.com/pocket-burrow/',  // live pages: /privacy /terms /support /data-deletion (not bundled in the web build)
    legalFallback: 'legal/',                // offline copy in the native app only (legal/app, via tools/bundle-legal.sh)
    // CLOUD SAVE (spec: /workspace/cloud-save/SPEC.md, notes: docs/CLOUD-SAVE.md). false = no cloud code runs at all; the game saves on this device only.
    //   true = native app only: progress is backed up to the player's OWN iCloud (iOS key-value storage) or Google Play Games (Saved Games), no account screens.
    //   Needs the iCloud capability (iOS) and a Play Games Services project (Android) first. The web build never has cloud save.
    CLOUD_SAVE_ENABLED: false,
    cloudSave: { metaKey: 'pocketburrow:cloud:v1', debounceMs: 5000, timeoutMs: 4000, fetchFreshMs: 3000 },
    features: { ads: false, purchases: false, referrals: false },
    ads: {
      useTestAds: null,                     // null = automatic: test ads everywhere except a native RELEASE build with real units
      testUnits: {
        android: { appId: 'ca-app-pub-3940256099942544~3347511713', rewarded: 'ca-app-pub-3940256099942544/5224354917' },
        ios:     { appId: 'ca-app-pub-3940256099942544~1458002511', rewarded: 'ca-app-pub-3940256099942544/1712485313' }
      },
      units: { android: { rewarded: '' }, ios: { rewarded: '' } },   // REAL ids: Jonathan's AdMob account (docs/RELEASE.md)
      maxAdContentRating: 'General',        // cosy, all-ages game: only G-rated ads
      consentDebugGeography: '',            // 'EEA' or 'US' to preview the consent form in a debug build
      testDeviceIds: [],
      loadTimeoutMs: 8000
    },
    referrals: {                            // shared Jonidge invite system (SPEC.md / GAMES.md); amounts are Glowberries, never acorns, never a paid item
      gameId: 'pocket-burrow', slug: 'pocket-burrow', gameName: 'Pocket Burrow', packageName: 'com.jonidge.pocketburrow', iosAppStoreId: '',
      currencyName: 'Glowberries', rewardA: 2, rewardB: 5, cap: 10,
      qualifyUnits: 3, qualifyDays: 2, bonusUnits: 10, bonusDays: 3, unitsPerDay: 1,
      linkBase: 'https://jonidge.com/i/', storageKey: 'pocketburrow:ref:v1'
    },
    purchases: {
      revenueCatKeyIOS: '', revenueCatKeyAndroid: '',   // RevenueCat PUBLIC SDK keys (appl_... / goog_...), from Jonathan's RevenueCat project
      supporterEntitlement: 'supporter'                  // RevenueCat entitlement attached to the one-time Supporter pack
    }
  };
})(typeof self !== 'undefined' ? self : this);
