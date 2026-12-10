/* Cloud save (shared Jonidge spec /workspace/cloud-save/SPEC.md). No accounts, no servers:
 *   iOS     -> iCloud key-value storage (NSUbiquitousKeyValueStore) of the player's own Apple ID  (CloudSavePlugin.swift)
 *   Android -> Google Play Games Services v2 Saved Games (snapshots), silent sign-in             (CloudSavePlugin.java)
 *   Web     -> nothing (local save only).
 * Everything is behind SUNPLOP_CONFIG.CLOUD_SAVE_ENABLED (false until Jonathan enables the capabilities). While it is false
 * this module is inert: no plugin call, nothing stored, the save game is byte-for-byte what it was before.
 *
 * MERGE RULES (documented in CLOUD_SAVE.md; never lose Rays or purchases):
 *  - progress / unlocks / lifetime totals: per field the MAX (level stars, unlockedTo, best streak), best times the MIN,
 *    flags (skipped, chapter bonus paid, welcomed, intros seen, milestones, Joker-bridged days, solved dailies) the UNION.
 *  - owned non-consumables (No ads, Starter): UNION. Store transaction records (iap.granted): UNION by transaction ID;
 *    a refund recorded on either side wins.
 *  - spendable currency (Rays, Streak Jokers) is NEVER summed. It is taken from ONE save, the "currency winner":
 *      * the save whose currency changed most recently (currencyAt), or
 *      * on this device's very first sync (it has never seen the cloud): the save with more Rays (a fresh install never
 *        replaces a cloud wallet with its 50-Ray welcome gift, and a long-played device joining never loses its wallet).
 *    Then every store purchase the winner has not counted yet (transaction IDs only the other save knows) is added once,
 *    and every refund it has not applied yet is deducted once. Purchases are keyed by unique transaction IDs, so this can
 *    never duplicate Rays, and a purchase made on either device is never lost.
 * Pure functions (exportBlob, merge, importBlob) work in Node for the unit tests (tests/cloud-save.test.js). */
