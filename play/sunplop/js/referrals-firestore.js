/* Invite-a-friend backend over the Firestore REST API (no Firebase SDK). Project: jonidge-referrals (Spark, free).
 * Chosen over the Firebase JS SDK / native SDKs: no new dependency, nothing runs at startup, nothing is loaded unless
 * SUNPLOP_CONFIG.referrals.enabled is true AND referrals.backend is 'firestore'. Speaks the documents and batched
 * writes that firestore.rules (copy in firebase/firestore.rules) expect; every write is an atomic documents:commit.
 * Auth: Firebase Anonymous Auth over the Identity Toolkit REST API (accounts:signUp, securetoken refresh). The uid and
 * refresh token live in the game save (db.ref.auth), so deleting game data also forgets them.
 *
 * Live guard: automated runs (Node, or a browser driven by WebDriver/Playwright) can never reach the live project.
 * Tests must pass `endpoints` pointing at a local emulator/stub; otherwise create() returns an unavailable backend. */
(function (root) {
  'use strict';
  var LIVE = { auth: 'https://identitytoolkit.googleapis.com/v1', token: 'https://securetoken.googleapis.com/v1', firestore: 'https://firestore.googleapis.com/v1' };

  function automated() {
    try { if (typeof navigator !== 'undefined' && navigator.webdriver) return true; } catch (e) {}
    return typeof process !== 'undefined' && !!(process.versions && process.versions.node) && typeof window === 'undefined';
  }
  function isLive(url) { return /(^|\.)googleapis\.com(\/|$|:)/.test(String(url).replace(/^https?:\/\//, '').split('/')[0] + '/'); }

  // ---------- Firestore value encoding ----------
  function enc(v) {
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    return { stringValue: String(v) };
  }
  function encFields(o) { var f = {}; Object.keys(o).forEach(function (k) { f[k] = enc(o[k]); }); return f; }
  function dec(v) {
    if (!v) return null;
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return +v.integerValue;
    if ('doubleValue' in v) return +v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue;
    if ('timestampValue' in v) return Date.parse(v.timestampValue);
    return null;
  }
  function decDoc(d) { var o = {}; Object.keys((d && d.fields) || {}).forEach(function (k) { o[k] = dec(d.fields[k]); }); o._name = d && d.name; return o; }

  /**
   * opts: { web: {apiKey, projectId}, gameId, authStore: {load() -> obj|null, save(obj)}, endpoints?, fetch?, authProvider?, now? }
   * authProvider (tests): { token() -> Promise<{uid, idToken}> } replaces Identity Toolkit.
   */
  function create(opts) {
    opts = opts || {};
    var web = opts.web || {}, gameId = opts.gameId || 'sunplop', ep = Object.assign({}, LIVE, opts.endpoints || {});
    var doFetch = opts.fetch || (typeof fetch !== 'undefined' ? fetch.bind(root) : null), now = opts.now || function () { return Date.now(); };
    var unavailable = function (why) { return { name: 'firestore-rest', available: false, reason: why }; };
    if (!web.apiKey || !web.projectId) return unavailable('no-config');
    if (!doFetch) return unavailable('no-fetch');
    if (automated() && (isLive(ep.firestore) || (!opts.authProvider && (isLive(ep.auth) || isLive(ep.token))))) return unavailable('live-blocked-in-automation');

    var DOCS = ep.firestore.replace(/\/$/, '') + '/projects/' + web.projectId + '/databases/(default)/documents';
    var NAME = 'projects/' + web.projectId + '/databases/(default)/documents';
    var store = opts.authStore || { load: function () { return null; }, save: function () {} };
    var authP = null;

    function http(method, url, body, token) {
      var headers = { 'Content-Type': 'application/json' }; if (token) headers.Authorization = 'Bearer ' + token;
      return Promise.resolve(doFetch(url, { method: method, headers: headers, body: body == null ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) }))
        .then(function (res) { return res.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} return { status: res.status, json: j }; }); },
          function () { return { status: 0, json: null }; });
    }
    function failure(r) {
      if (!r.status || r.status === 429 || r.status >= 500) return { offline: true };
      var st = r.json && r.json.error && r.json.error.status;
      if (st === 'RESOURCE_EXHAUSTED' || st === 'UNAVAILABLE') return { offline: true };   // Spark quota: wait, never an error
      return { ok: false, reason: st === 'NOT_FOUND' ? 'gone' : (st === 'ALREADY_EXISTS' || st === 'FAILED_PRECONDITION') ? 'exists' : 'denied', status: r.status };
    }

    // ---------- anonymous auth ----------
    function token(force) {
      if (opts.authProvider) return opts.authProvider.token();
      var a = store.load();
      if (a && a.idToken && !force && a.expiresAt > now() + 60000) return Promise.resolve(a);
      if (authP) return authP;
      var p;
      if (a && a.refreshToken) {
        p = http('POST', ep.token + '/token?key=' + encodeURIComponent(web.apiKey), { grant_type: 'refresh_token', refresh_token: a.refreshToken }).then(function (r) {
          if (r.status !== 200 || !r.json) return Promise.reject(r);
          return { uid: r.json.user_id, idToken: r.json.id_token, refreshToken: r.json.refresh_token, expiresAt: now() + (+r.json.expires_in || 3600) * 1000 };
        });
      } else {
        p = http('POST', ep.auth + '/accounts:signUp?key=' + encodeURIComponent(web.apiKey), { returnSecureToken: true }).then(function (r) {
          if (r.status !== 200 || !r.json) return Promise.reject(r);
          return { uid: r.json.localId, idToken: r.json.idToken, refreshToken: r.json.refreshToken, expiresAt: now() + (+r.json.expiresIn || 3600) * 1000 };
        });
      }
      authP = p.then(function (n) { store.save(n); authP = null; return n; }, function (r) { authP = null; return Promise.reject(r); });
      return authP;
    }
    // Runs fn(auth); on 401 refreshes the token once.
    function withAuth(fn) {
      return token(false).then(function (a) {
        return fn(a).then(function (r) { if (r && r.status === 401 && !opts.authProvider) return token(true).then(fn); return r; });
      }, function (r) { return { status: (r && r.status) || 0, json: r && r.json }; });
    }

    function get(path, a) { return http('GET', DOCS + '/' + path, null, a.idToken); }
    function commit(writes, a) { return http('POST', DOCS + ':commit', { writes: writes }, a.idToken); }
    function name(path) { return NAME + '/' + path; }
    function createW(path, fields, serverTimeFields) {
      return { update: { name: name(path), fields: encFields(fields) }, currentDocument: { exists: false },
        updateTransforms: (serverTimeFields || []).map(function (f) { return { fieldPath: f, setToServerValue: 'REQUEST_TIME' }; }) };
    }
    function updateW(path, fields, transforms) {
      return { update: { name: name(path), fields: encFields(fields) }, updateMask: { fieldPaths: Object.keys(fields) }, currentDocument: { exists: true },
        updateTransforms: transforms || [] };
    }
    var K = function (x) { return gameId + '_' + x; };

    function result(r) { return r.status === 200 ? { ok: true } : failure(r); }

    var api = { name: 'firestore-rest', available: true,
      /** First online launch: devices + codes + players docs in one batch (rules need all three together). */
      registerCode: function (o) {
        return withAuth(function (a) {
          return get('players/' + K(a.uid), a).then(function (pr) {
            if (pr.status === 200) return { status: 200, json: {} };   // already registered (a lost response last time)
            return commit([
              createW('devices/' + K(o.deviceHash), { gameId: gameId, deviceHash: o.deviceHash, uid: a.uid, redeemedCode: null }, ['createdAt']),
              createW('codes/' + K(o.code), { gameId: gameId, code: o.code, ownerUid: a.uid, successCount: 0, bonusCount: 0, lastQualifiedDeviceHash: null, lastBonusedDeviceHash: null }, ['createdAt']),
              createW('players/' + K(a.uid), { gameId: gameId, uid: a.uid, code: o.code, deviceHash: o.deviceHash, inviteSuccessCount: 0, redeemedCode: null }, ['createdAt'])
            ], a).then(function (cr) {
              if (cr.status === 200 || (cr.status !== 400 && cr.status !== 403 && cr.status !== 409)) return cr;
              return get('codes/' + K(o.code), a).then(function (c) {   // clash? the code doc is readable by id
                var d = c.status === 200 && decDoc(c.json); return d && d.ownerUid !== a.uid ? { status: 409, taken: true } : cr;
              });
            });
          });
        }).then(function (r) { return r.taken ? { ok: false, reason: 'taken' } : result(r); });
      },
      /** Friend's code: read the code (by id), then redemption + player.redeemedCode + device.redeemedCode in one batch. */
      redeem: function (o) {
        return withAuth(function (a) {
          return get('codes/' + K(o.code), a).then(function (c) {
            if (c.status === 404 || c.status === 403) return { status: 404, reason: 'unknown' };
            if (c.status !== 200) return c;
            var code = decDoc(c.json);
            if (code.ownerUid === a.uid) return { status: 403, reason: 'self' };
            if (code.successCount >= 10) return { status: 403, reason: 'full' };
            var rid = K(o.deviceHash);
            return commit([
              createW('redemptions/' + rid, { gameId: gameId, code: o.code, inviteeUid: a.uid, inviteeDeviceHash: o.deviceHash, inviterUid: code.ownerUid,
                state: 'pending', qualifiedAt: null, bonusedAt: null, playUnits: 0, dayCount: 0 }, ['createdAt']),
              updateW('players/' + K(a.uid), { redeemedCode: o.code }),
              updateW('devices/' + rid, { redeemedCode: o.code })
            ], a).then(function (cr) {
              if (cr.status === 200 || (cr.status !== 400 && cr.status !== 403 && cr.status !== 409)) return cr;
              return get('devices/' + rid, a).then(function (d) {   // own device doc: already used a code?
                var dv = d.status === 200 && decDoc(d.json); return dv && dv.redeemedCode ? { status: 403, reason: 'device' } : cr;
              });
            });
          });
        }).then(function (r) { return r.reason ? { ok: false, reason: r.reason } : result(r); });
      },
      /** pending -> qualified (Reward A) or qualified -> bonused (Reward B): redemption + code counter + inviter inbox item, one batch. */
      advance: function (o) {
        var A = o.to === 'qualified', kind = A ? 'A' : 'B', rid = K(o.deviceHash);
        return withAuth(function (a) {
          return get('redemptions/' + rid, a).then(function (g) {
            if (g.status !== 200) return g.status === 404 || g.status === 403 ? { status: 404, reason: 'gone' } : g;
            var r = decDoc(g.json), since = A ? r.createdAt : r.qualifiedAt;
            if (A ? r.state !== 'pending' : r.state === 'bonused') return { status: 200, json: {} };   // already done
            if (!A && r.state !== 'qualified') return { status: 403, reason: 'denied' };
            if (since && now() < since + 65000) return { status: 425, retryAt: since + 65000 };   // rules: 60 s gap (+ clock margin)
            var pu = Math.max(r.playUnits || 0, o.playUnits | 0), dc = Math.max(r.dayCount || 0, o.dayCount | 0);
            var go = function () {
              var red = { state: o.to, playUnits: pu, dayCount: dc };
              var codeFields = {}; codeFields[A ? 'lastQualifiedDeviceHash' : 'lastBonusedDeviceHash'] = o.deviceHash;
              return commit([
                updateW('redemptions/' + rid, red, [{ fieldPath: A ? 'qualifiedAt' : 'bonusedAt', setToServerValue: 'REQUEST_TIME' }]),
                updateW('codes/' + K(r.code), codeFields, [{ fieldPath: A ? 'successCount' : 'bonusCount', increment: { integerValue: '1' } }]),
                createW('inboxes/' + K(r.inviterUid) + '/items/' + rid + '_' + kind, { gameId: gameId, inviterUid: r.inviterUid, inviteeUid: a.uid, redemptionId: rid,
                  kind: kind, amount: o.amount | 0, currency: o.currency, fromCode: r.code, claimed: false }, ['createdAt'])
              ], a);
            };
            if (!A) return go();
            return get('codes/' + K(r.code), a).then(function (c) {
              if (c.status === 200 && decDoc(c.json).successCount >= 10) return { status: 403, reason: 'cap' };
              return go();
            });
          });
        }).then(function (r) { return r.retryAt ? { ok: false, reason: 'early', retryAt: r.retryAt } : r.reason ? { ok: false, reason: r.reason } : result(r); });
      },
      /** Inviter: unclaimed inbox items (list of own inbox) and the code's success count. */
      fetchInbox: function () {
        var out = { items: [] };
        return withAuth(function (a) {
          return http('GET', DOCS + '/inboxes/' + K(a.uid) + '/items?pageSize=100', null, a.idToken).then(function (l) {
            if (l.status !== 200) return l;
            out.items = ((l.json && l.json.documents) || []).map(function (d) { var x = decDoc(d); x.id = d.name.split('/').pop(); return x; }).filter(function (x) { return x.claimed === false; });
            return get('players/' + K(a.uid), a).then(function (p) {
              var code = p.status === 200 && decDoc(p.json).code; if (!code) return { status: 200 };
              return get('codes/' + K(code), a).then(function (c) { if (c.status === 200) out.successCount = decDoc(c.json).successCount; return { status: 200 }; });
            });
          });
        }).then(function (r) { if (r.status === 200) return out; var f = failure(r); return f.offline ? f : { items: [] }; });
      },
      markClaimed: function (o) {
        return withAuth(function (a) { return commit([updateW('inboxes/' + K(a.uid) + '/items/' + o.id, { claimed: true })], a); }).then(result);
      }
    };
    return api;
  }

  root.ReferralsFirestore = { create: create, LIVE: LIVE, automated: automated, isLive: isLive, _: { enc: enc, dec: dec, decDoc: decDoc } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ReferralsFirestore;
})(typeof self !== 'undefined' ? self : this);
