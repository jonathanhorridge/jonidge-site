/* Cloud save (iCloud key-value on iOS, Play Games Saved Games on Android) + merge rules.
 * Spec: /workspace/cloud-save/SPEC.md. No accounts, no servers, no sign-up screens.
 *
 * CLOUD_SAVE_ENABLED is FALSE: no UI, no cloud calls, nothing extra stored in the save.
 * Jonathan turns it on (one line below) only after the iCloud key-value capability / Play Games Services are set up.
 * Web build: never active (no native adapter), local save only.
 * Tests drive it with window.__FJ_CLOUD_TEST = { enabled: true, adapter: <in-memory stub> } (stubs only, no live services).
 */
(function (root) {
  'use strict';
  var CLOUD_SAVE_ENABLED = false;           /* <-- the master switch */
  var SCHEMA = 1, DEBOUNCE_MS = 5000;

  function num(n) { return typeof n === 'number' && isFinite(n) ? n : 0; }
  function maxMap(a, b) { var o = {}, k; a = a || {}; b = b || {}; for (k in a) o[k] = num(a[k]); for (k in b) o[k] = Math.max(num(o[k]), num(b[k])); return o; }
  function union(a, b) { var o = []; (a || []).concat(b || []).forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }
  function canon(v) { if (Array.isArray(v)) return v.map(canon).sort(function (x, y) { return JSON.stringify(x) < JSON.stringify(y) ? -1 : 1; }); if (v && typeof v === 'object') { var o = {}; Object.keys(v).sort().forEach(function (k) { o[k] = canon(v[k]); }); return o; } return v; }
  function same(a, b) { return JSON.stringify(canon(a)) === JSON.stringify(canon(b)); }

  /* The compact, version-tagged blob (a few KB; far below the 1 MB / 64 KB key limits). */
  function build(save, meta) {
    save = save || {}; var sk = save.skins || {}, st = save.stats || {};
    return {
      schemaVersion: SCHEMA, updatedAt: num(meta && meta.updatedAt), deviceId: (meta && meta.deviceId) || '',
      currency: { tickets: num(save.tickets), hintTokens: num(save.hintTokens), dockTokens: num(save.dockTokens), laneTokens: num(save.laneTokens) },
      owned: { noAds: !!save.noAds, starterBought: !!save.starterBought, skins: (sk.owned || []).slice() },
      progress: { unlocked: Math.max(1, num(save.unlocked)), stars: maxMap(save.stars, null), cleared: Object.keys(save.cleared || {}).filter(function (k) { return save.cleared[k]; }),
        streakBest: num(save.streak && save.streak.count) },
      stats: { ferries: num(st.ferries), combos: num(st.combos) },
      settings: { mutedSfx: !!save.mutedSfx, mutedBgm: !!save.mutedBgm, car: sk.car || 'default', ferry: sk.ferry || 'default' }
    };
  }

  /* Merge two blobs. Progress / unlocks / lifetime totals: max. Spendable currency: from the most recently updated save (never summed).
     Owned items: union. Settings: from the most recently updated save. */
  function merge(local, cloud) {
    if (!cloud || cloud.schemaVersion > SCHEMA || !cloud.currency) return local;
    if (!local) return cloud;
    var newer = num(cloud.updatedAt) > num(local.updatedAt) ? cloud : local;
    var lc = local.progress || {}, cc = cloud.progress || {}, ls = local.stats || {}, cs = cloud.stats || {}, lo = local.owned || {}, co = cloud.owned || {};
    var skins = union(lo.skins, co.skins), set = Object.assign({}, newer.settings || {});
    if (skins.indexOf(set.car) < 0 && set.car !== 'default') set.car = 'default';
    if (skins.indexOf(set.ferry) < 0 && set.ferry !== 'default') set.ferry = 'default';
    return {
      schemaVersion: SCHEMA, updatedAt: Math.max(num(local.updatedAt), num(cloud.updatedAt)), deviceId: newer.deviceId,
      currency: Object.assign({}, newer.currency),
      owned: { noAds: !!(lo.noAds || co.noAds), starterBought: !!(lo.starterBought || co.starterBought), skins: skins },
      progress: { unlocked: Math.max(1, num(lc.unlocked), num(cc.unlocked)), stars: maxMap(lc.stars, cc.stars), cleared: union(lc.cleared, cc.cleared),
        streakBest: Math.max(num(lc.streakBest), num(cc.streakBest)) },
      stats: { ferries: Math.max(num(ls.ferries), num(cs.ferries)), combos: Math.max(num(ls.combos), num(cs.combos)) },
      settings: set
    };
  }

  /* Write a blob onto the live save object (only the fields the blob covers). */
  function apply(save, b) {
    save.tickets = b.currency.tickets; save.hintTokens = b.currency.hintTokens; save.dockTokens = b.currency.dockTokens; save.laneTokens = b.currency.laneTokens;
    save.noAds = !!(save.noAds || b.owned.noAds); save.starterBought = !!(save.starterBought || b.owned.starterBought);
    save.skins = save.skins || { owned: [], car: 'default', ferry: 'default' };
    save.skins.owned = union(save.skins.owned, b.owned.skins);
    save.skins.car = b.settings.car || save.skins.car; save.skins.ferry = b.settings.ferry || save.skins.ferry;
    save.unlocked = Math.max(num(save.unlocked), b.progress.unlocked);
    save.stars = maxMap(save.stars, b.progress.stars);
    save.cleared = save.cleared || {}; b.progress.cleared.forEach(function (k) { save.cleared[k] = true; });
    save.stats = save.stats || {}; save.stats.ferries = Math.max(num(save.stats.ferries), b.stats.ferries); save.stats.combos = Math.max(num(save.stats.combos), b.stats.combos);
    save.mutedSfx = !!b.settings.mutedSfx; save.mutedBgm = !!b.settings.mutedBgm;
    if (b.progress.cleared.length || b.progress.unlocked > 1) save.seenTutorial = true; save.seenHelp = save.seenHelp || save.seenTutorial;
  }

  /* A device with no progress at all: a fresh install (or after a reset). */
  function isPristine(save) {
    return !(num(save.unlocked) > 1 || Object.keys(save.stars || {}).length || Object.keys(save.cleared || {}).length || save.noAds || save.starterBought ||
      ((save.skins && save.skins.owned) || []).length || num(save.stats && save.stats.ferries));
  }
  function rid() { var a = ''; try { var u = new Uint8Array(8); (root.crypto || {}).getRandomValues(u); for (var i = 0; i < u.length; i++) a += ('0' + u[i].toString(16)).slice(-2); } catch (e) { a = String(Math.random()).slice(2, 14); } return a; }

  /* Native adapter: the "JonidgeCloudSave" Capacitor plugin (see native-cloudsave/). Returns null on web or when the plugin is missing. */
  function nativeAdapter() {
    var Cap = root.Capacitor, P = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.JonidgeCloudSave;
    if (!P) return null;
    return {
      read: function () { return P.read().then(function (r) { return r && r.data ? String(r.data) : null; }, function () { return null; }); },
      write: function (s) { return P.write({ data: s }).then(function () { return true; }, function () { return false; }); },
      clear: function () { return P.clear ? P.clear().then(function () { return true; }, function () { return false; }) : Promise.resolve(false); }
    };
  }

  /* o: { save: ()=>live save, persist, onChange(restoredFlag), toast(msg), adapter, enabled, now } */
  function create(o) {
    var T = root.__FJ_CLOUD_TEST || {};
    var enabled = o.enabled != null ? o.enabled : (T.enabled != null ? T.enabled : CLOUD_SAVE_ENABLED);
    var adapter = enabled ? (o.adapter || T.adapter || nativeAdapter()) : null;
    var now = o.now || function () { return Date.now(); };
    var timer = 0, wiped = false, lastFp = '', busy = Promise.resolve(), self;
    function meta() { var s = o.save(); if (!s.cloudMeta) s.cloudMeta = { updatedAt: 0, deviceId: rid() }; return s.cloudMeta; }
    function fp() { return JSON.stringify(build(o.save(), { updatedAt: 0, deviceId: '' })); }
    function queue(fn) { busy = busy.then(fn, fn); return busy; }
    function parse(txt) { try { var b = JSON.parse(txt); return b && b.schemaVersion ? b : null; } catch (e) { return null; } }

    function pushNow() {
      if (!self.active()) return Promise.resolve(false);
      clearTimeout(timer); timer = 0;
      return queue(function () { var m = meta(); return adapter.write(JSON.stringify(build(o.save(), m))).catch(function () { return false; }); });
    }
    function pull() {
      if (!self.active()) return Promise.resolve(false);
      return queue(function () {
        return adapter.read().then(function (txt) {
          var s = o.save(), m = meta(), cloud = txt ? parse(txt) : null, local = build(s, m);
          if (!cloud) { return !txt && !isPristine(s) ? adapter.write(JSON.stringify(local)).then(function () { return false; }) : false; }
          if (cloud.schemaVersion > SCHEMA) return false;            /* a newer app wrote it: leave it alone */
          if (cloud.deviceId === m.deviceId && num(cloud.updatedAt) <= num(m.updatedAt)) return false; /* my own, nothing new */
          var pristine = isPristine(s), merged = merge(local, cloud);
          var diffCloud = !same(Object.assign({}, merged, { updatedAt: 0, deviceId: '' }), Object.assign({}, cloud, { updatedAt: 0, deviceId: '' }));
          var diffLocal = !same(Object.assign({}, merged, { updatedAt: 0, deviceId: '' }), Object.assign({}, local, { updatedAt: 0, deviceId: '' }));
          if (!diffLocal && !diffCloud) { m.updatedAt = Math.max(num(m.updatedAt), num(cloud.updatedAt)); return false; }
          if (diffLocal) { apply(s, merged); }
          m.updatedAt = diffCloud ? now() : Math.max(num(m.updatedAt), num(cloud.updatedAt));
          lastFp = fp(); o.persist();
          var w = diffCloud ? adapter.write(JSON.stringify(build(s, m))) : Promise.resolve(true);
          return w.then(function () {
            if (diffLocal) { if (o.onChange) o.onChange(pristine); if (pristine && o.toast) o.toast('Progress restored'); }
            return diffLocal;
          });
        }).catch(function () { return false; });
      });
    }
    self = {
      enabled: function () { return !!enabled; },
      active: function () { return !!(enabled && adapter && !wiped); },
      /* persist() hook: when cloud-relevant data changed, stamp updatedAt and push after a ~5 s quiet period (currency changes etc.) */
      onPersist: function () {
        if (!self.active()) return;
        var f = fp(); if (f === lastFp) return; lastFp = f;
        meta().updatedAt = now();
        clearTimeout(timer); timer = setTimeout(pushNow, DEBOUNCE_MS);
      },
      pushNow: function () { if (!self.active()) return Promise.resolve(false); self.onPersist(); return pushNow(); },  /* purchases, level complete, background */
      pull: pull,
      /* Reset everything: remove the backup too and stop syncing, so the reload does not restore or re-upload the old save */
      wipe: function () { var a = self.active(); wiped = true; clearTimeout(timer); return a && adapter.clear ? busy.then(function () { return adapter.clear(); }).catch(function () { return false; }) : Promise.resolve(false); },
      init: function () {
        if (!self.active()) return;
        lastFp = fp();
        pull();
        var d = root.document;
        if (d) d.addEventListener('visibilitychange', function () { if (d.hidden) self.pushNow(); else pull(); });
        var A = root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.App;
        if (A && A.addListener) A.addListener('appStateChange', function (st) { if (st && st.isActive) pull(); else self.pushNow(); });
        root.addEventListener && root.addEventListener('pagehide', function () { self.pushNow(); });
      }
    };
    return self;
  }
  root.CloudSave = { same: same, create: create, build: build, merge: merge, apply: apply, isPristine: isPristine, SCHEMA: SCHEMA, DEBOUNCE_MS: DEBOUNCE_MS, FLAG_DEFAULT: CLOUD_SAVE_ENABLED };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CloudSave;
})(typeof self !== 'undefined' ? self : this);
