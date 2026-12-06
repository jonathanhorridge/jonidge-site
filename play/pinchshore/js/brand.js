/* Public name, store ids and player-facing copy.
 * Public name is Pinchshore (picked by Jonathan). Deploy only when approved. */
(function (root) {
  'use strict';

  var TEST_AD_UNITS = {
    android: {
      banner: 'ca-app-pub-3940256099942544/6300978111',
      interstitial: 'ca-app-pub-3940256099942544/1033173712',
      rewarded: 'ca-app-pub-3940256099942544/5224354917'
    },
    ios: {
      banner: 'ca-app-pub-3940256099942544/2934735716',
      interstitial: 'ca-app-pub-3940256099942544/4411468910',
      rewarded: 'ca-app-pub-3940256099942544/1712485313'
    }
  };

  /* Compact blocklist for captain names. Kept short on purpose; the server
   * migration has the same list. Matching is case-insensitive and ignores
   * spaces, hyphens and leet substitutions. */
  var BLOCK = (
    'anal,anus,arse,asshole,bastard,bitch,blowjob,bollock,boob,bugger,clit,' +
    'cock,crap,cum,cunt,dick,dildo,dyke,fag,faggot,feck,felch,fuck,fudgepacker,' +
    'homo,jizz,kike,labia,muff,nigga,nigger,nigga,nonce,pedo,penis,piss,poon,' +
    'porn,prick,pube,pussy,queer,rape,rapist,retard,rimjob,scrotum,sex,shit,' +
    'slut,spastic,spunk,spunk,tit,tosser,turd,twat,vagina,wank,whore,admin,' +
    'moderator,official,support,jonidge'
  ).split(',');

  function fold(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e')
      .replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/8/g, 'b')
      .replace(/[^a-z]/g, '');
  }

  var B = {
    NAME: 'Pinchshore',
    LOGO_A: 'Pinch',
    LOGO_B: 'shore',
    SLUG: 'pinchshore',
    APP_ID: 'com.jonidge.pinchshore',
    TAGLINE: 'Match the beach. Rally the crabs. Storm the sandcastle!',
    SUPPORT_EMAIL: 'jonidge@yahoo.com',
    POLICY_BASE: 'https://jonidge.com/pinchshore/',
    COPYRIGHT_YEAR: 2026,
    PUBLISHER: 'Jonidge',
    VERSION: '0.3.1',
    BUILD: '4f2441a', // short git sha of the code commit, written by tools/stamp-build.js before a build is hosted
    flags: {
      ads: 'simulated',
      iap: 'simulated',
      // Invite-a-friend. 'off' = invisible and inert (shipping default). Firebase config is present but unused while off.
      // 'local' = UI + code + offline queue, no network. 'on' = also use Firebase (needs referrals.firebase filled in).
      referrals: 'off',
      // CLOUD_SAVE_ENABLED: iCloud key-value (iOS) / Play Games Saved Games (Android) backup of progress and currency.
      // Keep false until Jonathan enables the iCloud capability and Play Games Services (launch/CLOUD-SAVE.md).
      cloudSave: false
    },
    referrals: {
      gameId: 'pinchshore',
      currencyName: 'Pearls',
      rewardA: 2,   // 3 finished raids, or 1 raid plus a 2nd-day open (an open alone does not count)
      rewardB: 6,   // 10 finished raids, or 3 calendar days with at least 1 raid (3x Reward A)
      cap: 10,      // friends who can earn Reward A per player
      qualifyUnits: 3, bonusUnits: 10, qualifyDays: 2, bonusDays: 3,
      qualifyMinUnits: 1, // both rewards need at least one played raid
      playUnitName: 'finished storm',
      iosAppStoreId: '',
      linkBase: 'https://jonidge.com/i/',
      // Web/JS adapter config from /workspace/referrals/firebase-config/web.json (same project as the native files).
      // Client config, not a secret. The flag above stays 'off', so this is never used to open a network connection.
      firebase: {
        apiKey: 'AIzaSyDhsU47fsRBVTf8qocTm0C7rzMjHBHPRW0',
        authDomain: 'jonidge-referrals.firebaseapp.com',
        projectId: 'jonidge-referrals',
        storageBucket: 'jonidge-referrals.firebasestorage.app',
        messagingSenderId: '1016224533613',
        appId: '1:1016224533613:web:343735acda0f1bf2a10364'
      }
    },
    ads: {
      testUnits: TEST_AD_UNITS,
      units: {
        android: { banner: '', interstitial: '', rewarded: '' },
        ios: { banner: '', interstitial: '', rewarded: '' }
      },
      maxAdContentRating: 'General'
    },
    iap: {
      // Placeholders only. Fill these with the RevenueCat public SDK keys (appl_… / goog_…) when Jonathan
      // creates the project. Empty keys keep Purchases.configure() a no-op. Never commit a real key.
      revenueCatKeyIOS: '',
      revenueCatKeyAndroid: '',
      noAdsEntitlement: 'no_ads',
      productPrefix: 'com.jonidge.pinchshore',
      androidTestSku: 'android.test.purchased',
      // Canonical store catalog. Must stay in lockstep with the IAP rows of M.SHOP (www/js/meta.js reads this list).
      // storeId is what to create in App Store Connect, Play Console and RevenueCat. sku is the game's short id.
      // See launch/IAP-PRODUCTS.md. Gem-bought cosmetics are NOT store products.
      products: [
        { sku: 'remove_ads', storeId: 'com.jonidge.pinchshore.remove_ads', kind: 'non_consumable', entitlement: 'no_ads', name: 'Remove Ads', price: 'CHF 3.00', desc: 'Hides the optional ad buttons. Bonus videos stay optional.' },
        { sku: 'starter_pack', storeId: 'com.jonidge.pinchshore.starter_pack', kind: 'non_consumable', once: true, name: 'Starter Chest Pack', price: 'CHF 3.00', desc: '300 Sand, 10 Pearls, 40 Gems and Pirate Hats. One time.', grant: { sand: 300, pearls: 10, gems: 40, hat: 'pirate' } },
        { sku: 'tide_pass', storeId: 'com.jonidge.pinchshore.tide_pass', kind: 'non_consumable', name: 'Tide Pass (season)', price: 'CHF 5.00', desc: 'Unlocks the premium reward track. The free track stays generous. Not a recurring subscription.' },
        { sku: 'gems_small', storeId: 'com.jonidge.pinchshore.gems_small', kind: 'consumable', name: 'Pouch of Gems', price: 'CHF 1.00', desc: '40 Tide Gems.', grant: { gems: 40 } },
        { sku: 'gems_med', storeId: 'com.jonidge.pinchshore.gems_med', kind: 'consumable', name: 'Bucket of Gems', price: 'CHF 3.00', desc: '130 Tide Gems.', grant: { gems: 130 } },
        { sku: 'gems_big', storeId: 'com.jonidge.pinchshore.gems_big', kind: 'consumable', name: 'Treasure of Gems', price: 'CHF 6.00', desc: '300 Tide Gems (best value).', grant: { gems: 300 } }
      ]
    },
    copy: {
      stormBeaches: 'Storm beaches',
      stormBtn: 'Storm',
      stormVerb: 'storm',
      stormed: 'stormed',
      storming: 'storming',
      sieges: 'sieges',
      siege: 'Siege',
      tidemark: 'tidemark',
      tidemarks: 'tidemarks',
      shoreSuffix: 'Shore',
      harbourUp: function (t) { return 'Safe harbour for ' + t + '. Your village is safe.'; },
      harbourDown: 'No safe harbour. Other captains may storm your village while you are away.',
      stormBack: 'Storm back',
      defenceLog: 'Defence log',
      yourStorms: 'Your storms',
      watch: 'Watch',
      report: 'Report',
      noDefence: 'No one has stormed you yet.',
      noAttacks: 'You have not stormed anyone yet.',
      lobbyEmpty: 'No beaches left today. Come back tomorrow, or tap New beaches.',
      lobbyFoot: 'Beaches here belong to other captains. If the shores are quiet we fill in a few so you can always storm, and everything still works if you are offline.',
      shopNote: 'You can never buy troop power. Gems are for cosmetics, the Tide Pass and waiting less. Nothing is charged unless a real purchase is switched on.',
      armyNote: 'Win sieges to earn card copies. Upgrade with copies and Sand — you cannot buy power with real money.',
      stormedYouWin: function (name, sand, delta) {
        return name + ' stormed you and stole ' + sand + ' Sand (' + (delta >= 0 ? '+' : '') + delta + ' tidemarks)';
      },
      stormedYouFail: function (name, delta) {
        return name + ' tried to storm you and failed (' + (delta >= 0 ? '+' : '') + delta + ' tidemarks)';
      },
      youStormed: function (win, name, marks, sand) {
        return 'You ' + (win ? 'stormed' : 'failed to storm') + ' ' + name + ' · ' + (marks >= 0 ? '+' : '') + marks + ' tidemarks · +' + sand + ' Sand';
      },
      stormBackTitle: function (name) { return 'Storm back ' + name; },
      replayTitle: function (name) { return name + ' storms you'; },
      hudCampaign: function (n) { return 'Siege ' + n; },
      hudStorm: 'Storm',
      hudReplay: 'Replay'
    },
    blocked: function (raw) {
      var f = fold(raw);
      if (!f) return false;
      for (var i = 0; i < BLOCK.length; i++) {
        if (BLOCK[i] && f.indexOf(BLOCK[i]) !== -1) return true;
      }
      return false;
    },
    cleanName: function (raw) {
      var s = String(raw || '').replace(/\s+/g, ' ').trim();
      if (s.length < 2) return { err: 'Too short — at least 2 letters.' };
      if (s.length > 18) return { err: 'Keep it to 18 characters.' };
      if (!/^[A-Za-z][A-Za-z0-9 '\-]*$/.test(s)) return { err: 'Use letters, numbers, spaces or hyphens.' };
      if (B.blocked(s)) return { err: 'Please pick a different name.' };
      return { name: s };
    },
    apply: function (doc) {
      if (!doc) return;
      try {
        doc.title = B.NAME;
        var d = doc.querySelector('meta[name="description"]');
        if (d) d.setAttribute('content', B.NAME + ': match beach treasures to send your crab army against rival sandcastles. A tactical match-3 by ' + B.PUBLISHER + '.');
        var a = doc.querySelector('.logo .l1'); if (a) a.textContent = B.LOGO_A;
        var b = doc.querySelector('.logo .l2'); if (b) b.textContent = B.LOGO_B;
        var tag = doc.querySelector('.tagline'); if (tag) tag.textContent = B.TAGLINE;
        var stormBtns = doc.querySelectorAll('[data-go="raid"]');
        for (var i = 0; i < stormBtns.length; i++) if (stormBtns[i].tagName === 'BUTTON') stormBtns[i].textContent = B.copy.stormBeaches;
        var h2 = doc.querySelector('#scr-raid .raid-head h2'); if (h2) h2.textContent = B.copy.stormBeaches;
        var secs = doc.querySelectorAll('#scr-raid h2.sec');
        if (secs[0]) secs[0].textContent = B.copy.defenceLog;
        if (secs[1]) secs[1].textContent = B.copy.yourStorms;
        var foot = doc.querySelector('#scr-raid .shop-note'); if (foot) foot.textContent = B.copy.lobbyFoot;
        var shop = doc.querySelector('#scr-shop .shop-note'); if (shop) shop.textContent = B.copy.shopNote;
        var army = doc.querySelector('#scr-cards .shop-note'); if (army) army.textContent = B.copy.armyNote;
      } catch (e) {}
    }
  };
  B._block = BLOCK;
  root.CCBrand = B;
  if (typeof module !== 'undefined') module.exports = B;
})(typeof window !== 'undefined' ? window : globalThis);
