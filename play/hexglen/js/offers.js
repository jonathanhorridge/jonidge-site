/* Hexglen offers: the opt-in rewarded-ad bonuses and the cosmetic IAP catalogue, as pure functions (no DOM, no SDK).
   Rules from docs/design.md section 8: ads are always opt-in rewarded, the daily leaderboard cannot be bought, cosmetics never change
   scoring, and the only gameplay-adjacent reward (an extra undo) marks that run as "assisted" (counts for streak and village,
   excluded from the global rank). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), require('./meta.js'));
  else root.HHOffers = factory(root.HH, root.HHMeta);
})(typeof self !== 'undefined' ? self : this, function (H, M) {
  'use strict';

  /* ---------- rewarded ads ---------- */
  var OFFERS = {
    undo:    { id: 'undo',    title: 'Extra undo',        text: 'Watch a short video for +1 undo in this run. The run is marked assisted and stays off the global rank.', per: 'day',   limit: 2, assists: true },
    deco:    { id: 'deco',    title: 'Bonus decoration',  text: 'Watch a short video for one extra decoration in your village.',                                       per: 'day',   limit: 1 },
    freeze:  { id: 'freeze',  title: 'Weekly freeze',     text: 'Watch a short video for +1 streak freeze (max 2).',                                                   per: 'week',  limit: 1 },
    rescue:  { id: 'rescue',  title: 'Rescue your streak', text: 'Watch a short video to bring back a streak that broke yesterday.',                                   per: 'break', limit: 1 }
  };
  function emptyState() { return { day: null, n: {}, week: null, w: {}, rescued: [] }; }
  /* roll the daily/weekly counters over when the date changes */
  function normalize(st, today) {
    st = st || emptyState();
    var out = { day: st.day, n: Object.assign({}, st.n), week: st.week, w: Object.assign({}, st.w), rescued: (st.rescued || []).slice() };
    if (out.day !== today) { out.day = today; out.n = {}; }
    var wk = M.weekStart(today);
    if (out.week !== wk) { out.week = wk; out.w = {}; }
    return out;
  }
  /* ctx: { today, streak (engine streak state), undosLeft, started, assisted } */
  function status(st, offerId, ctx) {
    var o = OFFERS[offerId]; if (!o) return { available: false, reason: 'unknown' };
    var s = normalize(st, ctx.today), used, left;
    if (o.per === 'day') used = s.n[offerId] || 0;
    else if (o.per === 'week') used = s.w[offerId] || 0;
    else used = (ctx.streak && s.rescued.indexOf(ctx.streak.last) >= 0) ? 1 : 0;
    left = Math.max(0, o.limit - used);
    if (!left) return { available: false, reason: 'limit', left: 0 };
    if (offerId === 'undo' && !(ctx.started && ctx.undosLeft <= 0)) return { available: false, reason: 'not-needed', left: left };
    if (offerId === 'deco' && !ctx.finishedToday) return { available: false, reason: 'not-ready', left: left };
    if (offerId === 'freeze' && ctx.streak && ctx.streak.freezes >= 2) return { available: false, reason: 'full', left: left };
    if (offerId === 'rescue' && !rescuable(ctx.streak, ctx.today)) return { available: false, reason: 'not-broken', left: left };
    return { available: true, left: left };
  }
  /* streak that broke exactly yesterday: the freezes could not cover the gap by one day */
  function rescuable(st, today) {
    if (!st || !st.last || st.streak < 2) return false;
    var gap = H.dayNumber(today) - H.dayNumber(st.last);
    return gap === 2 + st.freezes;
  }
  /* record a claimed reward; returns { offers: new ad state, streak: maybe new streak state, assisted: bool, undoBonus: n } */
  function claim(st, offerId, ctx) {
    var o = OFFERS[offerId], s = normalize(st, ctx.today), res = { assisted: !!o.assists, undoBonus: 0, extraDeco: false, streak: ctx.streak };
    if (o.per === 'day') s.n[offerId] = (s.n[offerId] || 0) + 1;
    else if (o.per === 'week') s.w[offerId] = (s.w[offerId] || 0) + 1;
    if (offerId === 'undo') res.undoBonus = 1;
    if (offerId === 'deco') res.extraDeco = true;
    if (offerId === 'freeze') { res.streak = Object.assign({}, ctx.streak); res.streak.freezes = Math.min(2, res.streak.freezes + 1); }
    if (offerId === 'rescue') { res.streak = Object.assign({}, ctx.streak); res.streak.freezes += 1; s.rescued.push(ctx.streak.last); }
    res.offers = s; return res;
  }

  /* ---------- cosmetic IAP catalogue ---------- */
  var PRODUCTS = [
    { id: 'hexglen_no_ads',      type: 'non-consumable', kind: 'noads',  title: 'No ad prompts',         usd: 3.99, shipped: true,  text: 'Hides the video-bonus prompts. Optional bonuses stay in Settings.' },
    { id: 'hexglen_skin_autumn', type: 'non-consumable', kind: 'skin',   skin: 'autumn',  title: 'Autumn tile set',  usd: 1.99, shipped: true, text: 'A new look for all 6 tile types.' },
    { id: 'hexglen_skin_snow',   type: 'non-consumable', kind: 'skin',   skin: 'snow',    title: 'Snow tile set',    usd: 1.99, shipped: true, text: 'A new look for all 6 tile types.' },
    { id: 'hexglen_skin_blossom',type: 'non-consumable', kind: 'skin',   skin: 'blossom', title: 'Blossom tile set', usd: 1.99, shipped: true, text: 'A new look for all 6 tile types.' },
    { id: 'hexglen_skin_candy',  type: 'non-consumable', kind: 'skin',   skin: 'candy',   title: 'Candy tile set',   usd: 1.99, shipped: true, text: 'A new look for all 6 tile types.' },
    { id: 'hexglen_founder',     type: 'non-consumable', kind: 'bundle', title: 'Founder bundle',  usd: 5.99, shipped: true, grants: ['hexglen_no_ads', 'hexglen_skin_autumn', 'hexglen_skin_snow', 'hexglen_skin_blossom', 'hexglen_skin_candy'], text: 'No ad prompts and all four tile sets.' },
    // Village themes are in the design doc; the art is not drawn yet, so they stay hidden (shipped:false) and are not registered with the stores.
    { id: 'hexglen_theme_seaside',   type: 'non-consumable', kind: 'theme', title: 'Seaside village',      usd: 2.99, shipped: false },
    { id: 'hexglen_theme_alpine',    type: 'non-consumable', kind: 'theme', title: 'Alpine village',       usd: 2.99, shipped: false },
    { id: 'hexglen_theme_oasis',     type: 'non-consumable', kind: 'theme', title: 'Oasis village',        usd: 2.99, shipped: false },
    { id: 'hexglen_theme_nightmarket', type: 'non-consumable', kind: 'theme', title: 'Night market village', usd: 2.99, shipped: false }
  ];
  function product(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0] || null; }
  function shipped() { return PRODUCTS.filter(function (p) { return p.shipped; }); }
  /* ids actually owned, expanding bundles */
  function expandOwned(ids) {
    var out = {};
    (ids || []).forEach(function (id) { var p = product(id); if (!p) return; out[id] = true; (p.grants || []).forEach(function (g) { out[g] = true; }); });
    return Object.keys(out);
  }
  function ownedSkins(ids) { return expandOwned(ids).map(product).filter(function (p) { return p && p.kind === 'skin'; }).map(function (p) { return p.skin; }); }
  function hasNoAds(ids) { return expandOwned(ids).indexOf('hexglen_no_ads') >= 0; }
  /* every skin a player may use: milestone unlocks plus purchases */
  function usableSkins(daysPlayed, ids) {
    var set = {}; M.unlockedSkins(daysPlayed).forEach(function (s) { set[s] = true; }); ownedSkins(ids).forEach(function (s) { set[s] = true; });
    return Object.keys(set);
  }

  return { OFFERS: OFFERS, PRODUCTS: PRODUCTS, emptyState: emptyState, normalize: normalize, status: status, claim: claim, rescuable: rescuable,
           product: product, shipped: shipped, expandOwned: expandOwned, ownedSkins: ownedSkins, hasNoAds: hasNoAds, usableSkins: usableSkins };
});
