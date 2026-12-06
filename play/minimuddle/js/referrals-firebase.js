/* Firestore backend for www/js/referrals.js (Firebase Spark, anonymous auth, NO Cloud Functions). Shapes and batches follow
 * /workspace/referrals/SPEC.md and firestore.rules exactly.
 *
 * Inert until BOTH are true: MG_CONFIG.features.referrals is on AND a Firebase web config is present (www/js/firebase-config.js).
 * Until then the SDK is never downloaded and no network request is made. The compat SDK is loaded from gstatic only on first use.
 * NOTE: written against the published rules but not yet run against the live project (the rules are not published yet). */
(function (root, factory) {
  var m = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = m; else root.MG_REF_FIREBASE = m;
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = root.document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = function () { var e = new Error('offline'); e.code = 'offline'; rej(e); };
      root.document.head.appendChild(s);
    });
  }
  function perm(e) { return e && e.code === 'permission-denied'; }

  /** opts.fb: inject a (fake) firebase compat namespace in tests; otherwise the SDK is loaded lazily. */
  function create(config, opts) {
    opts = opts || {};
    var fb = opts.fb || null, db = null, auth = null, TS = null, ready = null;
    // test guard: without an injected fake SDK (opts.fb), refuse to build a live connection under automation, in test mode or in Node
    if (!fb) {
      var G = typeof self !== 'undefined' ? self : {};
      if (G.MG_REF_TEST_MODE || G.MG_TEST_MODE || (G.navigator && G.navigator.webdriver) || typeof window === 'undefined') throw new Error('MG_REF_FIREBASE: live Firebase is blocked in test mode');
    }
    function init() {
      if (ready) return ready;
      ready = (fb ? Promise.resolve() : loadScript(SDK + 'firebase-app-compat.js').then(function () { return loadScript(SDK + 'firebase-auth-compat.js'); })
        .then(function () { return loadScript(SDK + 'firebase-firestore-compat.js'); }).then(function () { fb = root.firebase; }))
        .then(function () {
          var app = fb.initializeApp(config, 'jonidge-referrals'); auth = app.auth(); db = app.firestore(); TS = function () { return fb.firestore.FieldValue.serverTimestamp(); };
        }).catch(function (e) { ready = null; throw e; });
      return ready;
    }
    var P = { player: function (g, u) { return db.collection('players').doc(g + '_' + u); }, code: function (g, c) { return db.collection('codes').doc(g + '_' + c); },
      device: function (g, h) { return db.collection('devices').doc(g + '_' + h); }, red: function (g, h) { return db.collection('redemptions').doc(g + '_' + h); },
      item: function (g, inviter, rid, kind) { return db.collection('inboxes').doc(g + '_' + inviter).collection('items').doc(rid + '_' + kind); },
      items: function (g, u) { return db.collection('inboxes').doc(g + '_' + u).collection('items'); } };
    /** get by exact id; the rules deny a get on a missing doc, so permission-denied reads as "not there". */
    function getDoc(ref) { return ref.get().then(function (s) { return s.exists ? s.data() : null; }, function (e) { if (perm(e)) return null; throw e; }); }

    return {
      kind: 'firestore',
      signIn: function () {
        return init().then(function () { return new Promise(function (res) { var un = auth.onAuthStateChanged(function (u) { un(); res(u); }); }); })
          .then(function (u) { return u ? u.uid : auth.signInAnonymously().then(function (c) { return c.user.uid; }); });
      },
      register: function (a) {
        return init().then(function () {
          var b = db.batch();
          b.set(P.device(a.gameId, a.deviceHash), { gameId: a.gameId, deviceHash: a.deviceHash, uid: a.uid, redeemedCode: null, createdAt: TS() });
          b.set(P.code(a.gameId, a.code), { gameId: a.gameId, code: a.code, ownerUid: a.uid, createdAt: TS(), successCount: 0, bonusCount: 0, lastQualifiedDeviceHash: null, lastBonusedDeviceHash: null });
          b.set(P.player(a.gameId, a.uid), { gameId: a.gameId, uid: a.uid, code: a.code, deviceHash: a.deviceHash, createdAt: TS(), inviteSuccessCount: 0, redeemedCode: null });
          return b.commit().then(function () { return { ok: true }; }, function (e) {
            if (!perm(e)) throw e;
            return getDoc(P.code(a.gameId, a.code)).then(function (c) { if (c && c.ownerUid === a.uid) return { ok: true }; if (c) return { ok: false, reason: 'clash' }; throw e; });
          });
        });
      },
      redeem: function (a) {
        return init().then(function () {
          return Promise.all([getDoc(P.code(a.gameId, a.code)), getDoc(P.player(a.gameId, a.uid)), getDoc(P.red(a.gameId, a.deviceHash))]);
        }).then(function (r) {
          var code = r[0], me = r[1], mine = r[2];
          if (mine) return mine.code === a.code ? { ok: true } : { ok: false, reason: 'device_used' };      // idempotent after a crash
          if (!code) return { ok: false, reason: 'not_found' };
          if (code.ownerUid === a.uid || (me && me.code === a.code)) return { ok: false, reason: 'self' };
          if (code.successCount >= 10) return { ok: false, reason: 'cap' };
          var b = db.batch();
          b.update(P.player(a.gameId, a.uid), { redeemedCode: a.code });
          b.update(P.device(a.gameId, a.deviceHash), { redeemedCode: a.code });
          b.set(P.red(a.gameId, a.deviceHash), { gameId: a.gameId, code: a.code, inviteeUid: a.uid, inviteeDeviceHash: a.deviceHash, inviterUid: code.ownerUid, state: 'pending',
            createdAt: TS(), qualifiedAt: null, bonusedAt: null, playUnits: 0, dayCount: 0 });
          return b.commit().then(function () { return { ok: true }; }, function (e) {
            if (!perm(e)) throw e;
            return getDoc(P.red(a.gameId, a.deviceHash)).then(function (m) { if (m) return m.code === a.code ? { ok: true } : { ok: false, reason: 'device_used' }; throw e; });
          });
        });
      },
      sync: function (a) {
        return init().then(function () { return getDoc(P.red(a.gameId, a.deviceHash)); }).then(function (red) {
          if (!red || red.inviteeUid !== a.uid) return { state: 'rejected', reason: 'invalid' };
          var u = Math.max(red.playUnits, a.playUnits), d = Math.max(red.dayCount, a.dayCount), ref = P.red(a.gameId, a.deviceHash), rid = a.gameId + '_' + a.deviceHash;
          if (red.state === 'pending' && a.target === 'qualified') {
            return getDoc(P.code(a.gameId, red.code)).then(function (c) {
              if (!c) return { state: 'pending' };
              if (c.successCount >= 10) return { state: 'rejected', reason: 'cap' };
              var b = db.batch();
              b.update(ref, { state: 'qualified', qualifiedAt: TS(), playUnits: u, dayCount: d });
              b.update(P.code(a.gameId, red.code), { successCount: c.successCount + 1, lastQualifiedDeviceHash: a.deviceHash });
              b.set(P.item(a.gameId, red.inviterUid, rid, 'A'), { gameId: a.gameId, inviterUid: red.inviterUid, inviteeUid: a.uid, redemptionId: rid, kind: 'A', amount: a.rewardA, currency: a.currency, fromCode: red.code, createdAt: TS(), claimed: false });
              return b.commit().then(function () { return { state: 'qualified' }; });
            });
          }
          if (red.state === 'qualified' && a.target === 'bonused') {
            return getDoc(P.code(a.gameId, red.code)).then(function (c) {
              if (!c) return { state: 'qualified' };
              var b = db.batch();
              b.update(ref, { state: 'bonused', bonusedAt: TS(), playUnits: u, dayCount: d });
              b.update(P.code(a.gameId, red.code), { bonusCount: c.bonusCount + 1, lastBonusedDeviceHash: a.deviceHash });
              b.set(P.item(a.gameId, red.inviterUid, rid, 'B'), { gameId: a.gameId, inviterUid: red.inviterUid, inviteeUid: a.uid, redemptionId: rid, kind: 'B', amount: a.rewardB, currency: a.currency, fromCode: red.code, createdAt: TS(), claimed: false });
              return b.commit().then(function () { return { state: 'bonused' }; });
            });
          }
          if (red.state === 'pending' && (u !== red.playUnits || d !== red.dayCount)) return ref.update({ playUnits: u, dayCount: d }).then(function () { return { state: 'pending' }; });
          return { state: red.state };
        });
      },
      pullInbox: function (a) {
        return init().then(function () { return P.items(a.gameId, a.uid).where('claimed', '==', false).get(); }).then(function (snap) {
          var out = []; snap.forEach(function (doc) { var x = doc.data(); out.push({ id: doc.id, kind: x.kind, amount: x.amount, currency: x.currency }); }); return out;
        });
      },
      claim: function (a) { return init().then(function () { return P.items(a.gameId, a.uid).doc(a.id).update({ claimed: true }); }); }
    };
  }
  return { create: create };
});
