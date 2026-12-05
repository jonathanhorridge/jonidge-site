/* Invite-a-friend (referrals), client side. Shared Jonidge design: /workspace/referrals/SPEC.md (5 Dec 2026).
 * Pure logic, no DOM: works in Node (tests), the web build and the Capacitor app. UI lives in js/referrals-ui.js.
 *
 * - Master switch SUNPLOP_CONFIG.referrals.enabled (default false). Off = completely inert: no UI, no queue, no network.
 * - On with backend 'stub' (default) = local only: code shown, everything queued, no network calls.
 *   backend 'firestore' = js/referrals-firestore.js (Firestore REST + anonymous auth, no SDK), created by app.js only when on.
 * - Milestones match firestore.rules exactly: A = 3 plays OR (1 play + day-2 open); B = 10 plays OR (1 play + 3 days);
 *   both need playUnits >= 1 (raid floor) and >= 60 s after the previous step (redeem -> A -> B).
 * - Only the INVITER is rewarded (Reward A after the friend qualifies, Reward B at the bonus milestone), in Rays,
 *   at most `cap` friends. The friend gets nothing extra for installing or entering a code (App Review 3.2.2 / 5.6.3).
 * - Offline first: code registration, redeem, qualify/bonus events and inbox claims are queued and flushed later.
 * - Data: a random install id, a one-way device hash, codes, counters. No names, emails, contacts or ad ids. */
