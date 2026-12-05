/* Lilyward cloud save (shared SPEC.md).
 *
 * Flag: MONETIZATION.flags.cloudSaveEnabled (CLOUD_SAVE_ENABLED), default false.
 *   Off, web, tests, headless, localhost and screenshot runs never touch iCloud,
 *   Play Games, RevenueCat or Firebase. A local stub can be injected for tests.
 *
 * Native, when the flag is on:
 *   iOS     -> Capacitor plugin CloudSave (NSUbiquitousKeyValueStore)
 *   Android -> Capacitor plugin CloudSave (Play Games v2 Saved Games)
 *   No iCloud / Play Games: keep the local save only, silently.
 */
(function (root) {
  'use strict';

  var SCHEMA = 1;
  var DEBOUNCE_MS = 5000;
  var KEY = 'lilyward-v1';

  function flags() {
    try {
      if (root.Ads && root.Ads.flags) return root.Ads.flags;
      if (root.MONETIZATION && root.MONETIZATION.flags) return root.MONETIZATION.flags;
    } catch (e) {}
    return {};
  }
  function isWeb() {
    try {
      var C = root.Capacitor;
      if (C && typeof C.isNativePlatform === 'function' && C.isNativePlatform()) return false;
      if (C && C.getPlatform && C.getPlatform() !== 'web') return false;
    } catch (e) {}
    return true;
  }
  function isTestOrHeadlessEnv() {
    try {
      if (typeof process !== 'undefined' && process && process.env) {
        if (process.env.LILYWARD_ALLOW_LIVE_CLOUD === '1') return false;
        return true;
      }
    } catch (e) {}
    try {
      if (typeof window !== 'undefined') {
        if (window.__LILYWARD_ALLOW_LIVE_CLOUD) return false;
        if (window.__LILYWARD_CLOUD_STUB || window.__LILYWARD_REFERRALS_STUB || window.__FAST_ADS) return true;
        if (window.navigator && window.navigator.webdriver) return true;
        var loc = window.location;
        if (loc && /^(localhost|127\.0\.0\.1)$/.test(loc.hostname || '')) return true;
      }
    } catch (e2) {}
    return false;
  }

  function maxArr(a, b) {
    a = a || []; b = b || [];
    var n = Math.max(a.length, b.length), out = [], i;
    for (i = 0; i < n; i++) out[i] = Math.max(a[i] || 0, b[i] || 0);
    return out;
  }
  function maxMap(a, b) {
    var out = {}, k;
    a = a || {}; b = b || {};
    Object.keys(a).concat(Object.keys(b)).forEach(function (key) {
      if (out[key] != null) return;
      var av = a[key], bv = b[key];
      if (typeof av === 'number' || typeof bv === 'number') out[key] = Math.max(av || 0, bv || 0);
      else out[key] = bv != null ? bv : av;
    });
    return out;
  }
  function unionList(a, b) {
    var seen = {}, out = [];
    (a || []).concat(b || []).forEach(function (x) {
      if (x == null || seen[x]) return;
      seen[x] = 1; out.push(x);
    });
    return out;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o || null)); }
  function stable(o) {
    if (o == null || typeof o !== 'object') return JSON.stringify(o);
    if (Array.isArray(o)) return '[' + o.map(stable).join(',') + ']';
    return '{' + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(o[k]); }).join(',') + '}';
  }
  function sameContent(a, b) {
    if (!a && !b) return true;
    if (!a || !b) return false;
    var x = clone(a), y = clone(b);
    delete x.updatedAt; delete y.updatedAt;
    delete x.deviceId; delete y.deviceId;
    return stable(x) === stable(y);
  }
  function isEmptyProgress(blob) {
    if (!blob) return true;
    var stars = (blob.progress && blob.progress.stars) || [];
    var hasStars = stars.some(function (s) { return (s || 0) > 0; });
    var cur = blob.currency || {};
    var own = blob.owned || {};
    var hats = (own.hats || []).filter(function (h) { return h && h !== 'none'; });
    var up = (blob.progress && blob.progress.up) || {};
    var upped = Object.keys(up).some(function (k) { return (up[k] || 0) > 0; });
    return !hasStars && !(cur.flies || 0) && !(cur.pearls || 0) && !own.removeAds && !own.starter && !hats.length && !upped;
  }

  function toBlob(save, now) {
    save = save || {};
    var hats = Object.keys(save.hats || {}).filter(function (k) { return !!save.hats[k]; });
    if (hats.indexOf('none') < 0) hats.unshift('none');
    return {
      schemaVersion: SCHEMA,
      updatedAt: save.updatedAt || (now ? now() : Date.now()),
      deviceId: save.deviceId || '',
      currency: { flies: save.flies || 0, pearls: save.pearls || 0 },
      owned: {
        removeAds: !!save.removeAds,
        starter: !!save.starter,
        hats: hats
      },
      progress: {
        stars: (save.stars || []).slice(),
        up: Object.assign({ coins: 0, lives: 0, power: 0, chorus: 0 }, save.up || {})
      },
      lifetime: {
        plays: (save.stats && save.stats.plays) || 0,
        levelEnds: (save.stats && save.stats.levelEnds) || 0,
        lastInterstitial: (save.stats && save.stats.lastInterstitial) || 0
      },
      settings: {
        muted: !!save.muted,
        music: save.music !== false,
        hat: save.hat || 'none',
        lastWorld: save.lastWorld == null ? null : save.lastWorld,
        tut: !!save.tut,
        seen: Object.assign({}, save.seen || {}),
        daily: save.daily || ''
      },
      ads: save.ads ? clone(save.ads) : {}
    };
  }

  function applyBlob(save, blob) {
    if (!save || !blob) return save;
    save.updatedAt = blob.updatedAt || save.updatedAt;
    if (blob.deviceId && !save.deviceId) save.deviceId = blob.deviceId;
    var cur = blob.currency || {};
    save.flies = cur.flies || 0;
    save.pearls = cur.pearls || 0;
    var own = blob.owned || {};
    save.removeAds = !!own.removeAds;
    save.starter = !!own.starter;
    save.hats = save.hats || { none: 1 };
    (own.hats || ['none']).forEach(function (h) { save.hats[h] = 1; });
    if (own.starter) save.hats.crown = 1;
    var prog = blob.progress || {};
    save.stars = (prog.stars || []).slice();
    save.up = Object.assign({ coins: 0, lives: 0, power: 0, chorus: 0 }, prog.up || {});
    var life = blob.lifetime || {};
    save.stats = save.stats || {};
    save.stats.plays = life.plays || 0;
    save.stats.levelEnds = life.levelEnds || 0;
    if (life.lastInterstitial) save.stats.lastInterstitial = life.lastInterstitial;
    var set = blob.settings || {};
    save.muted = !!set.muted;
    save.music = set.music !== false;
    if (set.hat) save.hat = set.hat;
    if (set.lastWorld != null) save.lastWorld = set.lastWorld;
    if (set.tut != null) save.tut = !!set.tut;
    if (set.seen) save.seen = Object.assign({}, set.seen);
    if (set.daily != null) save.daily = set.daily;
    if (blob.ads) save.ads = clone(blob.ads);
    return save;
  }

  function merge(local, cloud) {
    if (!cloud && !local) return { blob: null, changed: false, reason: 'empty' };
    if (!cloud) return { blob: clone(local), changed: false, reason: 'no-cloud' };
    if (!local) {
      return { blob: clone(cloud), changed: true, reason: 'no-local', fresh: !isEmptyProgress(cloud) };
    }
    if (sameContent(local, cloud)) {
      return { blob: clone(local), changed: false, reason: 'same' };
    }
    var localNewer = (local.updatedAt || 0) >= (cloud.updatedAt || 0);
    var newer = localNewer ? local : cloud;
    var nc = newer.currency || {};
    var lo = local.owned || {}, co = cloud.owned || {};
    var out = {
      schemaVersion: Math.max(local.schemaVersion || SCHEMA, cloud.schemaVersion || SCHEMA),
      updatedAt: Math.max(local.updatedAt || 0, cloud.updatedAt || 0),
      deviceId: local.deviceId || cloud.deviceId || '',
      currency: { flies: nc.flies || 0, pearls: nc.pearls || 0 },
      owned: {
        removeAds: !!(lo.removeAds || co.removeAds),
        starter: !!(lo.starter || co.starter),
        hats: unionList(lo.hats, co.hats)
      },
      progress: {
        stars: maxArr(local.progress && local.progress.stars, cloud.progress && cloud.progress.stars),
        up: maxMap(local.progress && local.progress.up, cloud.progress && cloud.progress.up)
      },
      lifetime: maxMap(local.lifetime, cloud.lifetime),
      settings: clone(newer.settings || local.settings || {}),
      ads: clone(newer.ads || local.ads || {})
    };
    return {
      blob: out,
      changed: !sameContent(out, local),
      reason: 'merged',
      fresh: isEmptyProgress(local) && !isEmptyProgress(cloud)
    };
  }

  function newDeviceId() {
    var i, s = '';
    for (i = 0; i < 16; i++) s += ('0' + Math.floor(Math.random() * 256).toString(16)).slice(-2);
    return s;
  }

  function memoryStore(seed) {
    var data = seed || null;
    return {
      kind: 'stub',
      get: function () { return Promise.resolve({ ok: true, available: true, value: data }); },
      set: function (value) { data = value; return Promise.resolve({ ok: true, available: true }); },
      available: function () { return Promise.resolve({ available: true, platform: 'stub' }); },
      _read: function () { return data; }
    };
  }

  function nativePlugin() {
    try {
      var C = root.Capacitor;
      if (!C) return null;
      if (C.Plugins && C.Plugins.CloudSave) return C.Plugins.CloudSave;
      if (typeof C.registerPlugin === 'function') return C.registerPlugin('CloudSave');
    } catch (e) {}
    return null;
  }

  function nativeStore() {
    var plugin = nativePlugin();
    if (!plugin) return null;
    return {
      kind: 'native',
      get: function () {
        return Promise.resolve(plugin.get({ key: KEY })).then(function (r) {
          return { ok: !!(r && r.ok !== false), available: !!(r && r.available !== false), value: r && r.value || null };
        }).catch(function () { return { ok: false, available: false, value: null }; });
      },
      set: function (value) {
        return Promise.resolve(plugin.set({ key: KEY, value: value })).then(function (r) {
          return { ok: !!(r && r.ok !== false), available: !!(r && r.available !== false) };
        }).catch(function () { return { ok: false, available: false }; });
      },
      available: function () {
        return Promise.resolve(plugin.available()).then(function (r) {
          return { available: !!(r && r.available), platform: (r && r.platform) || 'native' };
        }).catch(function () { return { available: false, platform: 'native' }; });
      }
    };
  }

  function create(opts) {
    opts = opts || {};
    var now = opts.now || function () { return Date.now(); };
    var hooks = { getSave: null, applySave: null, persist: null, toast: null, onPush: null };
    var debounceMs = opts.debounceMs != null ? opts.debounceMs : DEBOUNCE_MS;
    var timer = null;
    var ready = false;
    var dirty = false;
    var liveCalls = { get: 0, set: 0 };
    var lastToast = null;
    var store;

    function enabled() {
      if (opts.enabled != null) return !!opts.enabled;
      return flags().cloudSaveEnabled === true;
    }
    function useStub() {
      if (opts.stubStore) return true;
      if (opts.backend === 'stub') return true;
      if (isTestOrHeadlessEnv() && !opts.allowLive) return true;
      return false;
    }
    function pickStore() {
      if (store) return store;
      if (useStub()) store = opts.stubStore || memoryStore();
      else if (!enabled() || isWeb() || (opts.isWeb && opts.isWeb())) store = null;
      else store = nativeStore();
      return store;
    }
    /* Live iCloud / Play Games only when the flag is on, we are on a native build,
     * and this is not a test / headless / localhost / screenshot run. */
    function canUseLiveNative() {
      return enabled() && !useStub() && !isWeb() && !!nativePlugin();
    }

    function ensureMeta(save) {
      if (!save) return save;
      if (!save.deviceId) save.deviceId = newDeviceId();
      if (!save.updatedAt) save.updatedAt = now();
      return save;
    }

    function pushNow(save) {
      var s = pickStore();
      if (!enabled() || !s || !save) return Promise.resolve({ ok: false, skipped: true });
      if (isWeb() && !useStub()) return Promise.resolve({ ok: false, skipped: true, reason: 'web' });
      if (s.kind === 'native') liveCalls.set++;
      var blob = toBlob(save, now);
      blob.updatedAt = now();
      save.updatedAt = blob.updatedAt;
      return s.set(JSON.stringify(blob)).then(function (r) {
        if (hooks.onPush) hooks.onPush(blob, r);
        return r;
      });
    }

    function schedulePush(save) {
      if (!enabled()) return;
      if (isWeb() && !useStub()) return;
      dirty = true;
      if (!ready) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        timer = null;
        dirty = false;
        pushNow(save || (hooks.getSave && hooks.getSave()));
      }, debounceMs);
    }

    function flush(save) {
      if (timer) { clearTimeout(timer); timer = null; }
      if (!enabled()) return Promise.resolve({ ok: false, skipped: true });
      dirty = false;
      return pushNow(save || (hooks.getSave && hooks.getSave()));
    }

    function sync(save) {
      ensureMeta(save);
      var s = pickStore();
      if (!enabled() || !s) {
        ready = true;
        return Promise.resolve({ ok: true, skipped: true, applied: false });
      }
      if (isWeb() && !useStub()) {
        ready = true;
        return Promise.resolve({ ok: true, skipped: true, reason: 'web', applied: false });
      }
      if (s.kind === 'native') liveCalls.get++;
      return s.get().then(function (r) {
        var cloud = null;
        if (r && r.value) {
          try { cloud = typeof r.value === 'string' ? JSON.parse(r.value) : r.value; } catch (e) { cloud = null; }
        }
        var local = toBlob(save, now);
        var result = merge(local, cloud);
        var applied = false, fresh = !!result.fresh;
        if (result.changed && result.blob && hooks.applySave) {
          hooks.applySave(result.blob, { fresh: fresh, reason: result.reason });
          applied = true;
        } else if (result.changed && result.blob) {
          applyBlob(save, result.blob);
          applied = true;
        }
        if (fresh && hooks.toast) {
          lastToast = 'Progress restored';
          hooks.toast('Progress restored');
        }
        ready = true;
        var after = hooks.getSave ? hooks.getSave() : save;
        var push = (applied || dirty || !cloud) ? pushNow(after) : Promise.resolve({ ok: true, skipped: true });
        dirty = false;
        return push.then(function () {
          return { ok: true, applied: applied, fresh: fresh, reason: result.reason, blob: result.blob };
        });
      }).catch(function () {
        ready = true;
        return { ok: false, applied: false };
      });
    }

    return {
      SCHEMA: SCHEMA,
      enabled: enabled,
      canUseLiveNative: canUseLiveNative,
      liveCalls: liveCalls,
      lastToast: function () { return lastToast; },
      attach: function (h) { hooks = Object.assign(hooks, h || {}); },
      ensureMeta: ensureMeta,
      schedulePush: schedulePush,
      flush: flush,
      sync: sync,
      pushNow: pushNow,
      ready: function () { return ready; },
      storeKind: function () { var s = pickStore(); return s ? s.kind : (enabled() ? 'none' : 'off'); }
    };
  }

  var api = {
    SCHEMA: SCHEMA,
    DEBOUNCE_MS: DEBOUNCE_MS,
    toBlob: toBlob,
    applyBlob: applyBlob,
    merge: merge,
    isEmptyProgress: isEmptyProgress,
    sameContent: sameContent,
    memoryStore: memoryStore,
    newDeviceId: newDeviceId,
    isTestOrHeadlessEnv: isTestOrHeadlessEnv,
    create: create
  };

  root.CloudSave = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);
