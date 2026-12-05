/* Hexglen cloud save (optional, no accounts): the player's own progress is backed up to their own iCloud (iOS key-value store) or
   Google Play Games Saved Games (Android), so it survives an uninstall or a new phone of the same platform. Spec: /workspace/cloud-save/SPEC.md.
   - Off unless config.flags.CLOUD_SAVE_ENABLED is true AND the native app runs (or a dev stub is injected for tests).
   - The web build never uses it. Without iCloud / Play Games the game silently keeps its local save.
   - Merge rules: progress and lifetime totals take the max / union per field, spendable currency (streak freezes: the only spendable
     thing in Hexglen) comes from the most recently updated save and is never summed, owned items are a union.
   Pure module: no DOM. Used by app.js and by tests/cloudsave.test.js (which only talk to an in-memory fake backend). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HHCloudSave = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SCHEMA = 1, MAX_BYTES = 900000, KEEP_FULL_DAYS = 7;
  var SETTINGS_KEYS = ['sfx', 'music', 'haptics', 'skin'];

  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function uniqSorted(a) { var m = {}; (a || []).forEach(function (x) { m[x] = 1; }); return Object.keys(m).sort(); }
  function itemKey(it) { return (it.kind || '') + '|' + (it.type || '') + '|' + (it.date || ''); }
  function num(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }
  function stableStringify(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStringify(v[k]); }).join(',') + '}';
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ':' + s.length; }

  /* ---------- the data part of a save ---------- */
  function emptyData() { return { results: {}, best: 0, streak: null, covered: [], events: {}, villagers: {}, village: [], tutorial: false, owned: [], settings: {} }; }
  function isEmptyData(d) { return !d || (!Object.keys(d.results || {}).length && !(d.village || []).length && !num(d.best) && !(d.owned || []).length); }
  function compactResults(res, todayKey) {
    var keys = Object.keys(res || {}).sort(), out = {}, cut = keys.length - KEEP_FULL_DAYS;
    keys.forEach(function (k, i) {
      var r = res[k];
      if (i >= cut || !r) { out[k] = r; return; }
      out[k] = { score: r.score, stars: r.stars, parts: r.parts, requestsDone: r.requestsDone, rank: r.rank, date: r.date, number: r.number, items: r.items, streak: r.streak, assisted: r.assisted };
    });
    return out;
  }
  function lifetime(d) {
    var days = Object.keys(d.results || {}), best = num(d.best), total = 0;
    days.forEach(function (k) { var s = num(d.results[k] && d.results[k].score); total += s; if (s > best) best = s; });
    return { daysPlayed: days.length, bestScore: best, totalScore: total, bestStreak: num(d.streak && d.streak.best) };
  }

  /* ---------- merge (pure) ---------- */
  /* a, b: full blobs { updatedAt, data }. Returns the merged data (never mutates the inputs). */
  function mergeData(a, b) {
    var newer = (num(b.updatedAt) > num(a.updatedAt)) ? b : a, older = newer === a ? b : a;
    var da = Object.assign(emptyData(), clone(a.data || {})), db = Object.assign(emptyData(), clone(b.data || {})), out = emptyData();
    // results: union by date, the higher score wins a clash (tie: the newer save)
    var dates = uniqSorted(Object.keys(da.results).concat(Object.keys(db.results)));
    dates.forEach(function (k) {
      var x = da.results[k], y = db.results[k];
      if (x && y) {
        if (num(y.score) !== num(x.score)) out.results[k] = num(y.score) > num(x.score) ? y : x;
        else if (!!x.share !== !!y.share) out.results[k] = x.share ? x : y;          // same score: keep the copy that still has the full details
        else out.results[k] = newer === b ? y : x;
      } else out.results[k] = x || y;
    });
    out.best = Math.max(num(da.best), num(db.best));
    // streak: the run that was played latest wins (more recent `last`, tie: longer); best is the max; freezes (currency) come from the newer save
    var sa = da.streak, sb = db.streak;
    if (sa && sb) {
      var pickB = (sb.last || '') > (sa.last || '') || ((sb.last || '') === (sa.last || '') && num(sb.streak) > num(sa.streak));
      var base = clone(pickB ? sb : sa); base.best = Math.max(num(sa.best), num(sb.best), num(base.streak));
      var nf = newer.data && newer.data.streak; if (nf && typeof nf.freezes === 'number') base.freezes = nf.freezes;
      out.streak = base;
    } else out.streak = clone(sa || sb || null);
    out.covered = uniqSorted(da.covered.concat(db.covered));
    // events: per week union of qualifying days, claimed if either claimed
    uniqSorted(Object.keys(da.events).concat(Object.keys(db.events))).forEach(function (wk) {
      var x = da.events[wk] || { days: [], claimed: false }, y = db.events[wk] || { days: [], claimed: false };
      out.events[wk] = { days: uniqSorted((x.days || []).concat(y.days || [])), claimed: !!(x.claimed || y.claimed) };
    });
    uniqSorted(Object.keys(da.villagers).concat(Object.keys(db.villagers))).forEach(function (id) {
      out.villagers[id] = { done: Math.max(num(da.villagers[id] && da.villagers[id].done), num(db.villagers[id] && db.villagers[id].done)) };
    });
    // village: layout is prefix-stable, so keep the longer list as the base and append whatever the other one has extra (multiset max)
    var va = da.village, vb = db.village, baseV = vb.length > va.length || (vb.length === va.length && newer === b) ? vb : va, otherV = baseV === va ? vb : va;
    var cnt = {}; baseV.forEach(function (it) { cnt[itemKey(it)] = (cnt[itemKey(it)] || 0) + 1; });
    var seen = {}; out.village = clone(baseV);
    otherV.forEach(function (it) { var k = itemKey(it); seen[k] = (seen[k] || 0) + 1; if (seen[k] > (cnt[k] || 0)) out.village.push(clone(it)); });
    out.tutorial = !!(da.tutorial || db.tutorial);
    out.owned = uniqSorted(da.owned.concat(db.owned));                       // owned items = union
    out.settings = Object.assign({}, older.data && older.data.settings, newer.data && newer.data.settings);
    return out;
  }

  function create(o) {
    o = o || {};
    var store = o.store, backend = o.backend || null, now = o.now || function () { return Date.now(); }, rnd = o.rng || Math.random;
    var cfg = Object.assign({ enabled: false, debounceMs: 5000 }, o.config || {});
    var hooks = Object.assign({ owned: function () { return []; }, grantOwned: function () {}, settings: function () { return {}; }, applySettings: function () {}, canApply: function () { return true; }, beforeApply: function () {}, afterApply: function () {}, onRestored: function () {}, onApplied: function () {} }, o.hooks || {});
    var timers = o.timers || { set: function (f, ms) { return setTimeout(f, ms); }, clear: function (t) { clearTimeout(t); } };
    var CS = { SCHEMA: SCHEMA, log: [], lastError: null }, timer = null, busy = null, again = false, synced = false;   // synced: the cloud copy was read successfully this session (never push blind)

    function state() { return store.get('cloud', null) || {}; }
    function saveState(s) { store.set('cloud', s); }
    function deviceId() {
      var s = state(); if (s.deviceId) return s.deviceId;
      var id = ''; for (var i = 0; i < 12; i++) id += '0123456789abcdef'.charAt(Math.floor(rnd() * 16));
      s.deviceId = id; saveState(s); return id;
    }
    CS.enabled = function () { return !!(cfg.enabled && backend); };
    CS.deviceId = deviceId;

    /* what the player has right now (the data part only) */
    CS.collect = function () {
      var d = emptyData(), s = hooks.settings() || {};
      d.results = store.get('results', {}) || {}; d.best = num(store.get('best', 0)); d.streak = store.get('streak', null);
      d.covered = store.get('covered', []) || []; d.events = store.get('events', {}) || {}; d.villagers = store.get('villagers', {}) || {};
      d.village = store.get('village', []) || []; d.tutorial = !!store.get('tutorial', false); d.owned = uniqSorted(hooks.owned() || []);
      SETTINGS_KEYS.forEach(function (k) { if (s[k] !== undefined) d.settings[k] = s[k]; });
      return d;
    };
    /* the local save as a blob; updatedAt moves only when the data really changed since last time */
    CS.localBlob = function () {
      var d = CS.collect(), h = hash(stableStringify(d)), s = state();
      if (s.hash !== h) { s.hash = h; s.updatedAt = now(); saveState(s); }
      return CS.blob(d, s.updatedAt || now());
    };
    function compactData(d) { var c = clone(d); c.results = compactResults(c.results); return c; }
    CS.blob = function (d, updatedAt) {
      var data = clone(d); data.results = compactResults(data.results);
      var b = { schemaVersion: SCHEMA, updatedAt: updatedAt, deviceId: deviceId(), game: 'hexglen', data: data, lifetime: lifetime(data) };
      // stay far below the 1 MB key-value limit: shed the heavy per-day details if ever needed
      if (JSON.stringify(b).length > MAX_BYTES) Object.keys(b.data.results).forEach(function (k) { var r = b.data.results[k]; if (r) { delete r.share; delete r.moments; delete r.counts; } });
      return b;
    };
    CS.parse = function (text) {
      if (!text) return null;
      try { var b = typeof text === 'string' ? JSON.parse(text) : text; if (!b || typeof b !== 'object' || b.game !== 'hexglen' || !b.data || typeof b.schemaVersion !== 'number' || b.schemaVersion > SCHEMA) return null; return b; } catch (e) { return null; }
    };

    function apply(data) {
      var d = Object.assign(emptyData(), data); hooks.beforeApply();
      try { applyInner(d); } finally { hooks.afterApply(); }
    }
    function applyInner(d) {
      store.set('results', d.results); store.set('best', d.best); if (d.streak) store.set('streak', d.streak);
      store.set('covered', d.covered); store.set('events', d.events); store.set('villagers', d.villagers); store.set('village', d.village);
      if (d.tutorial) store.set('tutorial', true);
      hooks.grantOwned(d.owned); hooks.applySettings(d.settings);
    }

    /* fetch the cloud copy and merge both ways. Resolves { ok, changed, restored, pushed, reason } */
    CS.sync = function (reason) {
      if (!CS.enabled()) return Promise.resolve({ ok: false, reason: 'disabled' });
      if (busy) { again = true; return busy; }
      var run = Promise.resolve().then(function () { return backend.get(); }).then(function (res) {
        if (!res || res.ok === false) { CS.lastError = (res && res.reason) || 'unavailable'; return { ok: false, reason: CS.lastError }; }
        synced = true;
        var remote = CS.parse(res.data), local = CS.localBlob(), full = CS.collect(), wasEmpty = isEmptyData(full), out = { ok: true, changed: false, restored: false, pushed: false };
        if (res.data && !remote) { out.ok = false; out.reason = 'unreadable-cloud-save'; return out; }   // never overwrite something we cannot read (maybe a newer app version)
        var mergedData = remote ? mergeData({ updatedAt: local.updatedAt, data: full }, remote) : full, mergedHash = hash(stableStringify(mergedData));
        if (remote && mergedHash !== hash(stableStringify(full))) {
          if (!hooks.canApply()) { out.deferred = true; return out; }
          apply(mergedData); out.changed = true;
          var s = state(); s.hash = mergedHash; s.updatedAt = Math.max(now(), num(remote.updatedAt)); saveState(s);
          if (wasEmpty && !isEmptyData(mergedData)) { out.restored = true; hooks.onRestored({ reason: reason || 'launch' }); }
          hooks.onApplied(out);
        }
        // push when the cloud lacks something we have (or there is no cloud copy yet)
        var needPush = !remote || hash(stableStringify(compactData(mergedData))) !== hash(stableStringify(remote.data)) || !!state().dirty;
        if (!needPush) return out;
        return CS.push(true).then(function (p) { out.pushed = !!p.ok; return out; });
      }).catch(function (e) { CS.lastError = String(e && e.message || e); return { ok: false, reason: CS.lastError }; });
      busy = run; var done = function (r) { busy = null; if (again) { again = false; CS.schedule('rerun', 0); } return r; };
      return run.then(done, function (e) { done(); throw e; });
    };

    /* write the current local save to the cloud. Marks `dirty` first so a failed / offline push is retried on the next launch or resume. */
    CS.push = function (skipDirty) {
      if (!CS.enabled()) return Promise.resolve({ ok: false, reason: 'disabled' });
      if (timer) { timers.clear(timer); timer = null; }
      if (isEmptyData(CS.collect())) return Promise.resolve({ ok: true, skipped: 'empty' });                  // nothing to back up, and never overwrite a real backup with an empty save
      var s = state(); if (!skipDirty) { s.dirty = true; saveState(s); }
      /* never overwrite the cloud copy before it has been read and merged this session (another phone may have newer progress) */
      if (!synced && !skipDirty) return CS.sync('push').then(function (r) { return { ok: !!r.ok, reason: r.reason }; });
      var b = CS.localBlob(), text = JSON.stringify(b);
      return Promise.resolve().then(function () { return backend.set(text); }).then(function (r) {
        var ok = !r || r.ok !== false, st = state();
        if (ok) { st.dirty = false; st.lastPushAt = now(); st.lastPushHash = st.hash; } else { st.dirty = true; CS.lastError = r.reason || 'unavailable'; }
        saveState(st); return { ok: ok, reason: r && r.reason, bytes: text.length };
      }).catch(function (e) { var st = state(); st.dirty = true; saveState(st); CS.lastError = String(e && e.message || e); return { ok: false, reason: CS.lastError }; });
    };
    /* when: 'now' for purchases / level complete / app background; otherwise debounced (currency changes) */
    CS.schedule = function (reason, delay) {
      if (!CS.enabled()) return;
      var s = state(); s.dirty = true; saveState(s);
      if (delay === 0) { CS.push(); return; }
      if (timer) timers.clear(timer);
      timer = timers.set(function () { timer = null; CS.push(); }, delay == null ? cfg.debounceMs : delay);
    };
    /* "Delete game data": also empty the backup, otherwise the next launch would restore what the player just deleted. Resolves { ok } (ok:false = could not reach it) */
    CS.wipeCloud = function () {
      if (!CS.enabled()) return Promise.resolve({ ok: true, skipped: 'disabled' });
      if (timer) { timers.clear(timer); timer = null; }
      return Promise.resolve().then(function () { return backend.set(JSON.stringify(CS.blob(emptyData(), now()))); }).then(function (r) { return { ok: !r || r.ok !== false }; }, function () { return { ok: false }; });
    };
    CS.backendName = function () { return backend && backend.name || null; };
    return CS;
  }

  /* ---------- backends: { name, get() -> {ok,data}, set(text) -> {ok} } ---------- */
  /* native: the Capacitor plugin 'CloudSave' (iOS NSUbiquitousKeyValueStore / Android Play Games Saved Games). It answers
     { ok:false, reason } when iCloud / Play Games is unavailable, and the game then simply keeps its local save. */
  function nativeBackend(plugin, name) {
    if (!plugin) return null;
    return {
      name: name || 'native',
      get: function () { return Promise.resolve(plugin.get()).then(function (r) { return r && r.ok === false ? { ok: false, reason: r.reason || 'unavailable' } : { ok: true, data: (r && r.data) || null }; }).catch(function (e) { return { ok: false, reason: String(e && e.message || 'unavailable') }; }); },
      set: function (text) { return Promise.resolve(plugin.set({ data: text })).then(function (r) { return r && r.ok === false ? { ok: false, reason: r.reason || 'unavailable' } : { ok: true }; }).catch(function (e) { return { ok: false, reason: String(e && e.message || 'unavailable') }; }); }
    };
  }
  /* in-memory / localStorage fake "cloud" for tests and ?cloudsave=stub on localhost. `box` is any { getItem, setItem }-like object. */
  function stubBackend(box, key) {
    key = key || 'hexglen.cloudstub';
    var api = { name: 'stub', offline: false, writes: 0, reads: 0,
      get: function () { api.reads++; if (api.offline) return Promise.resolve({ ok: false, reason: 'offline' }); return Promise.resolve({ ok: true, data: box.getItem(key) || null }); },
      set: function (t) { if (api.offline) return Promise.resolve({ ok: false, reason: 'offline' }); api.writes++; box.setItem(key, t); return Promise.resolve({ ok: true }); } };
    return api;
  }
  return { create: create, nativeBackend: nativeBackend, stubBackend: stubBackend, mergeData: mergeData, emptyData: emptyData, isEmptyData: isEmptyData, compactResults: compactResults, stableStringify: stableStringify, hash: hash, SCHEMA: SCHEMA, KEEP_FULL_DAYS: KEEP_FULL_DAYS, SETTINGS_KEYS: SETTINGS_KEYS };
});
