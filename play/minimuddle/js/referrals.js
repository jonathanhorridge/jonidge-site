/* Jonidge invite-a-friend client module (shared spec: /workspace/referrals/SPEC.md). Optional, never required, offline-first.
 *
 * - Flag: MG_CONFIG.features.referrals (false by default). Off = no UI, no storage, no network, every call is a harmless no-op.
 * - On with no Firebase config (MG_FIREBASE_CONFIG empty) = the player's code is shown, everything queues locally, NO network call.
 * - Inviter-only rewards: Reward A when the friend has played 3 days/units (or opened the game on a 2nd day), Reward B at 10 units / 3 days.
 *   The friend gets nothing extra. Cap: 10 friends per player. The inviter's client pays its OWN configured amounts and ignores the
 *   amount written into the inbox item (a modified friend client could write anything there).
 * - The same file runs in the browser (global MG_REF) and in Node (tests). Backends: StubBackend (tests/demo), FirestoreBackend
 *   (www/js/referrals-firebase.js, loaded only when Firebase config is present). */
(function (root, factory) {
  var m = factory();
  if (typeof module === 'object' && module.exports) module.exports = m; else root.MG_REF = m;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';           // no 0/O, 1/I/L
  var CODE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;
  var GAP_MS = 65000;                                         // the rules need >= 60 s between redeem -> qualify -> bonus; 5 s skew margin
  var DAY = 86400000;

  var DEFAULTS = {
    enabled: true, gameId: 'minimuddle', slug: 'minimuddle', gameName: 'Minimuddle', packageName: 'com.jonidge.minimuddle', iosAppStoreId: '',
    currencyName: 'coins', rewardA: 40, rewardB: 100, cap: 10,
    qualifyUnits: 3, qualifyDays: 2, bonusUnits: 10, bonusDays: 3, unitsPerDay: 0,   // Minimuddle: a play unit = one finished 1P round (solo or vs computer); no daily cap (GAMES.md)
    maxAttemptsPerDay: 8, notFoundTtlDays: 7, linkBase: 'https://jonidge.com/i/', storageKey: 'minimuddle:ref:v1'
  };

  // ---------- helpers ----------
  /** Synchronous SHA-256 (hex) so the device token works everywhere (Node tests, non-secure contexts). */
  function sha256(str) {
    var s = unescape(encodeURIComponent(String(str))), b = [], i, j;
    for (i = 0; i < s.length; i++) b.push(s.charCodeAt(i));
    var K = [], H = [], primes = [], n = 2;
    while (primes.length < 64) { var pr = true; for (j = 0; j < primes.length; j++) if (n % primes[j] === 0) { pr = false; break; } if (pr) primes.push(n); n++; }
    for (i = 0; i < 64; i++) { K[i] = Math.floor((Math.cbrt(primes[i]) % 1) * 4294967296) >>> 0; if (i < 8) H[i] = Math.floor((Math.sqrt(primes[i]) % 1) * 4294967296) >>> 0; }
    var bitLen = b.length * 8; b.push(0x80); while (b.length % 64 !== 56) b.push(0);
    var hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    b.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    function rr(x, c) { return (x >>> c) | (x << (32 - c)); }
    for (var off = 0; off < b.length; off += 64) {
      var w = [];
      for (i = 0; i < 16; i++) w[i] = ((b[off + i * 4] << 24) | (b[off + i * 4 + 1] << 16) | (b[off + i * 4 + 2] << 8) | b[off + i * 4 + 3]) >>> 0;
      for (i = 16; i < 64; i++) { var s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0; }
      var a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        var S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & bb) ^ (a & c) ^ (bb & c), t2 = (S0 + mj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + bb) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0; H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H.map(function (x) { return ('00000000' + x.toString(16)).slice(-8); }).join('');
  }
  function cryptoRand() {
    try { var c = (typeof crypto !== 'undefined' && crypto.getRandomValues) ? crypto : null; if (c) return c.getRandomValues(new Uint32Array(1))[0] / 4294967296; } catch (e) {}
    return Math.random();
  }
  function genCode(rand) { var r = rand || cryptoRand, s = ''; for (var i = 0; i < 6; i++) s += ALPHABET.charAt(Math.floor(r() * ALPHABET.length) % ALPHABET.length); return s; }
  function uuid(rand) { var r = rand || cryptoRand, s = ''; for (var i = 0; i < 32; i++) s += Math.floor(r() * 16).toString(16); return s; }
  function isValidCode(c) { return typeof c === 'string' && CODE_RE.test(c); }
  /** Accepts a bare code ("ab3k9q", "AB3-K9Q"), an invite link, a Play referrer string or a pasted share text. Returns the code or null. */
  function parseInput(text) {
    if (text == null) return null; var t = String(text).trim(); if (!t) return null;
    try { t = decodeURIComponent(t); } catch (e) {}
    var m = /\/i\/[a-z0-9-]+\/([A-Za-z0-9]{6})(?![A-Za-z0-9])/i.exec(t) || /[?&]invite=([A-Za-z0-9]{6})(?![A-Za-z0-9])/i.exec(t) || /\bcode\s*[:\-]?\s*([A-Za-z0-9]{6})(?![A-Za-z0-9])/i.exec(t);
    var c = m ? m[1].toUpperCase() : t.toUpperCase().replace(/[\s-]/g, '');
    return isValidCode(c) ? c : null;
  }
  function dayKey(ms) { var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function memoryStore() { var v = null; return { read: function () { return v; }, write: function (x) { v = x; } }; }

  // ---------- the module ----------
  function create(userCfg, env) {
    var cfg = {}, k; for (k in DEFAULTS) cfg[k] = DEFAULTS[k]; for (k in (userCfg || {})) cfg[k] = userCfg[k];
    env = env || {};
    var now = env.now || function () { return Date.now(); }, rand = env.rand || cryptoRand, backend = env.backend || null, store = env.store || memoryStore();
    var online = env.online || function () { return true; }, day = env.dayKey || dayKey;
    var enabled = cfg.enabled !== false, S = null, running = null, onGrant = env.onGrant || null, listeners = [];

    function fresh() {
      var installId = uuid(rand);
      return { v: 1, installId: installId, deviceHash: sha256(cfg.gameId + installId), code: genCode(rand), retired: [], registered: false, uid: null,
        prefill: null, referrerRead: false, promptSeen: false, redeem: null, attempts: { day: '', n: 0 }, granted: {}, aGranted: 0, bGranted: 0,
        waitingItems: 0, failures: 0, nextRetryAt: 0, lastError: null, lastSync: 0 };
    }
    function load() {
      var raw = null; try { raw = store.read(); } catch (e) {}
      if (raw) { try { var o = JSON.parse(raw); if (o && o.v === 1 && isValidCode(o.code) && o.deviceHash) return o; } catch (e) {} }
      var n = fresh(); S = n; save(); return n;
    }
    function save() { try { store.write(JSON.stringify(S)); } catch (e) {} }
    function emit() { listeners.forEach(function (f) { try { f(); } catch (e) {} }); }
    if (enabled) S = load();

    var api = { enabled: enabled, cfg: cfg, ALPHABET: ALPHABET };
    function off(v) { return function () { return v; }; }
    if (!enabled) {
      ['myCode', 'shareUrl', 'shareText'].forEach(function (n) { api[n] = off(''); });
      api.applyCode = off({ ok: false, reason: 'off' }); api.ingestLaunch = off(null); api.confirmPrefill = off({ ok: false, reason: 'off' }); api.dismissPrefill = function () {};
      api.recordPlayUnit = off(false); api.recordDayOpen = off(false); api.markPromptSeen = function () {}; api.onChange = function () {}; api.setBackend = function () {}; api.setGrant = function () {};
      api.flush = function () { return Promise.resolve({ ok: false, reason: 'off' }); };
      api.pullInboxAndGrant = api.flush; api.share = function () { return Promise.resolve({ ok: false, reason: 'off' }); };
      api.status = off({ enabled: false, code: '', pendingCode: null, successfulInvites: 0, cap: cfg.cap, inbox: 0, waiting: false });
      return api;
    }

    api.myCode = function () { return S.code; };
    api.shareUrl = function () { return cfg.linkBase + cfg.slug + '/' + S.code; };
    /** Never promises anything to the friend. */
    api.shareText = function () { return 'Play ' + cfg.gameName + ' with me! Use my invite code ' + S.code + ' when you open the app, or this link: ' + api.shareUrl(); };
    api.onChange = function (f) { listeners.push(f); };
    api.setBackend = function (b) { backend = b; };
    api.setGrant = function (f) { onGrant = f; };
    api.markPromptSeen = function () { S.promptSeen = true; save(); };

    /** Queue a friend's code (typed, pasted, a link or a share text). Nothing is paid and nothing is sent until the friend has played. */
    api.applyCode = function (input) {
      var code = parseInput(input);
      if (!code) return { ok: false, reason: 'format' };
      if (code === S.code || S.retired.indexOf(code) >= 0) return { ok: false, reason: 'self' };
      if (S.redeem && S.redeem.state !== 'rejected') return { ok: false, reason: 'already', code: S.redeem.code };
      var d = day(now()); if (S.attempts.day !== d) S.attempts = { day: d, n: 0 };
      if (S.attempts.n >= cfg.maxAttemptsPerDay) return { ok: false, reason: 'rate' };
      S.attempts.n++;
      S.redeem = { code: code, state: 'queued', queuedAt: now(), redeemedAt: null, qualifiedAt: null, playUnits: 0, dayCount: 1, days: [d], unitDay: '', unitsToday: 0, reported: { u: -1, d: -1 }, reason: null };
      S.prefill = null; save(); emit();
      return { ok: true, code: code, queued: true };
    };
    /** First launch / link / Play referrer: remember a code to offer to the player, never apply it silently. */
    api.ingestLaunch = function (o) {
      o = o || {}; var code = null;
      if (o.playReferrer !== undefined && !S.referrerRead) { S.referrerRead = true; code = parseInput(o.playReferrer); }
      if (!code && o.url) code = parseInput(o.url);
      var ok = code && code !== S.code && S.retired.indexOf(code) < 0 && (!S.redeem || S.redeem.state === 'rejected');
      if (ok) S.prefill = code; save(); if (ok) emit();
      return ok ? code : null;
    };
    api.confirmPrefill = function () { if (!S.prefill) return { ok: false, reason: 'format' }; return api.applyCode(S.prefill); };
    api.dismissPrefill = function () { S.prefill = null; save(); emit(); };

    function tracking() { var r = S.redeem; return !!(r && (r.state === 'queued' || r.state === 'pending' || r.state === 'qualified')); }
    function addDay(r, d) { if (r.days.indexOf(d) < 0) { r.days.push(d); r.dayCount = r.days.length; return true; } return false; }
    /** Call once when a real play unit finishes (a collected basket, a served friend, a finished dig or build). At most one per local day. */
    api.recordPlayUnit = function () {
      if (!tracking()) return false; var r = S.redeem, d = day(now());
      if (r.unitDay !== d) { r.unitDay = d; r.unitsToday = 0; }
      if (cfg.unitsPerDay && r.unitsToday >= cfg.unitsPerDay) return false;
      r.unitsToday++; r.playUnits++; addDay(r, d); save(); emit(); return true;
    };
    /** Call once per local calendar day on launch (after the tutorial). */
    api.recordDayOpen = function () { if (!tracking()) return false; var ch = addDay(S.redeem, day(now())); if (ch) { save(); emit(); } return ch; };

    function target() {
      var r = S.redeem; if (!r) return null;
      if (r.state === 'pending') return (r.playUnits >= 1 && (r.playUnits >= cfg.qualifyUnits || r.dayCount >= cfg.qualifyDays) && now() - r.redeemedAt >= GAP_MS) ? 'qualified' : 'pending';
      if (r.state === 'qualified') return (r.playUnits >= 1 && (r.playUnits >= cfg.bonusUnits || r.dayCount >= cfg.bonusDays) && now() - r.qualifiedAt >= GAP_MS) ? 'bonused' : 'qualified';
      return r.state;
    }
    function backoff(ms) { S.nextRetryAt = now() + ms; }
    function fail(e) { S.failures++; S.lastError = String((e && (e.code || e.message)) || e); backoff(Math.min(3600000, 30000 * Math.pow(2, Math.min(S.failures, 7) - 1))); save(); emit(); return { ok: false, reason: 'offline', error: S.lastError }; }

    /** Apply pending inviter rewards. grantFn({ kind, amount, id }) must add the currency locally. Grant first, claim second; each item at most once. */
    api.pullInboxAndGrant = function (grantFn) {
      grantFn = grantFn || onGrant; if (!backend || !S.uid || !grantFn) return Promise.resolve({ ok: false, reason: 'no-backend' });
      return Promise.resolve(backend.pullInbox({ gameId: cfg.gameId, uid: S.uid })).then(function (items) {
        items = (items || []).filter(function (it) { return it && it.id && (it.kind === 'A' || it.kind === 'B'); });
        items.sort(function (x, y) { return x.kind === y.kind ? 0 : x.kind === 'A' ? -1 : 1; });
        S.waitingItems = items.length; var granted = [], chain = Promise.resolve();
        items.forEach(function (it) {
          chain = chain.then(function () {
            if (!S.granted[it.id]) {
              var amount = it.kind === 'A' ? cfg.rewardA : cfg.rewardB;              // our own numbers, never the item's
              var rid = String(it.id).replace(/_[AB]$/, ''), aKnown = S.granted[rid + '_A'] === 'A' || S.granted[rid + '_A'] === 'A-over';
              if (it.kind === 'A' && S.aGranted >= cfg.cap) S.granted[it.id] = 'A-over';          // past the cap: friend is welcome, no reward
              else if (it.kind === 'B' && (!aKnown || S.granted[rid + '_A'] === 'A-over' || S.bGranted >= cfg.cap)) S.granted[it.id] = 'B-over';
              else {
                S.granted[it.id] = it.kind; if (it.kind === 'A') S.aGranted++; else S.bGranted++; save();
                try { grantFn({ kind: it.kind, amount: amount, id: it.id, currency: cfg.currencyName }); } catch (e) {}
                granted.push({ kind: it.kind, amount: amount, id: it.id });
              }
              save();
            }
            return Promise.resolve(backend.claim({ gameId: cfg.gameId, uid: S.uid, id: it.id })).then(function () { S.waitingItems = Math.max(0, S.waitingItems - 1); save(); }, function () { /* claim again next time */ });
          });
        });
        return chain.then(function () { save(); emit(); return { ok: true, granted: granted }; });
      });
    };

    /** Runs everything that is waiting: sign in, register the code, submit a queued friend's code, report progress, pull rewards.
     *  Never throws; offline or errors back off (30 s doubling up to 1 h). Play never waits on this. */
    api.flush = function (opts) {
      opts = opts || {};
      if (!backend) return Promise.resolve({ ok: false, reason: 'no-backend' });
      if (running) return running;
      if (!opts.force && now() < S.nextRetryAt) return Promise.resolve({ ok: false, reason: 'backoff' });
      if (!online()) return Promise.resolve({ ok: false, reason: 'offline' });
      running = (function () {
        var step = Promise.resolve();
        step = step.then(function () { return S.uid || backend.signIn().then(function (uid) { S.uid = uid; save(); return uid; }); });
        step = step.then(function () {                                        // register our code (retry with a new code on a clash)
          if (S.registered) return;
          var tries = 0;
          function attempt() {
            return backend.register({ gameId: cfg.gameId, uid: S.uid, code: S.code, deviceHash: S.deviceHash }).then(function (res) {
              if (res && res.ok) { S.registered = true; save(); return; }
              if (res && res.reason === 'clash' && ++tries < 6) { S.retired.push(S.code); S.code = genCode(rand); save(); emit(); return attempt(); }
              var err = new Error((res && res.reason) || 'register'); err.code = 'unavailable'; throw err;
            });
          }
          return attempt();
        });
        step = step.then(function () {                                        // submit the friend's code we queued
          var r = S.redeem; if (!r || r.state !== 'queued') return;
          return backend.redeem({ gameId: cfg.gameId, uid: S.uid, deviceHash: S.deviceHash, code: r.code, myCode: S.code }).then(function (res) {
            if (res && res.ok) { r.state = 'pending'; r.redeemedAt = now(); r.reported = { u: -1, d: -1 }; }
            else if (res && res.reason === 'not_found') { if (now() - r.queuedAt > cfg.notFoundTtlDays * DAY) { r.state = 'rejected'; r.reason = 'invalid'; } else backoff(30 * 60000); }
            else { r.state = 'rejected'; r.reason = (res && res.reason) || 'invalid'; }
            save();
          });
        });
        step = step.then(function () {                                        // report the friend's progress; at most qualify then (later) bonus
          var r = S.redeem; if (!r || (r.state !== 'pending' && r.state !== 'qualified')) return;
          var guard = 0;
          function next() {
            var tg = target(); if (guard++ > 2 || !tg) return;
            var changed = r.reported.u !== r.playUnits || r.reported.d !== r.dayCount;
            if (!changed && tg === r.state) return;
            return backend.sync({ gameId: cfg.gameId, uid: S.uid, deviceHash: S.deviceHash, code: r.code, playUnits: r.playUnits, dayCount: r.dayCount, from: r.state, target: tg,
              rewardA: cfg.rewardA, rewardB: cfg.rewardB, currency: cfg.currencyName }).then(function (res) {
              var before = r.state; r.reported = { u: r.playUnits, d: r.dayCount };
              if (res && res.state === 'qualified' && r.state === 'pending') { r.state = 'qualified'; r.qualifiedAt = now(); }
              else if (res && res.state === 'bonused') r.state = 'bonused';
              else if (res && res.state === 'rejected') { r.state = 'rejected'; r.reason = res.reason || 'cap'; }
              save(); if (r.state !== before && r.state !== 'rejected') return next();
            });
          }
          return next();
        });
        step = step.then(function () { return onGrant ? api.pullInboxAndGrant(onGrant) : null; });
        return step.then(function () { S.failures = 0; S.lastError = null; S.lastSync = now(); save(); emit(); return { ok: true }; }, fail).then(function (r) { running = null; return r; });
      })();
      return running;
    };

    api.status = function () {
      var r = S.redeem, queued = !S.registered || !!(r && (r.state === 'queued' || ((r.state === 'pending' || r.state === 'qualified') && (r.reported.u !== r.playUnits || r.reported.d !== r.dayCount))));
      return { enabled: true, code: S.code, pendingCode: S.prefill || (r && r.state === 'queued' ? r.code : null), prefill: S.prefill, redeem: r ? { code: r.code, state: r.state, reason: r.reason, playUnits: r.playUnits, dayCount: r.dayCount } : null,
        successfulInvites: S.aGranted, bonusInvites: S.bGranted, cap: cfg.cap, inbox: S.waitingItems, waiting: queued, hasBackend: !!backend, online: online(), lastError: S.lastError, promptSeen: S.promptSeen, referrerRead: S.referrerRead,
        uid: S.uid, registered: S.registered, nextRetryAt: S.nextRetryAt, deviceHash: S.deviceHash };
    };

    /** System share sheet only. p = { nativeShare(opts), webShare(opts), copy(text) }. One person, one channel, chosen by the player. */
    api.share = function (p) {
      p = p || {}; var o = { title: 'Invite a friend', text: api.shareText(), dialogTitle: 'Invite a friend' };   // the text already carries the link: one copy of it, not two
      function viaCopy() { return Promise.resolve(p.copy ? p.copy(o.text) : false).then(function (ok) { return { ok: !!ok, via: 'copy', text: o.text }; }, function () { return { ok: false, via: 'copy', text: o.text }; }); }
      if (p.nativeShare) return Promise.resolve(p.nativeShare({ title: o.title, text: o.text, dialogTitle: o.dialogTitle })).then(function () { return { ok: true, via: 'native' }; }, function (e) { return /cancel|dismiss/i.test(String(e && e.message)) ? { ok: false, cancelled: true, via: 'native' } : viaCopy(); });
      if (p.webShare) return Promise.resolve(p.webShare({ title: o.title, text: o.text })).then(function () { return { ok: true, via: 'web' }; }, function (e) { return (e && e.name === 'AbortError') ? { ok: false, cancelled: true, via: 'web' } : viaCopy(); });
      return viaCopy();
    };
    api._state = function () { return S; };
    return api;
  }

  // ---------- stub backend: an in-memory copy of the server rules (tests, demo) ----------
  function createStubServer(opts) {
    opts = opts || {};
    return { now: opts.now || function () { return Date.now(); }, online: true, seq: 0, players: {}, codes: {}, devices: {}, redemptions: {}, inboxes: {}, calls: [] };
  }
  function StubBackend(server) {
    var uid = null;
    function gate(name) { server.calls.push(name); if (!server.online) { var e = new Error('offline'); e.code = 'offline'; throw e; } }
    function ok(v) { return Promise.resolve(v); }
    function wrap(name, fn) { return function (a) { try { gate(name); return ok(fn(a)); } catch (e) { return Promise.reject(e); } }; }
    return {
      signIn: wrap('signIn', function () { if (!uid) uid = 'stub' + ('000000000' + (++server.seq)).slice(-10); return uid; }),
      register: wrap('register', function (a) {
        var ck = a.gameId + '_' + a.code, dk = a.gameId + '_' + a.deviceHash;
        if (server.devices[dk] && server.devices[dk].uid !== a.uid) return { ok: false, reason: 'device_exists' };
        if (server.codes[ck] && server.codes[ck].ownerUid !== a.uid) return { ok: false, reason: 'clash' };
        if (!server.codes[ck]) server.codes[ck] = { gameId: a.gameId, code: a.code, ownerUid: a.uid, successCount: 0, bonusCount: 0, createdAt: server.now() };
        if (!server.devices[dk]) server.devices[dk] = { uid: a.uid, redeemedCode: null };
        server.players[a.gameId + '_' + a.uid] = { code: a.code, deviceHash: a.deviceHash, uid: a.uid, redeemedCode: null };
        return { ok: true };
      }),
      redeem: wrap('redeem', function (a) {
        var c = server.codes[a.gameId + '_' + a.code]; if (!c) return { ok: false, reason: 'not_found' };
        var dk = a.gameId + '_' + a.deviceHash, dev = server.devices[dk], pl = server.players[a.gameId + '_' + a.uid];
        if (c.ownerUid === a.uid || (pl && pl.code === a.code)) return { ok: false, reason: 'self' };
        if ((dev && dev.redeemedCode) || server.redemptions[dk] || (pl && pl.redeemedCode)) return { ok: false, reason: 'device_used' };
        if (c.successCount >= 10) return { ok: false, reason: 'cap' };
        dev.redeemedCode = a.code; pl.redeemedCode = a.code;
        server.redemptions[dk] = { gameId: a.gameId, code: a.code, inviteeUid: a.uid, inviteeDeviceHash: a.deviceHash, inviterUid: c.ownerUid, state: 'pending', createdAt: server.now(), qualifiedAt: null, bonusedAt: null, playUnits: 0, dayCount: 0 };
        return { ok: true };
      }),
      sync: wrap('sync', function (a) {
        var dk = a.gameId + '_' + a.deviceHash, r = server.redemptions[dk]; if (!r || r.inviteeUid !== a.uid) return { state: 'rejected', reason: 'invalid' };
        r.playUnits = Math.max(r.playUnits, a.playUnits); r.dayCount = Math.max(r.dayCount, a.dayCount);
        var c = server.codes[a.gameId + '_' + r.code], inboxKey = a.gameId + '_' + r.inviterUid;
        var ib = function () { return server.inboxes[inboxKey] = server.inboxes[inboxKey] || {}; };
        if (a.target === 'qualified' && r.state === 'pending' && server.now() - r.createdAt >= 60000 && r.playUnits >= 1 && (r.playUnits >= 3 || r.dayCount >= 2)) {
          if (c.successCount >= 10) return { state: 'rejected', reason: 'cap' };
          c.successCount++; r.state = 'qualified'; r.qualifiedAt = server.now();
          ib()[dk + '_A'] = { id: dk + '_A', kind: 'A', amount: a.rewardA, currency: a.currency, claimed: false, inviteeUid: a.uid };
        } else if (a.target === 'bonused' && r.state === 'qualified' && server.now() - r.qualifiedAt >= 60000 && r.playUnits >= 1 && (r.playUnits >= 10 || r.dayCount >= 3)) {
          c.bonusCount++; r.state = 'bonused'; r.bonusedAt = server.now();
          ib()[dk + '_B'] = { id: dk + '_B', kind: 'B', amount: a.rewardB, currency: a.currency, claimed: false, inviteeUid: a.uid };
        }
        return { state: r.state };
      }),
      pullInbox: wrap('pullInbox', function (a) { var ib = server.inboxes[a.gameId + '_' + a.uid] || {}; return Object.keys(ib).map(function (k) { return ib[k]; }).filter(function (i) { return !i.claimed; }).map(function (i) { return { id: i.id, kind: i.kind, amount: i.amount, currency: i.currency }; }); }),
      claim: wrap('claim', function (a) { var ib = server.inboxes[a.gameId + '_' + a.uid] || {}; if (ib[a.id]) ib[a.id].claimed = true; return { ok: true }; })
    };
  }

  /** Real backend only when Firebase web config is present; otherwise null (local-only mode, no network at all). */
  function backendFromConfig(fbConfig, g) {
    g = g || (typeof self !== 'undefined' ? self : {});
    if (!fbConfig || !fbConfig.apiKey || !fbConfig.projectId) return null;
    if (g.MG_REF_TEST_MODE || g.MG_TEST_MODE || (g.navigator && g.navigator.webdriver)) return null;   // test guard: tests/screenshots never reach the live project
    return g.MG_REF_FIREBASE ? g.MG_REF_FIREBASE.create(fbConfig) : null;
  }

  var singleton = null;
  var MG_REF = { create: create, init: function (c, e) { singleton = create(c, e); return singleton; }, instance: function () { return singleton; },
    createStubServer: createStubServer, StubBackend: StubBackend, backendFromConfig: backendFromConfig,
    genCode: genCode, isValidCode: isValidCode, parseInput: parseInput, sha256: sha256, dayKey: dayKey, ALPHABET: ALPHABET, GAP_MS: GAP_MS, DEFAULTS: DEFAULTS };
  ['myCode', 'shareText', 'shareUrl', 'applyCode', 'ingestLaunch', 'recordPlayUnit', 'recordDayOpen', 'pullInboxAndGrant', 'status', 'flush'].forEach(function (n) { MG_REF[n] = function () { return singleton ? singleton[n].apply(singleton, arguments) : (n === 'status' ? { enabled: false } : undefined); }; });
  return MG_REF;
});
