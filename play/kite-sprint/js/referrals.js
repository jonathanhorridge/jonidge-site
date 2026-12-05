/* Invite-a-friend referrals (client side). Shared Jonidge spec: /workspace/referrals/SPEC.md. Game: Kite Sprint.
 * OFF by default: KC_CONFIG.referrals.mode === 'off' makes this module completely inert (no storage writes, no network, no UI).
 *   'off'      inert.
 *   'mock'     browser/debug test only (?referrals=mock, never in the native app): an in-page fake server kept in localStorage ('kitesprint:referrals-mock').
 *   'firebase' real mode. Without a complete firebase config it runs local-only: shows the code, queues everything, skips the network.
 * Optional by design: nothing here blocks play, every call is wrapped so a failure can never reach the game.
 * Rewards go to the INVITER only, after the friend has actually played (Reward A, then Reward B), capped at 10 rewarded invites.
 * Rewards are Breeze, Kite Sprint's earned soft currency (GAMES.md). Never rings, never a paid IAP. Fairness: nothing here touches the sim, the daily course or ghosts. */
(function (root) {
  'use strict';
  var ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', CODE_LEN = 6, KEY = 'kitesprint:referrals', MOCK_KEY = 'kitesprint:referrals-mock';
  var DEFAULTS = {
    mode: 'off', gameId: 'kite-sprint', slug: 'kite-sprint', packageName: 'com.jonidge.kitesprint', iosAppStoreId: '', linkBase: 'https://jonidge.com/i/',
    currencyName: 'Breeze', rewardA: 50, rewardB: 150, playUnitName: 'finished run', qualifyUnits: 3, bonusUnits: 10, qualifyDays: 2, bonusDays: 3, minUnits: 1, cap: 10, attemptsPerDay: 8,
    firebase: { apiKey: '', authDomain: '', projectId: '', appId: '', sdkVersion: '13.4.0' },
    minGapMs: 62000   // the published rules need >= 60 s between redeem->qualify and qualify->bonus; wait a little longer
  };
  var cfg = null, st = null, backend = null, grantFn = null, syncing = null, again = false, nowFn = function () { return new Date(); };

  // ---------- small helpers ----------
  function store() { return root.localStorage; }
  function rd(k) { try { return JSON.parse(store().getItem(k)); } catch (e) { return null; } }
  function wr(k, v) { var s = JSON.stringify(v); try { if (root.KCPlatform && k === KEY) root.KCPlatform.write(k, s); else store().setItem(k, s); } catch (e) {} }
  function rnd(n) {
    var a = new Uint8Array(n), c = root.crypto;
    if (c && c.getRandomValues) c.getRandomValues(a); else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return a;
  }
  function uuid() { var b = rnd(16), h = ''; for (var i = 0; i < 16; i++) h += (b[i] < 16 ? '0' : '') + b[i].toString(16); return h; }
  function dayKey(d) { d = d || nowFn(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }   // LOCAL calendar day
  // Synchronous SHA-256 (hex of a UTF-8 string). Used for the one-way device hash; keeps the API synchronous and node-testable.
  function sha256(str) {
    var K = [], H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], i, j, p = 2;
    function rr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (i = 0; i < 64; p++) { var pr = true; for (j = 2; j * j <= p; j++) if (p % j === 0) { pr = false; break; } if (pr) K[i++] = (Math.pow(p, 1 / 3) * 4294967296) | 0; }
    var bytes = unescape(encodeURIComponent(str)), n = bytes.length, w = [];
    for (i = 0; i < n; i++) w[i >> 2] |= bytes.charCodeAt(i) << (24 - (i % 4) * 8);
    w[n >> 2] |= 0x80 << (24 - (n % 4) * 8); var L = (((n + 8) >> 6) + 1) * 16; w[L - 1] = n * 8;
    for (i = 0; i < L; i++) if (w[i] === undefined) w[i] = 0;
    for (var o = 0; o < L; o += 16) {
      var x = w.slice(o, o + 16), a = H.slice();
      for (i = 16; i < 64; i++) { var s0 = rr(x[i - 15], 7) ^ rr(x[i - 15], 18) ^ (x[i - 15] >>> 3), s1 = rr(x[i - 2], 17) ^ rr(x[i - 2], 19) ^ (x[i - 2] >>> 10); x[i] = (x[i - 16] + s0 + x[i - 7] + s1) | 0; }
      for (i = 0; i < 64; i++) {
        var t1 = (a[7] + (rr(a[4], 6) ^ rr(a[4], 11) ^ rr(a[4], 25)) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + K[i] + x[i]) | 0;
        var t2 = ((rr(a[0], 2) ^ rr(a[0], 13) ^ rr(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]))) | 0;
        a = [(t1 + t2) | 0, a[0], a[1], a[2], (a[3] + t1) | 0, a[4], a[5], a[6]];
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + a[i]) | 0;
    }
    return H.map(function (v) { return ('00000000' + (v >>> 0).toString(16)).slice(-8); }).join('');
  }

  // ---------- codes ----------
  function generateCode() { var b = rnd(CODE_LEN), s = ''; for (var i = 0; i < CODE_LEN; i++) s += ALPHABET.charAt(b[i] % ALPHABET.length); return s; }   // 256 % 31 != 0: slight bias, irrelevant for invite codes
  function normalizeCode(c) { return String(c == null ? '' : c).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function isValidCode(c) { return typeof c === 'string' && c.length === CODE_LEN && c.split('').every(function (ch) { return ALPHABET.indexOf(ch) >= 0; }); }

  // ---------- state ----------
  function fresh() {
    return { v: 1, installId: uuid(), deviceHash: '', code: '', prevCodes: [], registered: false, uid: '', serverCount: 0, pendingCode: '', pendingFrom: '', firstShown: false, referrerRead: false,
      redeem: null, queue: [], granted: {}, grantedA: 0, notices: [], attempts: { day: '', n: 0 }, lastDay: '', lastSync: null, lastSyncOk: null, codeResult: null };
  }
  function save() { if (st) wr(KEY, st); }
  function resolveMode(c) {
    var q = null; try { q = new URLSearchParams(root.location.search).get('referrals'); } catch (e) {}
    var native = !!(root.KiteNative && root.KiteNative.isNative);
    return (!native && q === 'mock') ? 'mock' : (c.mode || 'off');   // ?referrals=mock only in a browser, never in the native app
  }
  function init(opts) {
    var base = (root.KC_CONFIG && root.KC_CONFIG.referrals) || {};
    cfg = Object.assign({}, DEFAULTS, base, opts || {}); cfg.firebase = Object.assign({}, DEFAULTS.firebase, base.firebase || {}, (opts && opts.firebase) || {});
    cfg.mode = resolveMode(cfg); backend = null; syncing = null; again = false; st = null;
    if (opts && typeof opts.grant === 'function') grantFn = opts.grant;
    if (cfg.mode === 'off') return Referrals;
    st = Object.assign(fresh(), rd(KEY) || {});
    st.redeem = st.redeem || null; st.queue = st.queue || []; st.granted = st.granted || {}; st.notices = st.notices || []; st.prevCodes = st.prevCodes || []; st.attempts = st.attempts || { day: '', n: 0 };
    if (!st.installId) st.installId = uuid();
    if (!st.deviceHashFixed) st.deviceHash = sha256(cfg.gameId + ':' + st.installId);   // one-way; the raw install id never leaves the device
    if (!isValidCode(st.code)) { st.code = generateCode(); st.registered = false; }
    backend = makeBackend();
    save();
    return Referrals;
  }
  function makeBackend() {
    if (cfg.mode === 'mock') return Referrals.mock._backend();
    var f = cfg.firebase; if (f && f.apiKey && f.projectId && f.appId) return Referrals._firebaseBackend(cfg, null);
    return null;   // firebase mode without config: local only (code shown, everything queued, no network)
  }
  function ready() { return !!(cfg && cfg.mode !== 'off' && st); }

  // ---------- public: code, link, text ----------
  function myCode() { return ready() ? st.code : ''; }
  function link(code) { return cfg.linkBase.replace(/\/?$/, '/') + cfg.slug + '/' + (code || myCode()); }
  function shareText() { var c = myCode(); return c ? 'Play Kite Sprint with me! Use my invite code ' + c + ' when you open the app, or this link: ' + link(c) : ''; }

  // ---------- entering / pre-filling a friend's code ----------
  function hitAttempt() {
    var d = dayKey(); if (st.attempts.day !== d) st.attempts = { day: d, n: 0 };
    if (st.attempts.n >= cfg.attemptsPerDay) return false;
    st.attempts.n++; return true;
  }
  function applyCode(raw) {
    if (!ready()) return { ok: false, reason: 'off' };
    try {
      if (st.redeem && st.redeem.state !== 'rejected') return { ok: false, reason: 'already' };
      if (st.redeem && st.redeem.state === 'rejected' && st.redeem.reason === 'used') return { ok: false, reason: 'already' };
      if (!hitAttempt()) { save(); return { ok: false, reason: 'rate' }; }
      var code = normalizeCode(raw);
      if (!isValidCode(code)) { save(); return { ok: false, reason: 'invalid' }; }
      if (code === st.code || st.prevCodes.indexOf(code) >= 0) { save(); return { ok: false, reason: 'self' }; }
      st.redeem = { code: code, state: 'queued', at: nowFn().toISOString(), units: 0, days: [dayKey()], qualified: false, bonused: false, inviterUid: '', courtesy: false };
      st.pendingCode = ''; st.pendingFrom = ''; st.codeResult = { code: code, ok: true, at: st.redeem.at };
      st.queue = st.queue.filter(function (q) { return q.t !== 'redeem'; }); st.queue.push({ t: 'redeem' });
      save(); sync();
      return { ok: true, reason: 'queued' };
    } catch (e) { return { ok: false, reason: 'error' }; }
  }
  function setPending(code, from) {
    code = normalizeCode(code);
    if (!ready() || !isValidCode(code) || code === st.code || st.prevCodes.indexOf(code) >= 0) return false;
    if (st.redeem && st.redeem.state !== 'rejected') return false;
    st.pendingCode = code; st.pendingFrom = from || 'link'; save(); return true;
  }
  function confirmPending() { return st && st.pendingCode ? applyCode(st.pendingCode) : { ok: false, reason: 'none' }; }
  function dismissPending() { if (st) { st.pendingCode = ''; st.pendingFrom = ''; st.firstShown = true; save(); } }
  /** Pre-fill from a deep link (https://jonidge.com/i/kite-sprint/CODE, ?ref=CODE) or from the Android Play install referrer (invite=CODE). Never submits by itself. */
  function ingestLaunch(o) {
    o = o || {}; var found = '';
    try {
      if (o.url) {
        var m = String(o.url).match(/\/i\/([a-z0-9-]+)\/([A-Za-z0-9]{6})(?:[/?#]|$)/i);
        if (m && m[1].toLowerCase() === cfg.slug) found = m[2];
        if (!found) { var q = String(o.url).split('#')[0].split('?')[1]; if (q) { var sp = new URLSearchParams(q); found = sp.get('ref') || sp.get('invite') || ''; } }
      }
      if (!found && o.playReferrer) { var r = String(o.playReferrer); try { r = decodeURIComponent(r); } catch (e) {} found = new URLSearchParams(r).get('invite') || ''; }
    } catch (e) {}
    found = normalizeCode(found);
    if (!isValidCode(found)) return { ok: false, reason: 'none' };
    return setPending(found, o.playReferrer && !o.url ? 'referrer' : 'link') ? { ok: true, code: found } : { ok: false, reason: 'ignored' };
  }

  // ---------- play events (friend side) ----------
  function evaluate() {
    var r = st && st.redeem; if (!r || r.state === 'rejected' || r.courtesy) return;
    // Raid floor (published Firestore rules): BOTH rewards need >= 1 play unit. A: 3 units, or 1 unit + a 2nd-day open. B: 10 units, or 1 unit + 3 days. A return visit with zero plays never counts.
    if (r.units < cfg.minUnits) return;
    if (!r.qualified && (r.units >= cfg.qualifyUnits || r.days.length >= cfg.qualifyDays)) { r.qualified = true; st.queue.push({ t: 'qualify' }); }
    if (r.qualified && !r.bonused && (r.units >= cfg.bonusUnits || r.days.length >= cfg.bonusDays)) { r.bonused = true; st.queue.push({ t: 'bonus' }); }
  }
  /** Call once when a real play unit (a finished daily run or a finished Endless run) ends. Counts only after a code was entered. */
  function recordPlayUnit() {
    if (!ready() || !st.redeem || st.redeem.state === 'rejected') return;
    try { st.redeem.units++; evaluate(); save(); sync(); } catch (e) {}
  }
  /** Call on launch; counts once per local calendar day. */
  function recordDayOpen() {
    if (!ready()) return; var d = dayKey(); if (st.lastDay === d) return;
    try {
      st.lastDay = d;
      if (st.redeem && st.redeem.state !== 'rejected' && st.redeem.days.indexOf(d) < 0) { st.redeem.days.push(d); evaluate(); }
      save(); sync();
    } catch (e) {}
  }

  // ---------- inviter rewards ----------
  function amountFor(kind) { return kind === 'B' ? cfg.rewardB : cfg.rewardA; }
  /** Applies pending inviter rewards through grantFn(amount, item) exactly once each, then marks them claimed. */
  function pullInboxAndGrant(fn) {
    fn = fn || grantFn;
    if (!ready() || !backend || typeof fn !== 'function') return Promise.resolve(0);
    return backend.fetchInbox().then(function (items) {
      var n = 0, marks = [];
      (items || []).forEach(function (it) {
        if (!it || !it.id || (it.kind !== 'A' && it.kind !== 'B')) return;
        if (!st.granted[it.id]) {
          if (it.kind === 'A' && st.grantedA >= cfg.cap) { st.granted[it.id] = 'cap'; }          // 11th invite: not paid
          else {
            var amt = amountFor(it.kind);                                                      // never trust the amount written by the other device
            st.granted[it.id] = 1; if (it.kind === 'A') st.grantedA++;
            try { fn(amt, it); } catch (e) {}
            st.notices.push({ id: it.id, kind: it.kind, amount: amt, at: nowFn().toISOString(), seen: false }); n++;
          }
          save();
        }
        marks.push(backend.markClaimed(it.id).catch(function () {}));
      });
      if (n && backend.bumpCount) marks.push(backend.bumpCount(st.grantedA).catch(function () {}));   // owner-side cache of paid invites (rules: 0..10, never decreasing)
      return Promise.all(marks).then(function () { return n; });
    });
  }

  // ---------- sync (offline queue, retried) ----------
  function fail(e) { st.lastSyncOk = false; st.lastSync = nowFn().toISOString(); save(); return false; }
  var wake = null;
  function wakeIn(ms) { if (wake) return; wake = setTimeout(function () { wake = null; sync(); }, Math.max(1000, ms)); if (wake && wake.unref) wake.unref(); }
  function runQueue() {
    var q = st.queue;
    if (!q.length) return Promise.resolve();
    var job = q[0], r = st.redeem, p, now = nowFn().getTime();
    if (job.t === 'redeem') {
      if (!r || r.state === 'rejected') { q.shift(); return runQueue(); }
      p = backend.redeem({ code: r.code }).then(function (res) {
        if (res && res.ok) { r.state = res.courtesy ? 'courtesy' : 'accepted'; r.courtesy = !!res.courtesy; r.inviterUid = res.inviterUid || ''; r.redeemedAt = now; }
        else { r.state = 'rejected'; r.reason = (res && res.reason) || 'invalid'; st.codeResult = { code: r.code, ok: false, reason: r.reason, at: nowFn().toISOString() }; st.queue = []; }
      });
    } else if (job.t === 'qualify' || job.t === 'bonus') {
      if (!r || r.state === 'rejected' || r.courtesy || !r.inviterUid) { q.shift(); save(); return runQueue(); }
      var since = job.t === 'qualify' ? r.redeemedAt : r.qualifiedAt;                       // rules: >= 60 s after the redemption / after the qualify
      if (since && now - since < cfg.minGapMs) { wakeIn(since + cfg.minGapMs - now + 500); return Promise.resolve(); }
      p = backend.transition({ kind: job.t, code: r.code, inviterUid: r.inviterUid, units: r.units, days: r.days.length, rewardA: cfg.rewardA, rewardB: cfg.rewardB }).then(function (res) {
        if (res && res.ok) { if (job.t === 'qualify') r.qualifiedAt = now; }
        else if (res && res.reason === 'capped') { r.courtesy = true; r.state = 'courtesy'; st.queue = []; }   // the inviter already has 10 paid invites: the friend is a courtesy
        else throw new Error('transition ' + (res && res.reason));                              // anything else: leave it queued and try again later
      });
    } else { q.shift(); return runQueue(); }
    return p.then(function () { if (st.queue[0] === job) st.queue.shift(); save(); return runQueue(); });
  }
  function registerPlayer(tries) {
    if (st.registered) return Promise.resolve();
    return backend.registerPlayer({ code: st.code, aliases: st.prevCodes.slice() }).then(function (res) {
      if (res && res.ok) {
        if (res.code && res.code !== st.code) { st.prevCodes.push(st.code); st.code = res.code; }                      // this anonymous account already owns a code on the server: adopt it (write-once there)
        if (res.deviceHash && res.deviceHash !== st.deviceHash) { st.deviceHash = res.deviceHash; st.deviceHashFixed = true; }
        st.registered = true; st.serverCount = res.inviteSuccessCount || st.serverCount; save(); return;
      }
      if (res && res.reason === 'code_taken' && tries < 6) { st.prevCodes.push(st.code); st.code = generateCode(); save(); return registerPlayer(tries + 1); }   // rare clash: new code, old one kept in prevCodes
      throw new Error('register');
    });
  }
  function sync() {
    if (!ready() || !backend) return Promise.resolve(false);
    if (syncing) { again = true; return syncing; }
    syncing = backend.auth().then(function (uid) { st.uid = uid || st.uid; return registerPlayer(0); }).then(runQueue).then(function () { return pullInboxAndGrant(); })
      .then(function () { st.lastSyncOk = true; st.lastSync = nowFn().toISOString(); save(); return true; }, fail)
      .then(function (v) { syncing = null; if (again) { again = false; return sync(); } return v; });
    return syncing;
  }

  // ---------- status ----------
  function status() {
    if (!ready()) return { enabled: false, code: '', pendingCode: '', successfulInvites: 0, cap: DEFAULTS.cap, inbox: [] };
    var r = st.redeem;
    return {
      enabled: true, mode: cfg.mode, code: st.code, pendingCode: st.pendingCode, successfulInvites: Math.max(st.grantedA, 0), cap: cfg.cap, inbox: st.notices.slice(),
      queued: st.queue.length, redeemed: r && r.state !== 'rejected' ? { code: r.code, state: r.state, units: r.units, days: r.days.length, qualified: r.qualified, bonused: r.bonused, courtesy: r.courtesy } : null,
      codeResult: st.codeResult, lastSyncOk: st.lastSyncOk, networked: !!backend, firstShown: st.firstShown, rewardA: cfg.rewardA, rewardB: cfg.rewardB, currency: cfg.currencyName, deviceHash: st.deviceHash
    };
  }
  function markFirstShown() { if (st) { st.firstShown = true; save(); } }
  function markNoticesSeen() { if (st) { st.notices.forEach(function (n) { n.seen = true; }); save(); } }

  var Referrals = {
    ALPHABET: ALPHABET, CODE_LEN: CODE_LEN, DEFAULTS: DEFAULTS, STORAGE_KEY: KEY, MOCK_KEY: MOCK_KEY,
    init: init, enabled: function () { return ready(); }, mode: function () { return cfg ? cfg.mode : 'off'; }, config: function () { return cfg; },
    generateCode: generateCode, normalizeCode: normalizeCode, isValidCode: isValidCode, sha256: sha256, dayKey: dayKey,
    myCode: myCode, link: link, shareText: shareText, applyCode: applyCode, setPending: setPending, confirmPending: confirmPending, dismissPending: dismissPending, ingestLaunch: ingestLaunch,
    recordPlayUnit: recordPlayUnit, recordDayOpen: recordDayOpen, pullInboxAndGrant: pullInboxAndGrant, sync: sync, status: status,
    markFirstShown: markFirstShown, referrerRead: function (set) { if (set && st) { st.referrerRead = true; save(); } return !!(st && st.referrerRead); }, markNoticesSeen: markNoticesSeen, setGrant: function (fn) { grantFn = fn; },
    _state: function () { return st; }, _setNow: function (f) { nowFn = f || function () { return new Date(); }; }, now: function () { return nowFn().getTime(); }, _setBackend: function (b) { backend = b; }, _reset: function () { cfg = null; st = null; backend = null; grantFn = null; syncing = null; again = false; }
  };
  root.KCReferrals = Referrals;
  if (typeof module !== 'undefined' && module.exports) module.exports = Referrals;
})(typeof self !== 'undefined' ? self : (typeof global !== 'undefined' ? global : this));
