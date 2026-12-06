/* Pinchshore cloud save (spec: /workspace/cloud-save/SPEC.md, decided by Jonathan 2026-12-05).
 * iOS: iCloud key-value store. Android: Play Games Services v2 Saved Games. Web: none (local only).
 * No accounts, no servers of ours. Everything is behind CCBrand.flags.cloudSave (CLOUD_SAVE_ENABLED, false by default):
 * while it is false this file never calls any native plugin, so the shipping build behaves exactly as before.
 *
 * Native side: a tiny Capacitor plugin called "CloudSave" with the same three calls on both platforms
 *   isAvailable() -> { available: bool, reason?: string }
 *   read({ key }) -> { data: string | null }
 *   write({ key, data }) -> { ok: bool }
 * Sources and wiring steps: native/cloud-save/ and launch/CLOUD-SAVE.md.
 *
 * Merge rules (same for all Jonidge games): progress, unlocks and lifetime totals take the max, owned items are a union,
 * spendable currency comes from the most recently updated save (never summed). A fresh install restores silently. */
(function (root) {
  'use strict';
  var SCHEMA = 1, GAME = 'pinchshore', CLOUD_KEY = 'pinchshore-cloud-v1';
  var META_KEY = 'pinchshore-cloud-meta-v1', BACKUP_KEY = 'pinchshore-save-backup-v1';
  var MAX_BYTES = 900 * 1024;           // iCloud KV allows 1 MB per app; stay well under
  var DEBOUNCE_MS = 5000, TIMEOUT_MS = 8000;
  // device-local state that must never travel between phones (online identity, caches, logs)
  var LOCAL_ONLY = ['playerId', 'onlineInbox', 'cupsSynced', 'botCache', 'raidLog', 'attacks', 'seenInbox', 'raidTick', 'cloud'];
  var CURRENCY = ['sand', 'pearls', 'gems'];
  // non-consumables: re-granted from the stores by Restore Purchases, and always a union in cloud merges
  var NON_CONSUMABLE = ['remove_ads', 'starter_pack', 'tide_pass'];

  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function num(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }
  function union(a, b) { var out = (a || []).slice(); (b || []).forEach(function (v) { if (out.indexOf(v) < 0) out.push(v); }); return out; }
  function maxMap(a, b) { var o = clone(a || {}); Object.keys(b || {}).forEach(function (k) { if (typeof b[k] === 'number') o[k] = Math.max(num(o[k]), b[k]); else if (o[k] == null) o[k] = clone(b[k]); }); return o; }
  function orMap(a, b) { var o = clone(a || {}); Object.keys(b || {}).forEach(function (k) { o[k] = !!(o[k] || b[k]); }); return o; }

  // ---------- pure helpers (unit-tested in tests/cloudsave.test.js) ----------
  var C = { SCHEMA: SCHEMA, CLOUD_KEY: CLOUD_KEY, LOCAL_ONLY: LOCAL_ONLY, NON_CONSUMABLE: NON_CONSUMABLE, MAX_BYTES: MAX_BYTES };

  // a save that has never been played: a fresh install (or a wiped one)
  C.isPristine = function (s) {
    if (!s) return true;
    return !num(s.unlocked) && !(s.stars || []).some(function (x) { return x > 0; }) && !num(s.xp) &&
      !num(s.sand) && !num(s.pearls) && !num(s.gems) && !Object.keys(s.bought || {}).length && !num((s.stats || {}).wins);
  };
  C.compact = function (s) { var o = clone(s) || {}; LOCAL_ONLY.forEach(function (k) { delete o[k]; }); return o; };
  C.wrap = function (s, updatedAt, deviceId) {
    return { schemaVersion: SCHEMA, game: GAME, updatedAt: updatedAt || Date.now(), deviceId: deviceId || '', save: C.compact(s) };
  };
  // parse + validate a cloud blob; anything odd returns null so it can never overwrite a good local save
  C.parse = function (str) {
    if (!str || typeof str !== 'string' || str.length > MAX_BYTES) return null;
    try {
      var b = JSON.parse(str);
      if (!b || b.game !== GAME || typeof b.schemaVersion !== 'number' || b.schemaVersion > SCHEMA) return null;
      if (!b.save || typeof b.save !== 'object' || !Array.isArray(b.save.stars) || typeof b.updatedAt !== 'number') return null;
      return b;
    } catch (e) { return null; }
  };
  // comparable fingerprint (ignores device-local fields)
  C.fingerprint = function (s) { return JSON.stringify(C.compact(s)); };

  /* Merge two saves. `newer` decides currency, settings, village layout and dailies. Progress takes the max, owned
   * things are a union. `firstSync` = this install has never synced yet: then currency is the max of the two (a
   * restore onto a phone that was already played offline must not wipe either side; max, never a sum). */
  C.merge = function (local, cloud, localAt, cloudAt, firstSync) {
    var localNewer = num(localAt) >= num(cloudAt);
    var N = localNewer ? local : cloud, O = localNewer ? cloud : local;
    var m = clone(N);
    LOCAL_ONLY.forEach(function (k) { if (local[k] !== undefined) m[k] = clone(local[k]); else delete m[k]; });
    CURRENCY.forEach(function (k) { m[k] = firstSync ? Math.max(num(local[k]), num(cloud[k])) : num(N[k]); });
    // progress and unlocks: max
    m.unlocked = Math.max(num(N.unlocked), num(O.unlocked));
    var st = [], len = Math.max((N.stars || []).length, (O.stars || []).length);
    for (var i = 0; i < len; i++) st[i] = Math.max(num((N.stars || [])[i]), num((O.stars || [])[i]));
    m.stars = st;
    m.xp = Math.max(num(N.xp), num(O.xp));
    m.level = Math.max(num(N.level) || 1, num(O.level) || 1);
    m.up = maxMap(N.up, O.up);
    if (N.cards || O.cards) {
      m.cards = clone(N.cards || {});
      Object.keys(O.cards || {}).forEach(function (k) {
        var a = m.cards[k], b = O.cards[k];
        if (!a) m.cards[k] = clone(b); else a.lv = Math.max(num(a.lv), num(b.lv));
      });
      Object.keys(m.cards).forEach(function (k) { if (m.up && m.up[k] != null) { var lv = Math.max(num(m.up[k]), num(m.cards[k].lv)); m.up[k] = lv; m.cards[k].lv = lv; } });
    }
    m.stats = maxMap(N.stats, O.stats);            // lifetime totals
    m.seen = orMap(N.seen, O.seen);
    m.beaten = Math.max(num(N.beaten), num(O.beaten)) || N.beaten || O.beaten;
    // owned items: union
    m.bought = orMap(N.bought, O.bought);
    m.adsRemoved = !!(N.adsRemoved || O.adsRemoved);
    m.cosmetics = clone(N.cosmetics || { owned: [] });
    m.cosmetics.owned = union((N.cosmetics || {}).owned, (O.cosmetics || {}).owned);
    if (N.pass || O.pass) {
      var np = N.pass || {}, op = O.pass || {};
      m.pass = clone(np);
      if ((np.season || 1) === (op.season || 1)) {
        m.pass.xp = Math.max(num(np.xp), num(op.xp));
        m.pass.premium = !!(np.premium || op.premium);
        m.pass.freeClaim = union(np.freeClaim, op.freeClaim); // a claimed reward stays claimed (no double claims)
        m.pass.premClaim = union(np.premClaim, op.premClaim);
      }
    }
    return m;
  };
  // grant non-consumables the store says the player owns (never currency: consumables are not restorable)
  C.applyEntitlements = function (save, skus) {
    var added = [];
    var prefix = 'com.jonidge.pinchshore.';
    try { var B = root.CCBrand; if (B && B.iap && B.iap.productPrefix) prefix = B.iap.productPrefix + '.'; } catch (e) {}
    (skus || []).forEach(function (sku) {
      if (sku && sku.indexOf(prefix) === 0) sku = sku.slice(prefix.length);
      if (sku === 'no_ads') sku = 'remove_ads';                 // RevenueCat entitlement name
      if (NON_CONSUMABLE.indexOf(sku) < 0) return;
      save.bought = save.bought || {};
      var had = !!save.bought[sku];
      save.bought[sku] = true;
      if (sku === 'remove_ads' && !save.adsRemoved) { save.adsRemoved = true; added.push(sku); return; }
      if (sku === 'tide_pass' && save.pass && !save.pass.premium) { save.pass.premium = true; added.push(sku); return; }
      if (sku === 'starter_pack') { // re-grant the cosmetic, not the one-off currency
        save.cosmetics = save.cosmetics || { owned: [] }; save.cosmetics.owned = save.cosmetics.owned || [];
        if (save.cosmetics.owned.indexOf('pirate') < 0) { save.cosmetics.owned.push('pirate'); added.push(sku); return; }
      }
      if (!had) added.push(sku);
    });
    return added;
  };

  // ---------- adapters ----------
  function withTimeout(p, ms) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej(new Error('timeout')); }, ms || TIMEOUT_MS);
      Promise.resolve(p).then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }
  function platform() {
    var cap = root.Capacitor;
    var native = !!(cap && ((cap.isNativePlatform && cap.isNativePlatform()) || (cap.platform && cap.platform !== 'web')));
    var os = native ? ((cap.getPlatform && cap.getPlatform()) || cap.platform || 'web') : 'web';
    return { native: native, os: os };
  }
  // same JS shape for iCloud KV (iOS) and Play Games Saved Games (Android)
  function nativeAdapter(plugin, os) {
    return {
      kind: os === 'ios' ? 'icloud' : 'playgames',
      available: function () { return withTimeout(plugin.isAvailable()).then(function (r) { return !!(r && r.available); }); },
      read: function () { return withTimeout(plugin.read({ key: CLOUD_KEY })).then(function (r) { return r && typeof r.data === 'string' ? r.data : null; }); },
      write: function (str) { return withTimeout(plugin.write({ key: CLOUD_KEY, data: str })).then(function (r) { return !!(r && r.ok); }); }
    };
  }
  var noop = { kind: 'none', available: function () { return Promise.resolve(false); }, read: function () { return Promise.resolve(null); }, write: function () { return Promise.resolve(false); } };
  // in-memory stand-in for tests (and a fake "other phone")
  C.memoryAdapter = function (initial) {
    var store = { data: initial == null ? null : initial, writes: 0, fail: false, offline: false };
    return {
      kind: 'memory', store: store,
      available: function () { return Promise.resolve(!store.offline); },
      read: function () { return store.fail ? Promise.reject(new Error('network')) : Promise.resolve(store.data); },
      write: function (s) { if (store.fail) return Promise.reject(new Error('network')); store.data = s; store.writes++; return Promise.resolve(true); }
    };
  };

  // ---------- runtime ----------
  var st = { enabled: false, adapter: noop, reason: 'off', timer: null, dirty: false, busy: null, last: null, hooks: null, meta: null };
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } return null; }
  function loadMeta() {
    var m = null; try { m = JSON.parse(ls(META_KEY) || 'null'); } catch (e) {}
    if (!m || typeof m !== 'object') m = {};
    if (!m.deviceId) m.deviceId = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    m.localAt = num(m.localAt); m.syncedAt = num(m.syncedAt); m.fp = m.fp || '';
    return m;
  }
  function saveMeta() { ls(META_KEY, JSON.stringify(st.meta)); }

  /* opts: { enabled, getSave(), setSave(save), persistLocal(), toast(msg), adapter (tests), forceWeb } */
  C.init = function (opts) {
    opts = opts || {};
    st.hooks = opts; st.meta = loadMeta();
    st.enabled = !!opts.enabled;
    var p = platform(), plugin = root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.CloudSave;
    if (opts.adapter) { st.adapter = opts.adapter; st.reason = 'injected'; st.enabled = opts.enabled !== false; }
    else if (!st.enabled) { st.adapter = noop; st.reason = 'off'; }
    else if (!p.native) { st.adapter = noop; st.reason = 'web'; }
    else if (!plugin) { st.adapter = noop; st.reason = 'no-plugin'; }
    else { st.adapter = nativeAdapter(plugin, p.os); st.reason = p.os; }
    // Re-base without stamping a new time: whatever changed since the last session is the boot-time daily tick,
    // which must not make this phone look "newer" than progress another phone pushed in the meantime.
    var s0 = opts.getSave && opts.getSave();
    if (s0) { var fp0 = C.fingerprint(s0); if (fp0 !== st.meta.fp) { st.meta.fp = fp0; st.dirty = true; } saveMeta(); }
    return C.status();
  };
  C.status = function () { return { enabled: st.enabled, kind: st.adapter.kind, reason: st.reason, dirty: st.dirty, last: st.last, syncedAt: st.meta ? st.meta.syncedAt : 0 }; };
  C.active = function () { return st.enabled && st.adapter !== noop; };
  // call whenever the local save was written: stamps updatedAt only when the content really changed
  C.touch = function () {
    if (!st.hooks || !st.meta) return false;
    var s = st.hooks.getSave && st.hooks.getSave(); if (!s) return false;
    var fp = C.fingerprint(s);
    if (fp !== st.meta.fp) { st.meta.fp = fp; st.meta.localAt = Date.now(); st.dirty = true; saveMeta(); return true; }
    return false;
  };

  /* Fetch, merge, apply, push. Never throws; on any failure the local save stays as it is and the push is retried later. */
  C.sync = function (why) {
    if (!C.active()) return Promise.resolve({ ok: false, reason: st.reason });
    if (st.busy) return st.busy;
    var A = st.adapter, H = st.hooks, M = st.meta;
    st.busy = Promise.resolve().then(function () { return A.available(); }).then(function (ok) {
      if (!ok) return { ok: false, reason: 'unavailable' };      // iCloud off / no Play Games: local only, silently
      return A.read().then(function (str) {
        C.touch();
        var local = H.getSave(), cloud = C.parse(str), out = { ok: true, why: why, restored: false, merged: false, pushed: false };
        if (str && !cloud) out.badCloud = true;                    // unreadable/foreign blob: ignore, overwrite with ours
        if (cloud) {
          var firstSync = !M.syncedAt;
          var same = C.fingerprint(cloud.save) === C.fingerprint(local);
          if (!same) {
            var next;
            if (C.isPristine(local)) { next = C.merge(local, cloud.save, 0, cloud.updatedAt, false); out.restored = !C.isPristine(cloud.save); }
            else next = C.merge(local, cloud.save, M.localAt, cloud.updatedAt, firstSync);
            ls(BACKUP_KEY, JSON.stringify(local));                   // one-step undo kept on the phone
            H.setSave(next); if (H.persistLocal) H.persistLocal();
            out.merged = true;
            if (out.restored && H.toast) H.toast('Progress restored');
            C.touch();
          }
        }
        var cur = H.getSave(), fp = C.fingerprint(cur);
        if (!cloud || C.fingerprint(cloud.save) !== fp) {
          var blob = JSON.stringify(C.wrap(cur, Math.max(M.localAt, Date.now()), M.deviceId));
          if (blob.length > MAX_BYTES) return Object.assign(out, { ok: false, reason: 'too-big' });
          return A.write(blob).then(function (w) { out.pushed = !!w; if (w) { st.dirty = false; M.syncedAt = Date.now(); saveMeta(); } return out; });
        }
        st.dirty = false; M.syncedAt = Date.now(); saveMeta();
        return out;
      });
    }).catch(function (e) { st.dirty = true; return { ok: false, reason: 'error', error: String(e && e.message || e) }; })
      .then(function (r) { st.busy = null; st.last = r; return r; });
    return st.busy;
  };
  /* reason: 'change' (debounced ~5 s), 'purchase' | 'level' | 'background' (right away) */
  C.notify = function (reason) {
    if (!C.active()) return;
    C.touch();
    clearTimeout(st.timer); st.timer = null;
    if (reason === 'change') { st.timer = setTimeout(function () { st.timer = null; C.sync('change'); }, DEBOUNCE_MS); return; }
    C.sync(reason);
  };
  // "Delete my account & data": overwrite the backup in the player's own cloud with an empty save, so it cannot come back
  C.wipe = function (emptySave) {
    clearTimeout(st.timer); st.timer = null;
    if (!C.active()) return Promise.resolve(false);
    var blob = JSON.stringify(Object.assign(C.wrap(emptySave || { stars: [] }, Date.now(), st.meta.deviceId), { wiped: true }));
    return Promise.resolve().then(function () { return st.adapter.write(blob); }).catch(function () { return false; });
  };
  C.flushPending = function () { if (st.timer) { clearTimeout(st.timer); st.timer = null; return C.sync('flush'); } return Promise.resolve(null); };
  C._state = st;

  root.CCCloudSave = C;
  if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
