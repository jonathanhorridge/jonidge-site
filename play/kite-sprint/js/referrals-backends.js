/* Referral backends. Loaded after referrals.js. Both implement the same small promise interface used by KCReferrals:
 *   auth() -> uid          registerPlayer({code}) -> {ok, inviteSuccessCount, code?, deviceHash?} | {ok:false, reason:'code_taken'}
 *   redeem({code}) -> {ok, inviterUid, courtesy?} | {ok:false, reason:'invalid'|'self'|'used'}
 *   transition({kind:'qualify'|'bonus', code, inviterUid, units, days, rewardA, rewardB}) -> {ok} | {ok:false, reason:'capped'|'denied'|'rules'|...}
 *   fetchInbox() -> [{id, kind, amount, fromCode}]      markClaimed(id) -> {ok}
 * A rejected promise means "offline / try again later": KCReferrals keeps the work queued and retries.
 *  - mock:     a fake server inside localStorage (browser test mode, ?referrals=mock). Enforces the main conditions of the published firestore.rules (raid floor, 60 s gaps, cap).
 *  - firebase: Firestore (Spark plan, anonymous auth, NO Cloud Functions) per SPEC.md "Firestore shape" and firestore.rules. Loads the official Firebase JS SDK lazily, only in mode 'firebase'.
 *              NOT yet run against the live project (by design: tests never touch it). Unit-tested against an in-memory fake SDK that enforces a JS port of the rules (tests/referrals.test.js). */
