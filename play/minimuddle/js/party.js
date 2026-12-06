/* Minimuddle party mode (pure logic, no DOM, no network): a pass-and-play mini-tournament for 2-4 players on one device.
 * Each round every player plays the SAME solo game on the SAME seed, one after another. A round's result is placement points
 * (4-3-2-1 with 4 players; ties share the better place), and the party winner has the most placement points, then the most
 * 0-1000 game points as the tie-break, then the raw score if both cap at 1000. Parties never touch a player's stars, best scores, coins or ads. */
(function (root, factory) { var M = factory(); if (typeof module === 'object' && module.exports) module.exports = M; else root.MG_PARTY = M; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MIN_PLAYERS = 2, MAX_PLAYERS = 4, ROUND_CHOICES = [3, 5, 7];
  var COLORS = ['#FF6F61', '#35C6C0', '#9B8CFF', '#6BCB77'];
  function clamp(n, lo, hi) { n = Math.round(+n); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; }
  /** n distinct games from the pool, in a random order (rng() -> 0..1); never more than the pool holds */
  function pickGames(rng, n, pool) {
    var p = pool.slice(), out = []; while (out.length < n && p.length) out.push(p.splice(Math.floor(rng() * p.length), 1)[0]); return out;
  }
  function create(opt) {
    var players = clamp(opt.players, MIN_PLAYERS, MAX_PLAYERS), rounds = ROUND_CHOICES.indexOf(+opt.rounds) >= 0 ? +opt.rounds : 5, id = (opt.id >>> 0) || 1;
    var games = pickGames(opt.rng, rounds, opt.pool); rounds = games.length;
    return { id: id, n: players, rounds: rounds, games: games, round: 0, p: 0, turns: games.map(function () { return []; }), done: false };
  }
  /** the same seed for every player of a round, different between rounds and between parties */
  function seedFor(party, round) { var h = 2166136261 >>> 0, s = 'party-' + party.id + '-' + round + '-' + party.games[round]; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h % 1000000000; }
  /** record the current player's turn; points = 0..1000 game points. Moves on to the next player / round and returns { roundDone, partyDone } */
  function submit(party, score, points, lower) {
    if (party.done) return { roundDone: false, partyDone: true };
    party.turns[party.round][party.p] = { score: score == null ? null : score, points: Math.max(0, Math.round(points || 0)), lower: !!lower };
    party.p++; var roundDone = party.p >= party.n;
    if (roundDone) { party.p = 0; party.round++; if (party.round >= party.rounds) party.done = true; }
    return { roundDone: roundDone, partyDone: party.done };
  }
  /** placement for one finished round: [{ p, score, points, rank, place }] in player order (rank 1 = best; place = placement points) */
  function roundResult(party, r) {
    var t = party.turns[r], n = party.n; if (!t || t.length < n) return null;
    function ahead(y, x) {
      if (y.points !== x.points) return y.points > x.points;
      if (y.score == null || x.score == null || y.score === x.score) return false;
      return (y.lower || x.lower) ? y.score < x.score : y.score > x.score;
    }
    return t.map(function (x, p) { var better = 0; t.forEach(function (y) { if (ahead(y, x)) better++; }); return { p: p, score: x.score, points: x.points, rank: better + 1, place: n - better }; });
  }
  /** running totals: [{ p, place, points, rank }] sorted best first; players equal on both numbers share a rank */
  function standings(party) {
    var tot = []; for (var p = 0; p < party.n; p++) tot.push({ p: p, place: 0, points: 0 });
    for (var r = 0; r < party.rounds; r++) { var rr = roundResult(party, r); if (rr) rr.forEach(function (x) { tot[x.p].place += x.place; tot[x.p].points += x.points; }); }
    tot.sort(function (a, b) { return b.place - a.place || b.points - a.points || a.p - b.p; });
    tot.forEach(function (x, i) { var prev = tot[i - 1]; x.rank = prev && prev.place === x.place && prev.points === x.points ? prev.rank : i + 1; });
    return tot;
  }
  /** 'Photo finish': the top two are level on placement points (the points tie-break then decides) */
  function tiedAtTop(party) { var s = standings(party); return s.length > 1 && s[0].place === s[1].place; }
  function winners(party) { return standings(party).filter(function (x) { return x.rank === 1; }).map(function (x) { return x.p; }); }
  return { MIN_PLAYERS: MIN_PLAYERS, MAX_PLAYERS: MAX_PLAYERS, ROUND_CHOICES: ROUND_CHOICES, COLORS: COLORS, pickGames: pickGames, create: create, seedFor: seedFor, submit: submit, roundResult: roundResult, standings: standings, tiedAtTop: tiedAtTop, winners: winners };
});
