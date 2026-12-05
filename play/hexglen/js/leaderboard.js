/* Hexglen leaderboard: one small interface, two providers.
     Local  (default): keeps your own results on this device. No network.
     Remote (stub):    the planned Cloudflare Worker + D1 backend. DISABLED until the owner picks the account/backend
                       (config.flags.leaderboardRemote must be true AND leaderboard.remoteUrl set; neither is, by default).
   Interface (all promise-based):
     submit(entry)            entry = { date, score, stars, assisted, board }   -> { ok, rank?, reason? }
     top(date, n)             -> { ok, rows:[{name,score,stars}] , reason? }
     me(date)                 -> { ok, entry|null }
     history(n)               -> last n local results (local provider only)
   Anti-cheat contract for the future server: it never trusts the score. buildPayload() sends the final board (a pure function of it
   decides the score), validateSubmission() (shared, runs identically in the Worker) checks the tile multiset equals that day's 15 tiles,
   every cell is on the board, and recomputes the score with engine.js. Assisted runs are stored but excluded from the ranked list. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.HHLeaderboard = factory(root.HH);
})(typeof self !== 'undefined' ? self : this, function (H) {
  'use strict';

  /* ---------- shared (app + future Worker) ---------- */
  function buildPayload(daily, board, extras) {
    extras = extras || {};
    return { v: 1, day: daily.date, anonId: extras.anonId || null, name: extras.name || null, assisted: !!extras.assisted, board: board };
  }
  /* returns { ok, score, stars } or { ok:false, reason } ; pure, deterministic */
  function validateSubmission(p) {
    if (!p || p.v !== 1 || !H.validDateKey(p.day) || !p.board || typeof p.board !== 'object') return { ok: false, reason: 'shape' };
    var daily = H.generateDaily(p.day), keys = Object.keys(p.board), counts = {}, want = {};
    if (keys.length !== daily.tiles.length) return { ok: false, reason: 'cell-count' };
    for (var i = 0; i < keys.length; i++) {
      var qr = keys[i].split(','), q = +qr[0], r = +qr[1];
      if (qr.length !== 2 || isNaN(q) || isNaN(r) || !H.CELLS.some(function (c) { return c[0] === q && c[1] === r; })) return { ok: false, reason: 'off-board' };
      var t = p.board[keys[i]]; if (H.TYPES.indexOf(t) < 0) return { ok: false, reason: 'bad-type' };
      counts[t] = (counts[t] || 0) + 1;
    }
    daily.tiles.forEach(function (t) { want[t] = (want[t] || 0) + 1; });
    var same = H.TYPES.every(function (t) { return (counts[t] || 0) === (want[t] || 0); });
    if (!same) return { ok: false, reason: 'tiles-mismatch' };
    var sc = H.score(p.board, { weather: daily.weather, requests: daily.requests });
    return { ok: true, score: sc.total, stars: H.stars(sc.total), assisted: !!p.assisted };
  }

  /* ---------- local provider ---------- */
  function localProvider(store) {
    var KEY = 'lb.local';
    function load() { return store.get(KEY, {}) || {}; }
    return {
      name: 'local', remote: false,
      submit: function (e) {
        var all = load(), cur = all[e.date];
        if (!cur || e.score > cur.score) all[e.date] = { date: e.date, score: e.score, stars: e.stars, assisted: !!e.assisted };
        store.set(KEY, all); return Promise.resolve({ ok: true, local: true });
      },
      top: function (date, n) {
        var all = load(), rows = Object.keys(all).filter(function (d) { return !date || d === date; }).map(function (d) { return all[d]; });
        rows.sort(function (a, b) { return b.score - a.score; });
        return Promise.resolve({ ok: true, rows: rows.slice(0, n || 10), local: true });
      },
      me: function (date) { return Promise.resolve({ ok: true, entry: load()[date] || null }); },
      history: function (n) {
        var all = load(); return Object.keys(all).sort().reverse().slice(0, n || 7).map(function (d) { return all[d]; });
      }
    };
  }

  /* ---------- remote provider: STUB for the Worker/D1 backend (not wired up, not enabled) ---------- */
  function remoteStub(cfg, fetchFn) {
    var base = (cfg && cfg.remoteUrl) || '';
    function off() { return Promise.resolve({ ok: false, reason: 'disabled' }); }
    return {
      name: 'remote-stub', remote: true,
      // Planned endpoints (see worker/README.md): POST /v1/score, GET /v1/top?day=, GET /v1/me?day=&anonId=
      submit: function (entry, payload) { if (!base || !fetchFn) return off(); return fetchFn(base + '/v1/score', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, reason: 'network' }; }); },
      top: function (date, n) { if (!base || !fetchFn) return off(); return fetchFn(base + '/v1/top?day=' + encodeURIComponent(date) + '&n=' + (n || 100)).then(function (r) { return r.json(); }).catch(function () { return { ok: false, reason: 'network' }; }); },
      me: function (date) { return off(); }
    };
  }

  /* chooses the provider: remote only when explicitly enabled AND configured, otherwise local */
  function create(cfg, store, fetchFn) {
    cfg = cfg || {};
    var local = localProvider(store), remote = remoteStub(cfg.leaderboard, fetchFn);
    var remoteOn = !!((cfg.flags || {}).leaderboardRemote && cfg.leaderboard && cfg.leaderboard.remoteUrl);
    var lb = {
      remoteEnabled: remoteOn, local: local, remote: remote,
      provider: function () { return remoteOn ? remote : local; },
      /* always records locally; also sends to the server when enabled and the run is not assisted-excluded by the server */
      submit: function (entry, daily, extras) {
        return local.submit(entry).then(function (l) {
          if (!remoteOn) return l;
          return remote.submit(entry, buildPayload(daily, entry.board, Object.assign({ assisted: entry.assisted }, extras))).then(function (r) { return r && r.ok ? r : l; });
        });
      },
      top: function (date, n) { return remoteOn ? remote.top(date, n) : local.top(date, n); },
      me: function (date) { return local.me(date); },
      history: function (n) { return local.history(n); }
    };
    return lb;
  }
  var api = { create: create, buildPayload: buildPayload, validateSubmission: validateSubmission, localProvider: localProvider, remoteStub: remoteStub };
  return api;
});
