/* Platform layer (same as Pocket Burrow): localStorage in a browser; @capacitor/preferences in the app with localStorage
 * as a synchronous mirror. Haptics via @capacitor/haptics in the app, navigator.vibrate on the web. */
(function (root) {
  'use strict';
  var N = root.MGNative || null, NATIVE = !!(N && N.isNative), KEY = (root.MG_CONFIG || {}).storageKey || 'minigames:v1';
  var chain = Promise.resolve();
  var Store = {
    native: NATIVE,
    whenReady: function (cb) {
      if (!NATIVE) return cb();
      N.Preferences.get({ key: KEY }).then(function (r) {
        if (r && r.value != null) { try { localStorage.setItem(KEY, r.value); } catch (e) {} }
      }).catch(function () {}).then(function () { cb(); });
    },
    read: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    write: function (v) {
      try { localStorage.setItem(KEY, v); } catch (e) {}
      if (NATIVE) chain = chain.then(function () { return N.Preferences.set({ key: KEY, value: v }); }).catch(function () {});
    },
    clear: function () { try { localStorage.removeItem(KEY); } catch (e) {} if (NATIVE) chain = chain.then(function () { return N.Preferences.remove({ key: KEY }); }).catch(function () {}); }
  };
  function buzz(ms) {
    if (NATIVE && N.Haptics) { (ms > 25 ? N.Haptics.impact({ style: 'MEDIUM' }) : N.Haptics.impact({ style: 'LIGHT' })).catch(function () {}); return; }
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }
  /** graded haptics: light | medium | heavy | success | fail (see MG_JUICE.HAPTICS) */
  function haptic(kind) {
    var H = (root.MG_JUICE && root.MG_JUICE.HAPTICS) || {}, h = H[kind] || H.light || { ms: 10 };
    if (NATIVE && N.Haptics) {
      try { (h.note && N.Haptics.notification ? N.Haptics.notification({ type: h.note }) : N.Haptics.impact({ style: h.impact || 'LIGHT' })).catch(function () {}); } catch (e) {}
      return;
    }
    try { if (navigator.vibrate) navigator.vibrate(h.pattern || h.ms || 10); } catch (e) {}
  }
  root.MG_PLATFORM = { native: NATIVE, os: NATIVE ? N.platform : 'web', Store: Store, buzz: buzz, haptic: haptic };
})(typeof self !== 'undefined' ? self : this);
