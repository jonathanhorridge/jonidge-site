/* Cloud save (SPEC: /workspace/cloud-save/SPEC.md). Backs the burrow up to the player's OWN iCloud (iOS, NSUbiquitousKeyValueStore) or
 * Google Play Games (Android, Saved Games snapshot). No accounts, no servers of ours; Jonidge cannot read the backup.
 *
 * The whole thing is behind PB_CONFIG.CLOUD_SAVE_ENABLED (false until the iCloud capability / the Play Games project exist) and does
 * nothing on the web build. This module has no DOM and no globals except PB_CLOUD, so it is tested in Node against a stub plugin.
 *
 * Plugin contract (window.PocketNative.CloudSave; native: ios CloudSavePlugin.swift, android CloudSavePlugin.java):
 *   status() -> { available: bool, provider: 'icloud' | 'playgames' }       (no iCloud account / no Play Games sign-in = available:false)
 *   load()   -> { data: string | null }                                      (the JSON blob this module wrote last)
 *   save({ data }) -> { ok: true }
 *
 * Rules (spec "Merge rules"):
 *   - blob = { schemaVersion, game, updatedAt, deviceId, currency, owned, stats, settings, state } as compact JSON, version-tagged.
 *   - launch + resume: fetch; if the cloud copy is from another device and differs, MERGE (max for progress / unlocks / lifetime totals,
 *     union for owned items, spendable currency from the most recently updated save, never summed). Local is backed up before a merge.
 *   - push after purchases, level-ups, background (immediately) and other changes (debounced ~5 s).
 *   - fresh install with cloud data: restore silently ("Progress restored").
 *   - Start over writes a "wiped" tombstone so the old burrow is not restored again. */
