/* Invite-a-friend switch. OFF by default: no screens, no storage, no network.
 *
 * The Firebase web config is wired in (project jonidge-referrals) so a later flag flip can
 * talk to Firestore. Do not set enabled:true here until Jonathan gives the go-ahead.
 *
 * To try the screens locally with the built-in stub (no live writes):
 *   window.FJ_REFERRALS = { enabled: true, backend: 'stub' };  // before this file loads
 * Tests and screenshot scripts set window.__FJ_FORCE_STUB, which always selects the stub
 * even if firebase config is present.
 */
(function (root) {
  var WEB = {
    apiKey: 'AIzaSyDhsU47fsRBVTf8qocTm0C7rzMjHBHPRW0',
    authDomain: 'jonidge-referrals.firebaseapp.com',
    projectId: 'jonidge-referrals',
    storageBucket: 'jonidge-referrals.firebasestorage.app',
    messagingSenderId: '1016224533613',
    appId: '1:1016224533613:web:343735acda0f1bf2a10364'
  };
  var c = root.FJ_REFERRALS || {};
  var forceStub = c.backend === 'stub' || c.forceStub === true || !!(root.__FJ_FORCE_STUB);
  root.FJ_REFERRALS = Object.assign({}, c, {
    enabled: c.enabled === true,
    backend: forceStub ? 'stub' : (c.backend || 'auto'),
    forceStub: forceStub,
    firebase: c.firebase || WEB,
    rewardA: c.rewardA,
    rewardB: c.rewardB
  });
})(typeof self !== 'undefined' ? self : this);
