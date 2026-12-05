/* Lilyward: invite-a-friend (client side).
 *
 * Optional and never required. OFF by default (see referrals-config.js). When off, this
 * module is a no-op: no UI, no storage writes, no network. When on without a Firebase config
 * it runs against a local stub backend, so the whole flow can be tried without a server.
 * Inviter-only rewards: nobody is paid for installing or for typing a code.
 * Spec: /workspace/referrals/SPEC.md (shared across Jonidge games).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ReferralsModule = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0/O, 1/I/L
  var CODE_RE = new RegExp('^[' + ALPHABET + ']{6}$');

  var DEFAULTS = {
    referralsEnabled: false,
    enabled: false,  // alias of referralsEnabled, kept so shared tests can set either
    gameId: 'lilyward',
    slug: 'lilyward',
    name: 'Lilyward',
    packageName: 'com.jonidge.lilyward',
    currencyName: 'pearls',
    playUnitName: 'finished level',
    linkBase: 'https://jonidge.com/i/',
    rewardA: 20,
    rewardB: 60,
    qualifyUnits: 3, qualifyDays: 2,
    bonusUnits: 10, bonusDays: 3,
    minPlayUnits: 1,   // published rules: both rewards need playUnits >= 1 (days alone are not enough)
    minGapMs: 60000,   // 60s between redeem→qualify and qualify→bonus
    cap: 10,
    attemptsPerDay: 8,
    backend: 'auto',   // 'auto' = firebase when config present, else stub
    firebase: null     // { apiKey, projectId, appId } from the Firebase console (never a secret)
  };

  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in (b || {})) if (b[k] !== undefined) o[k] = b[k]; return o; }

  function normalizeCode(s) { return String(s == null ? '' : s).toUpperCase().replace(/[\s\-_]/g, ''); }
  function validCode(s) { return CODE_RE.test(normalizeCode(s)); }

  function defaultRand() {
    var c = typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto : null;
    if (c) return function () { var a = new Uint32Array(1); c.getRandomValues(a); return a[0] / 4294967296; };
    return Math.random;
  }
  function makeCode(rand) { var s = '', i; for (i = 0; i < 6; i++) s += ALPHABET.charAt(Math.floor(rand() * ALPHABET.length)); return s; }
  function makeId(rand) { var s = '', i; for (i = 0; i < 24; i++) s += '0123456789abcdef'.charAt(Math.floor(rand() * 16)); return s; }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function localDay(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  /* One-way hash that stands for the device. SHA-256 when WebCrypto is there, FNV mix otherwise. */
  function fnvHex(str) {
    var h1 = 0x811c9dc5, h2 = 0x01000193, i, c, out = '';
    for (i = 0; i < str.length; i++) { c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 + c, 2246822519) >>> 0; }
    for (i = 0; i < 4; i++) { h1 = Math.imul(h1 ^ (h1 >>> 15), 2246822507) >>> 0; h2 = Math.imul(h2 ^ (h2 >>> 13), 3266489909) >>> 0; out += ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8); }
    return out.slice(0, 64);
  }
  function sha256Hex(str) {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      }, function () { return fnvHex(str); });
    }
    return Promise.resolve(fnvHex(str));
  }

  /* ---------------- stub backend (local simulation of the Firestore rules) ----------------
   * `db` is a plain object; two instances may share one db to simulate two phones. */
  function newStubDb() { return { codes: {}, players: {}, devices: {}, redemptions: {}, inbox: {}, down: false }; }

  function createStubBackend(db, id, cfg) {
    function guard() { if (db.down) { var e = new Error('offline'); e.offline = true; throw e; } }
    function rid(deviceHash) { return deviceHash; }
    return {
      kind: 'stub',
      registerCode: function (code, deviceHash) {
        return Promise.resolve().then(function () {
          guard();
          var cur = db.codes[code];
          if (cur && cur.ownerUid !== id.uid) return { ok: false, reason: 'clash' };
          if (!cur) db.codes[code] = { code: code, ownerUid: id.uid, successCount: 0, bonusCount: 0 };
          if (!db.players[id.uid]) db.players[id.uid] = { uid: id.uid, code: code, deviceHash: deviceHash, inviteSuccessCount: 0 };
          else db.players[id.uid].code = code;
          return { ok: true };
        });
      },
      redeem: function (o) {
        return Promise.resolve().then(function () {
          guard();
          var c = db.codes[o.code];
          if (!c) return { ok: false, reason: 'invalid' };
          var owner = db.players[c.ownerUid];
          if (c.ownerUid === id.uid || (owner && owner.deviceHash === o.deviceHash)) return { ok: false, reason: 'self' };
          if (db.redemptions[rid(o.deviceHash)] || db.devices[o.deviceHash]) return { ok: false, reason: 'device-used' };
          var capped = !!owner && owner.inviteSuccessCount >= cfg.cap;
          db.devices[o.deviceHash] = { deviceHash: o.deviceHash, uid: id.uid, redeemedCode: o.code };
          db.redemptions[rid(o.deviceHash)] = { code: o.code, inviteeUid: id.uid, inviteeDeviceHash: o.deviceHash, inviterUid: c.ownerUid, state: 'pending', paidA: false };
          return { ok: true, paid: !capped };
        });
      },
      advance: function (kind, o) {
        return Promise.resolve().then(function () {
          guard();
          var r = db.redemptions[rid(o.deviceHash)];
          if (!r) return { ok: false, reason: 'missing' };
          var owner = db.players[r.inviterUid], c = db.codes[r.code];
          if (kind === 'qualify') {
            if (r.state !== 'pending') return { ok: true, paid: false };
            r.state = 'qualified';
            if (!owner || owner.inviteSuccessCount >= cfg.cap) return { ok: true, paid: false, reason: 'cap' };
            owner.inviteSuccessCount++; c.successCount++; r.paidA = true;
            (db.inbox[r.inviterUid] = db.inbox[r.inviterUid] || []).push({ id: o.deviceHash + '_A', kind: 'A', amount: cfg.rewardA, currency: cfg.currencyName, fromCode: r.code, claimed: false });
            return { ok: true, paid: true };
          }
          if (kind === 'bonus') {
            if (r.state !== 'qualified') return { ok: true, paid: false };
            r.state = 'bonused';
            if (!r.paidA) return { ok: true, paid: false };
            c.bonusCount++;
            (db.inbox[r.inviterUid] = db.inbox[r.inviterUid] || []).push({ id: o.deviceHash + '_B', kind: 'B', amount: cfg.rewardB, currency: cfg.currencyName, fromCode: r.code, claimed: false });
            return { ok: true, paid: true };
          }
          return { ok: false, reason: 'kind' };
        });
      },
      pullInbox: function () {
        return Promise.resolve().then(function () {
          guard();
          var me = db.players[id.uid];
          return { items: (db.inbox[id.uid] || []).filter(function (i) { return !i.claimed; }).map(function (i) { return { id: i.id, kind: i.kind, amount: i.amount, fromCode: i.fromCode }; }), successCount: me ? me.inviteSuccessCount : 0 };
        });
      },
      ack: function (ids) {
        return Promise.resolve().then(function () {
          guard();
          (db.inbox[id.uid] || []).forEach(function (i) { if (ids.indexOf(i.id) >= 0) i.claimed = true; });
          return { ok: true };
        });
      }
    };
  }

  /* Browser stub: the db lives in localStorage so a developer can try the screens on one device. */
  function persistentStubDb(storage, key) {
    var db;
    try { db = JSON.parse(storage.getItem(key) || 'null'); } catch (e) { db = null; }
    if (!db) db = newStubDb();
    db.down = false;
    return new Proxy(db, { get: function (t, k) { return t[k]; }, set: function (t, k, v) { t[k] = v; try { storage.setItem(key, JSON.stringify(t)); } catch (e) {} return true; } });
  }

  /* ---------------- Firebase backend (only when a config is present AND live use is allowed) ----------------
   * Anonymous Auth + Firestore on the Spark plan, no Cloud Functions. Writes follow the published firestore.rules
   * (playUnits >= 1 for both rewards; 60s gaps; inbox item shape). Tests / headless / localhost never boot this. */
  function isTestOrHeadlessEnv() {
    try {
      if (typeof process !== 'undefined' && process && process.env) {
        if (process.env.LILYWARD_ALLOW_LIVE_FIREBASE === '1') return false;
        return true; // Node (unit tests, screenshot scripts) always stays on the stub
      }
    } catch (e) {}
    try {
      if (typeof window !== 'undefined') {
        if (window.__LILYWARD_ALLOW_LIVE_FIREBASE) return false;
        if (window.__LILYWARD_REFERRALS_STUB || window.__FAST_ADS) return true;
        if (window.navigator && window.navigator.webdriver) return true;
        var loc = window.location;
        if (loc && /^(localhost|127\.0\.0\.1)$/.test(loc.hostname || '')) return true;
      }
    } catch (e2) {}
    return false;
  }
  function canUseLiveFirebase(cfg, deps) {
    if (isTestOrHeadlessEnv() && !(cfg && cfg.allowLiveFirebase === true)) return false;
    if (deps && (deps.backend || deps.stubDb)) return false;
    if (cfg && cfg.backend === 'stub') return false;
    return !!(cfg && (cfg.backend === 'firebase' || cfg.backend === 'auto' || !cfg.backend) && cfg.firebase && cfg.firebase.projectId && cfg.firebase.apiKey);
  }
  function createFirebaseBackend(cfg, id) {
    var V = '10.14.1', base = 'https://www.gstatic.com/firebasejs/' + V + '/', ready = null, G = cfg.gameId;
    function boot() {
      if (isTestOrHeadlessEnv() && cfg.allowLiveFirebase !== true) {
        return Promise.reject(new Error('live Firebase is blocked in tests and headless runs'));
      }
      if (ready) return ready;
      ready = (function () {
        return Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]).then(function (m) {
          var app = m[0].initializeApp(cfg.firebase), auth = m[1].getAuth(app), fs = m[2];
          return m[1].signInAnonymously(auth).then(function () { id.uid = auth.currentUser.uid; return { fs: fs, db: fs.getFirestore(app), uid: auth.currentUser.uid }; });
        });
      })();
      ready.catch(function () { ready = null; });
      return ready;
    }
    function d(fb, col, key) { return fb.fs.doc(fb.db, col, G + '_' + key); }
    function now(fb) { return fb.fs.serverTimestamp(); }
    function itemRef(fb, inviterUid, redId, kind) { return fb.fs.doc(fb.db, 'inboxes', G + '_' + inviterUid, 'items', redId + '_' + kind); }
    function getMaybe(fb, ref) {
      return fb.fs.getDoc(ref).then(function (s) { return s.exists() ? s.data() : null; }, function (e) {
        if (e && (e.code === 'permission-denied' || e.code === 'permission-denied')) return null;
        throw e;
      });
    }
    return {
      kind: 'firebase',
      registerCode: function (code, deviceHash) {
        return boot().then(function (fb) {
          var b = fb.fs.writeBatch(fb.db);
          b.set(d(fb, 'devices', deviceHash), { gameId: G, deviceHash: deviceHash, uid: id.uid, redeemedCode: null, createdAt: now(fb) });
          b.set(d(fb, 'codes', code), { gameId: G, code: code, ownerUid: id.uid, createdAt: now(fb), successCount: 0, bonusCount: 0, lastQualifiedDeviceHash: null, lastBonusedDeviceHash: null });
          b.set(d(fb, 'players', id.uid), { gameId: G, uid: id.uid, code: code, deviceHash: deviceHash, createdAt: now(fb), inviteSuccessCount: 0, redeemedCode: null });
          return b.commit().then(function () { return { ok: true }; }, function (e) {
            return getMaybe(fb, d(fb, 'codes', code)).then(function (c) {
              if (c && c.ownerUid === id.uid) return { ok: true };
              if (c) return { ok: false, reason: 'clash' };
              throw e;
            });
          });
        });
      },
      redeem: function (o) {
        return boot().then(function (fb) {
          return Promise.all([getMaybe(fb, d(fb, 'codes', o.code)), getMaybe(fb, d(fb, 'players', id.uid)), getMaybe(fb, d(fb, 'redemptions', o.deviceHash))]).then(function (rows) {
            var c = rows[0], me = rows[1], mine = rows[2];
            if (mine) return { ok: mine.code === o.code, reason: mine.code === o.code ? undefined : 'device-used' };
            if (!c) return { ok: false, reason: 'invalid' };
            if (c.ownerUid === id.uid || (me && me.code === o.code)) return { ok: false, reason: 'self' };
            if ((c.successCount || 0) >= (cfg.cap || 10)) return { ok: false, reason: 'cap', paid: false };
            var b = fb.fs.writeBatch(fb.db);
            b.update(d(fb, 'players', id.uid), { redeemedCode: o.code });
            b.update(d(fb, 'devices', o.deviceHash), { redeemedCode: o.code });
            b.set(d(fb, 'redemptions', o.deviceHash), { gameId: G, code: o.code, inviteeUid: id.uid, inviteeDeviceHash: o.deviceHash, inviterUid: c.ownerUid, state: 'pending', createdAt: now(fb), qualifiedAt: null, bonusedAt: null, playUnits: 0, dayCount: 0 });
            return b.commit().then(function () { return { ok: true }; }, function (e) {
              return getMaybe(fb, d(fb, 'redemptions', o.deviceHash)).then(function (m) {
                if (m) return { ok: m.code === o.code, reason: m.code === o.code ? undefined : 'device-used' };
                throw e;
              });
            });
          });
        });
      },
      advance: function (kind, o) {
        return boot().then(function (fb) {
          return getMaybe(fb, d(fb, 'redemptions', o.deviceHash)).then(function (r) {
            if (!r) return { ok: false, reason: 'missing' };
            var u = Math.max(r.playUnits || 0, o.playUnits || 0), days = Math.max(r.dayCount || 0, o.dayCount || 0);
            var rref = d(fb, 'redemptions', o.deviceHash), redId = G + '_' + o.deviceHash;
            var minU = cfg.minPlayUnits == null ? 1 : cfg.minPlayUnits;
            if (kind === 'qualify') {
              if (r.state !== 'pending') return { ok: true, paid: false };
              if (u < minU || !(u >= (cfg.qualifyUnits || 3) || days >= (cfg.qualifyDays || 2))) {
                return fb.fs.updateDoc(rref, { playUnits: u, dayCount: days }).then(function () { return { ok: true, paid: false }; });
              }
              return getMaybe(fb, d(fb, 'codes', r.code)).then(function (c) {
                if (!c) return { ok: false, reason: 'missing' };
                if ((c.successCount || 0) >= (cfg.cap || 10)) return { ok: true, paid: false, reason: 'cap' };
                var b = fb.fs.writeBatch(fb.db);
                b.update(rref, { state: 'qualified', qualifiedAt: now(fb), playUnits: u, dayCount: days });
                b.update(d(fb, 'codes', r.code), { successCount: (c.successCount || 0) + 1, lastQualifiedDeviceHash: o.deviceHash });
                b.set(itemRef(fb, r.inviterUid, redId, 'A'), { gameId: G, inviterUid: r.inviterUid, inviteeUid: id.uid, redemptionId: redId, kind: 'A', amount: cfg.rewardA, currency: cfg.currencyName, fromCode: r.code, createdAt: now(fb), claimed: false });
                return b.commit().then(function () { return { ok: true, paid: true }; });
              });
            }
            if (kind === 'bonus') {
              if (r.state !== 'qualified') return { ok: true, paid: false };
              if (u < minU || !(u >= (cfg.bonusUnits || 10) || days >= (cfg.bonusDays || 3))) {
                return { ok: true, paid: false };
              }
              return getMaybe(fb, d(fb, 'codes', r.code)).then(function (c) {
                if (!c) return { ok: false, reason: 'missing' };
                var b = fb.fs.writeBatch(fb.db);
                b.update(rref, { state: 'bonused', bonusedAt: now(fb), playUnits: u, dayCount: days });
                b.update(d(fb, 'codes', r.code), { bonusCount: (c.bonusCount || 0) + 1, lastBonusedDeviceHash: o.deviceHash });
                b.set(itemRef(fb, r.inviterUid, redId, 'B'), { gameId: G, inviterUid: r.inviterUid, inviteeUid: id.uid, redemptionId: redId, kind: 'B', amount: cfg.rewardB, currency: cfg.currencyName, fromCode: r.code, createdAt: now(fb), claimed: false });
                return b.commit().then(function () { return { ok: true, paid: true }; });
              });
            }
            return { ok: false, reason: 'kind' };
          });
        });
      },
      pullInbox: function () {
        return boot().then(function (fb) {
          var col = fb.fs.collection(fb.db, 'inboxes', G + '_' + fb.uid, 'items');
          return Promise.all([fb.fs.getDocs(fb.fs.query(col, fb.fs.where('claimed', '==', false))), fb.fs.getDoc(d(fb, 'players', fb.uid))]).then(function (s) {
            var items = []; s[0].forEach(function (x) { var v = x.data(); items.push({ id: x.id, kind: v.kind, amount: v.amount, fromCode: v.fromCode }); });
            return { items: items, successCount: s[1].exists() ? s[1].data().inviteSuccessCount : 0 };
          });
        });
      },
      ack: function (ids) {
        return boot().then(function (fb) {
          return Promise.all(ids.map(function (i) { return fb.fs.updateDoc(fb.fs.doc(fb.db, 'inboxes', G + '_' + fb.uid, 'items', i), { claimed: true }); })).then(function () { return { ok: true }; });
        });
      }
    };
  }

  /* ---------------- the module ---------------- */
  /* deps: { cfg, getState(): persistent object, persist(), now(): Date, online(): bool,
   *         rand(), backend (optional), stubDb (optional), onChange() (optional) } */
  function create(deps) {
    var cfg = merge(DEFAULTS, deps.cfg);
    var rand = deps.rand || defaultRand();
    var nowFn = deps.now || function () { return new Date(); };
    var onlineFn = deps.online || function () { return typeof navigator === 'undefined' || navigator.onLine !== false; };
    var id = { uid: null };
    var backendObj = null, flushing = null, hashReady = null;

    function on() { return cfg.referralsEnabled === true || cfg.enabled === true; }
    function st() {
      var s = deps.getState();
      if (!s.installId) s.installId = makeId(rand);
      if (!s.code) { s.code = makeCode(rand); s.codeRegistered = false; }
      var d = { codeRegistered: false, oldCodes: [], pendingCode: null, prefill: null, redeemed: null, seenPrompt: false, queue: [], granted: [], grantedA: 0, grantedB: 0, serverCount: 0, attempts: { day: '', n: 0 }, referrerRead: false };
      for (var k in d) if (s[k] === undefined) s[k] = d[k];
      id.uid = id.uid || s.installId;
      return s;
    }
    function save() { if (deps.persist) deps.persist(); if (deps.onChange) deps.onChange(); }
    function backend() {
      if (backendObj) return backendObj;
      if (deps.backend) backendObj = deps.backend;
      else if (canUseLiveFirebase(cfg, deps)) backendObj = createFirebaseBackend(cfg, id);
      else backendObj = createStubBackend(deps.stubDb || newStubDb(), id, cfg);
      return backendObj;
    }
    function deviceHash() {
      if (!hashReady) hashReady = sha256Hex(cfg.gameId + ':' + st().installId);
      return hashReady;
    }
    function today() { return localDay(nowFn()); }

    function shareLink() { return cfg.linkBase + cfg.slug + '/' + st().code; }
    function shareText() {
      return 'Play ' + cfg.name + ' with me! Use my invite code ' + st().code + ' when you open the app, or this link: ' + shareLink();
    }
    function copyText(text) {
      var nav = typeof navigator !== 'undefined' ? navigator : null;
      var doc = typeof document !== 'undefined' ? document : null;
      if (nav && nav.clipboard && nav.clipboard.writeText) {
        return nav.clipboard.writeText(text).then(function () { return { ok: true }; }, function () { return legacyCopy(doc, text); });
      }
      return Promise.resolve(legacyCopy(doc, text));
    }
    function legacyCopy(doc, text) {
      try {
        if (!doc || !doc.createElement) return { ok: false, reason: 'unsupported' };
        var ta = doc.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        doc.body.appendChild(ta); ta.select();
        var ok = !!(doc.execCommand && doc.execCommand('copy'));
        doc.body.removeChild(ta);
        return { ok: ok, reason: ok ? undefined : 'unsupported' };
      } catch (e) { return { ok: false, reason: 'unsupported' }; }
    }
    /* System share sheet only: Capacitor Share when present, else navigator.share, else copy. No contacts, no invite-all. */
    function shareSheet() {
      if (!on()) return Promise.resolve({ ok: false, reason: 'disabled' });
      var text = shareText();
      var cap = typeof window !== 'undefined' ? window.Capacitor : null;
      var nav = typeof navigator !== 'undefined' ? navigator : null;
      var native = !!(cap && ((cap.isNativePlatform && cap.isNativePlatform()) || (cap.platform && cap.platform !== 'web')));
      var plug = native && cap.Plugins && cap.Plugins.Share;
      if (plug && plug.share) {
        return Promise.resolve(plug.share({ title: 'Invite a friend to ' + cfg.name, text: text, dialogTitle: 'Invite a friend' })).then(function () { return { ok: true, method: 'native' }; }, function (e) { return { ok: false, method: 'native', reason: /cancel|dismiss/i.test(String(e && (e.message || e))) ? 'cancelled' : 'error' }; });
      }
      if (nav && nav.share) {
        return Promise.resolve(nav.share({ title: cfg.name, text: text })).then(function () { return { ok: true, method: 'web' }; }, function (e) { return { ok: false, method: 'web', reason: e && e.name === 'AbortError' ? 'cancelled' : 'error' }; });
      }
      return copyText(text).then(function (r) { return { ok: r.ok, method: 'copy', reason: r.reason }; });
    }

    function ingestLaunch(o) {
      if (!on()) return false;
      o = o || {};
      var s = st(), found = null, m, url = o.url ? String(o.url) : '';
      if (url) {
        m = url.match(/\/i\/([a-z0-9\-]+)\/([A-Za-z0-9]{6})(?:[\/?#]|$)/i);
        if (m && m[1].toLowerCase() === cfg.slug) found = m[2];
        if (!found && !m) { m = url.match(/[?&]invite=([A-Za-z0-9\-]{6,8})/i); if (m) found = m[1]; }
      }
      if (!found && o.playReferrer) {
        var ref = String(o.playReferrer); try { ref = decodeURIComponent(ref); } catch (e) {}
        m = ref.match(/(?:^|[&?])invite=([A-Za-z0-9\-]{6,8})/i);
        if (m) found = m[1];
      }
      found = found && normalizeCode(found);
      if (!found || !CODE_RE.test(found)) return false;
      if (found === s.code || (s.oldCodes || []).indexOf(found) >= 0) return false;
      if (s.redeemed && s.redeemed.state !== 'rejected') return false;
      if (s.pendingCode) return false;
      s.prefill = found;
      save();
      return true;
    }

    function applyCode(raw) {
      if (!on()) return { ok: false, reason: 'off' };
      var s = st(), code = normalizeCode(raw);
      if (!CODE_RE.test(code)) return { ok: false, reason: 'format' };
      if (code === s.code || (s.oldCodes || []).indexOf(code) >= 0) return { ok: false, reason: 'self' };
      if ((s.redeemed && s.redeemed.state !== 'rejected') || s.pendingCode) return { ok: false, reason: 'already' };
      var d = today();
      if (s.attempts.day !== d) s.attempts = { day: d, n: 0 };
      if (s.attempts.n >= cfg.attemptsPerDay) return { ok: false, reason: 'limit' };
      s.attempts.n++;
      s.pendingCode = code;
      s.prefill = null;
      s.redeemed = { code: code, state: 'pending', since: d, units: 0, days: [d], sent: false, reason: null, redeemedAt: nowFn().getTime(), qualifiedAt: 0 };
      s.queue.push({ op: 'redeem', code: code });
      save();
      flush();
      return { ok: true, queued: !onlineFn() || !s.redeemed.sent };
    }

    function evaluate(s) {
      var r = s.redeemed;
      if (!r || r.state === 'rejected' || r.state === 'bonused') return;
      var minU = cfg.minPlayUnits == null ? 1 : cfg.minPlayUnits;
      var gap = cfg.minGapMs == null ? 60000 : cfg.minGapMs;
      var now = nowFn().getTime();
      if (r.state === 'pending' && r.units >= minU && (r.units >= cfg.qualifyUnits || r.days.length >= cfg.qualifyDays) && now - (r.redeemedAt || 0) >= gap) {
        r.state = 'qualified'; r.qualifiedAt = now; s.queue.push({ op: 'qualify' });
      }
      if (r.state === 'qualified' && !r.bonusQueued && r.units >= minU && (r.units >= cfg.bonusUnits || r.days.length >= cfg.bonusDays) && now - (r.qualifiedAt || 0) >= gap) {
        r.state = 'bonused'; r.bonusQueued = true; s.queue.push({ op: 'bonus' });
      }
    }
    function recordPlayUnit() {
      if (!on()) return;
      var s = st(), r = s.redeemed;
      if (!r || r.state === 'rejected') return;
      r.units++;
      evaluate(s); save(); flush();
    }
    function recordDayOpen() {
      if (!on()) return;
      var s = st(), r = s.redeemed, d = today();
      if (!r || r.state === 'rejected') return;
      if (r.days.indexOf(d) < 0) { r.days.push(d); evaluate(s); save(); flush(); }
    }

    function runOp(op, s, dh) {
      var b = backend(), r = s.redeemed;
      if (op.op === 'redeem') {
        return b.redeem({ code: op.code, deviceHash: dh }).then(function (res) {
          if (res.ok) { if (r) { r.sent = true; r.noPay = res.paid === false; } s.pendingCode = null; }
          else { s.pendingCode = null; s.redeemed = { code: op.code, state: 'rejected', reason: res.reason }; s.queue = s.queue.filter(function (q) { return q.op === 'redeem'; }); }
        });
      }
      return b.advance(op.op, { deviceHash: dh, playUnits: r && r.units, dayCount: r && r.days && r.days.length }).then(function () {});
    }
    function flush() {
      if (!on()) return Promise.resolve();
      if (flushing) return flushing;
      if (!onlineFn()) return Promise.resolve();
      var s = st(), failed = false;
      evaluate(s); save();
      flushing = deviceHash().then(function (dh) {
        var b = backend(), tries = 0;
        var regP = Promise.resolve();
        function register() {
          if (s.codeRegistered) return Promise.resolve();
          return b.registerCode(s.code, dh).then(function (res) {
            if (res.ok) { s.codeRegistered = true; save(); return; }
            if (++tries > 6) return;
            s.oldCodes.push(s.code); s.code = makeCode(rand); save();
            return register();
          });
        }
        function drain() {
          if (!s.queue.length) return;
          var op = s.queue[0];
          return runOp(op, s, dh).then(function () { s.queue.shift(); save(); return drain(); });
        }
        return register().then(drain);
      }).catch(function () { failed = true; /* offline or quota: everything stays queued */ }).then(function () {
        flushing = null; save();
        if (!failed && s.queue.length) return flush(); // something was queued while we were sending
      });
      return flushing;
    }

    function pullInboxAndGrant(grantFn) {
      if (!on()) return Promise.resolve([]);
      if (!onlineFn()) return Promise.resolve([]);
      var s = st(), got = [];
      return flush().then(function () { return deviceHash(); }).then(function () {
        return backend().pullInbox();
      }).then(function (res) {
        s.serverCount = Math.max(s.serverCount || 0, res.successCount || 0);
        var ack = [];
        res.items.forEach(function (it) {
          if (s.granted.indexOf(it.id) >= 0) { ack.push(it.id); return; }
          if (it.kind === 'A' && s.grantedA >= cfg.cap) { ack.push(it.id); return; }
          grantFn(it.amount, it.kind, it);
          s.granted.push(it.id);
          if (it.kind === 'A') s.grantedA++; else s.grantedB++;
          got.push(it); ack.push(it.id);
          save();
        });
        save();
        return ack.length ? backend().ack(ack).then(function () { return got; }) : got;
      }).catch(function () { return got; });
    }

    function status() {
      var s = st();
      return {
        enabled: on(), code: s.code, link: shareLink(), pendingCode: s.pendingCode, prefill: s.prefill,
        successfulInvites: Math.min(cfg.cap, Math.max(s.grantedA, s.serverCount || 0)), cap: cfg.cap,
        inbox: 0, queued: s.queue.length, redeemed: s.redeemed ? { code: s.redeemed.code, state: s.redeemed.state, reason: s.redeemed.reason || null, units: s.redeemed.units || 0, days: (s.redeemed.days || []).length } : null,
        seenPrompt: !!s.seenPrompt, online: onlineFn(), backend: on() ? backend().kind : 'off', rewardA: cfg.rewardA, rewardB: cfg.rewardB, name: cfg.name, currencyName: cfg.currencyName
      };
    }
    function markPromptSeen() { if (!on()) return; st().seenPrompt = true; save(); }
    function clearPrefill() { if (!on()) return; st().prefill = null; save(); }
    function init() { if (!on()) return; st(); recordDayOpen(); flush(); }

    return {
      enabled: on, init: init, myCode: function () { return on() ? st().code : ''; }, shareText: shareText, shareLink: shareLink,
      share: shareSheet, copyText: copyText, copyCode: function () { return on() ? copyText(st().code) : Promise.resolve({ ok: false, reason: 'disabled' }); },
      applyCode: applyCode, ingestLaunch: ingestLaunch, recordPlayUnit: recordPlayUnit, recordDayOpen: recordDayOpen,
      pullInboxAndGrant: pullInboxAndGrant, status: status, flush: flush, markPromptSeen: markPromptSeen, clearPrefill: clearPrefill,
      config: cfg, backend: function () { return on() ? backend() : null; }, deviceHash: deviceHash
    };
  }

  return {
    ALPHABET: ALPHABET, DEFAULTS: DEFAULTS, create: create, normalizeCode: normalizeCode, validCode: validCode, makeCode: makeCode,
    newStubDb: newStubDb, persistentStubDb: persistentStubDb, createStubBackend: createStubBackend, createFirebaseBackend: createFirebaseBackend,
    isTestOrHeadlessEnv: isTestOrHeadlessEnv, canUseLiveFirebase: canUseLiveFirebase
  };
});
