/* Backends for js/referrals.js. A backend is { kind, registerCode, submit, pullInbox, claimInbox }, every method returns a Promise of
   { ok:true, ... } or { ok:false, offline:true } (try again later) or { ok:false, reason } (a final "no").
     registerCode({code, installId, deviceHash, shared})      -> ok | reason:'clash'  (may include uid)
     submit({type:'redeem'|'qualify'|'bonus', code, installId, deviceHash, playUnits, dayCount, uid})
         -> ok | reason:'invalid'|'self'|'device-used'|'rate-limit'|'state'
     pullInbox({code, installId})  -> { ok, items:[{id, redemptionId, kind:'A'|'B', fromCode, claimed}], successCount }
     claimInbox({code, installId, ids}) -> ok
   kind 'none'     : feature off, or live talk is not allowed. Everything stays queued on the device; no network is touched.
   kind 'stub'     : a local, in-device imitation of the Firestore rules in SPEC.md. Development and tests only.
   kind 'firebase' : Firestore REST + anonymous Identity Toolkit auth (no CDN, no SDK). Built only when flags.referrals is
                     on AND ctx.allowLive === true. Tests must pass a mock ctx.fetch; they can never reach the live project. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./referrals.js'));
  else root.HHReferralsBackend = factory(root.HHReferrals);
})(typeof self !== 'undefined' ? self : this, function (R) {
  'use strict';
  var OFFLINE = { ok: false, offline: true };

  function createNone() {
    function off() { return Promise.resolve({ ok: false, offline: true, reason: 'no-backend' }); }
    return { kind: 'none', registerCode: off, submit: off, pullInbox: off, claimInbox: off };
  }

  function inHexglenTest() {
    return typeof process !== 'undefined' && process.env && process.env.HEXGLEN_TEST === '1';
  }

  /* store: { get(key, default), set(key, value) } ; opts: { gameId, cap, maxTriesPerDay, now, localDay, rand, qualifyUnits, qualifyDays, bonusUnits, bonusDays } */
  function createStub(store, opts) {
    opts = opts || {};
    var KEY = 'referrals.stub', gameId = opts.gameId || 'hexglen', cap = opts.cap || 10, maxTries = opts.maxTriesPerDay || 8;
    var now = opts.now || function () { return Date.now(); }, dayOf = opts.localDay || R.localDay, rand = opts.rand || Math.random;
    var qUnits = opts.qualifyUnits || 3, qDays = opts.qualifyDays || 2, bUnits = opts.bonusUnits || 10, bDays = opts.bonusDays || 3;
    var online = true, calls = [];
    function db() { var d = store.get(KEY, null); return d || { codes: {}, devices: {}, redemptions: {}, inboxes: {}, tries: {}, fake: 0, rid: 0 }; }
    function put(d) { store.set(KEY, d); }
    function gate(fn) { return function (a) { calls.push(fn.name || 'call'); if (!online) return Promise.resolve(OFFLINE); try { return Promise.resolve(fn(a)); } catch (e) { return Promise.resolve(OFFLINE); } }; }

    function inboxOf(d, uid) { return d.inboxes[uid] = d.inboxes[uid] || []; }
    function hasCounts(a) { return a && (typeof a.playUnits === 'number' || typeof a.dayCount === 'number'); }
    function raidA(a) { var u = a.playUnits || 0, d = a.dayCount || 0; return u >= qUnits || (u >= 1 && d >= qDays); }
    function raidB(a) { var u = a.playUnits || 0, d = a.dayCount || 0; return u >= bUnits || (u >= 1 && d >= bDays); }
    function stampProgress(r, a) {
      if (typeof a.playUnits === 'number' && a.playUnits > (r.playUnits || 0)) r.playUnits = a.playUnits;
      if (typeof a.dayCount === 'number' && a.dayCount > (r.dayCount || 0)) r.dayCount = a.dayCount;
    }
    /* shared transition logic: used by real submits and by the dev "simulate a friend" helpers */
    function qualifyRedemption(d, r) {
      if (r.state !== 'pending') return { ok: false, reason: 'state' };
      var c = d.codes[r.code]; r.state = 'qualified'; r.qualifiedAt = now();
      if (c && !r.courtesy && c.successCount < cap) { c.successCount++; inboxOf(d, c.owner).push({ id: r.id + '_A', redemptionId: r.id, kind: 'A', fromCode: r.code, claimed: false, createdAt: now() }); }
      else r.courtesy = true;                                                  // inviter already has 10 paid friends: the friend still plays, nobody is paid
      return { ok: true };
    }
    function bonusRedemption(d, r) {
      if (r.state !== 'qualified') return { ok: false, reason: 'state' };
      var c = d.codes[r.code]; r.state = 'bonused'; r.bonusedAt = now();
      if (c && !r.courtesy) { c.bonusCount++; inboxOf(d, c.owner).push({ id: r.id + '_B', redemptionId: r.id, kind: 'B', fromCode: r.code, claimed: false, createdAt: now() }); }
      return { ok: true };
    }

    var api = {
      kind: 'stub',
      registerCode: gate(function registerCode(a) {
        var d = db(), c = d.codes[a.code];
        if (c && c.owner !== a.installId) return { ok: false, reason: 'clash' };
        if (!c) d.codes[a.code] = { code: a.code, owner: a.installId, createdAt: now(), successCount: 0, bonusCount: 0 };
        put(d); return { ok: true };
      }),
      submit: gate(function submit(a) {
        var d = db(), day = dayOf(now()), t = d.tries[a.deviceHash] = d.tries[a.deviceHash] || { day: day, n: 0 };
        if (a.type === 'redeem') {
          if (t.day !== day) { t.day = day; t.n = 0; }
          if (t.n >= maxTries) { put(d); return { ok: false, reason: 'rate-limit' }; }
          t.n++;
          var c = d.codes[a.code], existing = d.redemptions[a.deviceHash];
          if (existing) { put(d); return existing.code === a.code ? { ok: true, duplicate: true } : { ok: false, reason: 'device-used' }; }
          if (!c) { put(d); return { ok: false, reason: 'invalid' }; }
          if (c.owner === a.installId) { put(d); return { ok: false, reason: 'self' }; }
          var rid = 'r' + (++d.rid);
          d.redemptions[a.deviceHash] = { id: rid, code: a.code, inviteeDevice: a.deviceHash, state: 'pending', createdAt: now(), courtesy: c.successCount >= cap, playUnits: 0, dayCount: 0 };
          d.devices[a.deviceHash] = { uid: a.installId, redeemedCode: a.code, createdAt: now() };
          put(d); return { ok: true, courtesy: c.successCount >= cap };
        }
        var r = d.redemptions[a.deviceHash]; if (!r || r.code !== a.code) { put(d); return { ok: false, reason: 'invalid' }; }
        stampProgress(r, a);
        if (a.type === 'qualify' && r.state === 'pending' && hasCounts(a) && !raidA(a)) { put(d); return OFFLINE; }
        if (a.type === 'bonus' && r.state === 'qualified' && hasCounts(a) && !raidB(a)) { put(d); return OFFLINE; }
        var res = a.type === 'qualify' ? qualifyRedemption(d, r) : a.type === 'bonus' ? bonusRedemption(d, r) : { ok: false, reason: 'state' };
        put(d); if (res.ok) return { ok: true };
        if (res.reason === 'state' && ((a.type === 'qualify' && r.state !== 'pending') || (a.type === 'bonus' && r.state === 'bonused'))) return { ok: true, duplicate: true };   // a replayed event
        return res;
      }),
      pullInbox: gate(function pullInbox(a) {
        var d = db(), c = d.codes[a.code], items = inboxOf(d, a.installId).filter(function (x) { return !x.claimed; });
        return { ok: true, items: items.map(function (x) { return Object.assign({}, x); }), successCount: c && c.owner === a.installId ? c.successCount : 0 };
      }),
      claimInbox: gate(function claimInbox(a) {
        var d = db(); inboxOf(d, a.installId).forEach(function (x) { if (a.ids.indexOf(x.id) >= 0) x.claimed = true; }); put(d); return { ok: true };
      }),
      /* ---- dev helpers (not part of the backend contract) ---- */
      setOnline: function (v) { online = !!v; },
      isOnline: function () { return online; },
      calls: function () { return calls.slice(); },
      reset: function () { put(null); },
      dump: function () { return db(); },
      /* a make-believe other player with a registered code: lets you try "Have a friend's code?" on one device */
      createFriendCode: function () {
        var d = db(), code; do { code = R.genCode(rand); } while (d.codes[code]);
        d.codes[code] = { code: code, owner: 'fake-inviter-' + (++d.fake), createdAt: now(), successCount: 0, bonusCount: 0 }; put(d); return code;
      },
      /* a make-believe friend who redeemed `myCode`; stage 'redeemed' | 'qualified' | 'bonused' advances it as the real server would */
      simulateFriend: function (myCode, stage) {
        var d = db(), c = d.codes[myCode]; if (!c) return { ok: false, reason: 'unregistered' };
        var dev = 'fake-device-' + (++d.fake), rid = 'r' + (++d.rid);
        var r = d.redemptions[dev] = { id: rid, code: myCode, inviteeDevice: dev, state: 'pending', createdAt: now(), courtesy: c.successCount >= cap };
        if (stage === 'qualified' || stage === 'bonused') qualifyRedemption(d, r);
        if (stage === 'bonused') bonusRedemption(d, r);
        put(d); return { ok: true, id: rid, state: r.state, courtesy: !!r.courtesy };
      }
    };
    return api;
  }

  /* ---------- Firestore REST + anonymous Auth (no CDN / no SDK) ---------- */
  function sv(v) { return { stringValue: String(v) }; }
  function iv(v) { return { integerValue: String(Math.floor(Number(v) || 0)) }; }
  function bv(v) { return { booleanValue: !!v }; }
  function fromFields(fields) {
    var o = {}, k, v;
    fields = fields || {};
    for (k in fields) {
      if (!Object.prototype.hasOwnProperty.call(fields, k)) continue;
      v = fields[k];
      if (v.stringValue != null) o[k] = v.stringValue;
      else if (v.integerValue != null) o[k] = parseInt(v.integerValue, 10);
      else if (v.doubleValue != null) o[k] = Number(v.doubleValue);
      else if (v.booleanValue != null) o[k] = v.booleanValue;
      else if (v.timestampValue != null) o[k] = v.timestampValue;
      else if (v.nullValue !== undefined) o[k] = null;
    }
    return o;
  }
  function errStatus(body) {
    return (body && body.error && (body.error.status || body.error.message)) || '';
  }
  function isDenied(res) {
    var s = String(errStatus(res && res.body) || '') + ' ' + ((res && res.status) || '');
    return /PERMISSION_DENIED|403/.test(s);
  }

  function createFirebase(fcfg, ctx) {
    ctx = ctx || {};
    if (!fcfg || !fcfg.apiKey || !fcfg.projectId || ctx.allowLive !== true) return createNone();
    if (inHexglenTest() && typeof ctx.fetch !== 'function') {
      throw new Error('referrals firebase adapter: live network is blocked in tests; pass a mock ctx.fetch');
    }
    var fetchFn = typeof ctx.fetch === 'function' ? ctx.fetch : (typeof fetch === 'function' ? fetch : null);
    if (!fetchFn) return createNone();

    var apiKey = fcfg.apiKey, projectId = fcfg.projectId;
    var store = ctx.store;
    var opts = ctx.opts || {};
    var gameId = opts.gameId || 'hexglen';
    var cap = opts.cap || 10;
    var rewardA = opts.rewardA || 1, rewardB = opts.rewardB || 3;
    var currency = opts.currencyName || 'decorations';
    if (String(currency).length >= 32) currency = 'decorations';
    var AUTH_KEY = 'referrals.fbauth';
    var fsBase = 'https://firestore.googleapis.com/v1/projects/' + projectId + '/databases/(default)';
    var AUTH_SIGNUP = 'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + encodeURIComponent(apiKey);
    var AUTH_REFRESH = 'https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(apiKey);

    function loadAuth() { return (store && store.get(AUTH_KEY, null)) || null; }
    function saveAuth(a) { if (store) store.set(AUTH_KEY, a); }

    function http(method, url, body, headers, form) {
      var init = { method: method, headers: Object.assign({}, headers || {}) };
      if (form) {
        init.headers['Content-Type'] = 'application/x-www-form-urlencoded';
        init.body = body;
      } else {
        init.headers['Content-Type'] = init.headers['Content-Type'] || 'application/json';
        if (body != null && method !== 'GET') init.body = typeof body === 'string' ? body : JSON.stringify(body);
      }
      return Promise.resolve(fetchFn(url, init)).then(function (res) {
        return Promise.resolve(res.text()).then(function (text) {
          var parsed = {};
          try { parsed = text ? JSON.parse(text) : {}; } catch (e) { parsed = { raw: text }; }
          return { ok: !!res.ok, status: res.status, body: parsed };
        });
      });
    }

    function signUp() {
      return http('POST', AUTH_SIGNUP, { returnSecureToken: true }).then(function (res) {
        if (!res.ok || !res.body.idToken) return null;
        var a = { idToken: res.body.idToken, refreshToken: res.body.refreshToken, uid: res.body.localId, expiry: Date.now() + (Number(res.body.expiresIn) || 3600) * 1000 };
        saveAuth(a); return a;
      });
    }
    function refresh(prev) {
      return http('POST', AUTH_REFRESH, 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(prev.refreshToken), null, true).then(function (res) {
        if (!res.ok || !(res.body.id_token || res.body.idToken)) return signUp();
        var a = { idToken: res.body.id_token || res.body.idToken, refreshToken: res.body.refresh_token || res.body.refreshToken || prev.refreshToken, uid: res.body.user_id || res.body.userId || prev.uid, expiry: Date.now() + (Number(res.body.expires_in || res.body.expiresIn) || 3600) * 1000 };
        saveAuth(a); return a;
      });
    }
    function ensureAuth() {
      var a = loadAuth();
      if (a && a.idToken && a.uid && a.expiry && a.expiry > Date.now() + 60000) return Promise.resolve(a);
      if (a && a.refreshToken) return refresh(a).catch(function () { return signUp(); });
      return signUp();
    }

    function authed(method, url, body) {
      return ensureAuth().then(function (a) {
        if (!a) return { ok: false, status: 0, body: { error: { status: 'UNAUTHENTICATED' } }, auth: null };
        return http(method, url, body, { Authorization: 'Bearer ' + a.idToken }).then(function (res) {
          if (res.status !== 401) { res.auth = a; return res; }
          return refresh(a).then(function (b) {
            if (!b) { res.auth = null; return res; }
            return http(method, url, body, { Authorization: 'Bearer ' + b.idToken }).then(function (res2) { res2.auth = b; return res2; });
          });
        });
      });
    }

    function docName(col, id) { return 'projects/' + projectId + '/databases/(default)/documents/' + col + '/' + id; }
    function itemName(inviterUid, redemptionId, kind) {
      return 'projects/' + projectId + '/databases/(default)/documents/inboxes/' + gameId + '_' + inviterUid + '/items/' + redemptionId + '_' + kind;
    }
    function getDoc(col, id, transaction) {
      var url = fsBase + '/documents/' + col + '/' + encodeURIComponent(id);
      if (transaction) url += '?transaction=' + encodeURIComponent(transaction);
      return authed('GET', url).then(function (res) {
        if (res.status === 404) return { missing: true, auth: res.auth };
        if (!res.ok) return { error: res, auth: res.auth };
        return { data: fromFields(res.body.fields), name: res.body.name, auth: res.auth };
      });
    }

    function commit(writes, transaction) {
      var body = { writes: writes };
      if (transaction) body.transaction = transaction;
      return authed('POST', fsBase + '/documents:commit', body);
    }
    function beginTx() {
      return authed('POST', fsBase + '/documents:beginTransaction', { options: { readWrite: {} } }).then(function (res) {
        if (!res.ok) return { error: res, auth: res.auth };
        return { transaction: res.body.transaction, auth: res.auth };
      });
    }

    function createWrite(name, fields, transforms, exists) {
      var w = { update: { name: name, fields: fields }, currentDocument: { exists: !!exists } };
      if (transforms && transforms.length) w.updateTransforms = transforms;
      return w;
    }
    function patchWrite(name, fields, mask, transforms) {
      var w = { update: { name: name, fields: fields }, updateMask: { fieldPaths: mask }, currentDocument: { exists: true } };
      if (transforms && transforms.length) w.updateTransforms = transforms;
      return w;
    }
    function serverTime(field) { return { fieldPath: field, setToServerValue: 'REQUEST_TIME' }; }

    function ensurePlayer(auth) {
      return getDoc('players', gameId + '_' + auth.uid).then(function (g) {
        if (g.error) return { error: g.error, auth: auth };
        if (!g.missing) return { ok: true, auth: auth };
        return commit([createWrite(docName('players', gameId + '_' + auth.uid), { gameId: sv(gameId), uid: sv(auth.uid) }, [serverTime('createdAt')], false)]).then(function (res) {
          if (res.ok || /ALREADY_EXISTS|409/.test(String(res.status) + errStatus(res.body))) return { ok: true, auth: auth };
          if (isDenied(res)) return { offline: true, auth: auth };
          return { error: res, auth: auth };
        });
      });
    }

    function ensureDevice(auth, deviceHash) {
      return getDoc('devices', gameId + '_' + deviceHash).then(function (g) {
        if (g.error) return { error: g.error, auth: auth };
        if (!g.missing) return { ok: true, auth: auth };
        return commit([createWrite(docName('devices', gameId + '_' + deviceHash), { deviceHash: sv(deviceHash), uid: sv(auth.uid) }, [serverTime('createdAt')], false)]).then(function (res) {
          if (res.ok || /ALREADY_EXISTS|409/.test(String(res.status) + errStatus(res.body))) return { ok: true, auth: auth };
          if (isDenied(res)) return { offline: true, auth: auth };
          return { error: res, auth: auth };
        });
      });
    }

    function failFrom(res) {
      if (!res) return OFFLINE;
      if (isDenied(res)) return OFFLINE;
      var st = String(res.status || '') + ' ' + errStatus(res.body);
      if (!res.status || /UNAVAILABLE|DEADLINE|ABORTED|500|503|429|0 /.test(st)) return OFFLINE;
      return { ok: false, reason: 'state', status: res.status };
    }

    function registerCode(a) {
      return ensureAuth().then(function (auth) {
        if (!auth) return OFFLINE;
        return ensurePlayer(auth).then(function (p) {
          if (p.offline) return OFFLINE;
          if (p.error) return failFrom(p.error);
          return getDoc('codes', gameId + '_' + a.code).then(function (g) {
            if (g.error) return failFrom(g.error);
            if (!g.missing) {
              if (g.data.ownerUid && g.data.ownerUid !== auth.uid) return { ok: false, reason: 'clash' };
              return ensureDevice(auth, a.deviceHash).then(function (d) { return d.offline ? OFFLINE : (d.error ? failFrom(d.error) : { ok: true, uid: auth.uid }); });
            }
            var writes = [
              createWrite(docName('codes', gameId + '_' + a.code), { gameId: sv(gameId), code: sv(a.code), ownerUid: sv(auth.uid), successCount: iv(0), bonusCount: iv(0) }, [serverTime('createdAt')], false)
            ];
            return getDoc('devices', gameId + '_' + a.deviceHash).then(function (dev) {
              if (dev.error) return failFrom(dev.error);
              if (dev.missing) writes.push(createWrite(docName('devices', gameId + '_' + a.deviceHash), { deviceHash: sv(a.deviceHash), uid: sv(auth.uid) }, [serverTime('createdAt')], false));
              return commit(writes).then(function (res) {
                if (res.ok) return { ok: true, uid: auth.uid };
                if (/ALREADY_EXISTS|409/.test(String(res.status) + errStatus(res.body))) {
                  return getDoc('codes', gameId + '_' + a.code).then(function (g2) {
                    if (g2.missing) return OFFLINE;
                    if (g2.data && g2.data.ownerUid && g2.data.ownerUid !== auth.uid) return { ok: false, reason: 'clash' };
                    return { ok: true, uid: auth.uid };
                  });
                }
                return isDenied(res) ? OFFLINE : failFrom(res);
              });
            });
          });
        });
      }).catch(function () { return OFFLINE; });
    }

    function redeem(a, auth) {
      return getDoc('redemptions', gameId + '_' + a.deviceHash).then(function (ex) {
        if (ex.error) return failFrom(ex.error);
        if (!ex.missing) return ex.data.code === a.code ? { ok: true, duplicate: true, uid: auth.uid } : { ok: false, reason: 'device-used' };
        return getDoc('codes', gameId + '_' + a.code).then(function (g) {
          if (g.error) return failFrom(g.error);
          if (g.missing) return { ok: false, reason: 'invalid' };
          if (g.data.ownerUid === auth.uid) return { ok: false, reason: 'self' };
          if ((g.data.successCount || 0) >= cap) return { ok: false, reason: 'cap' };
          return ensureDevice(auth, a.deviceHash).then(function (d) {
            if (d.offline) return OFFLINE;
            if (d.error) return failFrom(d.error);
            var redId = gameId + '_' + a.deviceHash;
            var fields = {
              gameId: sv(gameId), code: sv(a.code), inviterUid: sv(g.data.ownerUid), inviteeUid: sv(auth.uid),
              deviceHash: sv(a.deviceHash), state: sv('pending'), playUnits: iv(0), dayCount: iv(0)
            };
            return commit([createWrite(docName('redemptions', redId), fields, [serverTime('createdAt')], false)]).then(function (res) {
              if (res.ok || /ALREADY_EXISTS|409/.test(String(res.status) + errStatus(res.body))) return { ok: true, uid: auth.uid };
              return isDenied(res) ? OFFLINE : failFrom(res);
            });
          });
        });
      });
    }

    function meetsA(u, d) { return u >= (opts.qualifyUnits || 3) || (u >= 1 && d >= (opts.qualifyDays || 2)); }
    function meetsB(u, d) { return u >= (opts.bonusUnits || 10) || (u >= 1 && d >= (opts.bonusDays || 3)); }

    function bumpProgress(redId, data, playUnits, dayCount) {
      var u = Math.max(data.playUnits || 0, playUnits || 0), d = Math.max(data.dayCount || 0, dayCount || 0);
      if (u === (data.playUnits || 0) && d === (data.dayCount || 0)) return Promise.resolve({ ok: true });
      return commit([patchWrite(docName('redemptions', redId), { playUnits: iv(u), dayCount: iv(d) }, ['playUnits', 'dayCount'])]).then(function (res) {
        return res.ok || isDenied(res) ? { ok: true } : failFrom(res);
      });
    }

    function inboxWrite(inviterUid, inviteeUid, redemptionId, kind, amount, fromCode) {
      var fields = {
        gameId: sv(gameId), inviterUid: sv(inviterUid), inviteeUid: sv(inviteeUid), redemptionId: sv(redemptionId),
        kind: sv(kind), amount: iv(amount), currency: sv(currency), fromCode: sv(fromCode), claimed: bv(false)
      };
      return createWrite(itemName(inviterUid, redemptionId, kind), fields, [serverTime('createdAt')], false);
    }

    function qualifyOrBonus(a, auth, kind) {
      var redId = gameId + '_' + a.deviceHash;
      var playUnits = typeof a.playUnits === 'number' ? a.playUnits : 0;
      var dayCount = typeof a.dayCount === 'number' ? a.dayCount : 0;
      return beginTx().then(function (tx) {
        var transaction = tx.transaction;
        if (tx.error && !transaction) return failFrom(tx.error);
        return getDoc('redemptions', redId, transaction).then(function (ex) {
          if (ex.error) return failFrom(ex.error);
          if (ex.missing) return { ok: false, reason: 'invalid' };
          var data = ex.data;
          if (data.code !== a.code) return { ok: false, reason: 'invalid' };
          if (kind === 'qualify' && (data.state === 'qualified' || data.state === 'bonused')) return { ok: true, duplicate: true, uid: auth.uid };
          if (kind === 'bonus' && data.state === 'bonused') return { ok: true, duplicate: true, uid: auth.uid };
          if (kind === 'qualify' && data.state !== 'pending') return { ok: false, reason: 'state' };
          if (kind === 'bonus' && data.state !== 'qualified') return { ok: false, reason: 'state' };
          if (kind === 'qualify' && !meetsA(playUnits, dayCount)) return bumpProgress(redId, data, playUnits, dayCount).then(function () { return OFFLINE; });
          if (kind === 'bonus' && !meetsB(playUnits, dayCount)) return bumpProgress(redId, data, playUnits, dayCount).then(function () { return OFFLINE; });
          return getDoc('codes', gameId + '_' + a.code, transaction).then(function (g) {
            if (g.error) return failFrom(g.error);
            if (g.missing) return { ok: false, reason: 'invalid' };
            var writes = [];
            if (kind === 'qualify') {
              writes.push(patchWrite(docName('redemptions', redId), { state: sv('qualified'), playUnits: iv(Math.max(data.playUnits || 0, playUnits)), dayCount: iv(Math.max(data.dayCount || 0, dayCount)) }, ['state', 'playUnits', 'dayCount'], [serverTime('qualifiedAt')]));
              if ((g.data.successCount || 0) < cap) {
                writes.push(patchWrite(docName('codes', gameId + '_' + a.code), { successCount: iv((g.data.successCount || 0) + 1), lastQualifiedDeviceHash: sv(a.deviceHash) }, ['successCount', 'lastQualifiedDeviceHash']));
                writes.push(inboxWrite(g.data.ownerUid, auth.uid, redId, 'A', rewardA, a.code));
              }
            } else {
              writes.push(patchWrite(docName('redemptions', redId), { state: sv('bonused'), playUnits: iv(Math.max(data.playUnits || 0, playUnits)), dayCount: iv(Math.max(data.dayCount || 0, dayCount)) }, ['state', 'playUnits', 'dayCount'], [serverTime('bonusedAt')]));
              writes.push(patchWrite(docName('codes', gameId + '_' + a.code), { bonusCount: iv((g.data.bonusCount || 0) + 1), lastBonusedDeviceHash: sv(a.deviceHash) }, ['bonusCount', 'lastBonusedDeviceHash']));
              writes.push(inboxWrite(g.data.ownerUid, auth.uid, redId, 'B', rewardB, a.code));
            }
            return commit(writes, transaction).then(function (res) {
              if (res.ok) return { ok: true, uid: auth.uid };
              return isDenied(res) || /ABORTED|409/.test(String(res.status) + errStatus(res.body)) ? OFFLINE : failFrom(res);
            });
          });
        });
      });
    }

    function submit(a) {
      return ensureAuth().then(function (auth) {
        if (!auth) return OFFLINE;
        return ensurePlayer(auth).then(function (p) {
          if (p.offline) return OFFLINE;
          if (p.error) return failFrom(p.error);
          if (a.type === 'redeem') return redeem(a, auth);
          if (a.type === 'qualify') return qualifyOrBonus(a, auth, 'qualify');
          if (a.type === 'bonus') return qualifyOrBonus(a, auth, 'bonus');
          return { ok: false, reason: 'state' };
        });
      }).catch(function () { return OFFLINE; });
    }

    function pullInbox(a) {
      return ensureAuth().then(function (auth) {
        if (!auth) return OFFLINE;
        var url = fsBase + '/documents/inboxes/' + encodeURIComponent(gameId + '_' + auth.uid) + '/items?pageSize=100';
        return authed('GET', url).then(function (res) {
          if (res.status === 404) return { ok: true, items: [], successCount: 0, uid: auth.uid };
          if (!res.ok) return isDenied(res) ? OFFLINE : failFrom(res);
          var docs = res.body.documents || [];
          var items = docs.map(function (doc) {
            var d = fromFields(doc.fields);
            var id = (doc.name || '').split('/').pop();
            return { id: id, redemptionId: d.redemptionId, kind: d.kind, fromCode: d.fromCode, claimed: !!d.claimed, amount: d.amount, currency: d.currency };
          }).filter(function (x) { return !x.claimed && (x.kind === 'A' || x.kind === 'B'); });
          function withCount(count) { return { ok: true, items: items, successCount: count, uid: auth.uid }; }
          if (!a || !a.code) return withCount(items.filter(function (x) { return x.kind === 'A'; }).length);
          return getDoc('codes', gameId + '_' + a.code).then(function (g) {
            var n = (!g.missing && g.data && g.data.ownerUid === auth.uid) ? (g.data.successCount || 0) : items.filter(function (x) { return x.kind === 'A'; }).length;
            return withCount(n);
          });
        });
      }).catch(function () { return OFFLINE; });
    }

    function claimInbox(a) {
      return ensureAuth().then(function (auth) {
        if (!auth) return OFFLINE;
        var ids = (a && a.ids) || [];
        if (!ids.length) return { ok: true, uid: auth.uid };
        var writes = ids.map(function (id) {
          return patchWrite('projects/' + projectId + '/databases/(default)/documents/inboxes/' + gameId + '_' + auth.uid + '/items/' + id, { claimed: bv(true) }, ['claimed']);
        });
        return commit(writes).then(function (res) {
          if (res.ok) return { ok: true, uid: auth.uid };
          return isDenied(res) ? OFFLINE : failFrom(res);
        });
      }).catch(function () { return OFFLINE; });
    }

    return { kind: 'firebase', registerCode: registerCode, submit: submit, pullInbox: pullInbox, claimInbox: claimInbox };
  }

  /* 'auto' = the localhost stub when asked for; firebase only when the flag is on AND allowLive is explicitly true; else none.
     Tests and screenshot scripts must never set allowLive. */
  function select(cfg, ctx) {
    ctx = ctx || {};
    var mode = (cfg && cfg.backend) || 'auto';
    if (mode === 'stub' || (mode === 'auto' && ctx.devStub)) return createStub(ctx.store, ctx.opts);
    if (mode === 'none') return createNone();
    var canFb = (mode === 'firebase' || mode === 'auto') && cfg && cfg.firebase && cfg.firebase.apiKey && cfg.firebase.projectId;
    if (canFb && ctx.enabled && ctx.allowLive === true) return createFirebase(cfg.firebase, ctx);
    return createNone();
  }
  return { createNone: createNone, createStub: createStub, createFirebase: createFirebase, select: select };
});