(function (root) {
  'use strict';
  var SCHEMA = 1;

  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function keys(o) { return o ? Object.keys(o) : []; }
  function trueSet(a, b) { var r = {}; keys(a).forEach(function (k) { if (a[k]) r[k] = a[k]; }); keys(b).forEach(function (k) { if (b[k] && !r[k]) r[k] = b[k]; }); return r; }
  /** Stable JSON (sorted keys) so equal content always gives equal strings; non-ASCII escaped (iCloud chunks stay ASCII). */
  function canon(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  }
  /** Short content fingerprint (FNV-1a, 2 x 32 bit) stored on the device instead of a copy of the last upload. */
  function hash(s) { var a = 0x811c9dc5, b = 0x01000193 ^ s.length; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; } return a.toString(36) + '.' + b.toString(36); }
  function isDay(k) { return typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k); }
  /** The earlier of two 'YYYY-MM-DD' day keys (either may be missing). */
  function earliestDay(a, b) { return isDay(a) && isDay(b) ? (a < b ? a : b) : (isDay(a) ? a : (isDay(b) ? b : undefined)); }
  function ascii(s) { return s.replace(/[\u007f-\uffff]/g, function (c) { return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4); }); }
  function stringify(blob) { return ascii(canon(blob)); }
  /** Content only (no timestamps / device) -> decides whether two saves differ. */
  function content(b) { var c = {}; keys(b).forEach(function (k) { if (k !== 'updatedAt' && k !== 'currencyAt' && k !== 'deviceId') c[k] = b[k]; }); return canon(c); }

  /** Local save (app.js db) -> compact, version-tagged cloud blob. In-progress boards and settings stay on the device. */
  function exportBlob(db, meta) {
    meta = meta || {};
    var lv = {}, dl = {};
    keys(db.levels).forEach(function (k) { var r = db.levels[k] || {}; if (r.stars || r.skipped || r.best) lv[k] = [r.stars || 0, r.best || 0, r.skipped ? 1 : 0]; });
    keys(db.daily).forEach(function (k) { var r = db.daily[k] || {}; if (r.solved) dl[k] = [Math.max(0, Math.round(r.time || 0)), r.hints || 0, r.onDay ? 1 : 0, r.at || 0]; });
    var granted = {}; keys(db.iap && db.iap.granted).forEach(function (t) { var g = db.iap.granted[t]; granted[t] = [g.sku, g.coins || 0, g.jokers || 0, g.at || 0, g.refunded ? 1 : 0]; });
    var b = {
      schemaVersion: SCHEMA, updatedAt: meta.updatedAt || 0, currencyAt: meta.currencyAt || 0, deviceId: meta.deviceId || '',
      levelSet: db.levelSet || 4,
      wallet: db.wallet || 0, jokers: db.jokers || 0,
      owned: trueSet(db.owned, null), granted: granted,
      levels: lv, unlockedTo: db.unlockedTo || 1, chapterBonus: trueSet(db.chapterBonus, null),
      daily: dl, jokered: trueSet(db.jokered, null), milestones: trueSet(db.milestones, null), best: db.best || 0,
      welcomed: !!db.welcomed, seenHelp: !!(db.settings && db.settings.seenHelp), seenIntro: trueSet(db.seenIntro, null)
    };
    if (isDay(db.dailyAnchor)) b.dailyAnchor = db.dailyAnchor;   // Daily Sun number anchor (earliest wins on merge); omitted when unset
    return b;
  }

  function parse(str) {
    if (!str) return null;
    try { var b = typeof str === 'string' ? JSON.parse(str) : str; return b && typeof b === 'object' && b.schemaVersion ? b : null; } catch (e) { return null; }
  }
  /** Net Rays / Jokers a save has credited for one transaction record (0 once refunded). */
  function net(g, i) { return g && !g[4] ? (g[i] || 0) : 0; }

  /**
   * merge(local, cloud, opts) -> { blob, winner: 'local'|'cloud', addedRays, addedJokers }
   * opts.firstSync: this device has never synced (lastSync unset). Neither input is modified.
   */
  function merge(local, cloud, opts) {
    opts = opts || {};
    if (!cloud) return { blob: local, winner: 'local', addedRays: 0, addedJokers: 0 };
    if (!local) return { blob: cloud, winner: 'cloud', addedRays: 0, addedJokers: 0 };
    var winner;
    if (opts.firstSync) winner = (local.wallet || 0) > (cloud.wallet || 0) ? 'local' : 'cloud';
    else if ((local.currencyAt || 0) !== (cloud.currencyAt || 0)) winner = (local.currencyAt || 0) > (cloud.currencyAt || 0) ? 'local' : 'cloud';
    else winner = (local.updatedAt || 0) > (cloud.updatedAt || 0) ? 'local' : 'cloud';
    var W = winner === 'local' ? local : cloud;

    // store transactions: union by ID, refund wins
    var granted = {}, addR = 0, addJ = 0;
    keys(local.granted).concat(keys(cloud.granted)).forEach(function (t) {
      if (has(granted, t)) return;
      var a = (local.granted || {})[t], b = (cloud.granted || {})[t], g = (a || b).slice();
      if ((a && a[4]) || (b && b[4])) g[4] = 1;
      g[3] = Math.min(a ? a[3] || 0 : Infinity, b ? b[3] || 0 : Infinity);
      granted[t] = g;
      var w = (W.granted || {})[t];
      addR += net(g, 1) - net(w, 1); addJ += net(g, 2) - net(w, 2);
    });

    var levels = {};
    keys(local.levels).concat(keys(cloud.levels)).forEach(function (k) {
      if (has(levels, k)) return;
      var a = (local.levels || {})[k], b = (cloud.levels || {})[k];
      if (!a || !b) { levels[k] = (a || b).slice(); return; }
      var best = a[1] && b[1] ? Math.min(a[1], b[1]) : (a[1] || b[1] || 0);
      levels[k] = [Math.max(a[0] || 0, b[0] || 0), best, (a[2] || b[2]) ? 1 : 0];
    });
    var daily = {};
    keys(local.daily).concat(keys(cloud.daily)).forEach(function (k) {
      if (has(daily, k)) return;
      var a = (local.daily || {})[k], b = (cloud.daily || {})[k];
      if (!a || !b) { daily[k] = (a || b).slice(); return; }
      // keep the record that counts for the streak (solved on the day), then the faster one
      var pick = a[2] !== b[2] ? (a[2] ? a : b) : (a[0] <= b[0] ? a : b);
      daily[k] = pick.slice();
    });
    var blob = {
      schemaVersion: Math.max(local.schemaVersion || SCHEMA, cloud.schemaVersion || SCHEMA),
      updatedAt: Math.max(local.updatedAt || 0, cloud.updatedAt || 0),
      currencyAt: Math.max(local.currencyAt || 0, cloud.currencyAt || 0),
      deviceId: local.deviceId || cloud.deviceId || '',
      levelSet: Math.max(local.levelSet || 4, cloud.levelSet || 4),
      wallet: (W.wallet || 0) + addR, jokers: Math.max(0, (W.jokers || 0) + addJ),
      owned: trueSet(local.owned, cloud.owned), granted: granted,
      levels: levels, unlockedTo: Math.max(local.unlockedTo || 1, cloud.unlockedTo || 1),
      chapterBonus: trueSet(local.chapterBonus, cloud.chapterBonus),
      daily: daily, jokered: trueSet(local.jokered, cloud.jokered), milestones: trueSet(local.milestones, cloud.milestones),
      best: Math.max(local.best || 0, cloud.best || 0),
      welcomed: !!(local.welcomed || cloud.welcomed), seenHelp: !!(local.seenHelp || cloud.seenHelp),
      seenIntro: trueSet(local.seenIntro, cloud.seenIntro)
    };
    var anchorDay = earliestDay(local.dailyAnchor, cloud.dailyAnchor);
    if (anchorDay) blob.dailyAnchor = anchorDay;
    return { blob: blob, winner: winner, addedRays: addR, addedJokers: addJ };
  }

  /** Writes a merged blob back into the local save. Device-only data (settings, in-progress boards, ad counters) stays. */
  function importBlob(db, b) {
    db.wallet = b.wallet; db.jokers = b.jokers;
    db.owned = db.owned || {}; keys(b.owned).forEach(function (k) { db.owned[k] = true; });
    db.iap = db.iap || { granted: {}, waivers: [] }; db.iap.granted = db.iap.granted || {};
    keys(b.granted).forEach(function (t) {
      var g = b.granted[t], cur = db.iap.granted[t] || {};
      db.iap.granted[t] = Object.assign(cur, { sku: g[0], coins: g[1], jokers: g[2], at: g[3] });
      if (g[4]) db.iap.granted[t].refunded = true;
    });
    db.levels = db.levels || {};
    keys(b.levels).forEach(function (k) {
      var l = b.levels[k], cur = db.levels[k] || {};
      db.levels[k] = Object.assign(cur, { stars: l[0], best: l[1] || null, skipped: !!l[2] });
      if (l[0] || l[2]) delete (db.progress || {})['level:' + k];
    });
    db.unlockedTo = Math.max(db.unlockedTo || 1, b.unlockedTo || 1);
    db.daily = db.daily || {};
    keys(b.daily).forEach(function (k) {
      var d = b.daily[k];
      db.daily[k] = { solved: true, time: d[0], hints: d[1], onDay: !!d[2], at: d[3] || 0 };
    });
    ['chapterBonus', 'jokered', 'milestones', 'seenIntro'].forEach(function (f) { db[f] = db[f] || {}; keys(b[f]).forEach(function (k) { if (!db[f][k]) db[f][k] = b[f][k]; }); });
    db.best = Math.max(db.best || 0, b.best || 0);
    if (b.welcomed) db.welcomed = true;
    if (b.seenHelp) { db.settings = db.settings || {}; db.settings.seenHelp = true; }
    db.levelSet = Math.max(db.levelSet || 4, b.levelSet || 4);
    var ad = earliestDay(db.dailyAnchor, b.dailyAnchor); if (ad) db.dailyAnchor = ad;   // keep the earliest Daily Sun anchor
    return db;
  }

  /** A save with no play yet (fresh install): only the welcome gift, nothing solved or bought. */
  function isFresh(b) { return !b || (!keys(b.levels).length && !keys(b.daily).length && !keys(b.granted).length && !keys(b.owned).length); }

  // ---------- backends ----------
  /** Native plugin (window.SunplopNative.CloudSave): isAvailable / load / save / clear. */
  function nativeBackend(plugin) {
    return {
      name: 'native',
      available: function () { return plugin.isAvailable().then(function (r) { return !!(r && r.available); }); },
      load: function () { return plugin.load().then(function (r) { return { data: r && r.data || null, conflict: r && r.conflictData || null }; }); },
      save: function (s) { return plugin.save({ data: s }); },
      clear: function () { return plugin.clear(); },
      onExternalChange: function (fn) { if (plugin.addListener) try { plugin.addListener('cloudChanged', fn); } catch (e) {} }
    };
  }
  /** Local stub (tests, web debugging only): a "cloud" in memory or in a storage object you pass. Never any network. */
  function stubBackend(store, key) {
    key = key || 'sunplop:cloud-stub'; var mem = {};
    store = store || { getItem: function (k) { return has(mem, k) ? mem[k] : null; }, setItem: function (k, v) { mem[k] = v; }, removeItem: function (k) { delete mem[k]; } };
    return {
      name: 'stub', store: store,
      available: function () { return Promise.resolve(true); },
      load: function () { return Promise.resolve({ data: store.getItem(key), conflict: null }); },
      save: function (s) { store.setItem(key, s); return Promise.resolve(); },
      clear: function () { store.removeItem(key); return Promise.resolve(); }
    };
  }

  // ---------- controller ----------
  /**
   * create({ enabled, backend, getDb, save(), onApplied(info), now(), debounceMs, setTimeout, clearTimeout })
   * The app calls touch() from every save, push(kind) after purchases / level complete / background, sync() on launch + resume.
   */
  function create(o) {
    var now = o.now || Date.now, ST = o.setTimeout || function (f, ms) { return setTimeout(f, ms); }, CT = o.clearTimeout || function (h) { clearTimeout(h); };
    var enabled = !!(o.enabled && o.backend), B = o.backend, chain = Promise.resolve(), timer = null, availP = null, applying = false;
    var api = { enabled: enabled, backend: B ? B.name : 'none', lastError: null, syncs: 0, pushes: 0 };
    if (!enabled) {
      var noop = function () { return Promise.resolve(false); };
      api.touch = function () {}; api.sync = noop; api.push = noop; api.flush = noop; api.clear = noop; api.available = noop;
      return api;
    }
    function meta(db) {
      if (!db.cloud) db.cloud = { deviceId: 'd' + now().toString(36) + Math.random().toString(36).slice(2, 10), updatedAt: 0, currencyAt: 0, lastSync: null, w: db.wallet || 0, j: db.jokers || 0 };
      return db.cloud;
    }
    function available() {
      if (!availP) availP = B.available().catch(function () { return false; }).then(function (a) { if (!a) availP = null; return a; });
      return availP;
    }
    function upload(db) {
      var m = meta(db), s = stringify(exportBlob(db, m));
      return B.save(s).then(function () { api.pushes++; m.lastSync = now(); m.pushed = hash(content(parse(s))); o.save(); return true; });
    }
    /** Called from app.js save(): keeps the timestamps; a currency change schedules a debounced push. */
    api.touch = function (db) {
      if (applying) return;
      var m = meta(db), t = now();
      m.updatedAt = t;
      if ((db.wallet || 0) !== m.w || (db.jokers || 0) !== m.j) { m.currencyAt = t; m.w = db.wallet || 0; m.j = db.jokers || 0; api.push('currency'); }
    };
    /** Fetch, merge, apply locally, push back if the cloud is behind. Resolves { restored, changedLocal, pushed } or false. */
    api.sync = function (reason) {
      chain = chain.then(function () {
        return available().then(function (ok) {
          if (!ok) return false;
          return B.load().then(function (r) {
            var db = o.getDb(), m = meta(db), first = m.lastSync == null;
            var local = exportBlob(db, m), cloud = parse(r && r.data), other = parse(r && r.conflict);
            if (other) cloud = cloud ? merge(cloud, other).blob : other;
            var res = merge(local, cloud, { firstSync: first }), changedLocal = !!cloud && content(res.blob) !== content(local);
            var restored = first && !!cloud && isFresh(local) && !isFresh(cloud);
            if (changedLocal) {
              applying = true;
              try { importBlob(db, res.blob); m.w = db.wallet; m.j = db.jokers; m.currencyAt = res.blob.currencyAt; m.updatedAt = Math.max(m.updatedAt, res.blob.updatedAt); o.save(); }
              finally { applying = false; }
            }
            api.syncs++;
            var needPush = !cloud || content(res.blob) !== content(cloud);
            if (!needPush) m.pushed = hash(content(cloud));
            var done = function (pushed) { m.lastSync = now(); o.save(); var info = { reason: reason, restored: restored, changedLocal: changedLocal, pushed: pushed, winner: res.winner }; if (o.onApplied) o.onApplied(info); return info; };
            return needPush ? upload(db).then(function () { return done(true); }) : done(false);
          });
        });
      }).catch(function (e) { api.lastError = (e && e.message) || String(e); return false; });
      return chain;
    };
    /** kind 'currency' -> debounced (debounceMs, default 5 s); 'purchase' | 'level' | 'background' -> now. */
    api.push = function (kind) {
      if (kind === 'currency') {
        if (timer) return Promise.resolve(false);
        timer = ST(function () { timer = null; api.flush(); }, o.debounceMs == null ? 5000 : o.debounceMs);
        return Promise.resolve(false);
      }
      return api.flush();
    };
    api.flush = function () {
      if (timer) { CT(timer); timer = null; }
      chain = chain.then(function () {
        return available().then(function (ok) {
          if (!ok) return false;
          var db = o.getDb(), m = meta(db);
          // never overwrite a cloud save this device has not merged yet: first contact always goes through sync()
          if (m.lastSync == null) return false;
          if (m.pushed && m.pushed === hash(content(exportBlob(db, m)))) return false;
          return upload(db);
        });
      }).catch(function (e) { api.lastError = (e && e.message) || String(e); return false; });
      return chain.then(function (r) { var db = o.getDb(); return (db.cloud && db.cloud.lastSync == null) ? api.sync('first-push') : r; });
    };
    /** "Delete my data": removes the cloud copy too. */
    api.clear = function () {
      chain = chain.then(function () { return available().then(function (ok) { return ok ? B.clear().then(function () { return true; }) : false; }); }).catch(function () { return false; });
      return chain;
    };
    api.available = available;
    if (B.onExternalChange) B.onExternalChange(function () { api.sync('external'); });
    return api;
  }

  /** Picks the backend from the config: 'auto' = native plugin on iOS / Android, none on the web. */
  function backendFor(cfg, platform) {
    cfg = cfg || {};
    if (cfg.backend === 'stub') return stubBackend(cfg.stubStore || null, cfg.stubKey);
    var N = platform && platform.N;
    if (platform && platform.native && (platform.os === 'ios' || platform.os === 'android') && N && N.CloudSave) return nativeBackend(N.CloudSave);
    return null;
  }

  var CloudSave = { SCHEMA: SCHEMA, exportBlob: exportBlob, importBlob: importBlob, merge: merge, parse: parse, stringify: stringify,
    content: content, isFresh: isFresh, create: create, stubBackend: stubBackend, nativeBackend: nativeBackend, backendFor: backendFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = CloudSave;
  root.CloudSave = CloudSave;
})(typeof self !== 'undefined' ? self : this);
