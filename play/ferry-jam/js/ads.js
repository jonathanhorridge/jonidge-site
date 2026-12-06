/* Ad + IAP stubs. No real ad SDK and no real charges. */
(function (root) {
  'use strict';

  function el(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return d.firstElementChild;
  }

  /* Native builds never show these placeholder screens: js/monetize.js swaps in the real AdMob / store code (or nothing). */
  function isNative() { try { return !!(root.Capacitor && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform()); } catch (e) { return false; } }
  var REWARD_TEXT = {
    'double-coins': ['Double your coins', 'double the coins you just earned'],
    'hint': ['Free hint', 'a free hint'],
    'loop-lane': ['Free Loop +1', 'one extra space on the loop'],
    'undo': ['Free undos', '3 more undos for this level'],
    'daily-double': ['Double daily gift', 'double your daily gift'],
    'streak-save': ['Save your streak', 'a streak freeze'],
    'coins': ['Free coins', '25 free coins']
  };

  function overlay(kind, title, body, cta, onClose) {
    var node = el(
      '<div class="ad-overlay" data-kind="' + kind + '" role="dialog" aria-modal="true">' +
        '<div class="ad-card">' +
          '<div class="ad-kicker">Demo preview · no real ad</div>' +
          '<h3>' + title + '</h3>' +
          '<p>' + body + '</p>' +
          '<button type="button" class="btn primary ad-ok">' + cta + '</button>' +
          '<button type="button" class="btn ghost ad-skip">Close</button>' +
        '</div>' +
      '</div>'
    );
    function done(ok) { if (node.parentNode) node.parentNode.removeChild(node); onClose(ok); }
    node.querySelector('.ad-ok').addEventListener('click', function () { done(true); });
    node.querySelector('.ad-skip').addEventListener('click', function () { done(false); });
    document.body.appendChild(node);
    return node;
  }

  var lastRewardedAt = 0;

  root.Ads = {
    lastRewardedAt: function () { return lastRewardedAt; },
    showRewarded: function (reason) {
      var info = REWARD_TEXT[reason] || ['Bonus reward', 'a bonus reward'];
      root.Ads.lastFailed = false;
      if (isNative()) { root.Ads.lastFailed = true; return Promise.resolve(false); } /* never a placeholder on a device */
      return new Promise(function (resolve) {
        overlay(
          'rewarded',
          info[0],
          'In the real app a short video plays here and then you get ' + info[1] + '. This preview skips the video.',
          'Claim reward',
          function (ok) {
            if (ok) lastRewardedAt = Date.now();
            resolve(!!ok);
          }
        );
      });
    },
    showInterstitial: function () {
      if (isNative()) return Promise.resolve(true);
      return new Promise(function (resolve) {
        overlay(
          'interstitial',
          'Ad break',
          'In the real app a short full-screen ad plays here. This preview skips it.',
          'Continue',
          function () { resolve(true); }
        );
      });
    }
  };

  root.IAP = {
    purchase: function (productId) {
      if (isNative()) return Promise.resolve({ ok: false, error: 'The store is not available right now.' });
      return new Promise(function (resolve) {
        var p = root.Economy && root.Economy.product(productId);
        var title = p ? p.title : productId;
        overlay(
          'iap',
          'Demo purchase',
          title + ' (' + (p ? root.Economy.formatPrice(p.priceUSD, 'USD') : '?') +
            '). This preview never charges anything.',
          'Get it free (demo)',
          function (ok) { resolve(ok ? { ok: true, productId: productId } : { ok: false, cancelled: true }); }
        );
      });
    }
  };
})(typeof self !== 'undefined' ? self : this);