(function (root) {
  'use strict';
  var R = root.KCReferrals; if (!R) return;

  // ---------- mock server ----------
  var online = true;
  function load() { try { return JSON.parse(root.localStorage.getItem(R.MOCK_KEY)) || null; } catch (e) { return null; } }
  function srv() {
    var s = load();
    if (!s) {
      s = { players: {}, codes: {}, redemptions: {}, inboxes: {}, devices: {} };
      // Known demo codes so a tester can try the flow by typing them: SKY234 is a normal inviter, MAX999 is an inviter already at the cap of 10.
      s.players['mock-sky'] = { code: 'SKY234', deviceHash: 'mockdev-sky', inviteSuccessCount: 0 }; s.codes.SKY234 = 'mock-sky';
      s.players['mock-max'] = { code: 'MAX999', deviceHash: 'mockdev-max', inviteSuccessCount: 10 }; s.codes.MAX999 = 'mock-max';
    }
    return s;
  }
  function put(s) { try { root.localStorage.setItem(R.MOCK_KEY, JSON.stringify(s)); } catch (e) {} }
  function net(fn) { return new Promise(function (res, rej) { if (!online) return rej(new Error('offline')); try { res(fn()); } catch (e) { rej(e); } }); }
  function mockBackend() {
    var cfg = R.config(), st = R._state(), uid = 'mock-' + st.installId.slice(0, 10);
    return {
      auth: function () { return net(function () { return uid; }); },
      registerPlayer: function (o) {
        return net(function () {
          var s = srv(), owner = s.codes[o.code];
          if (owner && owner !== uid) return { ok: false, reason: 'code_taken' };
          var p = s.players[uid] || { inviteSuccessCount: 0 }; p.code = o.code; p.deviceHash = st.deviceHash; s.players[uid] = p; s.codes[o.code] = uid; put(s);
          return { ok: true, inviteSuccessCount: p.inviteSuccessCount };
        });
      },
      redeem: function (o) {
        return net(function () {
          var s = srv(), owner = s.codes[o.code], red = s.redemptions[st.deviceHash];
          if (red) return red.code === o.code ? { ok: true, inviterUid: red.inviterUid, courtesy: !!red.courtesy } : { ok: false, reason: 'used' };
          if (!owner) return { ok: false, reason: 'invalid' };
          if (owner === uid || (s.players[owner] && s.players[owner].deviceHash === st.deviceHash)) return { ok: false, reason: 'self' };
          var courtesy = (s.players[owner].inviteSuccessCount || 0) >= cfg.cap;
          s.redemptions[st.deviceHash] = { code: o.code, inviteeUid: uid, inviterUid: owner, state: courtesy ? 'courtesy' : 'pending', courtesy: courtesy, createdAt: R.now() }; put(s);
          return { ok: true, inviterUid: owner, courtesy: courtesy };
        });
      },
      transition: function (o) {
        return net(function () {
          var s = srv(), r = s.redemptions[st.deviceHash], now = R.now(), gapMs = Math.min(60000, cfg.minGapMs || 0); if (!r || r.inviteeUid !== uid || r.courtesy) return { ok: false, reason: 'missing' };
          var units = o.units || 0, days = o.days || 0;
          if (o.kind === 'qualify' && r.state === 'pending') {   // same conditions as firestore.rules toQualified()
            if (!(units >= 1 && (units >= 3 || days >= 2)) || now < r.createdAt + gapMs) return { ok: false, reason: 'rules' };
            if ((s.players[r.inviterUid].inviteSuccessCount || 0) >= cfg.cap) return { ok: false, reason: 'capped' };
            r.state = 'qualified'; r.qualifiedAt = now; s.players[r.inviterUid].inviteSuccessCount++; addItem(s, r, 'A', cfg.rewardA);
          } else if (o.kind === 'bonus' && r.state === 'qualified') {   // toBonused()
            if (!(units >= 1 && (units >= 10 || days >= 3)) || now < r.qualifiedAt + gapMs) return { ok: false, reason: 'rules' };
            r.state = 'bonused'; addItem(s, r, 'B', cfg.rewardB);
          }
          put(s); return { ok: true };
        });
      },
      fetchInbox: function () { return net(function () { return (srv().inboxes[uid] || []).filter(function (i) { return !i.claimed; }); }); },
      bumpCount: function () { return net(function () { return { ok: true }; }); },
      markClaimed: function (id) { return net(function () { var s = srv(); (s.inboxes[uid] || []).forEach(function (i) { if (i.id === id) i.claimed = true; }); put(s); return { ok: true }; }); }
    };
  }
  function addItem(s, r, kind, amount) { (s.inboxes[r.inviterUid] = s.inboxes[r.inviterUid] || []).push({ id: 'red_' + kind + '_' + r.inviteeUid, kind: kind, amount: amount, fromCode: r.code, claimed: false }); }
  /** Test helpers (mock mode only): act as ANOTHER device that redeems my code and then plays. */
  R.mock = {
    _backend: mockBackend,
    setOnline: function (v) { online = !!v; },
    reset: function () { try { root.localStorage.removeItem(R.MOCK_KEY); } catch (e) {} },
    server: function () { return srv(); },
    /** A fake friend (separate device) enters `code`; stage: 'pending' | 'qualified' | 'bonused'. */
    friend: function (code, stage, id) {
      var s = srv(), owner = s.codes[code]; if (!owner) return { ok: false, reason: 'invalid' };
      var h = 'mockdev-' + (id || 'friend1'), cur = s.redemptions[h];
      if (!cur) { cur = s.redemptions[h] = { code: code, inviteeUid: 'mock-' + (id || 'friend1'), inviterUid: owner, state: 'pending', createdAt: R.now() }; }
      if ((stage === 'qualified' || stage === 'bonused') && cur.state === 'pending') { cur.state = 'qualified'; s.players[owner].inviteSuccessCount++; addItem(s, cur, 'A', 0); }
      if (stage === 'bonused' && cur.state === 'qualified') { cur.state = 'bonused'; addItem(s, cur, 'B', 0); }
      put(s); return { ok: true, state: cur.state };
    }
  };

  // ---------- Firestore (official SDK, loaded lazily) ----------
  // Written against /workspace/referrals/firestore.rules (published 2026-12-05, with the raid floor). Notes on how the rules shape the client:
  //  - get on a document that does not exist is DENIED by the rules (they read resource.data), so "permission-denied on get" is treated as "not found".
  //  - players/codes/devices are created in ONE batch (each rule checks the others with getAfter); keys must match the allow-lists exactly and null fields must be null.
  //  - redeem = one batch: create redemptions (pending, playUnits 0, dayCount 0) + set devices.redeemedCode + set players.redeemedCode.
  //  - qualify / bonus = one batch: update the redemption (server timestamp, >= 60 s after createdAt / qualifiedAt, >= 1 play unit and 3/10 units or 2/3 days),
  //    +1 on codes.successCount / bonusCount with the device hash stamped, and the inviter's inbox item A / B. The invitee can NOT write the inviter's players doc.
  //  - the inviter raises their own players.inviteSuccessCount (a 0..10 cache) after granting; the real cap is codes.successCount (< 10 to redeem, <= 10 to qualify).
  function loadSdk(f) {
    var base = 'https://www.gstatic.com/firebasejs/' + f.sdkVersion + '/', imp = new Function('u', 'return import(u)');   // classic script -> dynamic import without a build step
    return Promise.all([imp(base + 'firebase-app.js'), imp(base + 'firebase-auth.js'), imp(base + 'firebase-firestore.js')]).then(function (m) { return Object.assign({}, m[0], m[1], m[2]); });
  }
  function firebaseBackend(cfg, sdkIn) {
    var f = cfg.firebase, gid = cfg.gameId, S = null, db = null, auth = null, uid = null, st = function () { return R._state(); };
    var pid = function (u) { return gid + '_' + u; };
    function sdk() {
      if (S) return Promise.resolve(S);
      if (!sdkIn && cfg.mode !== 'firebase') return Promise.reject(new Error('referrals: the live Firebase SDK is only loaded in mode "firebase"'));   // guard: mock / off / tests never reach the live project
      return (sdkIn ? Promise.resolve(sdkIn) : loadSdk(f)).then(function (m) {
        S = m; var app = m.initializeApp({ apiKey: f.apiKey, authDomain: f.authDomain, projectId: f.projectId, storageBucket: f.storageBucket, messagingSenderId: f.messagingSenderId, appId: f.appId }, 'kitesprint-referrals');
        auth = m.getAuth(app); db = m.getFirestore(app); return S;
      });
    }
    function ref(col, id) { return S.doc(db, col, id); }
    function denied(e) { return e && (e.code === 'permission-denied' || e.code === 'firestore/permission-denied'); }
    function getSafe(r) { return S.getDoc(r).then(function (s) { return s.exists() ? s.data() : null; }, function (e) { if (denied(e)) return null; throw e; }); }
    return {
      auth: function () {
        return sdk().then(function () { return auth.authStateReady ? auth.authStateReady() : null; }).then(function () { return auth.currentUser || S.signInAnonymously(auth).then(function (c) { return c.user; }); }).then(function (u) { uid = u.uid; return uid; });
      },
      registerPlayer: function (o) {
        var hash = st().deviceHash, pRef = ref('players', pid(uid)), cRef = ref('codes', pid(o.code)), dRef = ref('devices', pid(hash));
        return getSafe(pRef).then(function (p) {
          if (p) return { ok: true, code: p.code, deviceHash: p.deviceHash, inviteSuccessCount: p.inviteSuccessCount || 0 };   // this account is already registered: adopt its (write-once) code and device hash
          return getSafe(cRef).then(function (c) {
            if (c && c.ownerUid !== uid) return { ok: false, reason: 'code_taken' };
            return getSafe(dRef).then(function (d) {
              var b = S.writeBatch(db), ts = S.serverTimestamp();
              if (!d) b.set(dRef, { gameId: gid, deviceHash: hash, uid: uid, redeemedCode: null, createdAt: ts });
              if (!c) b.set(cRef, { gameId: gid, code: o.code, ownerUid: uid, createdAt: ts, successCount: 0, bonusCount: 0, lastQualifiedDeviceHash: null, lastBonusedDeviceHash: null });
              b.set(pRef, { gameId: gid, uid: uid, code: o.code, deviceHash: hash, createdAt: ts, inviteSuccessCount: 0, redeemedCode: null });
              return b.commit().then(function () { return { ok: true, inviteSuccessCount: 0 }; });
            });
          });
        });
      },
      redeem: function (o) {
        var hash = st().deviceHash, rRef = ref('redemptions', pid(hash));
        return getSafe(rRef).then(function (rs) {
          if (rs) return rs.code === o.code ? { ok: true, inviterUid: rs.inviterUid } : { ok: false, reason: 'used' };
          return getSafe(ref('codes', pid(o.code))).then(function (c) {
            if (!c) return { ok: false, reason: 'invalid' };
            if (c.ownerUid === uid) return { ok: false, reason: 'self' };
            if ((c.successCount || 0) >= cfg.cap) return { ok: true, inviterUid: c.ownerUid, courtesy: true };   // inviter already has 10 paid invites: the friend may still play, nothing is written
            var b = S.writeBatch(db), ts = S.serverTimestamp();
            b.set(rRef, { gameId: gid, code: o.code, inviteeUid: uid, inviteeDeviceHash: hash, inviterUid: c.ownerUid, state: 'pending', createdAt: ts, qualifiedAt: null, bonusedAt: null, playUnits: 0, dayCount: 0 });
            b.update(ref('devices', pid(hash)), { redeemedCode: o.code });
            b.update(ref('players', pid(uid)), { redeemedCode: o.code });
            return b.commit().then(function () { return { ok: true, inviterUid: c.ownerUid }; });
          });
        }).catch(function (e) { if (denied(e)) return { ok: false, reason: 'used' }; throw e; });   // rules refuse a 2nd redemption per device / per account
      },
      transition: function (o) {
        var hash = st().deviceHash, rid = pid(hash), rRef = ref('redemptions', rid), bonus = o.kind === 'bonus', kind = bonus ? 'B' : 'A';
        return getSafe(rRef).then(function (d) {
          if (!d) return { ok: false, reason: 'missing' };
          if (bonus ? d.state === 'bonused' : (d.state === 'qualified' || d.state === 'bonused')) return { ok: true };   // already done (retry after a lost response)
          if (d.state !== (bonus ? 'qualified' : 'pending')) return { ok: false, reason: 'state' };
          var b = S.writeBatch(db), ts = S.serverTimestamp(), patch = { state: bonus ? 'bonused' : 'qualified', playUnits: Math.max(o.units || 0, d.playUnits || 0), dayCount: Math.max(o.days || 0, d.dayCount || 0) };
          patch[bonus ? 'bonusedAt' : 'qualifiedAt'] = ts; b.update(rRef, patch);
          var cu = {}; if (bonus) { cu.bonusCount = S.increment(1); cu.lastBonusedDeviceHash = hash; } else { cu.successCount = S.increment(1); cu.lastQualifiedDeviceHash = hash; }
          b.update(ref('codes', pid(d.code)), cu);
          b.set(S.doc(db, 'inboxes', pid(d.inviterUid), 'items', rid + '_' + kind), { gameId: gid, inviterUid: d.inviterUid, inviteeUid: uid, redemptionId: rid, kind: kind, amount: bonus ? o.rewardB : o.rewardA, currency: cfg.currencyName.toLowerCase(), fromCode: d.code, createdAt: ts, claimed: false });
          return b.commit().then(function () { return { ok: true }; });
        }).catch(function (e) {
          if (!denied(e)) throw e;
          // denied = the 60 s gap, the raid floor or the cap. Only the cap is final; look at the code's counter to tell.
          return getSafe(ref('codes', pid(o.code))).then(function (c) { return !bonus && c && (c.successCount || 0) >= cfg.cap ? { ok: false, reason: 'capped' } : { ok: false, reason: 'denied' }; });
        });
      },
      fetchInbox: function () {
        return S.getDocs(S.query(S.collection(db, 'inboxes', pid(uid), 'items'), S.where('claimed', '==', false))).then(function (qs) {
          var out = []; qs.forEach(function (d) { var v = d.data(); out.push({ id: d.id, kind: v.kind, amount: v.amount, fromCode: v.fromCode }); }); return out;
        });
      },
      markClaimed: function (id) { return S.updateDoc(S.doc(db, 'inboxes', pid(uid), 'items', id), { claimed: true }).then(function () { return { ok: true }; }); },
      bumpCount: function (n) { return S.updateDoc(ref('players', pid(uid)), { inviteSuccessCount: Math.min(n, 10) }); }
    };
  }
  R._firebaseBackend = firebaseBackend;
})(typeof self !== 'undefined' ? self : (typeof global !== 'undefined' ? global : this));
