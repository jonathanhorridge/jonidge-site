/* Save game, quests, streak + freeze, settings, and the ghost adapter.
 * Ghosts: 'local' mode keeps your best per course in localStorage. The online adapter (js/online.js -> Cloudflare Worker
 * kite-sprint-api, see server/README.md) stays OFF until KC_CONFIG.backend.mode === 'worker' and .url is set; any network error falls back to local. */
(function (root) {
  'use strict';
  var C = root.KC_CONFIG, KEY = C.storageKey;
  // One-time migration from the pre-rename save (kiteclash:v1). Stats carry over; old ghosts belong to old seeds and are dropped.
  try {
    if (!localStorage.getItem(KEY)) {
      // Pre-rename saves (Gust Rally build keys): copied verbatim, the daily seed namespace is unchanged so ghosts stay valid.
      (C.legacyStorageKeys || []).some(function (lk) { var v = localStorage.getItem(lk); if (v) { localStorage.setItem(KEY, v); return true; } return false; });
    }
    if (!localStorage.getItem(KEY)) {
      var old = JSON.parse(localStorage.getItem('kiteclash:v1') || 'null');
      if (old) { old.best = {}; old.lastDaily = null; localStorage.setItem(KEY, JSON.stringify(old)); }
    }
  } catch (e) {}
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  var data = {}, Cos = root.KCCos, PF = root.KCPlatform;
  /** (Re)load the save into the single `data` object. Called at start and again once the native Preferences copy is in. */
  function hydrate() {
    var d = load(), k; for (k in data) delete data[k]; for (k in d) data[k] = d[k];
    data.best = data.best || {}; data.breeze = data.breeze || 0; data.streak = data.streak || 0; data.runs = data.runs || 0;
    data.freezes = data.freezes || 0; data.quests = data.quests || { day: null, prog: {}, claimed: {} };
    data.settings = Object.assign({ sfx: true, music: true, haptics: true, reduced: null }, data.settings || {});
    data.owned = data.owned || { kite: ['classic'], tail: ['bows'], trail: ['ribbon'] };
    data.equip = Object.assign(Cos ? Cos.defaults() : {}, data.equip || {});
    data.packs = data.packs || {};
    // v2 (world / endless / workshop). Every field is additive with a default, so old saves load unchanged and nothing is lost.
    data.tutDone = data.tutDone != null ? !!data.tutDone : (data.runs > 0);   // players who already flew before the tutorial existed are not nagged
    data.v = 2; data.rings = data.rings || 0;
    data.world = Object.assign({ stars: {}, best: {} }, data.world || {}); data.world.stars = data.world.stars || {}; data.world.best = data.world.best || {};
    data.gear = Object.assign({ owned: ['breeze'], equipped: 'breeze', tiers: {} }, data.gear || {}); data.gear.tiers = data.gear.tiers || {};
    if (data.gear.owned.indexOf('breeze') < 0) data.gear.owned.unshift('breeze');
    data.endless = Object.assign({ best: 0, runs: 0, perks: {}, armed: [], bestBiome: 'coast' }, data.endless || {}); data.endless.perks = data.endless.perks || {}; data.endless.armed = data.endless.armed || [];
    // cloud save bookkeeping (inert unless KCCloud is on): this device's random id, and when the synced part of the save last changed
    if (!data.deviceId) data.deviceId = 'd' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    data.updatedAt = data.updatedAt || 0; lastSig = cloudSig();
  }
  var lastSig = '';
  function cloudSig() { var CS = root.KCCloud; return CS ? CS.sig(CS.pack(data)) : ''; }
  hydrate();
  function persist() { var v = JSON.stringify(data); if (PF) PF.write(KEY, v); else { try { localStorage.setItem(KEY, v); } catch (e) {} } }
  /** Save locally. updatedAt moves only when the part that the cloud save carries really changed (a new day's quest roll must not make a stale device look newer).
   * urgent = true for purchases and level results: the cloud copy is pushed right away instead of after the ~5 s debounce. */
  function save(urgent) {
    var CS = root.KCCloud;
    if (CS) { var s = cloudSig(); if (s !== lastSig) { lastSig = s; data.updatedAt = Date.now(); persist(); if (CS.changed) CS.changed(!!urgent); return; } }
    persist();
  }
  function dayKey(seed) { return seed.replace('gustrally-', ''); }
  function addDays(day, n) { return new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function utcToday() { return new Date().toISOString().slice(0, 10); }

  // ---------- daily quests (same 3 for everyone, picked from the date) ----------
  var POOL = [
    { id: 'rings', text: 'Collect {n} rings', stat: 'rings', n: [20, 30, 40], reward: 20 },
    { id: 'ups', text: 'Ride {n} updrafts', stat: 'ups', n: [3, 4, 6], reward: 20 },
    { id: 'runs', text: 'Finish {n} runs', stat: 'runs', n: [2, 3, 4], reward: 15 },
    { id: 'clean', text: 'Finish a run with no bird hits', stat: 'clean', n: [1], reward: 25 },
    { id: 'par', text: 'Finish within 8% of par', stat: 'nearPar', n: [1], reward: 30 },
    { id: 'smooth', text: 'Finish with 2 hits or fewer', stat: 'smooth', n: [1], reward: 20 }
  ];
  function questsFor(day) {
    var rnd = root.KCSim.mulberry32(root.KCSim.hashStr('quests-' + day)), idx = POOL.map(function (_, i) { return i; }), out = [];
    for (var m = 0; m < 3; m++) {
      var j = Math.floor(rnd() * idx.length), q = POOL[idx.splice(j, 1)[0]], n = q.n[Math.floor(rnd() * q.n.length)];
      out.push({ id: q.id, stat: q.stat, n: n, text: q.text.replace('{n}', n), reward: q.reward });
    }
    return out;
  }
  function rollQuests() { var d = utcToday(); if (data.quests.day !== d) { data.quests = { day: d, prog: {}, claimed: {} }; save(); } }
  function questState() {
    rollQuests();
    return questsFor(data.quests.day).map(function (q) { var p = Math.min(q.n, data.quests.prog[q.stat] || 0); return Object.assign({ progress: p, done: p >= q.n, claimed: !!data.quests.claimed[q.id] }, q); });
  }
  function bump(stat, n) { data.quests.prog[stat] = (data.quests.prog[stat] || 0) + n; }

  // ---------- streak (+ freeze) ----------
  function applyDaily(today) {
    if (data.lastDaily === today) return { kept: false };
    var y = addDays(today, -1), y2 = addDays(today, -2), used = false;
    if (data.lastDaily === y) data.streak += 1;
    else if (data.lastDaily === y2 && data.freezes > 0) { data.freezes--; data.streak += 1; used = true; }
    else data.streak = 1;
    data.lastDaily = today;
    var gained = false;
    if (data.streak % 7 === 0 && data.freezes < 2) { data.freezes++; gained = true; }
    return { freezeUsed: used, freezeGained: gained };
  }
  /** What the home screen shows: a lapsed streak shows 0 unless a freeze will still save it. */
  function streakShown() {
    var t = utcToday(); if (!data.lastDaily || data.lastDaily === t || data.lastDaily === addDays(t, -1)) return data.streak;
    return data.lastDaily === addDays(t, -2) && data.freezes > 0 ? data.streak : 0;
  }

  // ---------- online adapter (OFF unless configured) ----------
  function onlineOn() { return !!root.KCOnline && root.KCOnline.enabled(); }
  function dailyDay(seed) { var m = /^gustrally-(\d{4}-\d{2}-\d{2})$/.exec(seed); return m ? m[1] : null; }

  // ---------- cloud save glue (see cloud.js) ----------
  function known(slot, id) { var l = Cos && Cos[{ kite: 'KITES', tail: 'TAILS', trail: 'TRAILS' }[slot]]; return !l || l.some(function (x) { return x.id === id; }); }
  function knownKite(id) { var Wd = root.KCWorld; return !Wd || !Wd.KITE_BY || !!Wd.KITE_BY[id]; }
  function snapshot() { return root.KCCloud.pack(data, { deviceId: data.deviceId }); }
  /** Apply a merged cloud snapshot to the live save. Local-only data (ghosts, quests, ad counters, settings, invite data) is left alone. Ids this build does not know are dropped. */
  function applyCloud(m) {
    var d = Cos ? Cos.defaults() : {}, s;
    data.rings = m.currency.rings; data.breeze = m.currency.breeze;
    ['kite', 'tail', 'trail'].forEach(function (slot) {
      var own = m.owned[slot].filter(function (id) { return known(slot, id); }); if (d[slot] && own.indexOf(d[slot]) < 0) own.unshift(d[slot]);
      data.owned[slot] = own; var e = m.equip[slot] || data.equip[slot]; data.equip[slot] = e && own.indexOf(e) >= 0 ? e : d[slot];
    });
    data.packs = Object.assign({}, m.packs);
    data.gear.owned = m.gear.owned.filter(knownKite); if (data.gear.owned.indexOf('breeze') < 0) data.gear.owned.unshift('breeze');
    data.gear.equipped = data.gear.owned.indexOf(m.gear.equipped) >= 0 ? m.gear.equipped : 'breeze';
    data.gear.tiers = JSON.parse(JSON.stringify(m.gear.tiers));
    data.endless.perks = Object.assign({}, m.perks.stock); data.endless.armed = m.perks.armed.slice();
    data.endless.best = m.progress.endlessBest; data.endless.runs = m.progress.endlessRuns; if (m.progress.endlessBiome) data.endless.bestBiome = m.progress.endlessBiome;
    data.world.stars = Object.assign({}, m.progress.stars); data.world.best = JSON.parse(JSON.stringify(m.progress.best));
    data.tutDone = !!(data.tutDone || m.progress.tutDone || m.lifetime.runs > 0);
    data.streak = m.streak.n; data.lastDaily = m.streak.last || data.lastDaily || null; data.freezes = m.streak.freezes;
    data.runs = Math.max(m.lifetime.runs, 0);
    data.updatedAt = Math.max(Date.now(), m.updatedAt); lastSig = cloudSig(); persist();
  }

  var Store = {
    snapshot: snapshot, applyCloud: applyCloud,
    _applyDaily: applyDaily, _questsFor: questsFor, hydrate: hydrate, data: data, save: save, questState: questState, streakShown: streakShown, online: onlineOn,
    best: function (seed) { var b = data.best[seed]; return b && b.ghost && b.ghost.v === root.KCSim.VERSION ? b : null; }, // ghosts from older physics versions are ignored
    set: function (k, v) { data.settings[k] = v; save(); },
    tutorialDone: function () { return !!data.tutDone; },
    markTutorial: function () { data.tutDone = true; save(); },
    submit: function (seed, run, daily, ctx) {
      ctx = ctx || {};
      var Wd0 = root.KCWorld, ringsEarned = Wd0 ? (run.rings || 0) * Wd0.ECON.ring + (daily ? Wd0.ECON.finish : 0) : (run.rings || 0);
      data.runs++; rollQuests(); data.rings += ringsEarned;   // rings from every mode go to the Workshop wallet (each collected ring is worth 2; +10 for finishing the daily course)
      var prev = Store.best(seed), improved = !prev || run.time < prev.time, info = {};
      if (improved) {
        data.best[seed] = { time: run.time, ghost: run.ghost };
        var keys = Object.keys(data.best); if (keys.length > 8) { keys.sort(); delete data.best[keys[0]]; }
      }
      if (daily) info = applyDaily(dayKey(seed));
      bump('rings', run.rings); bump('ups', run.ups || 0); bump('runs', 1);
      if (!run.birdHits) bump('clean', 1);
      if (run.hits <= 2) bump('smooth', 1);
      if (ctx.par && run.time <= ctx.par * 1.08) bump('nearPar', 1);
      save(true);
      if (onlineOn() && daily && dailyDay(seed)) root.KCOnline.submitRun(dailyDay(seed), run.ghost).catch(function () {}); // best-effort; queued for retry when offline
      return { improved: improved, prev: prev, freezeUsed: info.freezeUsed, freezeGained: info.freezeGained, ringsEarned: ringsEarned };
    },
    claimQuest: function (id) {
      var q = questState().filter(function (x) { return x.id === id; })[0];
      if (!q || !q.done || q.claimed) return 0;
      data.quests.claimed[id] = 1; data.breeze += q.reward; save(); return q.reward;
    },
    addBreeze: function (n) { data.breeze += n; save(); },
    // ---- rings: the Workshop currency (earned in every mode, never sold for real money) ----
    addRings: function (n) { data.rings += Math.max(0, Math.floor(n)); save(); return data.rings; },
    quests: function (run) { rollQuests(); bump('rings', run.rings || 0); bump('ups', run.ups || 0); bump('runs', 1); if (!run.birdHits) bump('clean', 1); if ((run.hits || 0) <= 2) bump('smooth', 1); save(); },
    // ---- world map ----
    worldView: function () { return data.world; },
    /** Record a region course result. Returns the new stars, bonus rings and anything it unlocked. */
    worldSubmit: function (course, res) {
      var Wd = root.KCWorld, id = Wd.courseId(course.region, course.n), prev = data.world.stars[id] || 0, st = Wd.starsFor(course, res), gained = Math.max(0, st - prev);
      var beforeK = Wd.KITES.filter(function (k) { return Wd.kiteUnlocked(data.world, k.id); }).length, beforeR = Wd.REGIONS.filter(function (r) { return Wd.regionUnlocked(data.world, r.id); }).length;
      if (st > prev) data.world.stars[id] = st;
      var b = data.world.best[id]; if (!b || res.time < b.time) data.world.best[id] = { time: res.time, rings: res.rings };
      var bonus = gained * Wd.ECON.star, pay = Wd.courseBank(res.rings, gained), boosted = Store.earlyBoost();
      if (boosted) pay = Math.round(pay * 1.5);
      data.runs++; data.rings += pay; Store.quests(res);
      var newKites = Wd.KITES.filter(function (k) { return Wd.kiteUnlocked(data.world, k.id); }).length - beforeK, newRegions = Wd.REGIONS.filter(function (r) { return Wd.regionUnlocked(data.world, r.id); }).length - beforeR;
      var kiteNow = null; if (newKites > 0) kiteNow = Wd.KITES.filter(function (k) { return k.region === course.region && Wd.kiteUnlocked(data.world, k.id); })[0] || null;
      save(true); return { stars: st, prevStars: prev, gained: gained, bonus: bonus, newRegion: newRegions > 0, newKite: kiteNow, rings: res.rings, pay: pay, boosted: boosted };
    },
    // ---- workshop: kites with stats, upgrade tiers (rings) ----
    ownsKite: function (id) { return data.gear.owned.indexOf(id) >= 0; },
    kiteState: function (id) { var Wd = root.KCWorld, k = Wd.KITE_BY[id]; return { owned: Store.ownsKite(id), unlocked: Wd.kiteUnlocked(data.world, id), equipped: data.gear.equipped === id, price: k.price, levels: Wd.levels(id, data.gear.tiers) }; },
    /** Buy a kite with rings. 'ok' | 'owned' | 'locked' (finish its region first) | 'poor'. */
    buyKite: function (id) {
      var Wd = root.KCWorld, k = Wd.KITE_BY[id]; if (!k) return 'none'; if (Store.ownsKite(id)) return 'owned';
      if (!Wd.kiteUnlocked(data.world, id)) return 'locked'; if (data.rings < k.price) return 'poor';
      data.rings -= k.price; data.gear.owned.push(id); save(true); return 'ok';
    },
    equipKite: function (id) { if (!Store.ownsKite(id)) return false; data.gear.equipped = id; save(); return true; },
    /** Upgrade one stat of an owned kite by a tier. 'ok' | 'max' | 'poor' | 'notowned'. */
    hasUpgraded: function () {
      var t = data.gear.tiers || {}, k;
      for (k in t) if (t[k] && Object.keys(t[k]).some(function (s) { return t[k][s] > 0; })) return true;
      return false;
    },
    /** First-ever upgrade is half price (15 instead of 30). Later tiers and later first-tiers are full price. */
    upgradeCost: function (id, stat) {
      var Wd = root.KCWorld, cost = Wd.tierCost(data.gear.tiers, id, stat);
      if (cost == null) return null;
      if (!Store.hasUpgraded() && cost === Wd.TIER_COST[0]) return Math.round(cost / 2);
      return cost;
    },
    /** +50% Workshop rings from World and Endless until the first upgrade is bought. Daily / practice / ghosts stay standard. */
    earlyBoost: function () { return !Store.hasUpgraded(); },
    upgrade: function (id, stat) {
      var Wd = root.KCWorld; if (!Store.ownsKite(id)) return 'notowned';
      var cost = Store.upgradeCost(id, stat); if (cost == null) return 'max'; if (data.rings < cost) return 'poor';
      data.rings -= cost; var t = data.gear.tiers[id] = data.gear.tiers[id] || {}; t[stat] = (t[stat] || 0) + 1; save(true); return 'ok';
    },
    /** Stats of the equipped kite as sim modifiers. Used in region and endless runs only: the daily course and ghost races always use none. */
    gear: function () { var Wd = root.KCWorld, id = data.gear.equipped, lv = Wd.levels(id, data.gear.tiers); return { id: id, kite: Wd.KITE_BY[id], levels: lv, mods: Wd.modsFor(lv), hp: Wd.maxHp(lv) }; },
    // ---- endless: perk stock, armed perks, best distance ----
    perkCount: function (id) { return data.endless.perks[id] || 0; },
    buyPerk: function (id) { var p = root.KCWorld.PERK_BY[id]; if (data.rings < p.price) return 'poor'; data.rings -= p.price; data.endless.perks[id] = (data.endless.perks[id] || 0) + 1; save(true); return 'ok'; },
    armPerk: function (id, on) { var a = data.endless.armed, i = a.indexOf(id); if (on && i < 0 && Store.perkCount(id) > 0) a.push(id); else if (!on && i >= 0) a.splice(i, 1); save(); },
    /** Take the armed perks out of stock for this run and return their ids. */
    takeArmed: function () { var used = []; data.endless.armed.slice().forEach(function (id) { if (Store.perkCount(id) > 0) { data.endless.perks[id]--; used.push(id); } }); data.endless.armed = data.endless.armed.filter(function (id) { return Store.perkCount(id) > 0; }); save(); return used; },
    endlessSubmit: function (res) {
      var Wd = root.KCWorld, m = Wd.metres(res.x), bank = Wd.endlessBank(res.rings, res.x), prev = data.endless.best, nb = m > prev, boosted = Store.earlyBoost();
      if (boosted) bank = Math.round(bank * 1.5);
      if (nb) { data.endless.best = m; data.endless.bestBiome = Wd.biomeAt(res.x).id; }
      data.endless.runs++; data.runs++; data.rings += bank; Store.quests(res); save(true);
      return { metres: m, best: data.endless.best, newBest: nb, bank: bank, prevBest: prev, boosted: boosted };
    },
    /** Rewarded "double Breeze" uses left today (cap from config; resets at 00:00 UTC). */
    adsLeft: function () { var cap = ((C.ads || {}).maxRewardedPerDay) || 3, d = utcToday(); return data.adDay && data.adDay.day === d ? Math.max(0, cap - data.adDay.n) : cap; },
    noteAd: function () { var d = utcToday(); if (!data.adDay || data.adDay.day !== d) data.adDay = { day: d, n: 0 }; data.adDay.n++; save(); },
    // ---- cosmetics (visual only; bought with earned Breeze) ----
    owns: function (slot, id) { return data.owned[slot].indexOf(id) >= 0; },
    loadout: function () { return Object.assign({}, data.equip); },
    equip: function (slot, id) { if (!Store.owns(slot, id)) return false; data.equip[slot] = id; save(); return true; },
    /** Spend Breeze. Returns 'ok' | 'owned' | 'poor'. */
    buy: function (slot, id) {
      var it = Cos.find(slot, id); if (Store.owns(slot, id)) return 'owned';
      if (data.breeze < it.price) return 'poor';
      data.breeze -= it.price; data.owned[slot].push(id); save(true); return 'ok';
    },
    /** Grant a cosmetic pack (IAP or test mode): unlocks items directly, no currency involved. */
    grantItems: function (items, packId) {
      items.forEach(function (x) { if (!Store.owns(x[0], x[1])) data.owned[x[0]].push(x[1]); });
      if (packId) data.packs[packId] = 1; save(true);
    },
    /** Ghost API: [my best, friends, 2 players just above my rank]. Local mode returns only my best. */
    ghostsFor: function (seed) {
      var b = Store.best(seed), mine = b ? [b.ghost] : [];
      if (!onlineOn() || !dailyDay(seed)) return Promise.resolve(mine);
      return root.KCOnline.ghosts(dailyDay(seed)).then(function (remote) { return mine.concat(remote); }).catch(function () { return mine; });
    }
  };
  root.KCStore = Store;
})(this);
