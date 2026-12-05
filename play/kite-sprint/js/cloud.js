/* Cloud save (iCloud key-value on iOS, Google Play Games Saved Games on Android). OFF by default: KC_CONFIG.CLOUD_SAVE_ENABLED === false.
 * Spec: /workspace/cloud-save/SPEC.md. No accounts, no sign-up UI, no servers of ours: the save is backed up to the player's OWN iCloud / Play Games
 * account and Jonidge cannot read it. Web build: no cloud save. Without the platform capability the module stays silent and the local save is used.
 *
 * What is synced (compact JSON, a few KB): currency (rings, Breeze), owned cosmetics / kites / packs, equipped items, kite upgrades, Endless perk stock,
 * World stars + best times, Endless best, streak, lifetime run count. NOT synced: ghosts / best daily runs (large, device-local), daily quest progress,
 * ads counters, settings, referral data (own key). Daily, practice and ghost races never read any of this, so fairness is untouched.
 *
 * Merge (same for all Jonidge games): progress / unlocks / lifetime totals = max per field; owned items = union (a purchase is never lost);
 * spendable currency (and perk stock, equipped items) = the value from the most recently updated save (never summed, so no duplication exploit);
 * a brand-new save that never played never wins over one that did.
 *
 * Native side: a Capacitor plugin named 'KiteCloudSave' (isAvailable / read / write) implemented per platform; see native/cloud-save/README.md.
 * Until that plugin and the capability exist, calls reject (UNIMPLEMENTED) and the game quietly keeps the local save.
 * Tests use the in-page 'mock' backend (?cloud=mock, browser only, localStorage) or a fake plugin object. */
