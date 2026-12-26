/* In-app review prompt rules (v1.0.4). Pure decision logic + local state; the UI wiring lives in app.js.
 * Native in-app review (iOS AppStore.requestReview / SKStoreReviewController, Play In-App Review) via
 * @capacitor-community/in-app-review. Nothing is sent to us. Web build: never asks.
 *
 * Happy moments: a 3-star level solve, or a Daily Sun solve that brings the streak to 3+ days.
 * Never mid-puzzle, never while / right after a rewarded or interstitial ad (quiet period AD_QUIET_MS after the ad ended),
 * only on the results sheet after it has settled, and only if no other popup is on top.
 * Own throttle (on top of the stores' own quotas): not in the player's first session, at most once per 120 days,
 * at most 3 attempts per rolling 365 days, never twice for the same app version.
 * State: sunplop:review:v1 (local only, not part of cloud save). */
(function (root) {
  'use strict';
  var DAY = 86400000;
  var RULES = { KEY: 'sunplop:review:v1', MIN_GAP_MS: 120 * DAY, YEAR_MS: 365 * DAY, MAX_PER_YEAR: 3, AD_QUIET_MS: 60000, SETTLE_MS: 2500, MIN_STREAK: 3 };

  function fresh() { return { sessions: 0, attempts: [], lastVersion: null }; }
  function parse(raw) {
    var s = fresh(); if (!raw) return s;
    try { var o = JSON.parse(raw); if (o && typeof o === 'object') {
      s.sessions = +o.sessions || 0; s.attempts = Array.isArray(o.attempts) ? o.attempts.filter(function (t) { return typeof t === 'number' && isFinite(t); }) : [];
      s.lastVersion = typeof o.lastVersion === 'string' ? o.lastVersion : null; } } catch (e) {}
    return s;
  }
  /** Count this launch. First time the key exists: an existing player (had a save before this launch) is past their first session. */
  function startSession(state, hadSave, rawExists) {
    var s = parse(JSON.stringify(state || fresh()));
    if (!rawExists && hadSave) s.sessions = Math.max(s.sessions, 1);
    s.sessions += 1;
    return s;
  }
  function happyMoment(ev) {
    if (!ev) return false;
    if (ev.kind === 'level') return ev.stars === 3 && !ev.skipped;
    if (ev.kind === 'daily') return !!ev.solved && ev.streak >= RULES.MIN_STREAK;
    return false;
  }
  /** Returns { ok: true } or { ok: false, why: '...' }. ctx: { native, now, version, event, inPuzzle, onResults, otherPopup, adShowing, lastAdEnd, hidden } */
  function decide(state, ctx) {
    var s = state || fresh(), no = function (why) { return { ok: false, why: why }; };
    if (!ctx.native) return no('web');
    if (!happyMoment(ctx.event)) return no('not-happy');
    if (ctx.inPuzzle) return no('mid-puzzle');
    if (!ctx.onResults) return no('not-on-results');
    if (ctx.otherPopup) return no('other-popup');
    if (ctx.hidden) return no('background');
    if (ctx.adShowing) return no('ad-showing');
    if (ctx.lastAdEnd && ctx.now - ctx.lastAdEnd < RULES.AD_QUIET_MS) return no('after-ad');
    if ((s.sessions || 0) < 2) return no('first-session');
    if (s.lastVersion && s.lastVersion === ctx.version) return no('same-version');
    var at = s.attempts || [], last = at.length ? Math.max.apply(null, at) : 0;
    if (last && ctx.now - last < RULES.MIN_GAP_MS) return no('gap-120d');
    if (at.filter(function (t) { return ctx.now - t < RULES.YEAR_MS; }).length >= RULES.MAX_PER_YEAR) return no('year-cap');
    return { ok: true };
  }
  function record(state, now, version) {
    var s = parse(JSON.stringify(state || fresh()));
    s.attempts = s.attempts.filter(function (t) { return now - t < RULES.YEAR_MS; });
    s.attempts.push(now); s.lastVersion = version;
    return s;
  }
  root.SunplopReview = { RULES: RULES, fresh: fresh, parse: parse, startSession: startSession, happyMoment: happyMoment, decide: decide, record: record };
})(typeof self !== 'undefined' ? self : this);
