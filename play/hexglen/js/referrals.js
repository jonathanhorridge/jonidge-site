/* Hexglen invite-a-friend client (optional, off by default: config.flags.referrals). Implements the shared Jonidge spec
   /workspace/referrals/SPEC.md. Plain JS, no network code of its own: all server talk goes through a backend object (see
   referrals-backend.js: a local stub for development/tests, a Firestore REST adapter used only when the flag is on, or
   "none" = queue everything and skip the network).
   Hexglen has no coins, so rewards are exclusive village DECORATIONS (Reward A = 1, Reward B = 3), granted by the app through a
   grantFn. Nothing here touches the puzzle, seed, score or leaderboard.
   Rules enforced on the client (the server rules repeat them): no self-invite, one redemption per device, 8 code tries a day,
   inviter-only rewards, rewards only after the friend has played (never on install or code entry alone), cap of 10 paid friends,
   rewards and events queue while offline and flush later. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HHReferrals = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', CODE_LEN = 6;
  var CODE_RE = new RegExp('^[' + ALPHABET + ']{' + CODE_LEN + '}$');

  /* ---------- small pure helpers ---------- */
  function sha256(str) { // hex digest of a UTF-8 string; pure JS so it works in the app WebView, a browser and node alike
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var bytes = [], i, c;
    var s = unescape(encodeURIComponent(str));
    for (i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
    var bitLen = bytes.length * 8; bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
    for (i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 255);
    var h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    function rr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var off = 0; off < bytes.length; off += 64) {
      var w = [];
      for (i = 0; i < 16; i++) w[i] = (bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3];
      for (i = 16; i < 64; i++) { var s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
      var a = h[0], b = h[1], cc = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (i = 0; i < 64; i++) {
        var S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g), t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & b) ^ (a & cc) ^ (b & cc), t2 = (S0 + mj) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = cc; cc = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + cc) | 0; h[3] = (h[3] + d) | 0; h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
    }
    return h.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  function secureRand() { // [0,1) from the platform CSPRNG when there is one
    try { var c = (typeof self !== 'undefined' && self.crypto) || (typeof globalThis !== 'undefined' && globalThis.crypto); if (c && c.getRandomValues) { var u = new Uint32Array(1); c.getRandomValues(u); return u[0] / 4294967296; } } catch (e) {}
    try { return require('crypto').randomBytes(4).readUInt32BE(0) / 4294967296; } catch (e2) {}
    return Math.random();
  }
  function genCode(rand) { var s = ''; for (var i = 0; i < CODE_LEN; i++) s += ALPHABET.charAt(Math.floor(rand() * ALPHABET.length)); return s; }
  function genUuid(rand) { var h = ''; for (var i = 0; i < 32; i++) h += Math.floor(rand() * 16).toString(16); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20, 32); }
  function normalizeCode(s) { return String(s == null ? '' : s).toUpperCase().replace(/[\s\-_]/g, ''); }
  function validCode(s) { return CODE_RE.test(s); }
  function localDay(ms) { var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  /* pulls an invite code out of a universal/app link (jonidge.com/i/<slug>/<CODE>), a ?invite=CODE param, or a Play referrer string */
  function parseInviteSource(input, slug) {
    if (!input) return null; var s = String(input), m, code;
    m = s.match(/(?:^|[?&#])invite=([^&#\s]+)/i); if (m) { try { code = decodeURIComponent(m[1]); } catch (e) { code = m[1]; } code = normalizeCode(code); if (validCode(code)) return code; }
    m = s.match(/\/i\/([a-z0-9\-]+)\/([A-Za-z0-9]{6})(?:[\/?#]|$)/); if (m && (!slug || m[1].toLowerCase() === slug)) { code = normalizeCode(m[2]); if (validCode(code)) return code; }
    code = normalizeCode(s); return validCode(code) && !/[?&=\/:]/.test(s) ? code : null;      // a bare code (e.g. pasted)
  }

  var DEFAULTS = {
    enabled: false, gameId: 'hexglen', slug: 'hexglen', packageName: 'com.jonidge.hexglen', iosAppStoreId: '', currencyName: 'village decorations', gameName: 'Hexglen',
    playUnitName: 'daily puzzle', rewardA: 1, rewardB: 3, qualifyUnits: 3, qualifyDays: 2, bonusUnits: 10, bonusDays: 3, cap: 10,
    maxTriesPerDay: 8, dayRuleNeedsPlay: true, linkBase: 'https://jonidge.com/i/'
  };
  var EMPTY = function () {
    return { v: 1, installId: null, deviceHash: null, code: null, codeRegistered: false, shared: false, redirects: [], pendingCode: null, redeemedCode: null, redeemState: 'none', rejectReason: null,
      prog: { units: 0, playDays: [], openDays: [] }, qualified: false, bonused: false, outbox: [], grantedIds: [], grantedA: [], claimQueue: [], capSkipped: 0, serverSuccess: null, waiting: 0,
      grantedDecos: 0, referrerRead: false, firstLaunchDone: false, attempts: { day: '', n: 0 }, seq: 0 };
  };

  function create(deps) {
    deps = deps || {};
    var store = deps.store, backend = deps.backend || null, now = deps.now || function () { return Date.now(); }, rand = deps.rand || secureRand;
    var dayOf = deps.localDay || localDay, cfg = Object.assign({}, DEFAULTS), busy = null, again = false, st = null;

    function load() {
      var s = store.get('referrals', null); st = Object.assign(EMPTY(), s && s.v === 1 ? s : {});
      st.prog = Object.assign({ units: 0, playDays: [], openDays: [] }, st.prog); return st;
    }
    function S() { return st || load(); }
    function save() { store.set('referrals', S()); }
    function on() { return !!cfg.enabled; }
    function ensureIdentity() {
      var s = S(), dirty = false;
      if (!s.installId) { s.installId = genUuid(rand); dirty = true; }
      if (!s.deviceHash) { s.deviceHash = sha256(cfg.gameId + '|' + s.installId); dirty = true; }   // never the advertising id, never a raw device id
      if (!s.code) { s.code = genCode(rand); dirty = true; }
      if (dirty) save(); return s;
    }
    function bk() { return backend && backend.kind !== 'none' ? backend : null; }

    function init(c) { cfg = Object.assign({}, DEFAULTS, c || {}); load(); if (on()) ensureIdentity(); return api; }
    function myCode() { return on() ? ensureIdentity().code : ''; }
    function link(code) { return cfg.linkBase + cfg.slug + '/' + (code || myCode()); }
    /* the system share sheet text: names the game, the code and the link; promises the friend nothing */
    function shareText() { if (!on()) return ''; var c = myCode(); S().shared = true; save(); return 'Play ' + cfg.gameName + ' with me! Use my invite code ' + c + ' when you open the app, or this link: ' + link(c); }

    function ownCodes() { var s = S(); return [s.code].concat(s.redirects).filter(Boolean); }
    function tryBudget() { var s = S(), d = dayOf(now()); if (s.attempts.day !== d) s.attempts = { day: d, n: 0 }; return s.attempts; }

    /* queues a redeem for a friend's code. Returns { ok, reason? }; reasons: disabled, rate, format, self, already */
    function applyCode(raw) {
      if (!on()) return { ok: false, reason: 'disabled' };
      var s = ensureIdentity(), a = tryBudget();
      if (a.n >= cfg.maxTriesPerDay) return { ok: false, reason: 'rate' };
      a.n++; save();
      var code = normalizeCode(raw);
      if (!validCode(code)) return { ok: false, reason: 'format' };
      if (ownCodes().indexOf(code) >= 0) return { ok: false, reason: 'self' };
      if (s.redeemedCode && !(s.redeemState === 'rejected' && s.rejectReason !== 'device-used')) return { ok: false, reason: 'already' };
      s.redeemedCode = code; s.redeemState = 'queued'; s.rejectReason = null; s.pendingCode = null; s.firstLaunchDone = true;
      s.qualified = false; s.bonused = false; s.outbox = [];
      s.prog = { units: 0, playDays: [], openDays: [dayOf(now())] };               // progress counts from code entry: entering a code alone never qualifies
      s.outbox.push({ id: 'e' + (++s.seq), type: 'redeem', code: code, ts: now() }); save();
      flush();
      return { ok: true, queued: true };
    }
    /* from an app/universal link, ?invite= param or the Play install referrer: remembers the code for a Confirm tap. Never submits by itself. */
    function ingestLaunch(o) {
      o = o || {}; if (!on()) return { ok: false, reason: 'disabled' };
      var s = S(), code = parseInviteSource(o.playReferrer, cfg.slug) || parseInviteSource(o.url, cfg.slug);
      if (o.playReferrer !== undefined) { s.referrerRead = true; }
      if (!code) { save(); return { ok: false, reason: 'none' }; }
      ensureIdentity();
      if (ownCodes().indexOf(code) >= 0) { save(); return { ok: false, reason: 'self' }; }
      if (s.redeemedCode && s.redeemState !== 'rejected') { save(); return { ok: false, reason: 'already' }; }
      s.pendingCode = code; save(); return { ok: true, code: code };
    }
    function confirmPending() { var s = S(); return s.pendingCode ? applyCode(s.pendingCode) : { ok: false, reason: 'none' }; }
    function dismissPending() { var s = S(); s.pendingCode = null; s.firstLaunchDone = true; save(); }
    function needsInstallReferrer() { return on() && !S().referrerRead; }
    function shouldShowFirstLaunch() { var s = S(); return on() && !s.firstLaunchDone && !s.redeemedCode; }
    function markFirstLaunchDone() { S().firstLaunchDone = true; save(); }

    /* ---- friend-side progress (events queue, then flush when online) ---- */
    function evaluate() {
      var s = S(); if (!s.redeemedCode || s.redeemState === 'rejected') return;
      /* Raid floor (SPEC + published Firestore rules): both Reward A and Reward B need playUnits >= 1.
         A: playUnits >= qualifyUnits OR (playUnits >= 1 AND dayCount >= qualifyDays)
         B: playUnits >= bonusUnits   OR (playUnits >= 1 AND dayCount >= bonusDays)
         dayCount is the number of distinct local calendar days the game was opened after the code was entered (openDays).
         dayRuleNeedsPlay is kept in sync with that floor: a bare 2nd/3rd launch with 0 plays never qualifies. */
      var p = s.prog, units = p.units, dayCount = p.openDays.length, floor = units >= 1;
      var q = units >= cfg.qualifyUnits || (floor && dayCount >= cfg.qualifyDays);
      if (q && !s.qualified) { s.qualified = true; s.outbox.push({ id: 'e' + (++s.seq), type: 'qualify', code: s.redeemedCode, ts: now() }); }
      var b = units >= cfg.bonusUnits || (floor && dayCount >= cfg.bonusDays);
      if (s.qualified && b && !s.bonused) { s.bonused = true; s.outbox.push({ id: 'e' + (++s.seq), type: 'bonus', code: s.redeemedCode, ts: now() }); }
    }
    /* call once when a real play unit finishes (a counted daily; never a practice replay) */
    function recordPlayUnit() {
      if (!on()) return; var s = S(); if (!s.redeemedCode || s.redeemState === 'rejected') return;
      var d = dayOf(now()); s.prog.units++; if (s.prog.playDays.indexOf(d) < 0) s.prog.playDays.push(d); if (s.prog.openDays.indexOf(d) < 0) s.prog.openDays.push(d);
      evaluate(); save(); flush();
    }
    /* call once per local calendar day on launch */
    function recordDayOpen(day) {
      if (!on()) return; var s = S(); day = day || dayOf(now()); if (!s.redeemedCode || s.redeemState === 'rejected') return;
      if (s.prog.openDays.indexOf(day) < 0) { s.prog.openDays.push(day); evaluate(); save(); flush(); }
    }

    /* ---- network side (all optional, all queued) ---- */
    function dropAfterRejection(s) { s.outbox = s.outbox.filter(function (e) { return e.type === 'redeem'; }); }
    function runFlush() {
      var s = ensureIdentity(), b = bk(), result = { sent: 0, offline: false, pending: s.outbox.length };
      if (!b) { result.offline = true; result.reason = 'no-backend'; return Promise.resolve(result); }
      function registerStep() {
        if (s.codeRegistered) return Promise.resolve(true);
        return b.registerCode({ code: s.code, installId: s.installId, deviceHash: s.deviceHash, shared: s.shared }).then(function (r) {
          if (r && r.ok) { s.codeRegistered = true; if (r.uid) s.uid = r.uid; save(); return true; }
          if (r && r.reason === 'clash') { if (s.shared) s.redirects.push(s.code); s.code = genCode(rand); save(); return registerStep(); }
          return false;
        });
      }
      function nextEvent() {
        var ev = s.outbox[0]; if (!ev) return Promise.resolve(true);
        return b.submit({ type: ev.type, code: ev.code, installId: s.installId, deviceHash: s.deviceHash, playUnits: s.prog.units, dayCount: s.prog.openDays.length, uid: s.uid }).then(function (r) {
          if (r && r.ok) { s.outbox.shift(); result.sent++; if (ev.type === 'redeem') s.redeemState = 'accepted'; save(); return nextEvent(); }
          if (r && r.offline) return false;
          s.outbox.shift();                                                       // a clear "no" from the server: do not retry forever
          if (ev.type === 'redeem') { s.redeemState = 'rejected'; s.rejectReason = (r && r.reason) || 'invalid'; dropAfterRejection(s); }
          save(); return nextEvent();
        });
      }
      return registerStep().then(function (ok) { if (!ok) { result.offline = true; return false; } return nextEvent(); })
        .then(function (ok) { if (ok === false) result.offline = true; result.pending = s.outbox.length; return result; })
        .catch(function () { result.offline = true; result.pending = s.outbox.length; return result; });
    }
    function flush() {
      if (!on()) return Promise.resolve({ sent: 0, offline: false, pending: 0, disabled: true });
      if (busy) { again = true; return busy; }
      busy = runFlush().then(function (r) { busy = null; if (again) { again = false; return flush(); } return r; }, function () { busy = null; return { sent: 0, offline: true }; });
      return busy;
    }

    /* inviter rewards: pulls the inbox, grants through grantFn({id, kind:'A'|'B', amount, redemptionId, fromCode}), then claims.
       grantFn must return true when the reward was really added. Safe to call often; a reward is never granted twice. */
    function pullInboxAndGrant(grantFn) {
      var out = { granted: [], offline: false, waiting: 0 };
      if (!on()) return Promise.resolve(out);
      var s = ensureIdentity(), b = bk();
      if (!b) { out.offline = true; return Promise.resolve(out); }
      function claim() {
        if (!s.claimQueue.length) return Promise.resolve();
        var ids = s.claimQueue.slice();
        return b.claimInbox({ code: s.code, installId: s.installId, ids: ids }).then(function (r) { if (r && r.ok) { s.claimQueue = s.claimQueue.filter(function (x) { return ids.indexOf(x) < 0; }); save(); } });
      }
      return claim().then(function () { return b.pullInbox({ code: s.code, installId: s.installId }); }).then(function (r) {
        if (!r || !r.ok) { out.offline = true; out.waiting = s.waiting; return out; }
        if (typeof r.successCount === 'number') s.serverSuccess = r.successCount;
        var items = (r.items || []).filter(function (it) { return it && !it.claimed && s.grantedIds.indexOf(it.id) < 0; });
        items.sort(function (x, y) { return (x.kind === y.kind ? 0 : x.kind === 'A' ? -1 : 1) || String(x.id).localeCompare(String(y.id)); });
        var wait = 0;
        items.forEach(function (it) {
          var rid = it.redemptionId || String(it.id).replace(/_[AB]$/, ''), skip = false, amount;
          if (it.kind === 'A') { if (s.grantedA.length >= cfg.cap) skip = true; amount = cfg.rewardA; }
          else if (it.kind === 'B') { if (s.grantedA.indexOf(rid) < 0) { if (s.grantedA.length >= cfg.cap) skip = true; else { wait++; return; } } amount = cfg.rewardB; }
          else return;
          if (skip) { s.capSkipped++; s.grantedIds.push(it.id); s.claimQueue.push(it.id); return; }          // over the cap of 10 paid friends: acknowledge, pay nothing
          var ok = false; try { ok = !!grantFn({ id: it.id, kind: it.kind, amount: amount, redemptionId: rid, fromCode: it.fromCode || null }); } catch (e) { ok = false; }
          if (!ok) { wait++; return; }
          s.grantedIds.push(it.id); s.claimQueue.push(it.id); if (it.kind === 'A') s.grantedA.push(rid); s.grantedDecos += amount;
          out.granted.push({ id: it.id, kind: it.kind, amount: amount });
        });
        s.waiting = out.waiting = wait; save(); return claim().then(function () { return out; });
      }).catch(function () { out.offline = true; return out; });
    }

    function status() {
      var s = S(), paid = s.grantedA.length, srv = typeof s.serverSuccess === 'number' ? Math.min(s.serverSuccess, cfg.cap) : 0;
      return {
        enabled: on(), code: on() ? s.code : '', pendingCode: s.pendingCode, redeemedCode: s.redeemedCode, redeemState: s.redeemState, rejectReason: s.rejectReason,
        successfulInvites: Math.max(paid, srv), rewardedFriends: paid, cap: cfg.cap, capReached: Math.max(paid, srv) >= cfg.cap,
        inbox: { waiting: s.waiting, toClaim: s.claimQueue.length }, outbox: s.outbox.length, backend: backend ? backend.kind : 'none',
        progress: { units: s.prog.units, playUnits: s.prog.units, days: s.prog.openDays.length, dayCount: s.prog.openDays.length, qualified: s.qualified, bonused: s.bonused },
        rewards: { decorations: s.grantedDecos, capSkipped: s.capSkipped }, shared: s.shared
      };
    }
    function config() { return Object.assign({}, cfg); }
    function reset() { st = null; store.set('referrals', null); load(); }

    var api = { init: init, enabled: on, config: config, myCode: myCode, link: link, shareText: shareText, applyCode: applyCode, ingestLaunch: ingestLaunch, confirmPending: confirmPending,
      dismissPending: dismissPending, needsInstallReferrer: needsInstallReferrer, shouldShowFirstLaunch: shouldShowFirstLaunch, markFirstLaunchDone: markFirstLaunchDone,
      recordPlayUnit: recordPlayUnit, recordDayOpen: recordDayOpen, flush: flush, pullInboxAndGrant: pullInboxAndGrant, status: status, reset: reset,
      sync: function (grantFn) { return flush().then(function () { return pullInboxAndGrant(grantFn); }); },
      _state: function () { return S(); } };
    return api;
  }

  return { create: create, sha256: sha256, ALPHABET: ALPHABET, CODE_LEN: CODE_LEN, validCode: validCode, normalizeCode: normalizeCode, genCode: genCode, parseInviteSource: parseInviteSource, localDay: localDay, DEFAULTS: DEFAULTS };
});