(function (root) {
  'use strict';
  var SCHEMA = 1, GAME = 'kite-sprint', MAX_BYTES = 200 * 1024;
  var cfg = (root.KC_CONFIG && root.KC_CONFIG.cloudSave) || {};
  var N = root.KiteNative || null, native = !!(N && N.isNative);
  var qs = null; try { qs = new URLSearchParams(root.location.search).get('cloud'); } catch (e) {}
  var ID = /^[a-z0-9_\-]{1,40}$/i;

  function num(v, max) { v = Number(v); return isFinite(v) && v > 0 ? Math.min(Math.floor(v), max || 1e9) : 0; }
  function idList(a) { var o = [], s = {}; (Array.isArray(a) ? a : []).slice(0, 200).forEach(function (x) { if (typeof x === 'string' && ID.test(x) && !s[x]) { s[x] = 1; o.push(x); } }); return o; }
  function intMap(m, max) { var o = {}; if (m && typeof m === 'object') Object.keys(m).slice(0, 400).forEach(function (k) { if (ID.test(k)) { var n = num(m[k], max); if (n) o[k] = n; } }); return o; }
  function flagMap(m) { var o = {}; if (m && typeof m === 'object') Object.keys(m).slice(0, 100).forEach(function (k) { if (ID.test(k) && m[k]) o[k] = 1; }); return o; }
  function day(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null; }

  /** Whitelist + clamp. Anything unknown, malformed or hostile is dropped, so a corrupted or tampered cloud blob cannot break the game. */
  function clean(p) {
    if (!p || typeof p !== 'object') return null;
    var sv = Number(p.schemaVersion); if (!(sv >= 1) || sv > SCHEMA) return null;   // a newer schema than we understand: ignore it (never overwrite it either)
    if (p.game && p.game !== GAME) return null;
    var cur = p.currency || {}, own = p.owned || {}, gear = p.gear || {}, pk = p.perks || {}, pr = p.progress || {}, st = p.streak || {}, eq = p.equip || {}, tiers = {}, best = {}, equip = {};
    if (gear.tiers && typeof gear.tiers === 'object') Object.keys(gear.tiers).slice(0, 40).forEach(function (k) { if (ID.test(k)) { var t = intMap(gear.tiers[k], 20); if (Object.keys(t).length) tiers[k] = t; } });
    if (pr.best && typeof pr.best === 'object') Object.keys(pr.best).slice(0, 200).forEach(function (k) { var b = pr.best[k]; if (ID.test(k) && b && isFinite(b.time) && b.time > 0) best[k] = { time: Number(b.time), rings: num(b.rings, 1000) }; });
    ['kite', 'tail', 'trail'].forEach(function (s) { if (typeof eq[s] === 'string' && ID.test(eq[s])) equip[s] = eq[s]; });
    return {
      schemaVersion: SCHEMA, game: GAME, updatedAt: num(p.updatedAt, 8e15), deviceId: typeof p.deviceId === 'string' ? p.deviceId.slice(0, 40) : '',
      currency: { rings: num(cur.rings), breeze: num(cur.breeze) },
      owned: { kite: idList(own.kite), tail: idList(own.tail), trail: idList(own.trail) }, packs: flagMap(p.packs), equip: equip,
      gear: { owned: idList(gear.owned), equipped: typeof gear.equipped === 'string' && ID.test(gear.equipped) ? gear.equipped : '', tiers: tiers },
      perks: { stock: intMap(pk.stock, 99), armed: idList(pk.armed) },
      progress: { stars: intMap(pr.stars, 3), best: best, endlessBest: num(pr.endlessBest, 1e7), endlessRuns: num(pr.endlessRuns, 1e7), endlessBiome: typeof pr.endlessBiome === 'string' && ID.test(pr.endlessBiome) ? pr.endlessBiome : '', tutDone: !!pr.tutDone },
      streak: { n: num(st.n, 100000), last: day(st.last), freezes: num(st.freezes, 9) },
      lifetime: { runs: num(p.lifetime && p.lifetime.runs, 1e7) }
    };
  }

  /** Compact, version-tagged snapshot of the parts of the save that are worth restoring. */
  function pack(d, meta) {
    meta = meta || {};
    return clean({
      schemaVersion: SCHEMA, game: GAME, updatedAt: d.updatedAt || meta.updatedAt || 0, deviceId: meta.deviceId || d.deviceId || '',
      currency: { rings: d.rings, breeze: d.breeze }, owned: d.owned, packs: d.packs, equip: d.equip, gear: d.gear,
      perks: { stock: d.endless && d.endless.perks, armed: d.endless && d.endless.armed },
      progress: { stars: d.world && d.world.stars, best: d.world && d.world.best, endlessBest: d.endless && d.endless.best, endlessRuns: d.endless && d.endless.runs, endlessBiome: d.endless && d.endless.bestBiome, tutDone: d.tutDone },
      streak: { n: d.streak, last: d.lastDaily, freezes: d.freezes }, lifetime: { runs: d.runs }
    });
  }

  /** A save that never really played (fresh install). It must never beat a played save for the spendable fields. */
  function pristine(p) {
    return p.lifetime.runs === 0 && !Object.keys(p.progress.stars).length && !p.progress.endlessBest && p.gear.owned.length <= 1 && !Object.keys(p.packs).length &&
      p.owned.kite.length <= 1 && p.owned.tail.length <= 1 && p.owned.trail.length <= 1 && !Object.keys(p.gear.tiers).length;
  }
  function union(a, b) { var o = a.slice(); b.forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }
  function maxMap(a, b) { var o = {}; Object.keys(a).forEach(function (k) { o[k] = a[k]; }); Object.keys(b).forEach(function (k) { o[k] = Math.max(o[k] || 0, b[k]); }); return o; }

  /** merge(local, remote) -> merged snapshot. Both are cleaned first; neither argument is modified. Merging is idempotent and order independent
   * except for the "most recently updated wins" fields, where a tie keeps the larger value. */
  function merge(local, remote) {
    var a = clean(local), b = clean(remote);
    if (!b) return a; if (!a) return b;
    var newer;   // which side supplies the spendable fields
    if (pristine(a) !== pristine(b)) newer = pristine(a) ? b : a;
    else if (a.updatedAt !== b.updatedAt) newer = a.updatedAt > b.updatedAt ? a : b;
    else newer = null;
    var older = newer === a ? b : a, m = JSON.parse(JSON.stringify(newer || a));
    if (!newer) { m.currency = { rings: Math.max(a.currency.rings, b.currency.rings), breeze: Math.max(a.currency.breeze, b.currency.breeze) }; m.perks.stock = maxMap(a.perks.stock, b.perks.stock); m.perks.armed = union(a.perks.armed, b.perks.armed); }
    m.updatedAt = Math.max(a.updatedAt, b.updatedAt); m.deviceId = a.deviceId;
    // purchases / unlocks: union, never lost
    ['kite', 'tail', 'trail'].forEach(function (s) { m.owned[s] = union(a.owned[s], b.owned[s]); });
    m.packs = maxMap(a.packs, b.packs); m.gear.owned = union(a.gear.owned, b.gear.owned);
    // upgrade tiers: max per kite and stat
    m.gear.tiers = {}; union(Object.keys(a.gear.tiers), Object.keys(b.gear.tiers)).forEach(function (k) { m.gear.tiers[k] = maxMap(a.gear.tiers[k] || {}, b.gear.tiers[k] || {}); });
    // equipped: from the newer save, but only something that is actually owned
    ['kite', 'tail', 'trail'].forEach(function (s) { var e = (newer || a).equip[s] || (older).equip[s]; if (e && m.owned[s].indexOf(e) >= 0) m.equip[s] = e; else delete m.equip[s]; });
    var ge = (newer || a).gear.equipped || older.gear.equipped; m.gear.equipped = ge && m.gear.owned.indexOf(ge) >= 0 ? ge : (m.gear.owned.indexOf('breeze') >= 0 ? 'breeze' : (m.gear.owned[0] || ''));
    m.perks.armed = m.perks.armed.filter(function (k) { return (m.perks.stock[k] || 0) > 0; });
    // progress: max
    var pa = a.progress, pb = b.progress, p = m.progress;
    p.stars = maxMap(pa.stars, pb.stars); p.best = {};
    union(Object.keys(pa.best), Object.keys(pb.best)).forEach(function (k) { var x = pa.best[k], y = pb.best[k]; p.best[k] = !x ? y : !y ? x : (y.time < x.time ? y : x); });
    p.endlessBest = Math.max(pa.endlessBest, pb.endlessBest); p.endlessBiome = (pb.endlessBest > pa.endlessBest ? pb : pa).endlessBiome || pa.endlessBiome || pb.endlessBiome;
    p.endlessRuns = Math.max(pa.endlessRuns, pb.endlessRuns); p.tutDone = pa.tutDone || pb.tutDone;
    m.lifetime = { runs: Math.max(a.lifetime.runs, b.lifetime.runs) };
    // streak: the side that flew the daily most recently owns the streak and its freezes (ties: the longer streak)
    var sa = a.streak, sb = b.streak, s2 = !sa.last ? sb : !sb.last ? sa : sa.last !== sb.last ? (sa.last > sb.last ? sa : sb) : (sb.n > sa.n ? sb : sa);
    m.streak = { n: s2.n, last: s2.last, freezes: s2.freezes };
    return m;
  }

  /** Content signature that ignores updatedAt / deviceId, used to avoid pointless writes and ping-pong between devices. */
  function sig(p) { if (!p) return ''; var c = JSON.parse(JSON.stringify(p)); delete c.updatedAt; delete c.deviceId; return stable(c); }
  function stable(v) {
    if (Array.isArray(v)) { var parts = v.map(stable); if (v.every(function (x) { return typeof x === 'string'; })) parts.sort(); return '[' + parts.join(',') + ']'; }   // id lists are sets: order never matters
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}';
    return JSON.stringify(v);
  }

  // ---------- backends ----------
  /** Native: the 'KiteCloudSave' Capacitor plugin (iCloud key-value on iOS, Play Games Saved Games on Android). */
  function nativeBackend(plugin) {
    return {
      name: native && N.platform === 'ios' ? 'icloud' : 'playgames',
      available: function () { return plugin.isAvailable().then(function (r) { return !!(r && r.available); }).catch(function () { return false; }); },
      read: function () { return plugin.read().then(function (r) { return r && typeof r.data === 'string' && r.data ? r.data : null; }); },
      write: function (s) { return plugin.write({ data: s }).then(function () { return true; }); }
    };
  }
  /** Browser test backend: a pretend cloud in localStorage (key kitesprint:cloudmock), only with ?cloud=mock and never in the native app. */
  function mockBackend() {
    var K = 'kitesprint:cloudmock';
    return {
      name: 'mock', available: function () { return Promise.resolve(true); },
      read: function () { try { return Promise.resolve(root.localStorage.getItem(K)); } catch (e) { return Promise.resolve(null); } },
      write: function (s) { try { root.localStorage.setItem(K, s); } catch (e) { return Promise.reject(e); } return Promise.resolve(true); }
    };
  }

  var FLAG = !!(root.KC_CONFIG && root.KC_CONFIG.CLOUD_SAVE_ENABLED);
  var backend = null, store = null, busy = Promise.resolve(), timer = null, state = { restoredAt: 0, lastError: null, lastSync: 0, syncs: 0, writes: 0 };
  function pickBackend() {
    if (backend) return backend;
    if (!native && qs === 'mock') backend = mockBackend();                         // browser tests only
    else if (native && FLAG) {
      var plugin = (cfg.plugin) || (root.Capacitor && root.Capacitor.registerPlugin ? root.Capacitor.registerPlugin(cfg.pluginName || 'KiteCloudSave') : null);
      if (plugin) backend = nativeBackend(plugin);
    }
    return backend;
  }
  var Cloud = {
    SCHEMA: SCHEMA, state: state, clean: clean, pack: pack, merge: merge, sig: sig, pristine: pristine,
    /** Hook: function (kind) {} called after a restore changed the local save (kind 'restored' on a fresh install, 'merged' otherwise). */
    onChange: null,
    /** On only when the flag is true (native) or in the browser test mode. Web builds never sync. */
    enabled: function () { return !!pickBackend() && ((qs === 'mock' && !native) || FLAG); },
    backendName: function () { var b = pickBackend(); return b ? b.name : null; },
    /** Test seam: inject a fake backend ({name, available, read, write}). */
    _useBackend: function (b) { backend = b; },   // the flag still decides whether it is used
    attach: function (s) { store = s; return Cloud; },
    /** Fetch the cloud copy, merge, apply it locally, and write back if the merged result differs from the cloud copy. Never rejects. */
    sync: function (reason) {
      busy = busy.then(function () { return run(reason); }).catch(function (e) { state.lastError = (e && e.message) || String(e); return { ok: false, error: state.lastError }; });
      return busy;
    },
    /** Schedule a debounced push (~5 s) after currency / progress changes; urgent = now (purchases, level complete, going to background). */
    changed: function (urgent) {
      if (!Cloud.enabled() || !store) return;
      if (timer) { clearTimeout(timer); timer = null; }
      if (urgent) { Cloud.push('urgent'); return; }
      timer = setTimeout(function () { timer = null; Cloud.push('debounced'); }, cfg.debounceMs || 5000);
    },
    /** Push the local snapshot now. Merges with the cloud copy first, so a stale device cannot overwrite newer progress. */
    push: function (reason) { return Cloud.sync(reason || 'push'); },
    flush: function () { if (timer) { clearTimeout(timer); timer = null; return Cloud.push('flush'); } return busy; }
  };

  function run(reason) {
    var b = pickBackend(); if (!Cloud.enabled() || !b || !store) return Promise.resolve({ ok: false, skipped: true });
    return b.available().then(function (av) {
      if (!av) return { ok: false, skipped: true, reason: 'unavailable' };   // no iCloud account / Play Games: local save only, silently
      return b.read().then(function (raw) {
        var remote = null;
        if (raw) {
          if (raw.length > MAX_BYTES) raw = null;   // absurd size: treat as junk (and replace it with our compact save)
          else {
            var parsed = null; try { parsed = JSON.parse(raw); } catch (e) {}
            if (parsed && Number(parsed.schemaVersion) > SCHEMA) return { ok: false, skipped: true, reason: 'newer_schema' };   // written by a newer app: read nothing, overwrite nothing
            remote = clean(parsed);
          }
        }
        var local = store.snapshot(), merged = remote ? merge(local, remote) : local, wasFresh = pristine(local), changedLocal = remote && sig(merged) !== sig(local);
        if (changedLocal) { store.applyCloud(merged); Cloud.state.restoredAt = Date.now(); if (Cloud.onChange) Cloud.onChange(wasFresh ? 'restored' : 'merged'); merged = store.snapshot(); }
        var skipWrite = remote && sig(merged) === sig(remote) || pristine(merged) && !remote;   // nothing new for the cloud; never upload an empty save
        state.syncs++; state.lastSync = Date.now();
        if (skipWrite) return { ok: true, restored: !!changedLocal, fresh: wasFresh, wrote: false };
        var out = JSON.stringify(merged); if (out.length > MAX_BYTES) return { ok: false, error: 'too_large' };
        return b.write(out).then(function () { state.writes++; return { ok: true, restored: !!changedLocal, fresh: wasFresh, wrote: true }; });
      });
    });
  }

  root.KCCloud = Cloud;
  if (typeof module !== 'undefined' && module.exports) module.exports = Cloud;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));