(function (root) {
  'use strict';
  var SCHEMA = 1, GAME = 'pocket-burrow', MAX_BYTES = 900 * 1024, SOFT_BYTES = 60 * 1024;
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function hash(str) { var h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36); }
  function keys(o) { return Object.keys(o || {}).sort(); }

  /** Signature of what matters for a backup: currency, owned items, progress, lifetime stats. Not timers, rng, lastSeen, visit-day or season counters (those change by themselves,
   so a brand-new burrow that merely booted still counts as pristine). */
  function sigOf(s) {
    var rooms = [], k;
    for (k in (s.cells || {})) { var c = s.cells[k]; rooms.push(k + (c.dug ? 'd' : '') + (c.room ? ':' + c.room.id + ':' + c.room.lvl : '')); }
    var decor = keys(s.decor && s.decor.owned).filter(function (d) { return s.decor.owned[d]; });
    var album = keys(s.album).map(function (id) { return id + (s.album[id] && s.album[id].resident ? '+' : ''); });
    return hash([s.acorns, s.berries, s.supporter ? 1 : 0, JSON.stringify(s.goods || {}), decor.join(), (s.iap && s.iap.tx || []).length, JSON.stringify(s.stats || {}),
      s.quest && s.quest.i, s.tut, album.join(), keys(s.albumClaimed).join(), rooms.sort().join(), (s.digs || []).length, s.season && s.season.claimed ? 1 : 0].join('|'));
  }
  function isPristine(s, S) { return !!S && sigOf(s) === sigOf(S.newState(0)); }

  function makeBlob(state, meta) {
    var st = clone(state), settings = st.settings || {};
    return { schemaVersion: SCHEMA, game: GAME, updatedAt: meta.updatedAt, deviceId: meta.deviceId,
      currency: { acorns: st.acorns, berries: st.berries },
      owned: { supporter: !!st.supporter, decor: keys(st.decor && st.decor.owned).filter(function (d) { return st.decor.owned[d]; }), purchases: (st.iap && st.iap.tx || []).length },
      stats: st.stats || {}, settings: { sound: settings.sound, music: settings.music, southern: settings.southern, reduceMotion: settings.reduceMotion, reduceMotionSet: settings.reduceMotionSet },
      state: st };
  }
  function tombstone(meta) { return { schemaVersion: SCHEMA, game: GAME, updatedAt: meta.updatedAt, deviceId: meta.deviceId, wiped: true }; }
  /** -> { blob } | { error: 'invalid' | 'newer' | 'other-game' } */
  function parseBlob(str) {
    var b; try { b = JSON.parse(str); } catch (e) { return { error: 'invalid' }; }
    if (!b || typeof b !== 'object' || typeof b.schemaVersion !== 'number') return { error: 'invalid' };
    if (b.schemaVersion > SCHEMA) return { error: 'newer' };
    if (b.game && b.game !== GAME) return { error: 'other-game' };
    if (!b.wiped && (!b.state || typeof b.state !== 'object' || !b.state.cells)) return { error: 'invalid' };
    if (!isFinite(b.updatedAt)) b.updatedAt = 0;
    return { blob: b };
  }

  /** Merge two saves of the same burrow. The result is a NEW object; neither input is changed.
   *  o.cloudAt / o.localAt: updatedAt of each; the more recently updated one supplies spendable currency, goods, layout and timers.
   *  o.preferCloud: this install never reached the cloud (offline first launch), so the cloud copy counts as the newer one.
   *  o.S: PB_SIM (used to let friends from imported rooms move in). */
  function merge(local, cloud, o) {
    o = o || {}; var lt = o.localAt || 0, ct = o.cloudAt || 0, cloudWins = !!o.preferCloud || ct > lt;
    var base = clone(cloudWins ? cloud : local), other = clone(cloudWins ? local : cloud), k;
    function maxNum(a, b) { return (isFinite(a) ? a : 0) > (isFinite(b) ? b : 0) ? a : b; }
    // owned: union
    base.supporter = !!(base.supporter || other.supporter);
    base.decor = base.decor || { owned: {}, placed: {} }; base.decor.owned = base.decor.owned || {};
    for (k in ((other.decor || {}).owned || {})) if (other.decor.owned[k]) base.decor.owned[k] = base.decor.owned[k] || other.decor.owned[k];
    var tx = (base.iap && base.iap.tx || []).slice(); ((other.iap || {}).tx || []).forEach(function (t) { if (tx.indexOf(t) < 0) tx.push(t); });
    base.iap = Object.assign({}, base.iap, { tx: tx.slice(-200) });
    base.albumClaimed = Object.assign({}, other.albumClaimed, base.albumClaimed);
    // album: union; visits max; the resident flag stays with the room it lives in (friends of imported rooms settle below)
    base.album = base.album || {};
    for (k in (other.album || {})) {
      var b = base.album[k], x = other.album[k];
      if (!b) base.album[k] = Object.assign({}, x, { resident: false, since: null });
      else { b.visits = maxNum(b.visits, x.visits); if (x.met && (!b.met || x.met < b.met)) b.met = x.met; }
    }
    // lifetime totals and progress counters: max
    base.stats = Object.assign({}, base.stats); for (k in (other.stats || {})) base.stats[k] = maxNum(base.stats[k], other.stats[k]);
    base.visitDays = maxNum(base.visitDays, other.visitDays); base.tut = maxNum(base.tut, other.tut);
    base.quest = Object.assign({}, base.quest, { i: maxNum((base.quest || {}).i, (other.quest || {}).i) });
    base.vis = Object.assign({}, base.vis, { uid: maxNum((base.vis || {}).uid, (other.vis || {}).uid) });
    if (other.createdAt && (!base.createdAt || other.createdAt < base.createdAt)) base.createdAt = other.createdAt;
    base.lastSeen = maxNum(base.lastSeen, other.lastSeen);
    // progress: tunnels and rooms. A room id exists once; the same room in the same cell keeps the higher level.
    var seen = {}; for (k in base.cells) if (base.cells[k].room) seen[base.cells[k].room.id] = k;
    for (k in other.cells) {
      var oc = other.cells[k], bc = base.cells[k];
      if (!bc) { bc = base.cells[k] = { dug: !!oc.dug }; if (oc.foyer) bc.foyer = true; }
      else if (oc.dug) bc.dug = true;
      if (oc.room) {
        if (bc.room && bc.room.id === oc.room.id) bc.room.lvl = maxNum(bc.room.lvl, oc.room.lvl);
        else if (!bc.room && (seen[oc.room.id] === undefined)) { bc.room = Object.assign({}, oc.room, { critters: [], giftAt: null, giftReady: false }); seen[oc.room.id] = k; }
      }
    }
    base.digs = (base.digs || []).filter(function (d) { var c = base.cells[d.x + ',' + d.y]; return !(c && c.dug); });
    // a critter lives in exactly one room
    var home = {}; for (k in base.cells) if (base.cells[k].room) base.cells[k].room.critters = (base.cells[k].room.critters || []).filter(function (id) { if (home[id]) return false; home[id] = 1; return true; });
    for (k in base.album) if (base.album[k].resident && !home[k]) { base.album[k].resident = false; base.album[k].since = null; }
    // settings are per device: keep this device's own
    base.settings = Object.assign({}, base.settings, local.settings);
    if (o.S) { var norm = o.S.deserialize(JSON.stringify(base), o.now || Date.now()); if (norm) { o.S.settleFriends(norm, o.now || Date.now()); base = norm; } }
    return base;
  }

  function withTimeout(p, ms) {
    return new Promise(function (resolve) {
      var done = false, t = setTimeout(function () { if (!done) { done = true; resolve({ __timeout: true }); } }, ms);
      Promise.resolve(p).then(function (v) { if (!done) { done = true; clearTimeout(t); resolve(v); } }, function (e) { if (!done) { done = true; clearTimeout(t); resolve({ __error: (e && e.message) || String(e) }); } });
    });
  }
  function bad(r) { return !r || r.__timeout || r.__error; }

  /** o: { enabled, plugin, metaStore{read,write}, S, now(), getState(), applyState(state, info), backupLocal(raw), debounceMs, timeoutMs, rand() } */
  function create(o) {
    var enabled = !!(o.enabled && o.plugin && o.S), S = o.S, now = o.now || Date.now, debounceMs = o.debounceMs == null ? 5000 : o.debounceMs, timeoutMs = o.timeoutMs || 4000;
    var meta = readMeta(), timer = null, chain = Promise.resolve(), blocked = false, stopped = false, availability = null;
    function readMeta() { var m = {}; try { m = JSON.parse(o.metaStore.read() || '{}') || {}; } catch (e) {}
      if (!m.deviceId) { m.deviceId = 'd' + Math.floor((o.rand ? o.rand() : Math.random()) * 1e9).toString(36) + now().toString(36); }
      return Object.assign({ localUpdatedAt: 0, lastSig: null, lastPushedSig: null, lastPushedAt: 0, wipedAt: 0, pendingWipe: false, freshUnsynced: false }, m); }
    function writeMeta() { if (!enabled) return; try { o.metaStore.write(JSON.stringify(meta)); } catch (e) {} }
    function queue(fn) { var r = chain.then(fn, fn); chain = r.then(function () {}, function () {}); return r; }

    function available() {
      if (!enabled) return Promise.resolve(false); if (availability !== null) return Promise.resolve(availability);
      return withTimeout(o.plugin.status(), timeoutMs).then(function (r) { if (bad(r)) return false; availability = !!r.available; return availability; });
    }
    /** -> { kind: 'off' | 'unavailable' | 'error' | 'none' | 'blocked' | 'ok', blob?, stale? } */
    function fetchCloud() {
      return available().then(function (av) {
        if (!enabled) return { kind: 'off' }; if (!av) return { kind: 'unavailable' };
        return withTimeout(o.plugin.load(), timeoutMs).then(function (r) {
          if (bad(r)) return { kind: 'error' };
          if (!r.data) return { kind: 'none' };
          var p = parseBlob(r.data);
          if (p.error === 'newer') { blocked = true; return { kind: 'blocked' }; }     // written by a newer app: never overwrite it
          if (p.error) return { kind: 'none', invalid: true };
          if (p.blob.wiped || p.blob.updatedAt <= meta.wipedAt) return { kind: 'none', wiped: true };
          return { kind: 'ok', blob: p.blob };
        });
      });
    }
    function stateOf(blob) { return S.deserialize(JSON.stringify(blob.state), now()); }
    /** Raw write of the current burrow (or the pending "wiped" marker). Runs inside queue(). */
    function doSave(force) {
      if (!enabled || blocked || stopped) return Promise.resolve('skipped');
      var s = o.getState(); if (!s) return Promise.resolve('skipped');
      var pristine = isPristine(s, S);
      if (pristine && !force && !meta.pendingWipe) return Promise.resolve('skipped');
      var sig = sigOf(s); if (sig === meta.lastPushedSig && !force) return Promise.resolve('unchanged');
      return available().then(function (av) {
        if (!av) return 'unavailable';
        var data;
        if (pristine && meta.pendingWipe) data = JSON.stringify(tombstone({ updatedAt: meta.wipedAt || now(), deviceId: meta.deviceId }));
        else { data = JSON.stringify(makeBlob(s, { updatedAt: meta.localUpdatedAt || now(), deviceId: meta.deviceId })); if (data.length > MAX_BYTES) return 'too-big'; }
        return withTimeout(o.plugin.save({ data: data }), timeoutMs).then(function (r) {
          if (bad(r)) return 'error';
          meta.lastPushedSig = sig; meta.lastPushedAt = now(); meta.pendingWipe = false; writeMeta(); return 'pushed';
        });
      });
    }
    /** Push the burrow. Pull-before-push: if ANOTHER device wrote the cloud copy since we last looked, merge first, so a push can never
     *  overwrite progress this device has not seen. */
    function push(force) {
      return queue(function () {
        if (!enabled || blocked || stopped) return 'skipped';
        var s = o.getState(); if (!s) return 'skipped';
        if (isPristine(s, S) && !force && !meta.pendingWipe) return 'skipped';
        if (sigOf(s) === meta.lastPushedSig && !force) return 'unchanged';
        return fetchCloud().then(function (r) {
          if (stopped) return 'stopped';
          if (r.kind === 'blocked' || r.kind === 'error') return r.kind;
          if (r.kind === 'ok' && r.blob.deviceId !== meta.deviceId) return handle(r);
          return doSave(force);
        });
      });
    }
    /** Reconcile with a fetched cloud answer (launch / resume / before a push). Runs inside queue(). */
    function handle(r) {
      var local = o.getState(); if (!local) return Promise.resolve('skipped');
      if (r.kind === 'error' || r.kind === 'unavailable' || r.kind === 'off' || r.kind === 'blocked') return Promise.resolve(r.kind);
      var lsig = sigOf(local);
      if (r.kind === 'none') { meta.freshUnsynced = false; writeMeta(); return doSave(false); }
      var blob = r.blob, cs = stateOf(blob); if (!cs) { blocked = true; return Promise.resolve('blocked'); }
      var csig = sigOf(cs);
      if (csig === lsig) { meta.lastPushedSig = lsig; meta.freshUnsynced = false; writeMeta(); return Promise.resolve('same'); }
      if (blob.deviceId === meta.deviceId) return doSave(false);               // our own earlier write: local is simply ahead
      if (isPristine(local, S)) {                                              // nothing local to lose: take the cloud save
        cs.settings.notifications = local.settings.notifications; meta.localUpdatedAt = blob.updatedAt; meta.freshUnsynced = false; meta.lastPushedSig = csig;
        adopt(cs, { restored: true }); writeMeta(); return Promise.resolve('restored');
      }
      var merged = merge(local, cs, { localAt: meta.localUpdatedAt, cloudAt: blob.updatedAt, preferCloud: meta.freshUnsynced, S: S, now: now() }), msig = sigOf(merged);
      meta.freshUnsynced = false;
      if (msig === lsig) return doSave(false);                                  // local already has everything the cloud has
      try { if (o.backupLocal) o.backupLocal(S.serialize(local)); } catch (e) {}   // never lose the local save
      meta.localUpdatedAt = now(); adopt(merged, { merged: true });
      if (msig === csig) { meta.lastPushedSig = csig; writeMeta(); return Promise.resolve('merged'); }
      writeMeta(); return doSave(false).then(function () { return 'merged'; });
    }
    function schedule() { if (!enabled || stopped || timer) return; timer = setTimeout(function () { timer = null; push(false); }, debounceMs); }
    function adopt(state, info) { meta.lastSig = sigOf(state); o.applyState(state, info); }

    var api = {
      enabled: enabled, deviceId: function () { return meta.deviceId; }, meta: function () { return Object.assign({}, meta); }, blocked: function () { return blocked; }, softBytes: SOFT_BYTES,
      /** Call after every local save. Notes real changes (bumps updatedAt) and schedules the debounced push. */
      changed: function () {
        if (!enabled || stopped) return; var s = o.getState(); if (!s) return; var sig = sigOf(s); if (sig === meta.lastSig) return;
        var first = meta.lastSig === null; meta.lastSig = sig;
        if (!(first && isPristine(s, S))) meta.localUpdatedAt = now();
        writeMeta(); schedule();
      },
      /** Push right now (purchase, level-up, app going to the background). */
      flush: function () { if (timer) { clearTimeout(timer); timer = null; } return push(false); },
      /** Fresh install: pull the cloud copy before the first screen. Resolves { state } or { state: null, kind }. */
      restoreFresh: function () {
        return fetchCloud().then(function (r) {
          if (r.kind === 'error') { meta.freshUnsynced = true; writeMeta(); return { state: null, kind: r.kind }; }
          if (r.kind !== 'ok') return { state: null, kind: r.kind };
          var s = stateOf(r.blob); if (!s) { blocked = true; return { state: null, kind: 'blocked' }; }
          s.settings.notifications = false; s.settings.introSeen = true;     // a new phone has not granted notification permission yet
          meta.localUpdatedAt = r.blob.updatedAt; meta.lastSig = sigOf(s); meta.lastPushedSig = meta.lastSig; meta.freshUnsynced = false; writeMeta();
          return { state: s, kind: 'ok' };
        });
      },
      /** Launch (after the first screen) and resume. Resolves 'off' | 'unavailable' | 'error' | 'restored' | 'merged' | 'same' | 'pushed' | 'skipped' | ... */
      sync: function () {
        if (!enabled || stopped) return Promise.resolve('off');
        return queue(function () { return fetchCloud().then(function (r) { return stopped ? 'stopped' : handle(r); }); });
      },
      /** Start over: stop syncing, remember the wipe, and overwrite the cloud copy with a "wiped" marker. */
      wipe: function () {
        stopped = true; if (timer) { clearTimeout(timer); timer = null; }
        meta.wipedAt = now(); meta.pendingWipe = enabled; meta.localUpdatedAt = 0; meta.lastSig = null; meta.lastPushedSig = null; meta.freshUnsynced = false; writeMeta();
        if (!enabled) return Promise.resolve('off');
        return available().then(function (av) {
          if (!av) return 'unavailable';
          return withTimeout(o.plugin.save({ data: JSON.stringify(tombstone({ updatedAt: meta.wipedAt, deviceId: meta.deviceId })) }), timeoutMs).then(function (r) { if (bad(r)) return 'error'; meta.pendingWipe = false; writeMeta(); return 'wiped'; });
        });
      },
      /** ?reset (developer reload): the cloud copy must not come back either; no marker is written. */
      localReset: function () { meta.wipedAt = now(); meta.localUpdatedAt = 0; meta.lastSig = null; meta.lastPushedSig = null; meta.freshUnsynced = false; writeMeta(); }
    };
    return api;
  }

  root.PB_CLOUD = { SCHEMA: SCHEMA, SOFT_BYTES: SOFT_BYTES, MAX_BYTES: MAX_BYTES, sigOf: sigOf, isPristine: isPristine, makeBlob: makeBlob, parseBlob: parseBlob, merge: merge, create: create };
})(typeof self !== 'undefined' ? self : this);
