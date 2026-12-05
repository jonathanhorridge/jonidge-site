/* Platform layer (mirrors Sunplop): durable storage, notifications, native bridge detection.
 * In a browser: localStorage. In the Capacitor app: @capacitor/preferences through window.PocketNative (native/entry.js, added
 * with the first store build), with localStorage kept as a synchronous mirror so game code stays synchronous. */
(function (root) {
  'use strict';
  var N = root.PocketNative || null, NATIVE = !!(N && N.isNative), KEY = (root.PB_CONFIG || {}).storageKey || 'pocketburrow:v1';
  /** A durable key/value store: localStorage (sync mirror) plus @capacitor/preferences in the native app. The game uses one, the invite module its own. */
  function makeStore(KEY) {
    var chain = Promise.resolve();
    function lsGet() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function lsSet(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    function lsDel() { try { localStorage.removeItem(KEY); } catch (e) {} }
    function prefRemove() {
      if (!NATIVE) return Promise.resolve();
      chain = chain.then(function () { return N.Preferences.remove({ key: KEY }); }).catch(function () {});
      return chain;
    }
    return {
      native: NATIVE,
      /** flags.wipe: do not copy Preferences back into localStorage; clear both instead (Start over / ?reset / ?fresh=). */
      whenReady: function (cb, flags) {
        var wipe = flags && flags.wipe;
        if (!NATIVE) { if (wipe) lsDel(); return cb(); }
        var work = wipe
          ? chain.then(function () { lsDel(); return N.Preferences.remove({ key: KEY }); })
          : N.Preferences.get({ key: KEY }).then(function (r) {
              if (r && r.value != null) lsSet(r.value);
              else { var web = lsGet(); if (web != null) return N.Preferences.set({ key: KEY, value: web }); }
            });
        work.catch(function () {}).then(function () { cb(); });
      },
      read: function () { return lsGet(); },
      write: function (value) {
        lsSet(value);
        if (NATIVE) chain = chain.then(function () { return N.Preferences.set({ key: KEY, value: value }); }).catch(function () {});
      },
      clear: function () { lsDel(); return prefRemove(); },
      /** resolves when every queued native write has finished (used before a reload so nothing is lost) */
      idle: function () { return chain; }
    };
  }
  var Store = makeStore(KEY);
  var Notify = {
    supported: NATIVE && !!N.LocalNotifications,
    /** plan: [{ id, at (ms), title, body }]. Replaces everything previously scheduled. */
    schedule: function (plan) {
      if (!Notify.supported) return Promise.resolve(false);
      return N.LocalNotifications.cancel({ notifications: [1, 2, 3, 4].map(function (id) { return { id: id }; }) }).catch(function () {}).then(function () {
        return N.LocalNotifications.schedule({ notifications: plan.map(function (p) { return { id: p.id, title: p.title, body: p.body, schedule: { at: new Date(p.at) } }; }) });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    request: function () { if (!Notify.supported) return Promise.resolve(false); return N.LocalNotifications.requestPermissions().then(function (r) { return r.display === 'granted'; }).catch(function () { return false; }); }
  };
  root.PB_PLATFORM = { native: NATIVE, os: NATIVE ? N.platform : 'web', Store: Store, makeStore: makeStore, Notify: Notify };
})(typeof self !== 'undefined' ? self : this);
