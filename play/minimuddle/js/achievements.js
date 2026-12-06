/* Minimuddle achievements (pure logic, no DOM, no network). 42 badges, every one earned by playing: no purchase, no ad and no
 * coin ever unlocks one, and none changes how a game plays. Names and glyphs are our own.
 * Each achievement reads ONE number from a context built from the save (metric) and is earned when it reaches its goal, so the
 * Awards sheet can show a progress bar for the ones still locked. Loaded as window.MG_ACH and in Node tests via require(). */
(function (root, factory) { var M = factory(); if (typeof module === 'object' && module.exports) module.exports = M; else root.MG_ACH = M; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CATS = [{ id: 'play', name: 'Playing' }, { id: 'win', name: 'Winning' }, { id: 'star', name: 'Stars and records' }, { id: 'daily', name: 'Muddle of the Day' },
    { id: 'twist', name: 'Twists' }, { id: 'party', name: 'Party mode' }, { id: 'look', name: 'Looks' }];
  // [id, category, name, description, metric, goal, glyph]
  var LIST = [
    ['first',    'play', 'First steps',      'Finish your first round',                      'rounds', 1, '1'],
    ['rounds10', 'play', 'Warmed up',        'Finish 10 rounds',                             'rounds', 10, '10'],
    ['rounds50', 'play', 'Round trotter',    'Finish 50 rounds',                             'rounds', 50, '50'],
    ['rounds100','play', 'Hundred rounds',   'Finish 100 rounds',                            'rounds', 100, '100'],
    ['rounds300','play', 'Muddle marathon',  'Finish 300 rounds',                            'rounds', 300, '300'],
    ['games5',   'play', 'Taste tester',     'Play 5 different games',                       'games', 5, '5'],
    ['games13',  'play', 'Half the box',     'Play 13 different games',                      'games', 13, '13'],
    ['gamesAll', 'play', 'The whole box',    'Play every game',                              'gamesAll', 1, '✦'],
    ['win1',     'win',  'Beat the computer','Win a game against the computer',              'cpuWins', 1, '✓'],
    ['win10',    'win',  'Winning habit',    'Win 10 games against the computer',            'cpuWins', 10, '10'],
    ['hard1',    'win',  'Tough nut',        'Win a game on Hard',                           'hardWins', 1, 'H'],
    ['hard5',    'win',  'Hard to beat',     'Win 5 games on Hard',                          'hardWins', 5, 'H5'],
    ['hard3g',   'win',  'Hard in three',    'Win on Hard in 3 different games',             'hardGames', 3, '3H'],
    ['duo1',     'win',  'Face to face',     'Play a 2-player round',                        'duo', 1, '2P'],
    ['duo10',    'win',  'Friendly rivals',  'Play 10 two-player rounds',                    'duo', 10, '10'],
    ['star1',    'star', 'First star',       'Earn a star',                                  'stars', 1, '★'],
    ['star10',   'star', 'Star pocket',      'Collect 10 stars',                             'stars', 10, '10'],
    ['star25',   'star', 'Star jar',         'Collect 25 stars',                             'stars', 25, '25'],
    ['star50',   'star', 'Star sky',         'Collect 50 stars',                             'stars', 50, '50'],
    ['starAll',  'star', 'Every star',       'Collect every star in every game',             'starsAll', 1, '✦'],
    ['triple1',  'star', 'Triple threat',    'Get three stars in one game',                  'triples', 1, '★3'],
    ['triple5',  'star', 'Five by three',    'Get three stars in 5 games',                   'triples', 5, '5★'],
    ['best1',    'star', 'Personal best',    'Beat your own best score',                     'bests', 1, '↑'],
    ['best10',   'star', 'Record keeper',    'Beat your best score 10 times',                'bests', 10, '10'],
    ['snap',     'star', 'Lightning',        'React in 230 ms or less in Snap Duel',         'snapFast', 1, 'ms'],
    ['daily1',   'daily','Daily habit',      'Finish a Muddle of the Day',                   'dailyDone', 1, '1'],
    ['daily10',  'daily','Ten Muddles',      'Finish 10 Muddles of the Day',                 'dailyDone', 10, '10'],
    ['streak3',  'daily','Three-day run',    'Reach a 3-day streak',                         'streakBest', 3, '3'],
    ['streak7',  'daily','Streak keeper',    'Reach a 7-day streak',                         'streakBest', 7, '7'],
    ['streak30', 'daily','Unbroken',         'Reach a 30-day streak',                        'streakBest', 30, '30'],
    ['sticker5', 'daily','Sticker book',     'Collect 5 stickers',                           'stickers', 5, '5'],
    ['gold',     'daily','Gold standard',    'Earn the Golden day sticker',                  'goldDay', 1, '✦'],
    ['twist1',   'twist','Try a twist',      'Play a game in a twist mode',                  'twists', 1, '~'],
    ['twist5',   'twist','Twist collector',  'Play 5 different twist modes',                 'twists', 5, '5~'],
    ['twistAll', 'twist','Every twist',      'Play every twist mode',                        'twistsAll', 1, '✦'],
    ['party1',   'party','Party starter',    'Finish a party game',                          'partyDone', 1, 'P'],
    ['party5',   'party','Party regular',    'Finish 5 party games',                         'partyDone', 5, 'P5'],
    ['party4',   'party','Full house',       'Finish a party with 4 players',                'party4', 1, '4P'],
    ['partyLong','party','Long night',       'Finish a 7-game party',                        'partyLong', 1, '7'],
    ['partyTie', 'party','Photo finish',     'Finish a party with a tie at the top',         'partyTie', 1, '='],
    ['hat1',     'look', 'First hat',        'Earn a reward hat',                            'rewardHats', 1, '^'],
    ['hatAll',   'look', 'Hat rack',         'Earn every reward hat',                        'rewardHatsAll', 1, '✦']
  ].map(function (a) { return { id: a[0], cat: a[1], name: a[2], desc: a[3], metric: a[4], goal: a[5], glyph: a[6] }; });

  function count(o, prefix) { var n = 0; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && o[k] && (!prefix || k.indexOf(prefix) === 0)) n++; return n; }
  function n0(x) { x = +x; return isFinite(x) && x > 0 ? x : 0; }
  /** the numbers the achievements read. s = the save; t = { games, gameIds, twists, rewardHats, maxStars } from the running app */
  function context(s, t) {
    s = s || {}; t = t || {}; var st = s.stat || {}, stars = s.stars || {}, plays = s.plays || {}, totalStars = 0, triples = 0;
    Object.keys(stars).forEach(function (k) { var v = Math.max(0, Math.min(3, stars[k] | 0)); totalStars += v; if (v === 3) triples++; });
    var games = Object.keys(plays).filter(function (k) { return plays[k] > 0; }).length, hats = (s.owned && s.owned.hat) || {}, rh = (t.rewardHatIds || []).filter(function (id) { return hats[id]; }).length;
    var twists = count(st, 'twist:');
    return { rounds: n0(st.rounds), games: games, gamesAll: t.games && games >= t.games ? 1 : 0, cpuWins: n0(st.cpuWins), hardWins: n0(st.hardWins), hardGames: count(st, 'hard:'), duo: n0(st.duo),
      stars: totalStars, starsAll: t.games && totalStars >= t.games * 3 ? 1 : 0, triples: triples, bests: n0(st.bests), snapFast: n0(st.snapFast),
      dailyDone: n0(s.dailyDone), streakBest: n0(s.streak && s.streak.best), stickers: count(s.stickers || {}), goldDay: s.stickers && s.stickers.perfect ? 1 : 0,
      twists: twists, twistsAll: t.twists && twists >= t.twists ? 1 : 0, partyDone: n0(st.partyDone), party4: n0(st.party4), partyLong: n0(st.partyLong), partyTie: n0(st.partyTie),
      rewardHats: rh, rewardHatsAll: t.rewardHats && rh >= t.rewardHats ? 1 : 0 };
  }
  function value(a, ctx) { return Math.min(a.goal, n0(ctx[a.metric])); }
  /** ids earned by this context that are not yet in `have` */
  function fresh(have, ctx) { have = have || {}; return LIST.filter(function (a) { return !have[a.id] && n0(ctx[a.metric]) >= a.goal; }).map(function (a) { return a.id; }); }
  function byId(id) { return LIST.filter(function (a) { return a.id === id; })[0] || null; }
  /** 'cur / goal' progress for one achievement (0..goal) */
  function progress(a, ctx) { return { cur: value(a, ctx), goal: a.goal }; }
  /** the locked achievement closest to done (by fraction), for the hub line */
  function nextUp(have, ctx) {
    var best = null; LIST.forEach(function (a) { if ((have || {})[a.id]) return; var f = value(a, ctx) / a.goal; if (!best || f > best.f || (f === best.f && a.goal < best.a.goal)) best = { a: a, f: f }; });
    return best ? best.a : null;
  }
  /** apply one finished round to the lifetime counters (stat is the save's flat counter map; never negative, only grows) */
  function noteRound(stat, r) {
    stat = stat || {}; var inc = function (k, n) { stat[k] = n0(stat[k]) + (n == null ? 1 : n); };
    if (r.party) return stat;   // party turns are shared-device rounds: they do not count toward one player's lifetime stats
    inc('rounds'); if (r.mode === 'duo') inc('duo');
    if (r.mode === 'solo' && r.cpu && r.winner === 1) { inc('cpuWins'); if (r.diff === 'hard') { inc('hardWins'); stat['hard:' + r.game] = 1; } }
    if (r.newBest) inc('bests');
    if (r.twist && r.mode === 'solo') stat['twist:' + r.game + ':' + r.twist] = 1;
    if (r.game === 'snap' && r.mode === 'solo' && r.score != null && r.score > 0 && r.score <= 230) stat.snapFast = 1;
    return stat;
  }
  /** apply a finished party: players = number of players, rounds = games played, tie = top two level on placement points */
  function noteParty(stat, p) {
    stat = stat || {}; var inc = function (k) { stat[k] = n0(stat[k]) + 1; };
    inc('partyDone'); if (p.players >= 4) stat.party4 = 1; if (p.rounds >= 7) stat.partyLong = 1; if (p.tie) stat.partyTie = 1; return stat;
  }
  /** fill lifetime counters missing from an older (pre-awards) save, once. Rounds come from the sum of plays;
   *  stars already live on the save, so Taste tester / First star and the like can be granted at launch. */
  function seedStat(s) {
    s = s || {}; s.stat = s.stat || {};
    var plays = 0, k;
    for (k in (s.plays || {})) if (Object.prototype.hasOwnProperty.call(s.plays, k)) plays += n0(s.plays[k]);
    if (s.stat.rounds == null) s.stat.rounds = plays;
    return s;
  }
  return { CATS: CATS, LIST: LIST, context: context, value: value, fresh: fresh, byId: byId, progress: progress, nextUp: nextUp, noteRound: noteRound, noteParty: noteParty, seedStat: seedStat };
});
