/* Cloud save for Minimuddle (spec: /workspace/cloud-save/SPEC.md). No accounts, no servers of ours, no cost:
 *   iOS     -> iCloud key-value store (NSUbiquitousKeyValueStore), the player's own iCloud
 *   Android -> Google Play Games Services v2 Saved Games (snapshot), the player's own Play Games profile
 *   web     -> nothing (local save only)
 * Everything is behind MG_CONFIG.CLOUD_SAVE_ENABLED (false until the owner enables the capabilities). While it is false this module
 * never touches a backend. If iCloud / Play Games is unavailable or any call fails, the local save simply carries on.
 *
 * Merge rules (SPEC "Merge rules"): progress, unlocks and lifetime totals = per-field max (bests of "lower is better" games = min);
 * spendable coins = the value from the MOST RECENTLY UPDATED save (never summed); owned looks / remove-ads = union.
 * Push: after purchases, coin/progress changes (debounced 5 s), a finished round, and when the app goes to the background.
 * Pull: on launch and on resume. A fresh install that finds cloud data restores it silently and toasts "Progress restored".
 * This file is plain data logic + a small engine, so tests/cloudsave.test.js runs it in Node against a stub backend. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MG_CLOUD = api;
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  var SCHEMA = 1, MAX_BYTES = 200 * 1024, MAX_COINS = 1e9;
  var FIELDS = ['coins', 'owned', 'eq', 'unlocked', 'best', 'plays', 'diff', 'lastDiff', 'noAds', 'stars', 'stickers', 'streak', 'ach', 'stat'];

  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function num(x, lo, hi) { x = +x; return isFinite(x) ? Math.min(hi, Math.max(lo, x)) : null; }
  function numMap(x) { var o = {}; if (isObj(x)) Object.keys(x).slice(0, 500).forEach(function (k) { var v = num(x[k], -1e12, 1e12); if (v != null) o[String(k).slice(0, 40)] = v; }); return o; }
  function flagMap(x) { var o = {}; if (isObj(x)) Object.keys(x).slice(0, 500).forEach(function (k) { if (x[k]) o[String(k).slice(0, 40)] = 1; }); return o; }
  function ownedMap(x) { var o = {}; if (isObj(x)) Object.keys(x).slice(0, 20).forEach(function (t) { o[String(t).slice(0, 20)] = flagMap(x[t]); }); return o; }
  function strMap(x) { var o = {}; if (isObj(x)) Object.keys(x).slice(0, 50).forEach(function (k) { if (typeof x[k] === 'string') o[String(k).slice(0, 20)] = x[k].slice(0, 40); }); return o; }
  function streakObj(x) { x = isObj(x) ? x : {}; return { n: Math.round(num(x.n, 0, 1e6) || 0), best: Math.round(num(x.best, 0, 1e6) || 0), last: typeof x.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.last) ? x.last : '', lastAt: Math.round(num(x.lastAt, 0, 1e15) || 0) }; }
  function stable(v) { if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']'; if (isObj(v)) return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}'; return JSON.stringify(v); }

  /** the synced part of a save, normalised */
  function synced(s) {
    return { coins: Math.round(num(s.coins, 0, MAX_COINS) || 0), owned: ownedMap(s.owned), eq: strMap(s.eq), unlocked: flagMap(s.unlocked), best: numMap(s.best), plays: numMap(s.plays), diff: strMap(s.diff), lastDiff: typeof s.lastDiff === 'string' ? s.lastDiff.slice(0, 10) : '', noAds: !!s.noAds, stars: numMap(s.stars), stickers: flagMap(s.stickers), streak: streakObj(s.streak), ach: strMap(s.ach), stat: numMap(s.stat) };
  }
  function hash(s) { return stable(synced(s)); }

  /** compact, version-tagged blob (SPEC: schemaVersion, updatedAt, deviceId, balances, owned, progress, lifetime stats) */
  function toBlob(s, deviceId) { var b = synced(s); b.schemaVersion = SCHEMA; b.updatedAt = Math.round(num(s.cloudTs, 0, 1e15) || 0); b.deviceId = String(deviceId || s.deviceId || '').slice(0, 32); return b; }

  /** parse + validate what came back from the cloud. Never throws. { ok, blob } | { ok:false, reason } */
  function parse(json) {
    var raw = json; if (raw == null || raw === '') return { ok: false, reason: 'empty' };
    if (typeof raw === 'string') { if (raw.length > MAX_BYTES * 2) return { ok: false, reason: 'size' }; try { raw = JSON.parse(raw); } catch (e) { return { ok: false, reason: 'corrupt' }; } }
    if (!isObj(raw)) return { ok: false, reason: 'corrupt' };
    var v = +raw.schemaVersion; if (!isFinite(v) || v < 1) return { ok: false, reason: 'corrupt' };
    if (v > SCHEMA) return { ok: false, reason: 'newer-app' };   // written by a newer version of the app: leave it alone
    var b = synced(raw); b.schemaVersion = v; b.updatedAt = Math.round(num(raw.updatedAt, 0, 1e15) || 0); b.deviceId = typeof raw.deviceId === 'string' ? raw.deviceId.slice(0, 32) : '';
    return { ok: true, blob: b };
  }

  function totalPlays(s) { var n = 0, p = s.plays || {}; Object.keys(p).forEach(function (k) { n += +p[k] || 0; }); return n; }

  /** merge a validated remote blob into a local save. Returns a NEW state object (local with merged synced fields). */
  function merge(local, remote, lowerIsBetter, opt) {
    opt = opt || {}; lowerIsBetter = lowerIsBetter || {};
    var L = synced(local), R = remote, lts = +local.cloudTs || 0;
    var remoteNewer = opt.preferRemote ? true : R.updatedAt > lts;
    var N = remoteNewer ? R : L, O = remoteNewer ? L : R, out = {};
    out.coins = N.coins;                                                       // most recently updated save, never summed
    out.owned = {}; Object.keys(L.owned).concat(Object.keys(R.owned)).forEach(function (t) { out.owned[t] = Object.assign({}, L.owned[t] || {}, R.owned[t] || {}); });   // union
    out.unlocked = Object.assign({}, L.unlocked, R.unlocked);
    out.plays = {}; Object.keys(L.plays).concat(Object.keys(R.plays)).forEach(function (k) { out.plays[k] = Math.max(L.plays[k] || 0, R.plays[k] || 0); });
    out.best = {}; Object.keys(L.best).concat(Object.keys(R.best)).forEach(function (k) {
      var a = L.best[k], b = R.best[k]; out.best[k] = a == null ? b : b == null ? a : (lowerIsBetter[k] ? Math.min(a, b) : Math.max(a, b)); });
    out.eq = {}; Object.keys(Object.assign({}, O.eq, N.eq)).forEach(function (t) { var id = N.eq[t] != null ? N.eq[t] : O.eq[t]; if (out.owned[t] && out.owned[t][id]) out.eq[t] = id; else if (O.eq[t] != null && out.owned[t] && out.owned[t][O.eq[t]]) out.eq[t] = O.eq[t]; });
    out.stars = {}; Object.keys(L.stars).concat(Object.keys(R.stars)).forEach(function (k) { out.stars[k] = Math.max(L.stars[k] || 0, R.stars[k] || 0); });   // stars / stickers: max / union
    out.stickers = Object.assign({}, L.stickers, R.stickers);
    out.streak = (R.streak.lastAt > L.streak.lastAt ? R.streak : L.streak); out.streak = Object.assign({}, out.streak, { best: Math.max(L.streak.best, R.streak.best) });   // daily streak: the device that played the daily last
    out.ach = Object.assign({}, L.ach, R.ach);   // awards: union (earned stays earned)
    out.stat = {}; Object.keys(L.stat).concat(Object.keys(R.stat)).forEach(function (k) { out.stat[k] = Math.max(L.stat[k] || 0, R.stat[k] || 0); });   // lifetime counters: max
    out.diff = Object.assign({}, O.diff, N.diff); out.lastDiff = N.lastDiff || O.lastDiff; out.noAds = L.noAds || R.noAds;
    var s = Object.assign({}, local); FIELDS.forEach(function (f) { s[f] = out[f]; });
    s.cloudTs = Math.max(lts, R.updatedAt);
    return s;
  }

  /** does a remote blob look like "the same install's data" or a fresh device that should just adopt it? */
  function isFreshLocal(local, remote) {
    if (!(+local.cloudTs > 0)) return true;                                    // the player never changed anything here
    return !local.cloudSeen && totalPlays(local) <= 3 && totalPlays(remote) > totalPlays(local);   // a few rounds before the first fetch landed
  }

  /* ---------- engine ---------- */
  /** opts: backend{available(),load(),save(json)}, getState(), apply(newState, info), lowerIsBetter(), canApply(), now(), setTimer, clearTimer, debounceMs */
  function create(opts) {
    var backend = opts.backend || null, debounceMs = opts.debounceMs == null ? 5000 : opts.debounceMs, timer = null, pending = null, lastPull = 0, busy = null;
    var setT = opts.setTimer || function (f, ms) { return setTimeout(f, ms); }, clrT = opts.clearTimer || function (t) { clearTimeout(t); };
    var now = opts.now || function () { return Date.now(); };
    var E = { on: !!backend, stats: { pulls: 0, pushes: 0, restored: 0 } };
    function avail() { try { return Promise.resolve(backend.available()).then(function (a) { return !!(a && (a === true || a.available)); }, function () { return false; }); } catch (e) { return Promise.resolve(false); } }
    function doPush() {
      if (!backend) return Promise.resolve({ skipped: 'off' });
      var s = opts.getState(); if (!(+s.cloudTs > 0)) return Promise.resolve({ skipped: 'nothing-to-back-up' });
      var json = JSON.stringify(toBlob(s, s.deviceId)); if (json.length > MAX_BYTES) return Promise.resolve({ skipped: 'too-big' });
      return avail().then(function (a) { if (!a) return { skipped: 'unavailable' }; return Promise.resolve(backend.save(json)).then(function () { E.stats.pushes++; return { pushed: true }; }, function () { return { error: true }; }); });
    }
    function handle(blob, why) {
      if (opts.canApply && !opts.canApply()) { pending = blob; return { deferred: true }; }
      pending = null; var local = opts.getState(), fresh = isFreshLocal(local, blob), lib = opts.lowerIsBetter ? opts.lowerIsBetter() : {};
      var merged = merge(local, blob, lib, { preferRemote: fresh }); merged.cloudSeen = true;
      var changed = hash(merged) !== hash(local), res = { merged: true, fresh: fresh, changed: changed };
      if (changed || !local.cloudSeen) { if (changed) E.stats.restored++; opts.apply(merged, { fresh: fresh && changed, why: why }); }
      return Promise.resolve(res).then(function (r) { if (hash(merged) !== hash(blob) || merged.cloudTs > blob.updatedAt) return doPush().then(function () { return r; }); return r; });
    }
    E.sync = function (o) {
      o = o || {}; if (!backend) return Promise.resolve({ skipped: 'off' });
      if (busy) return busy; var t = now(); if (!o.force && t - lastPull < 3000) return Promise.resolve({ skipped: 'throttled' }); lastPull = t;
      busy = avail().then(function (a) {
        if (!a) return { skipped: 'unavailable' };
        return Promise.resolve(backend.load()).then(function (r) {
          E.stats.pulls++; var json = r && typeof r === 'object' && 'json' in r ? r.json : r, p = parse(json);
          if (!p.ok) { if (p.reason === 'empty') { var s = opts.getState(); if (!s.cloudSeen) { s.cloudSeen = true; } return doPush().then(function (x) { return { empty: true, push: x }; }); } return { skipped: p.reason }; }
          return handle(p.blob, o.why || 'sync');
        }, function () { return { error: true }; });
      }).catch(function () { return { error: true }; }).then(function (r) { busy = null; return r; });
      return busy;
    };
    E.changed = function () { if (!backend) return; if (timer) clrT(timer); timer = setT(function () { timer = null; doPush(); }, debounceMs); };
    E.flush = function () { if (!backend) return Promise.resolve({ skipped: 'off' }); if (timer) { clrT(timer); timer = null; } return doPush(); };
    E.onHub = function () { if (pending) return handle(pending, 'hub'); return null; };
    E.hasPending = function () { return !!pending; };
    return E;
  }

  /* ---------- backends ---------- */
  /** native: the in-app Capacitor plugin "CloudSave" (iOS NSUbiquitousKeyValueStore / Android Play Games snapshots) */
  function nativeBackend(plugin) {
    return { name: 'native',
      available: function () { return plugin.isAvailable().then(function (r) { return !!(r && r.available); }); },
      load: function () { return plugin.load().then(function (r) { return r ? r.json : null; }); },
      save: function (json) { return plugin.save({ json: json }); } };
  }
  /** in-memory / storage-backed stand-in for tests (never touches iCloud, Play Games or the network) */
  function stubBackend(store, o) {
    o = o || {}; store = store || { json: null };
    return { name: 'stub', store: store, calls: { available: 0, load: 0, save: 0 }, down: !!o.down,
      available: function () { this.calls.available++; return Promise.resolve(!this.down); },
      load: function () { this.calls.load++; if (this.down) return Promise.reject(new Error('down')); return Promise.resolve(o.read ? o.read() : store.json); },
      save: function (json) { this.calls.save++; if (this.down) return Promise.reject(new Error('down')); if (o.write) o.write(json); else store.json = json; return Promise.resolve(); } };
  }

  return { SCHEMA: SCHEMA, FIELDS: FIELDS, synced: synced, hash: hash, toBlob: toBlob, parse: parse, merge: merge, isFreshLocal: isFreshLocal, create: create, nativeBackend: nativeBackend, stubBackend: stubBackend };
});
