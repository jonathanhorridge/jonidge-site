/* Pinchshore invite-a-friend (client side). Follows /workspace/referrals/SPEC.md.
 *
 * Optional and never required to play. Pays the INVITER only, after the friend has actually played.
 * Gated by CCBrand.flags.referrals:
 *   'off'   (default) the module does nothing: no UI, no storage writes, no network.
 *   'local' UI + local code + offline queue work, but no backend is contacted (preview / tests).
 *   'on'    as 'local', and the Firebase backend is used IF CCBrand.referrals.firebase is filled in.
 *           With 'on' and no Firebase config the module quietly falls back to 'local'.
 * No Firebase project exists yet, so the shipped value is 'off'. Nothing here calls Firebase unless
 * mode is 'on' AND apiKey/projectId/appId are set. */
(function (root) {
  'use strict';

  var ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0/O, 1/I/L
  var CODE_RE = new RegExp('^[' + ALPHABET + ']{6}$');
  var KEY = 'pinchshore-referrals-v1';
  var MAX_ATTEMPTS_PER_DAY = 8;
  var FIREBASE_VERSION = '13.4.0';

  var R = {};
  var cfg = null, st = null, backend = null, env = null, store = null, flushing = null, lastSyncOk = true;

  // ---------- small helpers ----------
  function memStore() {
    var m = {};
    return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } };
  }
  function dayKey(ts) {
    var d = new Date(ts == null ? Date.now() : ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function today() { return dayKey(cfg && cfg.now ? cfg.now() : Date.now()); }
  function defaultRng() {
    var c = root.crypto;
    if (c && c.getRandomValues) return function () { var a = new Uint32Array(1); c.getRandomValues(a); return a[0] / 4294967296; };
    return Math.random;
  }
  function uuid(rng) {
    var c = root.crypto;
    if (c && c.randomUUID) { try { return c.randomUUID(); } catch (e) {} }
    var s = '';
    for (var i = 0; i < 32; i++) s += Math.floor(rng() * 16).toString(16);
    return s;
  }
  // compact synchronous SHA-256 (hex). Used for the one-way device token; no raw device ids are ever sent.
  function sha256(str) {
    var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var bytes = [], i;
    var u = unescape(encodeURIComponent(str));
    for (i = 0; i < u.length; i++) bytes.push(u.charCodeAt(i));
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 0xff);
    function rr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var off = 0; off < bytes.length; off += 64) {
      var w = [];
      for (i = 0; i < 16; i++) w[i] = (bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3];
      for (i = 16; i < 64; i++) {
        var s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }

  function genCode(rng) {
    var s = '';
    for (var i = 0; i < 6; i++) s += ALPHABET.charAt(Math.floor(rng() * ALPHABET.length));
    return s;
  }
  function normalize(raw) { return String(raw == null ? '' : raw).toUpperCase().replace(/[^A-Z0-9]/g, ''); }

  // ---------- state ----------
  function fresh() {
    return {
      v: 1, installId: uuid(cfg.rng), deviceHash: '', code: '', oldCodes: [], codeRegistered: false,
      pendingCode: '', promptShown: false, referrerRead: false, attempts: { day: '', n: 0 },
      inv: null, queue: [], granted: { ids: {}, a: [] }, notices: [], seq: 0
    };
  }
  function load() {
    var s = null;
    try { s = JSON.parse(store.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || s.v !== 1) s = fresh();
    var d = fresh();
    Object.keys(d).forEach(function (k) { if (s[k] == null) s[k] = d[k]; });
    return s;
  }
  function save() { try { store.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function queuePush(type, extra) {
    var ev = { id: ++st.seq, type: type, t: Date.now() };
    Object.keys(extra || {}).forEach(function (k) { ev[k] = extra[k]; });
    st.queue.push(ev);
  }

  // ---------- modes ----------
  function firebaseReady() {
    var f = (cfg && cfg.firebase) || {};
    return !!(f.apiKey && f.projectId && f.appId);
  }
  R.mode = function () {
    if (!cfg) return 'off';
    var m = cfg.mode;
    if (m === 'on') return firebaseReady() ? 'on' : 'local';
    return m === 'local' ? 'local' : 'off';
  };
  R.enabled = function () { return R.mode() !== 'off'; };
  R.networkEnabled = function () { return R.mode() === 'on' && !!backend && backend.name !== 'stub'; };

  // ---------- backends ----------
  var NOT_AVAILABLE = { ok: false, retry: true, reason: 'backend_unavailable' };
  function stubBackend() {
    var p = function () { return Promise.resolve({ ok: false, retry: true, reason: 'backend_unavailable' }); };
    return { name: 'stub', available: function () { return false; }, init: p, registerCode: p, redeem: p, advance: p, pullInbox: p, markClaimed: p };
  }

  /* Document field lists must match /workspace/referrals/firestore.rules keys().hasOnly(...) exactly. */
  var FIELDS = {
    player: ['gameId', 'uid', 'code', 'deviceHash', 'createdAt', 'inviteSuccessCount', 'redeemedCode'],
    code: ['gameId', 'code', 'ownerUid', 'createdAt', 'successCount', 'bonusCount', 'lastQualifiedDeviceHash', 'lastBonusedDeviceHash'],
    device: ['gameId', 'deviceHash', 'uid', 'redeemedCode', 'createdAt'],
    redemption: ['gameId', 'code', 'inviteeUid', 'inviteeDeviceHash', 'inviterUid', 'state', 'createdAt', 'qualifiedAt', 'bonusedAt', 'playUnits', 'dayCount'],
    inbox: ['gameId', 'inviterUid', 'inviteeUid', 'redemptionId', 'kind', 'amount', 'currency', 'fromCode', 'createdAt', 'claimed']
  };
  var AMOUNT_MAX = 10000; // firestore.rules: isIntIn(amount, 1, 10000)
  var MILESTONE_DELAY_MS = 60000; // rules require 60s after create before qualify, and 60s after qualify before bonus
  function clampAmount(n) { n = Math.round(Number(n) || 0); return Math.max(1, Math.min(AMOUNT_MAX, n)); }
  function docs(gid, ts) {
    return {
      player: function (uid, code, deviceHash) {
        return { gameId: gid, uid: uid, code: code, deviceHash: deviceHash, createdAt: ts, inviteSuccessCount: 0, redeemedCode: null };
      },
      code: function (code, uid) {
        return { gameId: gid, code: code, ownerUid: uid, createdAt: ts, successCount: 0, bonusCount: 0, lastQualifiedDeviceHash: null, lastBonusedDeviceHash: null };
      },
      device: function (hash, uid) {
        return { gameId: gid, deviceHash: hash, uid: uid, redeemedCode: null, createdAt: ts };
      },
      redemption: function (code, inviteeUid, hash, inviterUid) {
        return { gameId: gid, code: code, inviteeUid: inviteeUid, inviteeDeviceHash: hash, inviterUid: inviterUid, state: 'pending', createdAt: ts, qualifiedAt: null, bonusedAt: null, playUnits: 0, dayCount: 0 };
      },
      inbox: function (inviterUid, inviteeUid, redemptionId, kind, amount, currency, fromCode) {
        return { gameId: gid, inviterUid: inviterUid, inviteeUid: inviteeUid, redemptionId: redemptionId, kind: kind, amount: clampAmount(amount), currency: currency, fromCode: fromCode, createdAt: ts, claimed: false };
      }
    };
  }
  R.FIELDS = FIELDS; R.AMOUNT_MAX = AMOUNT_MAX; R.MILESTONE_DELAY_MS = MILESTONE_DELAY_MS; R._docs = docs; R._clampAmount = clampAmount;

  /* Firebase (Auth anonymous + Firestore, no Cloud Functions). Only built when mode is 'on' and config is complete,
   * and the SDK is only downloaded on the first call. Shapes follow firestore.rules (stricter than the SPEC sketch). */
  function createFirebaseBackend(fcfg, ctx) {
    var base = 'https://www.gstatic.com/firebasejs/' + FIREBASE_VERSION + '/';
    var S = null, db = null, auth = null, uid = null;
    var gid = ctx.gameId;
    function load() {
      if (!S) {
        S = Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]).then(function (m) {
          var app = m[0].initializeApp(fcfg, 'jonidge-referrals');
          auth = m[1].getAuth(app); db = m[2].getFirestore(app);
          return { Au: m[1], F: m[2] };
        });
      }
      return S;
    }
    function ready() {
      return load().then(function (sdk) {
        if (uid) return sdk;
        return sdk.Au.signInAnonymously(auth).then(function (c) { uid = c.user.uid; return sdk; });
      });
    }
    function fail(err) {
      // permission-denied is retried: the rules impose a 60s cooldown on qualify/bonus, and a field typo should not drop the queue.
      var code = (err && err.code) || '';
      var permanent = /invalid-argument|not-found/.test(code);
      return { ok: false, retry: !permanent, reason: permanent ? 'denied' : (/permission-denied/.test(code) ? 'denied' : 'network') };
    }
    function wrap(fn) { return ready().then(fn).catch(fail); }
    return {
      name: 'firebase',
      available: function () { return true; },
      init: function () { return wrap(function () { return { ok: true, uid: uid }; }); },
      registerCode: function (a) {
        return wrap(function (sdk) {
          var F = sdk.F, ts = F.serverTimestamp(), d = docs(gid, ts);
          var codeRef = F.doc(db, 'codes', gid + '_' + a.code);
          var playerRef = F.doc(db, 'players', gid + '_' + uid);
          var devRef = F.doc(db, 'devices', gid + '_' + a.deviceHash);
          return F.runTransaction(db, function (tx) {
            return Promise.all([tx.get(codeRef), tx.get(playerRef), tx.get(devRef)]).then(function (s) {
              if (s[0].exists() && s[0].data().ownerUid !== uid) return { ok: false, reason: 'clash' };
              if (s[1].exists() && s[1].data().code !== a.code) return { ok: false, reason: 'clash' };
              // Device first (redeemedCode null), then code, then player — create requires the other two exist after the batch.
              if (!s[2].exists()) tx.set(devRef, d.device(a.deviceHash, uid));
              if (!s[0].exists()) tx.set(codeRef, d.code(a.code, uid));
              if (!s[1].exists()) tx.set(playerRef, d.player(uid, a.code, a.deviceHash));
              return { ok: true };
            });
          });
        });
      },
      redeem: function (a) {
        return wrap(function (sdk) {
          var F = sdk.F, ts = F.serverTimestamp(), d = docs(gid, ts);
          var codeRef = F.doc(db, 'codes', gid + '_' + a.code);
          var redRef = F.doc(db, 'redemptions', gid + '_' + a.deviceHash);
          var devRef = F.doc(db, 'devices', gid + '_' + a.deviceHash);
          var playerRef = F.doc(db, 'players', gid + '_' + uid);
          return F.runTransaction(db, function (tx) {
            return Promise.all([tx.get(codeRef), tx.get(redRef), tx.get(devRef), tx.get(playerRef)]).then(function (r) {
              if (!r[0].exists()) return { ok: false, reason: 'invalid' };
              var cd = r[0].data();
              if (r[1].exists()) {
                var rd = r[1].data();
                if (rd.inviteeUid === uid && rd.code === a.code) return { ok: true, inviterUid: rd.inviterUid };
                return { ok: false, reason: 'device_used' };
              }
              if (cd.ownerUid === uid) return { ok: false, reason: 'self' };
              if (r[2].exists() && r[2].data().redeemedCode) return { ok: false, reason: 'device_used' };
              if ((cd.successCount || 0) >= ctx.cap) return { ok: true, capped: true, inviterUid: cd.ownerUid };
              // Player and device must already exist (created at register, with redeemedCode null).
              if (!r[2].exists() || !r[3].exists()) return { ok: false, retry: true, reason: 'not_ready' };
              if (r[2].data().redeemedCode == null) tx.update(devRef, { redeemedCode: a.code });
              if (r[3].data().redeemedCode == null) tx.update(playerRef, { redeemedCode: a.code });
              tx.set(redRef, d.redemption(a.code, uid, a.deviceHash, cd.ownerUid));
              return { ok: true, inviterUid: cd.ownerUid };
            });
          });
        });
      },
      advance: function (a) {
        return wrap(function (sdk) {
          var F = sdk.F, qual = a.kind === 'qualify', redId = gid + '_' + a.deviceHash;
          var redRef = F.doc(db, 'redemptions', redId);
          var codeRef = F.doc(db, 'codes', gid + '_' + a.code);
          var inboxRef = F.doc(db, 'inboxes', gid + '_' + a.inviterUid, 'items', redId + '_' + (qual ? 'A' : 'B'));
          var d = docs(gid, F.serverTimestamp());
          return F.runTransaction(db, function (tx) {
            return Promise.all([tx.get(redRef), tx.get(codeRef)]).then(function (s) {
              if (!s[0].exists() || !s[1].exists()) return { ok: false, retry: true, reason: 'not_ready' };
              var red = s[0].data();
              var upd = {
                playUnits: Math.max(red.playUnits || 0, a.playUnits || 0),
                dayCount: Math.max(red.dayCount || 0, a.dayCount || 0)
              };
              if (qual) {
                upd.state = 'qualified';
                upd.qualifiedAt = F.serverTimestamp();
                tx.update(codeRef, { successCount: F.increment(1), lastQualifiedDeviceHash: a.deviceHash });
              } else {
                upd.state = 'bonused';
                upd.bonusedAt = F.serverTimestamp();
                tx.update(codeRef, { bonusCount: F.increment(1), lastBonusedDeviceHash: a.deviceHash });
              }
              tx.update(redRef, upd);
              tx.set(inboxRef, d.inbox(a.inviterUid, uid, redId, qual ? 'A' : 'B', a.amount, ctx.currency, a.code));
              return { ok: true };
            });
          });
        });
      },
      pullInbox: function () {
        return wrap(function (sdk) {
          var F = sdk.F;
          var q = F.query(F.collection(db, 'inboxes', gid + '_' + uid, 'items'), F.where('claimed', '==', false));
          return F.getDocs(q).then(function (snap) {
            var items = [];
            snap.forEach(function (d) { var x = d.data(); items.push({ id: d.id, kind: x.kind, fromCode: x.fromCode }); });
            return { ok: true, items: items };
          });
        });
      },
      markClaimed: function (id) {
        return wrap(function (sdk) {
          var F = sdk.F;
          return F.updateDoc(F.doc(db, 'inboxes', gid + '_' + uid, 'items', id), { claimed: true }).then(function () { return { ok: true }; });
        });
      }
    };
  }
  R._createFirebaseBackend = createFirebaseBackend;
  R.setBackend = function (b) { backend = b || stubBackend(); };
  R.backendName = function () { return backend ? backend.name : 'stub'; };

  // ---------- init ----------
  R.init = function (opts) {
    opts = opts || {};
    cfg = {
      gameId: opts.gameId || 'pinchshore', slug: opts.slug || 'pinchshore', packageName: opts.packageName || '', iosAppStoreId: opts.iosAppStoreId || '',
      currencyName: opts.currencyName || 'Pearls', playUnitName: opts.playUnitName || 'raid',
      rewardA: opts.rewardA == null ? 2 : opts.rewardA, rewardB: opts.rewardB == null ? 6 : opts.rewardB,
      qualifyUnits: opts.qualifyUnits || 3, bonusUnits: opts.bonusUnits || 10, qualifyDays: opts.qualifyDays || 2, bonusDays: opts.bonusDays || 3, qualifyMinUnits: opts.qualifyMinUnits == null ? 1 : opts.qualifyMinUnits,
      cap: opts.cap || 10, mode: opts.mode || 'off', firebase: opts.firebase || {}, linkBase: opts.linkBase || 'https://jonidge.com/i/',
      name: opts.name || 'Pinchshore', now: opts.now || null, rng: opts.rng || defaultRng()
    };
    env = opts.env || { Capacitor: root.Capacitor, navigator: root.navigator, document: root.document };
    flushing = null; lastSyncOk = true;
    backend = null; st = null;
    if (R.mode() === 'off') { backend = stubBackend(); return R; } // nothing is read or written when off
    try { store = opts.storage || root.localStorage || memStore(); store.getItem(KEY); } catch (e) { store = memStore(); }
    st = load();
    st.deviceHash = sha256(cfg.gameId + ':' + st.installId);
    if (!st.code) { st.code = genCode(cfg.rng); st.codeRegistered = false; queuePush('register', { code: st.code }); }
    save();
    backend = opts.backend || (R.mode() === 'on' ? createFirebaseBackend(cfg.firebase, { gameId: cfg.gameId, cap: cfg.cap, currency: cfg.currencyName }) : stubBackend());
    return R;
  };

  // ---------- public API ----------
  R.myCode = function () { return st ? st.code : ''; };
  R.link = function () { return st && st.code ? cfg.linkBase + cfg.slug + '/' + st.code : ''; };
  R.shareText = function () {
    if (!st || !st.code) return '';
    return 'Play ' + cfg.name + ' with me! Use my invite code ' + st.code + ' when you open the app, or this link: ' + R.link();
  };
  R.validCode = function (c) { return CODE_RE.test(normalize(c)); };
  R._normalize = normalize;
  R._genCode = function (rng) { return genCode(rng || defaultRng()); };
  R._sha256 = sha256;

  R.applyCode = function (raw) {
    if (!st) return { ok: false, reason: 'disabled' };
    var code = normalize(raw), d = today();
    if (st.attempts.day !== d) st.attempts = { day: d, n: 0 };
    if (st.attempts.n >= MAX_ATTEMPTS_PER_DAY) return { ok: false, reason: 'rate_limited' };
    st.attempts.n++;
    if (!CODE_RE.test(code)) { save(); return { ok: false, reason: 'invalid' }; }
    if (code === st.code || st.oldCodes.indexOf(code) >= 0) { save(); return { ok: false, reason: 'self' }; }
    if (st.inv) { save(); return { ok: false, reason: 'already' }; }
    st.inv = { code: code, enteredAt: Date.now(), status: 'queued', inviterUid: '', units: 0, days: [d], qualified: false, bonused: false };
    st.pendingCode = '';
    queuePush('redeem', { code: code });
    save();
    R.flush().catch(function () {});
    return { ok: true, reason: 'queued' };
  };

  function parseCode(url, playReferrer) {
    var m;
    if (url) {
      m = /\/i\/([a-z0-9-]+)\/([A-Za-z0-9]{6})(?:[\/?#]|$)/i.exec(String(url));
      if (m && m[1].toLowerCase() === cfg.slug) return normalize(m[2]);
      m = /[?&]invite=([A-Za-z0-9]{6})(?:[&#]|$)/.exec(String(url));
      if (m) return normalize(m[1]);
    }
    if (playReferrer) {
      var ref = String(playReferrer);
      try { ref = decodeURIComponent(ref); } catch (e) {}
      m = /(?:^|[&?])invite=([A-Za-z0-9]{6})(?:[&#]|$)/.exec(ref);
      if (m) return normalize(m[1]);
    }
    return '';
  }
  R.ingestLaunch = function (o) {
    if (!st) return { ok: false, reason: 'disabled' };
    o = o || {};
    if (o.playReferrer !== undefined) { st.referrerRead = true; }
    var code = parseCode(o.url, o.playReferrer);
    if (!code || !CODE_RE.test(code)) { save(); return { ok: false, reason: 'none' }; }
    if (code === st.code || st.oldCodes.indexOf(code) >= 0) { save(); return { ok: false, reason: 'self' }; }
    if (st.inv) { save(); return { ok: false, reason: 'already' }; }
    st.pendingCode = code; save();
    return { ok: true, code: code };
  };
  R.needsReferrerRead = function () { return !!st && !st.referrerRead; };
  R.confirmPending = function () { return st && st.pendingCode ? R.applyCode(st.pendingCode) : { ok: false, reason: 'none' }; };
  R.dismissPending = function () { if (st) { st.pendingCode = ''; st.promptShown = true; save(); } };
  // first-launch card: show once for a brand-new player, or whenever a link/referrer pre-filled a code
  R.shouldPrompt = function () { return !!st && !st.inv && (!!st.pendingCode || !st.promptShown); };
  R.markPrompted = function () { if (st) { st.promptShown = true; save(); } };

  // Reward A: 3 raids, or 1 raid plus a second calendar day. An open alone never qualifies.
  // Reward B: 10 raids, or 3 calendar days, but also at least 1 raid (otherwise the day path could pay B with zero play).
  function canQualify(inv) {
    var units = inv.units || 0, days = (inv.days || []).length, min = cfg.qualifyMinUnits || 1;
    return units >= min && (units >= cfg.qualifyUnits || days >= cfg.qualifyDays);
  }
  function canBonus(inv) {
    var units = inv.units || 0, days = (inv.days || []).length, min = cfg.qualifyMinUnits || 1;
    return units >= min && (units >= cfg.bonusUnits || days >= cfg.bonusDays);
  }
  function evaluate() {
    var inv = st.inv;
    if (!inv || inv.status === 'rejected' || inv.status === 'capped') return;
    if (!inv.qualified && canQualify(inv)) {
      inv.qualified = true; inv.qualifiedAt = Date.now(); queuePush('qualify', { code: inv.code });
    }
    if (inv.qualified && !inv.bonused && canBonus(inv)) {
      inv.bonused = true; inv.bonusedAt = Date.now(); queuePush('bonus', { code: inv.code });
    }
  }
  R._canQualify = function (inv) { return !!(cfg && inv && canQualify(inv)); };
  R._canBonus = function (inv) { return !!(cfg && inv && canBonus(inv)); };
  // one real play unit = one finished raid (win or lose). Only counts for a player who entered a friend's code.
  R.recordPlayUnit = function () {
    if (!st || !st.inv) return;
    var inv = st.inv, d = today();
    inv.units++;
    if (inv.days.indexOf(d) < 0) inv.days.push(d);
    evaluate(); save();
    R.flush().catch(function () {});
  };
  R.recordDayOpen = function () {
    if (!st || !st.inv) return;
    var d = today();
    if (st.inv.days.indexOf(d) < 0) { st.inv.days.push(d); evaluate(); save(); R.flush().catch(function () {}); }
  };

  // ---------- queue flush ----------
  R.flush = function () {
    if (!st) return Promise.resolve({ ok: false, reason: 'disabled', queued: 0 });
    if (flushing) return flushing;
    if (!st.queue.length || !backend || backend.name === 'stub') return Promise.resolve({ ok: !st.queue.length, reason: st.queue.length ? 'backend_unavailable' : 'empty', queued: st.queue.length });
    flushing = (function run() {
      return Promise.resolve(backend.init()).then(function (r) {
        if (!r || !r.ok) { lastSyncOk = false; return { ok: false, reason: (r && r.reason) || 'offline', queued: st.queue.length }; }
        var clashes = 0;
        function step() {
          var ev = st.queue[0];
          if (!ev) { lastSyncOk = true; return { ok: true, queued: 0 }; }
          var inv = st.inv;
          if ((ev.type === 'qualify' || ev.type === 'bonus') && (!inv || inv.status === 'rejected' || inv.status === 'capped')) { st.queue.shift(); save(); return step(); }
          if (backend.name === 'firebase' && (ev.type === 'qualify' || ev.type === 'bonus') && inv) {
            var since = ev.type === 'qualify' ? (inv.submittedAt || inv.enteredAt || ev.t) : (inv.qualifiedFlushedAt || inv.qualifiedAt || ev.t);
            if (since && Date.now() - since < MILESTONE_DELAY_MS) {
              lastSyncOk = false;
              return { ok: false, reason: 'cooldown', queued: st.queue.length };
            }
          }
          var p;
          if (ev.type === 'register') p = backend.registerCode({ code: ev.code, deviceHash: st.deviceHash });
          else if (ev.type === 'redeem') p = backend.redeem({ code: ev.code, deviceHash: st.deviceHash });
          else p = backend.advance({ kind: ev.type, code: ev.code, deviceHash: st.deviceHash, inviterUid: inv.inviterUid, amount: ev.type === 'qualify' ? cfg.rewardA : cfg.rewardB, playUnits: inv.units || 0, dayCount: (inv.days || []).length });
          return Promise.resolve(p).then(function (res) {
            res = res || NOT_AVAILABLE;
            if (!res.ok && res.retry) { lastSyncOk = false; return { ok: false, reason: res.reason || 'offline', queued: st.queue.length }; }
            if (ev.type === 'register') {
              if (!res.ok && res.reason === 'clash' && clashes++ < 5) {
                st.oldCodes.push(st.code); st.code = genCode(cfg.rng); ev.code = st.code; save(); return step();
              }
              st.codeRegistered = !!res.ok;
            } else if (ev.type === 'redeem' && inv) {
              if (res.ok) { inv.status = res.capped ? 'capped' : 'submitted'; inv.inviterUid = res.inviterUid || ''; inv.submittedAt = Date.now(); }
              else { inv.status = 'rejected'; inv.reason = res.reason || 'rejected'; }
            } else if (ev.type === 'qualify' && inv && res.ok) {
              inv.qualifiedFlushedAt = Date.now();
            }
            st.queue.shift(); save();
            return step();
          });
        }
        return step();
      }).catch(function () { lastSyncOk = false; return { ok: false, reason: 'offline', queued: st.queue.length }; });
    })().then(function (res) { flushing = null; return res; }, function (e) { flushing = null; throw e; });
    return flushing;
  };

  // ---------- inviter rewards ----------
  R.noticeText = function (kind, amount) {
    var cur = cfg ? cfg.currencyName : 'Pearls';
    return kind === 'B'
      ? 'Your friend is still playing. You earned ' + amount + ' ' + cur + '. Thank you for sharing.'
      : 'Your friend finished their first games. You earned ' + amount + ' ' + cur + '. Thank you for sharing.';
  };
  /* grantFn({kind, amount, currency, id, fromCode}) must apply the reward locally (and may throw to refuse).
   * Amounts come from OUR config, never from the server document (a modified friend client writes that document).
   * A grant is recorded locally before the item is marked claimed, so a lost response can never pay twice. */
  R.pullInboxAndGrant = function (grantFn) {
    var out = { granted: [], total: 0, skipped: 0, ok: true };
    if (!st) return Promise.resolve({ granted: [], total: 0, skipped: 0, ok: false, reason: 'disabled' });
    if (!backend || backend.name === 'stub') return Promise.resolve({ granted: [], total: 0, skipped: 0, ok: false, reason: 'backend_unavailable' });
    return Promise.resolve(backend.init()).then(function (r) {
      if (!r || !r.ok) { lastSyncOk = false; out.ok = false; out.reason = 'offline'; return out; }
      return Promise.resolve(backend.pullInbox()).then(function (res) {
        if (!res || !res.ok) { lastSyncOk = false; out.ok = false; out.reason = 'offline'; return out; }
        var items = (res.items || []).slice().sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
        // A before B for the same redemption
        items.sort(function (a, b) { return (a.kind === b.kind ? 0 : a.kind === 'A' ? -1 : 1); });
        var chain = Promise.resolve();
        items.forEach(function (it) {
          chain = chain.then(function () {
            var id = String(it.id), kind = it.kind === 'B' ? 'B' : 'A', redId = id.replace(/_[AB]$/, '');
            if (st.granted.ids[id]) return backend.markClaimed(id); // already paid locally; just finish the claim
            var ok = kind === 'A' ? st.granted.a.length < cfg.cap : st.granted.a.indexOf(redId) >= 0;
            if (ok) {
              var amount = kind === 'A' ? cfg.rewardA : cfg.rewardB;
              try { grantFn({ kind: kind, amount: amount, currency: cfg.currencyName, id: id, fromCode: it.fromCode || '' }); } catch (e) { return null; }
              st.granted.ids[id] = 1;
              if (kind === 'A') st.granted.a.push(redId);
              st.notices.push({ kind: kind, amount: amount });
              out.granted.push({ kind: kind, amount: amount }); out.total += amount;
              save();
            } else { out.skipped++; st.granted.ids[id] = 1; save(); }
            return backend.markClaimed(id);
          });
        });
        return chain.then(function () { lastSyncOk = true; return out; });
      });
    }).catch(function () { lastSyncOk = false; out.ok = false; out.reason = 'offline'; return out; });
  };
  R.sync = function (grantFn) {
    return R.flush().then(function () { return R.pullInboxAndGrant(grantFn); });
  };
  R.takeNotices = function () { if (!st) return []; var n = st.notices; st.notices = []; save(); return n; };

  R.status = function () {
    if (!st) return { enabled: false, mode: 'off', code: '', pendingCode: '', successfulInvites: 0, cap: cfg ? cfg.cap : 10, inbox: [], queued: 0, waiting: false, invitedBy: null };
    return {
      enabled: true, mode: R.mode(), code: st.code, pendingCode: st.pendingCode,
      successfulInvites: st.granted.a.length, cap: cfg.cap, inbox: st.notices.slice(), queued: st.queue.length,
      waiting: st.queue.length > 0 || !lastSyncOk,
      invitedBy: st.inv ? { code: st.inv.code, status: st.inv.status, qualified: st.inv.qualified, bonused: st.inv.bonused, units: st.inv.units } : null
    };
  };
  R.config = function () { return cfg; };

  // ---------- share sheet / copy ----------
  R.copyText = function (text) {
    var nav = env && env.navigator, doc = env && env.document;
    if (nav && nav.clipboard && nav.clipboard.writeText) {
      return nav.clipboard.writeText(text).then(function () { return { ok: true }; }, function () { return legacyCopy(doc, text); });
    }
    return Promise.resolve(legacyCopy(doc, text));
  };
  function legacyCopy(doc, text) {
    try {
      if (!doc || !doc.createElement) return { ok: false, reason: 'unsupported' };
      var ta = doc.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select();
      var ok = doc.execCommand && doc.execCommand('copy');
      doc.body.removeChild(ta);
      return { ok: !!ok, reason: ok ? undefined : 'unsupported' };
    } catch (e) { return { ok: false, reason: 'unsupported' }; }
  }
  R.copyCode = function () { return st ? R.copyText(st.code) : Promise.resolve({ ok: false, reason: 'disabled' }); };
  /* System share sheet only (SPEC: no contacts, no "invite all"). Native Capacitor Share when present,
   * else the Web Share API, else copy the message so the player can paste it where they like. */
  R.share = function () {
    if (!st) return Promise.resolve({ ok: false, reason: 'disabled' });
    var text = R.shareText();
    var cap = env && env.Capacitor, nav = env && env.navigator;
    var native = !!(cap && ((cap.isNativePlatform && cap.isNativePlatform()) || cap.platform && cap.platform !== 'web'));
    var plug = native && cap.Plugins && cap.Plugins.Share;
    if (plug && plug.share) {
      return Promise.resolve(plug.share({ title: 'Invite a friend to ' + cfg.name, text: text, dialogTitle: 'Invite a friend' })).then(function () { return { ok: true, method: 'native' }; }, function (e) { return { ok: false, method: 'native', reason: /cancel|dismiss/i.test(String(e && (e.message || e))) ? 'cancelled' : 'error' }; });
    }
    if (nav && nav.share) {
      return Promise.resolve(nav.share({ title: cfg.name, text: text })).then(function () { return { ok: true, method: 'web' }; }, function (e) { return { ok: false, method: 'web', reason: e && e.name === 'AbortError' ? 'cancelled' : 'error' }; });
    }
    return R.copyText(text).then(function (r) { return { ok: r.ok, method: 'copy', reason: r.reason }; });
  };

  // ---------- native helpers (optional; used only when a native plugin is installed) ----------
  R.readInstallReferrer = function () {
    var cap = env && env.Capacitor, p = cap && cap.Plugins && cap.Plugins.InstallReferrer;
    if (!st || !p || !p.getReferrer || !R.needsReferrerRead()) return Promise.resolve({ ok: false, reason: 'unavailable' });
    return Promise.resolve(p.getReferrer()).then(function (r) { return R.ingestLaunch({ playReferrer: (r && (r.referrer || r.installReferrer)) || '' }); }, function () { return { ok: false, reason: 'error' }; });
  };

  // ---------- delete data ----------
  R.clearLocal = function () {
    try { if (store) store.removeItem(KEY); else if (root.localStorage) root.localStorage.removeItem(KEY); } catch (e) {}
    st = null;
  };

  R.KEY = KEY; R.ALPHABET = ALPHABET; R.MAX_ATTEMPTS_PER_DAY = MAX_ATTEMPTS_PER_DAY;
  root.CCReferrals = R;
  if (typeof module !== 'undefined') module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
