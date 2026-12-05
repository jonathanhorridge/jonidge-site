/* Hexglen build/runtime configuration. Everything that costs money or talks to a third party sits behind a flag here.
   flags.*:  'native' = on only inside the Android/iOS app (default; the web build never shows ads or purchases)
             true / false = force on / off (used by tests)
   Ads and IAP use Google's official TEST ids until real ones are filled in (docs/release-signing.md). Live ads are only
   requested when ALL of these hold: native release build, useTestAds is not true, and a live unit id is set below. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HEXGLEN_CONFIG = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return {
    version: '0.4.0',
    brand: 'Hexglen',
    supportEmail: 'jonidge@yahoo.com',
    policyBase: 'https://jonidge.com/hexglen/',           // privacy, terms, support, data-deletion (legal-drop/hexglen)
    flags: { ads: 'native', iap: 'native', leaderboardRemote: false,
             referrals: false,                             // optional invite-a-friend (see js/referrals.js). Firebase client config is wired; this flag stays OFF until Jonathan / App boss says to turn it on
             CLOUD_SAVE_ENABLED: false },                  // cloud save backup (js/cloudsave.js). OFF until Jonathan enables iCloud key-value storage / Play Games Services (docs/cloud-save.md)
    ads: {
      useTestAds: 'auto',                                  // 'auto' = test ids in web/debug builds and whenever no live id is set
      maxAdContentRating: 'General',
      // Official Google sample ids (https://developers.google.com/admob/android/test-ads , .../ios/test-ads). Safe to ship in test builds.
      testAppIds: { android: 'ca-app-pub-3940256099942544~3347511713', ios: 'ca-app-pub-3940256099942544~1458002511' },
      testUnits: {
        android: { rewarded: 'ca-app-pub-3940256099942544/5224354917' },
        ios: { rewarded: 'ca-app-pub-3940256099942544/1712485313' }
      },
      // Fill in after creating the AdMob app + a rewarded unit (the owner's own AdMob account). Rewarded only: no banners, no interstitials.
      units: { android: { rewarded: '' }, ios: { rewarded: '' } },
      consentDebugGeography: null,                         // 'EEA' | 'US' to exercise the consent forms in debug builds
      testDeviceIds: []
    },
    iap: {
      mode: 'auto',                                        // 'auto' = store billing in the app; 'mock' = simulated sheet (never in a native release build); 'off'
      // Product ids are the same on Google Play and the App Store (create them exactly like this in both consoles).
      noAdsEntitlement: 'hexglen_no_ads'
    },
    cloudSave: { debounceMs: 5000, devStub: 'localhost' },    // ?cloudsave=stub on localhost uses a local fake cloud (tests, screenshots). Never a real cloud.
    leaderboard: { provider: 'local', remoteUrl: '' },     // remoteUrl stays empty until the backend/account choice is made
    /* Invite-a-friend, per /workspace/referrals/SPEC.md. Hexglen has no coins: Reward A = 1 and Reward B = 3 exclusive village DECORATIONS
       (cosmetic only; never touches the puzzle, score, seed or leaderboard). Only the inviter is rewarded, and only after the friend has played. */
    referrals: {
      gameId: 'hexglen', slug: 'hexglen', gameName: 'Hexglen', packageName: 'com.jonidge.hexglen', iosAppStoreId: '',   // iosAppStoreId: fill in once the App Store record exists
      linkBase: 'https://jonidge.com/i/',                    // public link is <linkBase><slug>/<CODE>
      currencyName: 'village decorations', playUnitName: 'daily puzzle',
      rewardA: 1, rewardB: 3,                                // decorations per friend: A when they qualify, B at the bonus milestone
      qualifyUnits: 3, qualifyDays: 2,                       // Reward A: playUnits >= 3 OR (playUnits >= 1 AND dayCount >= 2) — published raid floor
      bonusUnits: 10, bonusDays: 3,                          // Reward B: playUnits >= 10 OR (playUnits >= 1 AND dayCount >= 3) — published raid floor
      dayRuleNeedsPlay: true,                                // matches the published rules: a bare 2nd/3rd launch with 0 plays does not count for A or B
      cap: 10, maxTriesPerDay: 8,
      backend: 'auto',                                       // 'auto' | 'stub' | 'none' | 'firebase'. auto = stub on localhost ?referrals=stub; firebase only when flags.referrals is on; else none
      devStub: 'localhost',                                  // dev/test only: ?referrals=stub on localhost or 127.0.0.1 turns the feature on with the local stub backend
      firebase: {                                            // client config from /workspace/referrals/firebase-config/web.json (not a secret). Never used while the flag is off
        apiKey: 'AIzaSyDhsU47fsRBVTf8qocTm0C7rzMjHBHPRW0',
        authDomain: 'jonidge-referrals.firebaseapp.com',
        projectId: 'jonidge-referrals',
        storageBucket: 'jonidge-referrals.firebasestorage.app',
        messagingSenderId: '1016224533613',
        appId: '1:1016224533613:web:343735acda0f1bf2a10364'
      }
    }
  };
});
