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

  /* ---------------- Firebase backend (only when a config is present) ----------------
   * Anonymous Auth + Firestore on the Spark plan, no Cloud Functions. Shapes follow SPEC.md.
   * UNTESTED against a live project: the Firebase project does not exist yet. */
  function createFirebaseBackend(cfg, id) {
    var V = '10.14.1', base = 'https://www.gstatic.com/firebasejs/' + V + '/', ready = null, G = cfg.gameId;
    function boot() {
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
    return {
      kind: 'firebase',
      registerCode: function (code, deviceHash) {
        return boot().then(function (fb) {
          return fb.fs.runTransaction(fb.db, function (tx) {
            var cref = d(fb, 'codes', code), pref = d(fb, 'players', fb.uid);
            return tx.get(cref).then(function (cs) {
              if (cs.exists() && cs.data().ownerUid !== fb.uid) return { ok: false, reason: 'clash' };
              if (!cs.exists()) tx.set(cref, { gameId: G, code: code, ownerUid: fb.uid, createdAt: now(fb), successCount: 0, bonusCount: 0 });
              return tx.get(pref).then(function (ps) {
                if (!ps.exists()) tx.set(pref, { gameId: G, uid: fb.uid, code: code, deviceHash: deviceHash, createdAt: now(fb), inviteSuccessCount: 0 });
                return { ok: true };
              });
            });
          });
        });
      },
      redeem: function (o) {
        return boot().then(function (fb) {
          return fb.fs.runTransaction(fb.db, function (tx) {
            var cref = d(fb, 'codes', o.code), rref = d(fb, 'redemptions', o.deviceHash), dref = d(fb, 'devices', o.deviceHash);
            return Promise.all([tx.get(cref), tx.get(rref), tx.get(dref)]).then(function (s) {
              if (!s[0].exists()) return { ok: false, reason: 'invalid' };
              var owner = s[0].data().ownerUid;
              if (owner === fb.uid) return { ok: false, reason: 'self' };
              if (s[1].exists() || s[2].exists()) return { ok: false, reason: 'device-used' };
              return tx.get(d(fb, 'players', owner)).then(function (ps) {
                var capped = ps.exists() && ps.data().inviteSuccessCount >= cfg.cap;
                tx.set(dref, { gameId: G, deviceHash: o.deviceHash, uid: fb.uid, redeemedCode: o.code, createdAt: now(fb) });
                tx.set(rref, { gameId: G, code: o.code, inviteeUid: fb.uid, inviteeDeviceHash: o.deviceHash, inviterUid: owner, state: 'pending', createdAt: now(fb) });
                return { ok: true, paid: !capped };
              });
            });
          });
        });
      },
      advance: function (kind, o) {
        return boot().then(function (fb) {
          return fb.fs.runTransaction(fb.db, function (tx) {
            var rref = d(fb, 'redemptions', o.deviceHash);
            return tx.get(rref).then(function (rs) {
              if (!rs.exists()) return { ok: false, reason: 'missing' };
              var r = rs.data(), want = kind === 'qualify' ? 'pending' : 'qualified';
              if (r.state !== want) return { ok: true, paid: false };
              var pref = d(fb, 'players', r.inviterUid), cref = d(fb, 'codes', r.code);
              return Promise.all([tx.get(pref), tx.get(cref)]).then(function (s) {
                var count = s[0].exists() ? s[0].data().inviteSuccessCount : 0;
                var item = fb.fs.doc(fb.db, 'inboxes', G + '_' + r.inviterUid, 'items', rs.id + '_' + (kind === 'qualify' ? 'A' : 'B'));
                if (kind === 'qualify') {
                  if (count >= cfg.cap) { tx.update(rref, { state: 'qualified', qualifiedAt: now(fb) }); return { ok: true, paid: false, reason: 'cap' }; }
                  tx.update(rref, { state: 'qualified', qualifiedAt: now(fb) });
                  tx.update(pref, { inviteSuccessCount: count + 1 });
                  tx.update(cref, { successCount: (s[1].data().successCount || 0) + 1 });
                  tx.set(item, { kind: 'A', amount: cfg.rewardA, currency: cfg.currencyName, fromCode: r.code, createdAt: now(fb), claimed: false });
                  return { ok: true, paid: true };
                }
                tx.update(rref, { state: 'bonused', bonusedAt: now(fb) });
                tx.update(cref, { bonusCount: (s[1].data().bonusCount || 0) + 1 });
                tx.set(item, { kind: 'B', amount: cfg.rewardB, currency: cfg.currencyName, fromCode: r.code, createdAt: now(fb), claimed: false });
                return { ok: true, paid: true };
              });
            });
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
      else if (cfg.backend !== 'stub' && cfg.firebase && cfg.firebase.projectId && cfg.firebase.apiKey) backendObj = createFirebaseBackend(cfg, id);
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
      s.redeemed = { code: code, state: 'pending', since: d, units: 0, days: [d], sent: false, reason: null };
      s.queue.push({ op: 'redeem', code: code });
      save();
      flush();
      return { ok: true, queued: !onlineFn() || !s.redeemed.sent };
    }

    function evaluate(s) {
      var r = s.redeemed;
      if (!r || r.state === 'rejected' || r.state === 'bonused') return;
      if (r.state === 'pending' && (r.units >= cfg.qualifyUnits || r.days.length >= cfg.qualifyDays)) {
        r.state = 'qualified'; s.queue.push({ op: 'qualify' });
      }
      if (r.state === 'qualified' && !r.bonusQueued && (r.units >= cfg.bonusUnits || r.days.length >= cfg.bonusDays)) {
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
      return b.advance(op.op, { deviceHash: dh }).then(function () {});
    }
    function flush() {
      if (!on()) return Promise.resolve();
      if (flushing) return flushing;
      if (!onlineFn()) return Promise.resolve();
      var s = st(), failed = false;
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
    newStubDb: newStubDb, persistentStubDb: persistentStubDb, createStubBackend: createStubBackend, createFirebaseBackend: createFirebaseBackend
  };
});