(function (root) {
  'use strict';
  var ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // no 0/O, 1/I/L
  var CODE_RE = /^[2-9ABCDEFGHJKMNP-Z]{6}$/;
  var DEFAULTS = { enabled: false, backend: 'stub', gameId: 'sunplop', slug: 'sunplop', linkBase: 'https://jonidge.com/i/',
    packageName: 'com.sunplop.game', iosAppStoreId: '', currencyName: 'Rays', rewardA: 50, rewardB: 150, cap: 10,
    qualifyUnits: 3, qualifyDays: 2, bonusUnits: 10, bonusDays: 3, minUnits: 1, maxAttemptsPerDay: 8 };
  // Firestore rules (firestore.rules, "raid floor"): every milestone needs playUnits >= 1, and at least 60 s between
  // redeem -> qualify and qualify -> bonus. The client waits a little longer so it does not waste denied writes.
  var MIN_GAP_MS = 60000, GAP_MARGIN_MS = 5000, MAX_TRIES = 5;

  // ---------- SHA-256 (sync, small; crypto.subtle is async and missing on some WebViews) ----------
  function sha256(str) {
    var K = [], H = [], i, j, isP = function (n) { for (var f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; };
    for (i = 2, j = 0; j < 64; i++) if (isP(i)) { if (j < 8) H[j] = (Math.pow(i, 1 / 2) * 4294967296) | 0; K[j++] = (Math.pow(i, 1 / 3) * 4294967296) | 0; }
    var bytes = unescape(encodeURIComponent(str)), l = bytes.length, words = [];
    for (i = 0; i < l; i++) words[i >> 2] |= bytes.charCodeAt(i) << ((3 - i % 4) * 8);
    words[l >> 2] |= 0x80 << ((3 - l % 4) * 8);
    words[((l + 8) >> 6 << 4) + 15] = l * 8;
    for (i = 0; i < words.length; i++) words[i] = words[i] | 0;
    var r = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (j = 0; j < words.length; j += 16) {
      var w = words.slice(j, j + 16), a = H.slice(0);
      for (i = 0; i < 64; i++) {
        if (i >= 16) { var w15 = w[i - 15], w2 = w[i - 2];
          w[i] = (w[i - 16] + (r(w15, 7) ^ r(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (r(w2, 17) ^ r(w2, 19) ^ (w2 >>> 10))) | 0; }
        var e = a[4], t1 = (a[7] + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & a[5]) ^ (~e & a[6])) + K[i] + (w[i] | 0)) | 0;
        var b = a[0], t2 = ((r(b, 2) ^ r(b, 13) ^ r(b, 22)) + ((b & a[1]) ^ (b & a[2]) ^ (a[1] & a[2]))) | 0;
        a = [(t1 + t2) | 0].concat(a); a[4] = (a[4] + t1) | 0; a.length = 8;
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + a[i]) | 0;
    }
    return H.map(function (h) { return ('00000000' + (h >>> 0).toString(16)).slice(-8); }).join('');
  }

  function randomInts(n, max) {
    var out = [], c = root.crypto || (typeof require === 'function' ? (function () { try { return require('crypto').webcrypto; } catch (e) { return null; } })() : null);
    if (c && c.getRandomValues) { var a = new Uint32Array(n); c.getRandomValues(a); for (var i = 0; i < n; i++) out.push(a[i] % max); }
    else for (var k = 0; k < n; k++) out.push(Math.floor(Math.random() * max));
    return out;
  }
  function newCode() { return randomInts(6, ALPHABET.length).map(function (i) { return ALPHABET[i]; }).join(''); }
  function uuid() { return randomInts(16, 256).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function normalize(code) { return String(code == null ? '' : code).toUpperCase().replace(/[\s\-]/g, ''); }
  function isCode(code) { return CODE_RE.test(code); }

  /** Code from an invite link (https://jonidge.com/i/<slug>/<CODE>, or ?invite=CODE) or a Play install-referrer string. */
  function parseInvite(text, slug) {
    if (!text) return null;
    var s = String(text), m;
    try { s = decodeURIComponent(s); } catch (e) {}
    if ((m = new RegExp('/i/' + slug + '/([A-Za-z0-9]{6})(?:[/?#]|$)').exec(s))) return isCode(normalize(m[1])) ? normalize(m[1]) : null;
    if ((m = /(?:^|[?&#])invite=([A-Za-z0-9]{6})(?:&|$)/.exec(s))) return isCode(normalize(m[1])) ? normalize(m[1]) : null;
    return null;
  }

  /** Backend used while no Firebase project exists: never touches the network, so everything stays queued. */
  var stubBackend = { name: 'stub', available: false };

  // ---------- module ----------
  var C = null, S = null, persist = function () {}, backend = stubBackend, now = function () { return Date.now(); }, flushing = null, later = null, timer = null;
  function on() { return !!(C && C.enabled); }
  function save() { try { persist(); } catch (e) {} }
  function dayKey(d) { d = d || new Date(now()); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function queue(item) { S.queue.push(item); save(); }

  function init(opts) {
    opts = opts || {};
    C = Object.assign({}, DEFAULTS, opts.config || {});
    S = opts.state || {}; persist = opts.persist || function () {}; now = opts.now || function () { return Date.now(); };
    backend = opts.backend || stubBackend; flushing = null;
    later = opts.schedule !== undefined ? opts.schedule : function (fn, ms) { var t = setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; };
    if (timer) { try { clearTimeout(timer); } catch (e) {} timer = null; }
    if (!on()) return api;   // off: do not even create a code or touch the save
    if (!S.v) Object.assign(S, { v: 1, installId: null, deviceHash: null, code: null, oldCodes: [], codeRegistered: false,
      prefill: null, prefillSource: null, promptDone: false, redeemedCode: null, redeemState: null, redeemReason: null,
      units: 0, days: [], qualified: false, bonused: false, queue: [], attempts: { date: '', n: 0 }, granted: {}, paid: {},
      referrerRead: false, serverCount: 0, redeemedAt: null, qualifiedAt: null });
    if (!S.installId) S.installId = uuid();
    if (!S.deviceHash) S.deviceHash = sha256(C.gameId + ':' + S.installId);
    if (!S.code) { S.code = newCode(); S.queue.push({ op: 'register', code: S.code }); }
    save();
    return api;
  }

  function myCode() { return on() ? S.code : null; }
  function link(code) { return C.linkBase.replace(/\/?$/, '/') + C.slug + '/' + (code || S.code); }

  /** Friend's code typed or confirmed by the player. Never required; a calm reason on failure. */
  function applyCode(raw) {
    if (!on()) return { ok: false, reason: 'off' };
    var t = dayKey(); if (S.attempts.date !== t) S.attempts = { date: t, n: 0 };
    if (S.redeemedCode && S.redeemState !== 'rejected') return { ok: false, reason: 'already' };
    if (S.redeemState === 'rejected' && S.redeemReason === 'device') return { ok: false, reason: 'already' };
    if (S.attempts.n >= C.maxAttemptsPerDay) return { ok: false, reason: 'rate' };
    S.attempts.n++; save();
    var code = normalize(raw);
    if (!isCode(code)) return { ok: false, reason: 'format' };
    if (code === S.code || S.oldCodes.indexOf(code) >= 0) return { ok: false, reason: 'own' };
    // play counters start at code entry, so entering a code alone never qualifies anyone
    Object.assign(S, { redeemedCode: code, redeemState: 'queued', redeemReason: null, units: 0, days: [dayKey()], qualified: false, bonused: false,
      prefill: null, promptDone: true, redeemedAt: null, qualifiedAt: null });
    S.queue = S.queue.filter(function (q) { return q.op !== 'redeem' && q.op !== 'qualify' && q.op !== 'bonus'; });
    queue({ op: 'redeem', code: code });
    return { ok: true, code: code };
  }

  /** Pre-fill from an App Link / Universal Link URL or the Play install referrer. Returns the code or null (never applies it). */
  function ingestLaunch(src) {
    if (!on() || !src) return null;
    var code = parseInvite(src.url, C.slug) || parseInvite(src.playReferrer, C.slug);
    if (src.playReferrer !== undefined) S.referrerRead = true;
    if (!code || code === S.code || S.oldCodes.indexOf(code) >= 0 || (S.redeemedCode && S.redeemState !== 'rejected')) { save(); return null; }
    S.prefill = code; S.prefillSource = src.url ? 'link' : 'referrer'; save();
    return code;
  }
  function dismissPrompt() { if (!on()) return; S.promptDone = true; save(); }

  /** Same test as firestore.rules: A = playUnits >= 1 and (3 plays or a 2nd-day open); B = playUnits >= 1 and (10 plays or 3 days).
   *  Days are distinct local calendar days since the code was entered (the entry day is day 1). */
  function meets(units, days, kind) {
    if (units < C.minUnits) return false;
    return kind === 'A' ? (units >= C.qualifyUnits || days >= C.qualifyDays) : (units >= C.bonusUnits || days >= C.bonusDays);
  }
  function checkMilestones() {
    if (!S.redeemedCode || S.redeemState === 'rejected') return;
    if (!S.qualified && meets(S.units, S.days.length, 'A')) { S.qualified = true; queue({ op: 'qualify' }); }
    if (S.qualified && !S.bonused && meets(S.units, S.days.length, 'B')) { S.bonused = true; queue({ op: 'bonus' }); }
  }
  /** One real play unit finished (Sunplop: a solved Daily Sun, or a completed or honestly skipped level). */
  function recordPlayUnit() { if (!on() || !S.redeemedCode) return; S.units++; save(); checkMilestones(); }
  /** Once per local calendar day on launch / day change. */
  function recordDayOpen(k) {
    if (!on() || !S.redeemedCode) return; k = k || dayKey();
    if (S.days.indexOf(k) < 0) { S.days.push(k); if (S.days.length > 5) S.days = S.days.slice(-5); save(); }
    checkMilestones();
  }

  function paidCount() { return Object.keys(S.paid).length; }

  /** Send queued work in order. Stops at the first item that cannot be sent yet (offline / quota / too early); it stays queued.
   *  Permanent refusals are dropped with a calm local state; unexplained refusals are retried up to MAX_TRIES times. */
  function flush() {
    if (!on() || !backend.available) return Promise.resolve({ sent: 0, left: on() ? S.queue.length : 0 });
    if (flushing) return flushing;
    var sent = 0;
    function wait(at) { if (later && !timer) timer = later(function () { timer = null; flush(); }, Math.max(1000, at - now())); return 'stop'; }
    function step() {
      var q = S.queue[0]; if (!q) return Promise.resolve();
      var counts = { playUnits: Math.min(10000, S.units || 0), dayCount: Math.min(10000, (S.days || []).length) };
      if (q.op === 'qualify' && S.redeemedAt && now() < S.redeemedAt + MIN_GAP_MS + GAP_MARGIN_MS) return Promise.resolve(wait(S.redeemedAt + MIN_GAP_MS + GAP_MARGIN_MS));
      if (q.op === 'bonus' && S.qualifiedAt && now() < S.qualifiedAt + MIN_GAP_MS + GAP_MARGIN_MS) return Promise.resolve(wait(S.qualifiedAt + MIN_GAP_MS + GAP_MARGIN_MS));
      var p;
      if (q.op === 'register') p = backend.registerCode({ code: q.code, deviceHash: S.deviceHash });
      else if (q.op === 'redeem') p = backend.redeem({ code: q.code, deviceHash: S.deviceHash });
      else if (q.op === 'qualify') p = backend.advance(Object.assign({ deviceHash: S.deviceHash, to: 'qualified', amount: C.rewardA, currency: C.currencyName }, counts));
      else if (q.op === 'bonus') p = backend.advance(Object.assign({ deviceHash: S.deviceHash, to: 'bonused', amount: C.rewardB, currency: C.currencyName }, counts));
      else if (q.op === 'claim') p = backend.markClaimed({ id: q.id });
      else p = Promise.resolve({ ok: true });
      return Promise.resolve(p).then(function (r) {
        r = r || {};
        if (r.offline) return 'stop';
        if (r.retryAt) return wait(r.retryAt);
        var drop = true;
        if (q.op === 'register') {
          if (r.ok) S.codeRegistered = true;
          else if (r.reason === 'taken') { S.oldCodes.push(S.code); S.code = newCode(); S.queue.splice(1, 0, { op: 'register', code: S.code }); }
          else drop = false;
        } else if (q.op === 'redeem') {
          if (r.ok) { S.redeemState = 'pending'; S.redeemedAt = now(); }
          else if (/^(unknown|self|device|full)$/.test(r.reason || '')) {
            S.redeemState = 'rejected'; S.redeemReason = r.reason;
            S.queue = S.queue.filter(function (x) { return x.op !== 'qualify' && x.op !== 'bonus'; });
            if (r.reason !== 'device') S.redeemedCode = null;   // typo / own / full code: the player may try another one
          } else drop = false;
        } else if (q.op === 'qualify' || q.op === 'bonus') {
          if (r.ok) { if (q.op === 'qualify') S.qualifiedAt = now(); }
          else if (r.reason !== 'cap' && r.reason !== 'gone') drop = false;   // cap: friend keeps playing, inviter not paid
        } else if (q.op === 'claim' && !r.ok && r.reason !== 'gone') drop = false;
        if (!drop) { q.tries = (q.tries || 0) + 1; q.lastReason = r.reason || 'error'; if (q.tries < MAX_TRIES) { save(); return 'stop'; } }
        S.queue.shift(); sent++; save();
        return step();
      }, function () { return 'stop'; });
    }
    flushing = step().then(function () { flushing = null; return { sent: sent, left: S.queue.length }; }, function () { flushing = null; return { sent: sent, left: S.queue.length }; });
    return flushing;
  }

  /** Inviter side: add rewards waiting in the inbox (each item once), then queue the "claimed" mark.
   *  grantFn(amount, item) adds Rays to the wallet. Resolves with the list of granted items. */
  function pullInboxAndGrant(grantFn) {
    if (!on() || !backend.available) return Promise.resolve([]);
    return Promise.resolve(backend.fetchInbox()).then(function (r) {
      if (!r || r.offline) return [];
      if (typeof r.successCount === 'number') S.serverCount = r.successCount;
      var out = [];
      (r.items || []).forEach(function (it) {
        if (!it || S.granted[it.id]) return;
        var rid = it.redemptionId, kind = it.kind, amount = 0;
        if (kind === 'A' && !S.paid[rid] && paidCount() < C.cap) { S.paid[rid] = 'A'; amount = C.rewardA; }
        else if (kind === 'B' && S.paid[rid] === 'A') { S.paid[rid] = 'AB'; amount = C.rewardB; }
        S.granted[it.id] = amount ? 'granted' : 'skipped';   // skipped: over the cap, duplicate, or B without A
        S.queue.push({ op: 'claim', id: it.id });
        if (amount) { grantFn(amount, it); out.push({ id: it.id, kind: kind, amount: amount }); }
      });
      save();
      return flush().then(function () { return out; });
    }, function () { return []; });
  }

  function status() {
    if (!on()) return { enabled: false };
    return { enabled: true, code: S.code, link: link(), pendingCode: S.redeemState === 'queued' ? S.redeemedCode : null,
      redeemedCode: S.redeemedCode, redeemState: S.redeemState, redeemReason: S.redeemReason, prefill: S.prefill,
      successfulInvites: Math.min(C.cap, Math.max(paidCount(), S.serverCount || 0)), cap: C.cap, queued: S.queue.length,
      online: !!backend.available, rewardA: C.rewardA, rewardB: C.rewardB };
  }

  // ---------- in-memory backend: mirrors firestore.rules (raid floor, 60 s gaps, cap 10); tests and local demos only ----------
  function memoryServer(clock) { return { online: true, codes: {}, devices: {}, redemptions: {}, players: {}, inboxes: {}, now: clock || function () { return Date.now(); } }; }
  function memoryBackend(srv, uid, gameId) {
    gameId = gameId || 'sunplop';
    var off = function () { return srv.online ? null : Promise.resolve({ offline: true }); };
    var key = function (x) { return gameId + '_' + x; };
    return { name: 'memory', available: true, uid: uid,
      registerCode: function (o) { return off() || Promise.resolve((function () {
        var c = srv.codes[key(o.code)]; if (c && c.ownerUid !== uid) return { ok: false, reason: 'taken' };
        if (!c && srv.devices[key(o.deviceHash)] && srv.devices[key(o.deviceHash)].uid !== uid) return { ok: false, reason: 'denied' };
        srv.devices[key(o.deviceHash)] = srv.devices[key(o.deviceHash)] || { uid: uid, redeemedCode: null };
        srv.codes[key(o.code)] = c || { code: o.code, ownerUid: uid, successCount: 0, bonusCount: 0 };
        srv.players[key(uid)] = srv.players[key(uid)] || { uid: uid, code: o.code, deviceHash: o.deviceHash, inviteSuccessCount: 0, redeemedCode: null };
        return { ok: true }; })()); },
      redeem: function (o) { return off() || Promise.resolve((function () {
        var c = srv.codes[key(o.code)]; if (!c) return { ok: false, reason: 'unknown' };
        var me = srv.players[key(uid)]; if (!me) return { ok: false, reason: 'denied' };   // rules: own player doc must exist
        if (c.ownerUid === uid || me.code === o.code) return { ok: false, reason: 'self' };
        var owner = srv.players[key(c.ownerUid)]; if (owner && owner.deviceHash === o.deviceHash) return { ok: false, reason: 'self' };
        var dev = srv.devices[key(o.deviceHash)];
        if ((dev && dev.redeemedCode) || srv.redemptions[key(o.deviceHash)] || me.redeemedCode) return { ok: false, reason: 'device' };
        if (c.successCount >= 10) return { ok: false, reason: 'full' };
        srv.devices[key(o.deviceHash)] = { uid: uid, redeemedCode: o.code }; me.redeemedCode = o.code;
        srv.redemptions[key(o.deviceHash)] = { code: o.code, inviteeUid: uid, inviteeDeviceHash: o.deviceHash, inviterUid: c.ownerUid, state: 'pending',
          createdAt: srv.now(), qualifiedAt: null, bonusedAt: null, playUnits: 0, dayCount: 0 };
        return { ok: true }; })()); },
      advance: function (o) { return off() || Promise.resolve((function () {
        var id = key(o.deviceHash), r = srv.redemptions[id]; if (!r || r.inviteeUid !== uid) return { ok: false, reason: 'gone' };
        var t = srv.now(), pu = o.playUnits | 0, dc = o.dayCount | 0;
        if (pu < r.playUnits || dc < r.dayCount) return { ok: false, reason: 'denied' };   // counters only grow
        var c = srv.codes[key(r.code)], inv = srv.players[key(r.inviterUid)] || { inviteSuccessCount: 0 };
        var box = srv.inboxes[key(r.inviterUid)] = srv.inboxes[key(r.inviterUid)] || {};
        if (o.to === 'qualified') {
          if (r.state !== 'pending') return { ok: true };   // already done (idempotent)
          if (t < r.createdAt + 60000) return { ok: false, reason: 'early', retryAt: r.createdAt + 60000 + 5000 };
          if (!(pu >= 1 && (pu >= 3 || dc >= 2))) return { ok: false, reason: 'denied' };   // raid floor
          if (c.successCount >= 10) return { ok: false, reason: 'cap' };
          Object.assign(r, { state: 'qualified', qualifiedAt: t, playUnits: pu, dayCount: dc }); c.successCount++; inv.inviteSuccessCount = Math.min(10, (inv.inviteSuccessCount || 0) + 1);
          box[id + '_A'] = { id: id + '_A', kind: 'A', amount: o.amount, redemptionId: id, claimed: false };
        } else if (o.to === 'bonused') {
          if (r.state === 'bonused') return { ok: true };
          if (r.state !== 'qualified') return { ok: false, reason: 'denied' };
          if (t < r.qualifiedAt + 60000) return { ok: false, reason: 'early', retryAt: r.qualifiedAt + 60000 + 5000 };
          if (!(pu >= 1 && (pu >= 10 || dc >= 3))) return { ok: false, reason: 'denied' };
          if (c.bonusCount + 1 > c.successCount) return { ok: false, reason: 'denied' };
          Object.assign(r, { state: 'bonused', bonusedAt: t, playUnits: pu, dayCount: dc }); c.bonusCount++;
          box[id + '_B'] = { id: id + '_B', kind: 'B', amount: o.amount, redemptionId: id, claimed: false };
        }
        return { ok: true }; })()); },
      fetchInbox: function () { return off() || Promise.resolve((function () {
        var box = srv.inboxes[key(uid)] || {}, p = srv.players[key(uid)], c = p && srv.codes[key(p.code)];
        return { items: Object.keys(box).map(function (k) { return box[k]; }).filter(function (i) { return !i.claimed; }), successCount: c ? c.successCount : 0 }; })()); },
      markClaimed: function (o) { return off() || Promise.resolve((function () {
        var box = srv.inboxes[key(uid)] || {}, it = box[o.id]; if (!it) return { ok: false, reason: 'gone' };
        var r = srv.redemptions[it.redemptionId], due = r && (it.kind === 'A' ? (r.state === 'qualified' || r.state === 'bonused') : r.state === 'bonused');
        if (!due) return { ok: false, reason: 'denied' };
        it.claimed = true; return { ok: true }; })()); }
    };
  }

  var api = { init: init, enabled: on, myCode: myCode, link: function (c) { return on() ? link(c) : null; }, applyCode: applyCode,
    ingestLaunch: ingestLaunch, dismissPrompt: dismissPrompt, recordPlayUnit: recordPlayUnit, recordDayOpen: recordDayOpen,
    flush: flush, pullInboxAndGrant: pullInboxAndGrant, status: status, state: function () { return S; },
    _: { sha256: sha256, newCode: newCode, normalize: normalize, isCode: isCode, parseInvite: parseInvite, meets: function (u, d, k) { return meets(u, d, k); }, ALPHABET: ALPHABET, DEFAULTS: DEFAULTS, MIN_GAP_MS: MIN_GAP_MS },
    stubBackend: stubBackend, memoryServer: memoryServer, memoryBackend: memoryBackend };
  root.Referrals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);
