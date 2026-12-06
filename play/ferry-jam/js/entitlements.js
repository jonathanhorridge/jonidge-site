/* Convoy Cove: what each purchase gives, and for how long. Pure functions on the save object so they can be unit tested.
 *  - Remove Ads: permanent (save.noAds).
 *  - Starter Pack: 200 coins + 3 hints + a 7-day window without interstitial ads (save.adFreeUntil, ms timestamp).
 *  - Harbor Pass: 30 days without interstitial ads (save.harborPassUntil) + 20 coins once per calendar day while it is active
 *    (save.harborClaim = the day of the last claim). It never sets the permanent flag.
 * Ads the player chooses to watch for coins (rewarded) are always optional and unaffected. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Entitlements = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DAY = 86400000;

  function live(ts, now) { return typeof ts === 'number' && isFinite(ts) && ts > now; }
  function passActive(s, now) { return live(s.harborPassUntil, now); }
  function windowActive(s, now) { return live(s.adFreeUntil, now); }
  function adsFree(s, now) { return !!s.noAds || windowActive(s, now) || passActive(s, now); }

  /* tidy expired windows (call on launch and when opening the shop); returns true when something changed */
  function sync(s, now) {
    var changed = false;
    if (s.harborPass && !passActive(s, now)) { s.harborPass = false; changed = true; }
    if (s.adFreeUntil != null && !windowActive(s, now)) { s.adFreeUntil = null; changed = true; }
    return changed;
  }

  /* a purchase just completed. Returns what was granted so the caller can say it. */
  function grant(s, p, now) {
    var ex = p.extras || {}, out = { coins: 0, hints: 0, adFreeUntil: null, passUntil: null, skipped: false };
    if (p.type === 'starter' && s.starterBought) { out.skipped = true; return out; } /* one time only */
    if (p.tickets) { s.tickets = (s.tickets || 0) + p.tickets; out.coins = p.tickets; }
    if (p.type === 'ads') s.noAds = true;
    if (p.type === 'starter') {
      s.starterBought = true;
      s.hintTokens = (s.hintTokens || 0) + (ex.hint || 3); out.hints = ex.hint || 3;
      s.adFreeUntil = Math.max(now, windowActive(s, now) ? s.adFreeUntil : 0) + (ex.adFreeDays || 7) * DAY;
      out.adFreeUntil = s.adFreeUntil;
    }
    if (p.type === 'pass') {
      s.harborPass = true;
      s.harborPassUntil = Math.max(now, passActive(s, now) ? s.harborPassUntil : 0) + (ex.adFreeDays || ex.days || 30) * DAY; /* buying again extends */
      out.passUntil = s.harborPassUntil;
    }
    if (p.type === 'skin' && p.skin) {
      s.skins = s.skins || { owned: [], car: 'default', ferry: 'default' };
      if (s.skins.owned.indexOf(p.skin.id) === -1) s.skins.owned.push(p.skin.id);
      s.skins[p.skin.kind] = p.skin.id;
    }
    return out;
  }

  /* a store restore re-grants only what is permanent. Never coins, never a fresh 7- or 30-day window. */
  function restore(s, p) {
    if (!p || p.type === 'pass' || p.type === 'pack') return false;
    if (p.type === 'ads') { s.noAds = true; return true; }
    if (p.type === 'starter') { s.starterBought = true; return true; }
    if (p.type === 'skin' && p.skin) {
      s.skins = s.skins || { owned: [], car: 'default', ferry: 'default' };
      if (s.skins.owned.indexOf(p.skin.id) === -1) { s.skins.owned.push(p.skin.id); s.skins[p.skin.kind] = p.skin.id; return true; }
    }
    return false;
  }

  /* Harbor Pass daily coins: one claim per calendar day (today = the game's day string) while the pass is active.
     Days missed are not paid later. */
  function passClaimPending(s, now, today) { return passActive(s, now) && s.harborClaim !== today; }
  function claimPass(s, now, today, amount) {
    if (!passClaimPending(s, now, today)) return 0;
    s.harborClaim = today;
    s.tickets = (s.tickets || 0) + amount;
    return amount;
  }
  function daysLeft(ts, now) { return live(ts, now) ? Math.max(1, Math.ceil((ts - now) / DAY)) : 0; }

  return { DAY: DAY, adsFree: adsFree, passActive: passActive, windowActive: windowActive, sync: sync, grant: grant, restore: restore,
    passClaimPending: passClaimPending, claimPass: claimPass, daysLeft: daysLeft };
});
