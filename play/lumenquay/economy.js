/* Lumenquay — economy core (shared by the browser game and tools/sim.js) */
(function (root) {
  "use strict";

  // ---------- Generators (coast stations) ----------
  // unlock: lifetime oil in the current watch needed before the station appears
  const GENS = [
    { id: "trimmer",  name: "Wick Trimmer",     icon: "🕯️", base: 15,    rate: 0.2,   unlock: 0,    desc: "Trims the wick so the lamp burns steady." },
    { id: "casks",    name: "Oil Casks",        icon: "🛢️", base: 120,   rate: 1.2,   unlock: 40,   desc: "Stacked casks of lamp oil by the door." },
    { id: "press",    name: "Whale-free Oil Press", icon: "⚙️", base: 1.1e3, rate: 7, unlock: 500, desc: "Presses seed oil for the lamps." },
    { id: "grind",    name: "Lens Grinder",     icon: "🔍", base: 1.1e4, rate: 40,    unlock: 5e3,  desc: "Grinds glass rings that focus the beam." },
    { id: "mirror",   name: "Mirror Bench",     icon: "🪞", base: 1.2e5, rate: 230,   unlock: 5e4,  desc: "Polishes reflectors behind the flame." },
    { id: "bell",     name: "Fog Bell",         icon: "🔔", base: 1.4e6, rate: 1.3e3, unlock: 6e5,  desc: "Rings through fog so ships hear the shore." },
    { id: "cliff",    name: "Cliff Lanterns",   icon: "🏮", base: 1.8e7, rate: 7.5e3, unlock: 8e6,  desc: "A row of lanterns along the cliff path." },
    { id: "harbor",   name: "Harbor Lamps",     icon: "⚓", base: 2.6e8, rate: 4.4e4, unlock: 1.1e8, desc: "Lamps on the harbor wall of Lumenquay." },
    { id: "cottage",  name: "Keeper Cottages",  icon: "🏠", base: 4e9,   rate: 2.6e5, unlock: 1.6e9, desc: "Homes for keepers who tend distant lights." },
    { id: "buoy",     name: "Signal Buoys",     icon: "🛟", base: 6.5e10, rate: 1.6e6, unlock: 2.5e10, desc: "Floating lights that mark the channel." },
    { id: "cutter",   name: "Pilot Cutters",    icon: "⛵", base: 1.1e12, rate: 1.0e7, unlock: 4e11, desc: "Boats that lead cargo ships safely in." },
    { id: "storm",    name: "Storm Lanterns",   icon: "⛈️", base: 1.9e13, rate: 6.5e7, unlock: 7e12, desc: "Shielded lanterns that burn through gales." },
    { id: "island",   name: "Island Lights",    icon: "🏝️", base: 3.4e14, rate: 4.4e8, unlock: 1.2e14, desc: "Lighthouses raised on the near islands." },
    { id: "fresnel",  name: "Fresnel Hall",     icon: "💎", base: 6.2e15, rate: 3.0e9, unlock: 2.2e15, desc: "A hall of great stepped lenses." },
    { id: "tidemill", name: "Tide Mills",       icon: "🌊", base: 1.2e17, rate: 2.1e10, unlock: 4e16, desc: "Mills that pump oil up from the tide line." },
    { id: "relay",    name: "Relay Spires",     icon: "🗼", base: 2.4e18, rate: 1.5e11, unlock: 8e17, desc: "Tall spires that pass the signal onward." },
    { id: "far",      name: "Far Beacons",      icon: "✨", base: 5e19,  rate: 1.1e12, unlock: 1.6e19, desc: "Beacons on the farthest skerries." },
    { id: "horizon",  name: "Horizon Lens",     icon: "🌅", base: 1.1e21, rate: 8.5e12, unlock: 3.5e20, desc: "A lens said to catch the edge of the world." }
  ];
  GENS[2].name = "Seed Oil Press";
  const GROWTH = 1.17;

  // ---------- Coast sectors (the map expands) ----------
  const SECTORS = [
    { id: "quay",    name: "Home Quay",     need: 0,     gens: 3 },
    { id: "cliff",   name: "Cliff Walk",    need: 2e3,   gens: 2 },
    { id: "harbor",  name: "Harbor Mouth",  need: 3e5,   gens: 2 },
    { id: "rocks",   name: "Outer Rocks",   need: 4e7,   gens: 2 },
    { id: "near",    name: "Near Isles",    need: 6e9,   gens: 3 },
    { id: "far",     name: "Far Isles",     need: 2e12,  gens: 3 },
    { id: "horizon", name: "Horizon Reach", need: 8e14,  gens: 3 }
  ];

  // ---------- Upgrades bought with oil ----------
  // kind: tap, global, gen, ships, weather, routes, offline, auto
  const UPGRADES = [];
  function U(id, name, desc, cost, kind, extra) { UPGRADES.push(Object.assign({ id, name, desc, cost, kind, cur: "oil" }, extra || {})); }

  U("grip1", "Steady Hand", "Tapping the lamp gives ×2 oil.", 40, "tap", { tap: 2 });
  U("grip2", "Brass Pump", "Tapping gives ×2 oil.", 600, "tap", { tap: 2 });
  U("grip3", "Twin Wick", "Tapping gives ×3 oil.", 9e3, "tap", { tap: 3 });
  U("grip4", "Spark Flint", "Tapping gives ×3 oil.", 2e5, "tap", { tap: 3 });
  U("grip5", "Echo of the Beam", "Each tap also gives 8% of your oil per second.", 4e6, "tap", { echo: 0.08 });
  U("grip6", "Long Pull", "Tapping gives ×5 oil.", 9e7, "tap", { tap: 5 });
  U("grip7", "Keeper's Rhythm", "Each tap also gives 20% of your oil per second.", 3e10, "tap", { echo: 0.2 });
  U("grip8", "Flare Touch", "Tapping gives ×10 oil.", 8e13, "tap", { tap: 10 });

  U("glass1", "Clean Glass", "All oil production ×1.25.", 250, "global", { mult: 1.25 });
  U("glass2", "Warm Oil", "All oil production ×1.25.", 4e3, "global", { mult: 1.25 });
  U("glass3", "Night Shift", "All oil production ×1.4.", 7e4, "global", { mult: 1.4 });
  U("glass4", "Polished Brass", "All oil production ×1.4.", 1.5e6, "global", { mult: 1.4 });
  U("glass5", "Steady Flame", "All oil production ×1.5.", 4e7, "global", { mult: 1.5 });
  U("glass6", "Master Wick", "All oil production ×1.5.", 1.2e9, "global", { mult: 1.5 });
  U("glass7", "Silvered Reflector", "All oil production ×1.6.", 5e10, "global", { mult: 1.6 });
  U("glass8", "Quiet Watch", "All oil production ×1.75.", 3e12, "global", { mult: 1.75 });
  U("glass9", "Lantern Choir", "All oil production ×2.", 2e14, "global", { mult: 2 });
  U("glass10", "Everbright", "All oil production ×2.", 2e16, "global", { mult: 2 });

  // generator tier upgrades: ×2 at 10 owned, ×3 at 25, ×4 at 50
  GENS.forEach((g, i) => {
    const c10 = g.base * 12, c25 = g.base * 220, c50 = g.base * 6000;
    U("g" + i + "a", g.name + ": Trimmed", g.name + " produce ×1.5.", c10, "gen", { gen: i, mult: 1.5, needOwn: 10 });
    U("g" + i + "b", g.name + ": Brightened", g.name + " produce ×2.", c25, "gen", { gen: i, mult: 2, needOwn: 25 });
    U("g" + i + "c", g.name + ": Mastered", g.name + " produce ×2.", c50, "gen", { gen: i, mult: 2, needOwn: 50 });
  });

  U("synergy", "Lit Windows", "Each Keeper Cottage boosts all production by 2%.", 6e9, "global", { cottage: 0.02 });
  U("buoysong", "Buoy Song", "Each Signal Buoy boosts cargo by 1%.", 9e10, "ships", { buoy: 0.01 });

  // ---------- Upgrades bought with cargo ----------
  function C(id, name, desc, cost, kind, extra) { UPGRADES.push(Object.assign({ id, name, desc, cost, kind, cur: "cargo" }, extra || {})); }
  C("dues", "Harbor Dues", "Ships deliver ×1.5 cargo.", 25, "ships", { cargo: 1.5 });
  C("holds", "Fuller Holds", "Ships deliver ×2 cargo.", 120, "ships", { cargo: 2 });
  C("pilots", "Pilot Charts", "Ships arrive 25% sooner.", 300, "ships", { faster: 0.75 });
  C("bonded", "Bonded Warehouse", "Ships deliver ×2 cargo.", 900, "ships", { cargo: 2 });
  C("tides", "Tide Tables", "Ships deliver ×1.5 cargo.", 2.5e3, "ships", { cargo: 1.5 });
  C("flags", "Signal Flags", "Ships arrive 25% sooner.", 6e3, "ships", { faster: 0.75 });
  C("convoy", "Convoy Lanterns", "Ships deliver ×3 cargo.", 2e4, "ships", { cargo: 3 });
  C("draft", "Deep Draft", "Ships deliver ×2 cargo.", 8e4, "ships", { cargo: 2 });
  C("trade", "Quay Trade", "Cargo is partly sold for oil: +2% of oil/s worth of... each delivery adds oil equal to 4 s of production.", 1.5e3, "ships", { trade: 4 });
  C("trade2", "Merchant Guild", "Each delivery adds oil equal to 10 s of production.", 3e4, "ships", { trade: 10 });

  C("foglens", "Fog Lens", "Fog no longer dims your lights.", 60, "weather", { fogClear: true });
  C("stormglass", "Storm Glass", "Storms only halve the penalty.", 400, "weather", { stormHalf: true });
  C("foghorn", "Foghorn Chorus", "During fog, ships deliver ×2 cargo.", 150, "weather", { fogCargo: 2 });
  C("rod", "Lightning Rod", "The bonus when a storm passes is doubled.", 1.2e3, "weather", { stormBonus: 2 });
  C("clearwatch", "Clear Watch", "In clear weather, production ×1.25.", 2e3, "weather", { clear: 1.25 });
  C("moon", "Moonpath", "At dusk, tapping gives ×3 oil.", 500, "weather", { duskTap: 3 });

  C("rope", "Rope Ferry", "Route bonuses are 50% stronger.", 200, "routes", { routeBoost: 1.5 });
  C("paint", "Painted Buoys", "Linking lights costs 25% less cargo.", 80, "routes", { linkDiscount: 0.75 });
  C("chain", "Chain of Lights", "Each fully linked stretch of coast gives an extra ×1.5.", 2e3, "routes", { chain: 1.5 });
  C("relaym", "Relay Mirrors", "Each link also boosts oil production by 4%.", 5e3, "routes", { linkOil: 0.04 });

  C("nightlog", "Night Log", "Offline progress runs at 75% efficiency (was 50%).", 150, "offline", { offline: 0.75 });
  C("dawnledger", "Dawn Ledger", "Offline progress runs at 100% efficiency.", 4e3, "offline", { offline: 1 });

  // ---------- Chart upgrades (prestige 1 currency: Charts) ----------
  const CHART_UPS = [
    { id: "ck_oil", name: "Old Routes", desc: "+20% oil production per level.", base: 1, growth: 1.6, max: 50, per: 0.20 },
    { id: "ck_tap", name: "Calloused Hands", desc: "+50% tap oil per level.", base: 1, growth: 1.7, max: 30, per: 0.50 },
    { id: "ck_cargo", name: "Known Harbors", desc: "+25% cargo per level.", base: 2, growth: 1.6, max: 40, per: 0.25 },
    { id: "ck_start", name: "Stocked Lamp Room", desc: "Start each watch with oil and a Wick Trimmer.", base: 3, growth: 2.2, max: 8, per: 1 },
    { id: "ck_off", name: "Long Watch", desc: "+1 hour offline cap per level.", base: 2, growth: 1.8, max: 8, per: 1 },
    { id: "ck_chart", name: "Careful Survey", desc: "+10% Charts earned per level.", base: 4, growth: 1.9, max: 25, per: 0.10 },
    { id: "ck_weather", name: "Weather Eye", desc: "Weather penalties are 8% weaker per level.", base: 3, growth: 1.8, max: 10, per: 0.08 },
    { id: "ck_route", name: "Surveyed Channels", desc: "Route bonuses +10% per level.", base: 3, growth: 1.8, max: 20, per: 0.10 },
    { id: "ck_ship", name: "Fast Pilots", desc: "Ships arrive 5% sooner per level.", base: 2, growth: 1.7, max: 10, per: 0.05 },
    { id: "ck_keep", name: "Standing Orders", desc: "Keep 1 upgrade per level through a new watch (up to 5).", base: 8, growth: 2.5, max: 5, per: 1 },
    { id: "ck_auto", name: "Head Keeper", desc: "Unlocks auto-buy of stations (free automation).", base: 6, growth: 1, max: 1, per: 1 },
    { id: "ck_fog", name: "Fog Memory", desc: "Fog nights start guiding ships sooner: fog cargo +15% per level.", base: 2, growth: 1.7, max: 15, per: 0.15 }
  ];

  // ---------- Starlog upgrades (prestige 2 currency: Starlogs) ----------
  const STAR_UPS = [
    { id: "st_oil", name: "Starlit Oil", desc: "×2 oil production per level.", base: 1, growth: 2.0, max: 30 },
    { id: "st_chart", name: "Celestial Survey", desc: "×2 Charts earned per level.", base: 1, growth: 2.2, max: 20 },
    { id: "st_cargo", name: "Star Freighters", desc: "×2 cargo per level.", base: 2, growth: 2.0, max: 20 },
    { id: "st_keep", name: "Constellation Log", desc: "Keep all Chart upgrades through a Horizon Turn.", base: 5, growth: 1, max: 1 },
    { id: "st_weather", name: "Calm Sky", desc: "Weather is always at least as good as clear.", base: 3, growth: 1, max: 1 },
    { id: "st_route", name: "Sky Lanes", desc: "All route links start built each watch.", base: 4, growth: 1, max: 1 },
    { id: "st_off", name: "Polar Night", desc: "+4 hours offline cap per level.", base: 2, growth: 2.5, max: 4 },
    { id: "st_start", name: "Inherited Light", desc: "Start each watch with the first 6 station types.", base: 6, growth: 1, max: 1 }
  ];

  // ---------- Achievements ----------
  const ACH = [];
  function A(id, name, desc, test) { ACH.push({ id, name, desc, test }); }
  A("tap1", "First Spark", "Tap the lamp.", s => s.stats.taps >= 1);
  A("tap100", "Hundred Sparks", "Tap the lamp 100 times.", s => s.stats.taps >= 100);
  A("tap1000", "Tireless Keeper", "Tap the lamp 1,000 times.", s => s.stats.taps >= 1000);
  A("gen1", "A Lit Wick", "Own a station.", s => totalGens(s) >= 1);
  A("gen25", "Busy Lamp Room", "Own 25 stations.", s => totalGens(s) >= 25);
  A("gen100", "Hundred Lights", "Own 100 stations.", s => totalGens(s) >= 100);
  A("gen300", "Coast Aglow", "Own 300 stations.", s => totalGens(s) >= 300);
  A("alltypes", "Every Kind of Light", "Own at least one of every station.", s => s.gens.every(n => n > 0));
  A("oil1k", "A Cask of Oil", "Earn 1,000 oil in total.", s => s.totalOil >= 1e3);
  A("oil1m", "Oil by the Million", "Earn 1 million oil in total.", s => s.totalOil >= 1e6);
  A("oil1b", "A Billion Flames", "Earn 1 billion oil in total.", s => s.totalOil >= 1e9);
  A("oil1t", "Trillionfold Light", "Earn 1 trillion oil in total.", s => s.totalOil >= 1e12);
  A("oil1qa", "Beyond Counting", "Earn 1e15 oil in total.", s => s.totalOil >= 1e15);
  A("ship1", "First Arrival", "Guide a ship into port.", s => s.stats.ships >= 1);
  A("ship50", "Busy Harbor", "Guide 50 ships.", s => s.stats.ships >= 50);
  A("ship500", "Harbor Master", "Guide 500 ships.", s => s.stats.ships >= 500);
  A("ship5000", "Legend of the Quay", "Guide 5,000 ships.", s => s.stats.ships >= 5000);
  A("fog1", "Through the Fog", "Guide a ship during fog.", s => s.stats.fogShips >= 1);
  A("storm1", "Storm Watch", "See a storm pass.", s => s.stats.storms >= 1);
  A("storm10", "Gale Veteran", "See 10 storms pass.", s => s.stats.storms >= 10);
  A("route1", "First Signal Route", "Link two lights.", s => s.stats.links >= 1);
  A("routeall", "Unbroken Coast", "Link every light on the coast.", s => s.links.length >= SECTORS.length - 1 && s.links.every(Boolean));
  A("sector3", "Harbor Mouth", "Open the Harbor Mouth.", s => s.stats.bestSector >= 3);
  A("sector5", "Out to the Isles", "Open the Near Isles.", s => s.stats.bestSector >= 5);
  A("sector7", "Horizon Reach", "Open the Horizon Reach.", s => s.stats.bestSector >= 7);
  A("up10", "Well Equipped", "Buy 10 upgrades.", s => s.stats.upgrades >= 10);
  A("up40", "Master Outfitter", "Buy 40 upgrades.", s => s.stats.upgrades >= 40);
  A("prest1", "New Watch", "Chart a new watch.", s => s.stats.prestiges >= 1);
  A("prest5", "Five Watches", "Chart 5 new watches.", s => s.stats.prestiges >= 5);
  A("prest15", "Old Keeper", "Chart 15 new watches.", s => s.stats.prestiges >= 15);
  A("charts100", "Chart Room", "Earn 100 Charts in total.", s => s.totalCharts >= 100);
  A("star1", "Horizon Turn", "Turn the horizon.", s => s.stats.horizons >= 1);
  A("star5", "Star Reader", "Turn the horizon 5 times.", s => s.stats.horizons >= 5);
  A("offline", "While You Slept", "Collect offline progress.", s => s.stats.offline >= 1);
  A("time1h", "One Hour Watch", "Play for 1 hour.", s => s.stats.playTime >= 3600);
  A("time10h", "Ten Hour Watch", "Play for 10 hours.", s => s.stats.playTime >= 36000);
  A("flare", "Flare!", "Catch a signal flare.", s => s.stats.flares >= 1);
  A("flare25", "Flare Catcher", "Catch 25 signal flares.", s => s.stats.flares >= 25);

  // ---------- Milestones that change gameplay ----------
  const MILESTONES = [
    { id: "ships", name: "Ships & Cargo", desc: "Ships now sail in with cargo, a second resource for harbor, weather and route upgrades.", test: s => s.stats.ships >= 1 || s.runOil >= 150 },
    { id: "weather", name: "Fog & Storms", desc: "Weather now turns: dusk, fog nights and storms change production and cargo.", test: s => s.runOil >= 2e3 || s.stats.prestiges > 0 },
    { id: "routes", name: "Signal Routes", desc: "Link neighboring lights on the coast map to boost oil and cargo.", test: s => sectorsOpen(s) >= 3 },
    { id: "flare", name: "Signal Flares", desc: "Flares sometimes rise over the sea. Tap them for a burst of oil.", test: s => s.runOil >= 800 },
    { id: "auto", name: "Apprentice Keeper", desc: "An apprentice taps the lamp for you.", test: s => s.runOil >= 5e4 },
    { id: "prestige", name: "New Watch", desc: "Chart a new watch to earn Charts for permanent upgrades.", test: s => chartsGain(s) >= 1 || s.stats.prestiges > 0 },
    { id: "horizon", name: "Horizon Turn", desc: "Turn the horizon to earn Starlogs.", test: s => starGain(s) >= 1 || s.stats.horizons > 0 }
  ];

  const PRESTIGE_BASE = 1e10; // run oil for the first Chart
  const HORIZON_BASE = 40;    // charts earned this horizon for the first Starlog

  function totalGens(s) { let t = 0; for (const n of s.gens) t += n; return t; }

  function newState() {
    return {
      v: 1,
      oil: 0, cargo: 0, charts: 0, starlogs: 0,
      runOil: 0, totalOil: 0, totalCharts: 0, horizonCharts: 0,
      gens: GENS.map(() => 0),
      up: {}, chartUp: {}, starUp: {},
      links: SECTORS.slice(1).map(() => false),
      weatherT: 0,
      shipT: 0,
      flareT: 45,
      boostT: 0,
      ach: {},
      seen: {},
      settings: { sound: true, notation: "short", reducedMotion: false, buy: 1, autobuy: false },
      pro: false,
      tutorial: 0,
      stats: { taps: 0, ships: 0, fogShips: 0, storms: 0, links: 0, upgrades: 0, prestiges: 0, horizons: 0, offline: 0, playTime: 0, flares: 0, bestSector: 1 },
      lastSave: Date.now(),
      friend: false
    };
  }

  function lvl(s, id) { return (s.chartUp[id] || 0) + 0 || (s.starUp[id] || 0); }
  function cl(s, id) { return s.chartUp[id] || 0; }
  function sl(s, id) { return s.starUp[id] || 0; }
  function has(s, id) { return !!s.up[id]; }

  function sectorsOpen(s) {
    let n = 1;
    for (let i = 1; i < SECTORS.length; i++) if (s.runOil >= SECTORS[i].need) n = i + 1;
    // a sector also needs its stations to be reachable; runOil is enough
    return n;
  }

  // Weather cycle: 150 s. clear 0-70, dusk 70-90, fog 90-125, storm 125-150
  const CYCLE = 150;
  function weatherAt(t) {
    const x = ((t % CYCLE) + CYCLE) % CYCLE;
    if (x < 70) return "clear";
    if (x < 90) return "dusk";
    if (x < 125) return "fog";
    return "storm";
  }
  function weatherLeft(t) {
    const x = ((t % CYCLE) + CYCLE) % CYCLE;
    const ends = [70, 90, 125, 150];
    for (const e of ends) if (x < e) return e - x;
    return 0;
  }

  function routeCount(s) { let n = 0; for (const l of s.links) if (l) n++; return n; }
  function fullChain(s) { return s.links.length > 0 && s.links.every(Boolean) && sectorsOpen(s) >= SECTORS.length; }

  function genMult(s, i) {
    let m = 1;
    if (has(s, "g" + i + "a")) m *= 2;
    if (has(s, "g" + i + "b")) m *= 3;
    if (has(s, "g" + i + "c")) m *= 4;
    return m;
  }

  function globalMult(s) {
    let m = 1;
    for (const u of UPGRADES) if (u.mult && u.kind === "global" && has(s, u.id)) m *= u.mult;
    if (has(s, "synergy")) m *= 1 + 0.02 * s.gens[8];
    // achievements: +1% each
    m *= 1 + 0.01 * Object.keys(s.ach).length;
    // charts: each unspent+spent chart gives +2% (spent charts still count: total charts owned lifetime of this horizon? use current charts + spent)
    m *= 1 + 0.10 * Math.sqrt(chartPower(s));
    m *= Math.pow(2, sl(s, "st_oil"));
    m *= 1 + 0.20 * cl(s, "ck_oil");
    // routes
    const rc = routeCount(s);
    let rb = rc * 0.08;
    if (has(s, "relaym")) rb += rc * 0.04;
    rb *= routeStrength(s);
    m *= 1 + rb;
    if (fullChain(s) && has(s, "chain")) m *= 1.5;
    if (s.boostT > 0) m *= 2;
    return m;
  }
  function routeStrength(s) {
    let r = 1;
    if (has(s, "rope")) r *= 1.5;
    r *= 1 + 0.10 * cl(s, "ck_route");
    return r;
  }
  function chartPower(s) {
    // charts currently held plus charts spent
    return s.charts + (s.chartsSpent || 0);
  }

  function weatherOilMult(s) {
    if (!milestoneDone(s, "weather")) return 1;
    const w = weatherAt(s.weatherT);
    const calm = sl(s, "st_weather") > 0;
    const ease = Math.min(0.8, 0.08 * cl(s, "ck_weather"));
    if (w === "clear") return has(s, "clearwatch") ? 1.25 : 1;
    if (w === "dusk") return 1.1;
    if (w === "fog") {
      if (calm || has(s, "foglens")) return 1.15;
      return 1 - 0.35 * (1 - ease);
    }
    if (w === "storm") {
      if (calm) return 1;
      const pen = has(s, "stormglass") ? 0.25 : 0.5;
      return 1 - pen * (1 - ease);
    }
    return 1;
  }

  function production(s) {
    let base = 0;
    for (let i = 0; i < GENS.length; i++) {
      let r = s.gens[i] * GENS[i].rate * genMult(s, i);
      if (i === 11 && weatherAt(s.weatherT) === "storm" && milestoneDone(s, "weather")) r *= 2.5; // storm lanterns
      base += r;
    }
    return base * globalMult(s) * weatherOilMult(s);
  }

  function tapValue(s) {
    let t = 1;
    for (const u of UPGRADES) if (u.tap && has(s, u.id)) t *= u.tap;
    t *= 1 + 0.5 * cl(s, "ck_tap");
    let echo = 0;
    for (const u of UPGRADES) if (u.echo && has(s, u.id)) echo += u.echo;
    let v = t + echo * production(s);
    if (milestoneDone(s, "weather") && weatherAt(s.weatherT) === "dusk") v *= has(s, "moon") ? 3 : 1.5;
    if (s.boostT > 0) v *= 2;
    return v;
  }

  function cargoMult(s) {
    let m = 1;
    for (const u of UPGRADES) if (u.cargo && has(s, u.id)) m *= u.cargo;
    m *= 1 + 0.25 * cl(s, "ck_cargo");
    m *= Math.pow(2, sl(s, "st_cargo"));
    if (has(s, "buoysong")) m *= 1 + 0.01 * s.gens[9];
    const rc = routeCount(s);
    m *= 1 + rc * 0.12 * routeStrength(s);
    if (fullChain(s) && has(s, "chain")) m *= 1.5;
    const w = weatherAt(s.weatherT);
    if (milestoneDone(s, "weather") && w === "fog") {
      m *= 1.6 * (has(s, "foghorn") ? 2 : 1) * (1 + 0.15 * cl(s, "ck_fog"));
    }
    if (s.boostT > 0) m *= 2;
    return m;
  }

  function shipInterval(s) {
    let iv = 12;
    if (has(s, "pilots")) iv *= 0.75;
    if (has(s, "flags")) iv *= 0.75;
    iv *= Math.pow(0.95, cl(s, "ck_ship"));
    return Math.max(3, iv);
  }

  // cargo per ship scales with production so it stays relevant
  function shipCargo(s) {
    const p = production(s);
    return Math.max(1, Math.pow(Math.max(p, 1), 0.5) * 0.8) * cargoMult(s);
  }

  function linkCost(s, i) {
    const base = [40, 250, 1500, 9000, 6e4, 4e5][i] || 1e6;
    return base * (has(s, "paint") ? 0.75 : 1);
  }

  function genCost(s, i, n) {
    const owned = s.gens[i];
    let total = 0;
    for (let k = 0; k < n; k++) total += GENS[i].base * Math.pow(GROWTH, owned + k);
    return total;
  }
  function genVisible(s, i) {
    if (s.gens[i] > 0) return true;
    if (s.runOil >= GENS[i].unlock) return true;
    if (i > 0 && s.gens[i - 1] > 0 && s.runOil >= GENS[i].unlock * 0.2) return true;
    return false;
  }
  function maxAffordable(s, i) {
    const owned = s.gens[i];
    const b = GENS[i].base * Math.pow(GROWTH, owned);
    if (s.oil < b) return 0;
    // sum = b * (g^n - 1) / (g - 1) <= oil
    const n = Math.floor(Math.log(1 + (s.oil * (GROWTH - 1)) / b) / Math.log(GROWTH));
    return Math.max(0, n);
  }

  function buyGen(s, i, mode) {
    let n = mode === "max" ? maxAffordable(s, i) : mode;
    if (mode !== "max") {
      if (maxAffordable(s, i) < n) return 0;
    }
    if (n <= 0) return 0;
    const c = genCost(s, i, n);
    if (s.oil + 1e-9 < c) return 0;
    s.oil -= c;
    s.gens[i] += n;
    return n;
  }

  function upgradeVisible(s, u) {
    if (s.up[u.id]) return false;
    if (u.needOwn && s.gens[u.gen] < u.needOwn) return false;
    if (u.cur === "cargo" && !milestoneDone(s, "ships")) return false;
    if (u.kind === "weather" && !milestoneDone(s, "weather")) return false;
    if (u.kind === "routes" && !milestoneDone(s, "routes")) return false;
    if (u.gen != null && !genVisible(s, u.gen) && s.gens[u.gen] === 0) return false;
    // show if within reach-ish: cost < 50x current currency or already affordable
    const cur = u.cur === "cargo" ? s.cargo : s.oil;
    return cur * 50 >= u.cost || cur >= u.cost;
  }
  function buyUpgrade(s, id) {
    const u = UPGRADES.find(x => x.id === id);
    if (!u || s.up[id]) return false;
    if (u.cur === "cargo") { if (s.cargo < u.cost) return false; s.cargo -= u.cost; }
    else { if (s.oil < u.cost) return false; s.oil -= u.cost; }
    s.up[id] = true;
    s.stats.upgrades++;
    return true;
  }

  function chartCost(s, id) {
    const u = CHART_UPS.find(x => x.id === id);
    const l = cl(s, id);
    if (l >= u.max) return Infinity;
    return Math.ceil(u.base * Math.pow(u.growth, l));
  }
  function buyChart(s, id) {
    const c = chartCost(s, id);
    if (s.charts < c) return false;
    s.charts -= c;
    s.chartsSpent = (s.chartsSpent || 0) + c;
    s.chartUp[id] = cl(s, id) + 1;
    return true;
  }
  function starCost(s, id) {
    const u = STAR_UPS.find(x => x.id === id);
    const l = sl(s, id);
    if (l >= u.max) return Infinity;
    return Math.ceil(u.base * Math.pow(u.growth, l));
  }
  function buyStar(s, id) {
    const c = starCost(s, id);
    if (s.starlogs < c) return false;
    s.starlogs -= c;
    s.starUp[id] = sl(s, id) + 1;
    return true;
  }

  function chartsGain(s) {
    if (s.runOil < PRESTIGE_BASE) return 0;
    let g = Math.floor(Math.pow(s.runOil / PRESTIGE_BASE, 0.5) * 3);
    g = Math.floor(g * (1 + 0.10 * cl(s, "ck_chart")) * Math.pow(2, sl(s, "st_chart")));
    return Math.max(0, g);
  }
  function horizonNeed(s) { return HORIZON_BASE * Math.pow(3, s.stats.horizons || 0); }
  function starGain(s) {
    const need = horizonNeed(s);
    if (s.horizonCharts < need) return 0;
    return Math.floor(Math.pow(s.horizonCharts / need, 0.5) * 2);
  }

  function resetRun(s) {
    const keepN = cl(s, "ck_keep");
    const kept = {};
    if (keepN > 0) {
      const owned = UPGRADES.filter(u => s.up[u.id]).sort((a, b) => b.cost - a.cost).slice(0, keepN);
      for (const u of owned) kept[u.id] = true;
    }
    s.oil = 0; s.cargo = 0; s.runOil = 0;
    s.gens = GENS.map(() => 0);
    s.up = kept;
    s.links = SECTORS.slice(1).map(() => false);
    s.shipT = 0;
    const start = cl(s, "ck_start");
    if (start > 0) { s.oil += 50 * Math.pow(10, start - 1); s.gens[0] += start; }
    if (sl(s, "st_start") > 0) { for (let i = 0; i < 6; i++) s.gens[i] += 5; }
    if (sl(s, "st_route") > 0) s.links = s.links.map(() => true);
  }

  function prestige(s) {
    const g = chartsGain(s);
    if (g < 1) return 0;
    s.charts += g;
    s.totalCharts += g;
    s.horizonCharts += g;
    s.stats.prestiges++;
    resetRun(s);
    return g;
  }
  function horizon(s) {
    const g = starGain(s);
    if (g < 1) return 0;
    s.starlogs += g;
    s.stats.horizons++;
    s.charts = 0;
    s.chartsSpent = 0;
    s.horizonCharts = 0;
    if (sl(s, "st_keep") === 0) s.chartUp = {};
    // st_keep is bought AFTER the turn, so the first turn loses chart upgrades unless already owned. Check before reset:
    resetRun(s);
    return g;
  }
  // fix horizon keep: evaluate before clearing
  function horizonSafe(s) {
    const g = starGain(s);
    if (g < 1) return 0;
    const keep = sl(s, "st_keep") > 0;
    s.starlogs += g;
    s.stats.horizons++;
    s.charts = 0;
    s.chartsSpent = 0;
    s.horizonCharts = 0;
    if (!keep) s.chartUp = {};
    resetRun(s);
    return g;
  }

  function milestoneDone(s, id) {
    const m = MILESTONES.find(x => x.id === id);
    return m ? m.test(s) : true;
  }

  function addOil(s, amt) {
    if (!(amt > 0)) return;
    s.oil += amt;
    s.runOil += amt;
    s.totalOil += amt;
  }

  function tap(s) {
    const v = tapValue(s);
    addOil(s, v);
    s.stats.taps++;
    return v;
  }

  function deliverShip(s) {
    const c = shipCargo(s);
    s.cargo += c;
    s.stats.ships++;
    if (milestoneDone(s, "weather") && weatherAt(s.weatherT) === "fog") s.stats.fogShips++;
    let trade = 0;
    if (has(s, "trade")) trade += 20;
    if (has(s, "trade2")) trade += 60;
    if (trade) addOil(s, production(s) * trade);
    return c;
  }

  function buyLink(s, i) {
    if (s.links[i]) return false;
    if (sectorsOpen(s) < i + 2) return false;
    const c = linkCost(s, i);
    if (s.cargo < c) return false;
    s.cargo -= c;
    s.links[i] = true;
    s.stats.links++;
    return true;
  }

  // advance simulation by dt seconds
  function tick(s, dt, opts) {
    opts = opts || {};
    const events = [];
    if (dt <= 0) return events;
    s.stats.playTime += opts.offline ? 0 : dt;
    if (s.boostT > 0) s.boostT = Math.max(0, s.boostT - dt);

    const prevW = weatherAt(s.weatherT);
    // step in chunks so weather transitions and ships are handled
    let left = dt;
    const step = opts.offline ? 5 : Math.min(dt, 1);
    while (left > 1e-9) {
      const d = Math.min(step, left);
      left -= d;
      const wBefore = weatherAt(s.weatherT);
      s.weatherT += d;
      const wAfter = weatherAt(s.weatherT);
      addOil(s, production(s) * d * (opts.offline ? (opts.eff || 1) : 1));

      if (milestoneDone(s, "ships")) {
        s.shipT += d;
        const iv = shipInterval(s);
        let guard = 0;
        while (s.shipT >= iv && guard++ < 10000) {
          s.shipT -= iv;
          const c = deliverShip(s);
          if (!opts.offline) events.push({ type: "ship", cargo: c });
          else s._offCargo = (s._offCargo || 0) + c;
        }
      }
      if (wBefore === "storm" && wAfter !== "storm" && milestoneDone(s, "weather")) {
        s.stats.storms++;
        const bonus = shipCargo(s) * 3 * (has(s, "rod") ? 2 : 1);
        s.cargo += bonus;
        if (!opts.offline) events.push({ type: "storm", cargo: bonus });
      }
      if (!opts.offline && milestoneDone(s, "auto")) {
        // apprentice taps twice a second
        s._autoTap = (s._autoTap || 0) + d * 2;
        while (s._autoTap >= 1) { s._autoTap -= 1; addOil(s, tapValue(s) * 0.5); }
      }
      if (!opts.offline && milestoneDone(s, "flare")) {
        s.flareT -= d;
        if (s.flareT <= 0) { s.flareT = 50 + Math.random() * 40; events.push({ type: "flare" }); }
      }
    }
    const sec = sectorsOpen(s);
    if (sec > s.stats.bestSector) s.stats.bestSector = sec;
    checkAchievements(s, events);
    return events;
  }

  function checkAchievements(s, events) {
    for (const a of ACH) {
      if (!s.ach[a.id] && a.test(s)) {
        s.ach[a.id] = true;
        if (events) events.push({ type: "ach", id: a.id, name: a.name });
      }
    }
  }

  function offlineCap(s) {
    let h = 4 + cl(s, "ck_off") + 4 * sl(s, "st_off");
    if (s.pro) h += 8;
    return h * 3600;
  }
  function offlineEff(s) {
    if (has(s, "dawnledger")) return 1;
    if (has(s, "nightlog")) return 0.75;
    return 0.5;
  }
  function applyOffline(s, seconds) {
    const cap = offlineCap(s);
    const used = Math.min(Math.max(0, seconds), cap);
    const before = { oil: s.oil, cargo: s.cargo };
    s._offCargo = 0;
    const eff = offlineEff(s);
    // cargo efficiency
    tick(s, used, { offline: true, eff });
    const cargoGain = s._offCargo || 0;
    // tick already added cargo at full; scale cargo by eff
    if (eff < 1) s.cargo -= cargoGain * (1 - eff);
    s._offCargo = 0;
    if (used >= 60) s.stats.offline++;
    checkAchievements(s);
    return { seconds: used, away: seconds, capped: seconds > cap, oil: s.oil - before.oil, cargo: s.cargo - before.cargo, eff };
  }

  function catchFlare(s) {
    s.stats.flares++;
    const v = Math.max(tapValue(s) * 25, production(s) * 30);
    addOil(s, v);
    checkAchievements(s);
    return v;
  }

  // ---------- formatting ----------
  function format(n, mode) {
    if (n === Infinity) return "∞";
    if (!isFinite(n)) return "0";
    const neg = n < 0; if (neg) n = -n;
    let out;
    if (n < 1000) {
      out = n < 10 && n !== Math.floor(n) ? n.toFixed(1) : String(Math.floor(n));
    } else if (mode === "sci") {
      const e = Math.floor(Math.log10(n));
      out = (n / Math.pow(10, e)).toFixed(2) + "e" + e;
    } else if (mode === "eng") {
      const e = Math.floor(Math.log10(n) / 3) * 3;
      out = (n / Math.pow(10, e)).toFixed(2) + "e" + e;
    } else {
      const tier = Math.floor(Math.log10(n) / 3);
      const v = n / Math.pow(10, tier * 3);
      let suf;
      if (tier <= 4) suf = ["", "K", "M", "B", "T"][tier];
      else {
        let x = tier - 5;
        suf = "";
        do { suf = String.fromCharCode(97 + (x % 26)) + suf; x = Math.floor(x / 26) - 1; } while (x >= 0);
      }
      out = (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + suf;
    }
    return (neg ? "-" : "") + out;
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h) return h + "h " + m + "m";
    if (m) return m + "m " + s + "s";
    return s + "s";
  }

  const api = {
    GENS, SECTORS, UPGRADES, CHART_UPS, STAR_UPS, ACH, MILESTONES, GROWTH, CYCLE, PRESTIGE_BASE,
    newState, production, tapValue, tap, tick, buyGen, genCost, maxAffordable, genVisible,
    upgradeVisible, buyUpgrade, chartsGain, starGain, horizonNeed, prestige, horizon: horizonSafe,
    chartCost, buyChart, starCost, buyStar, sectorsOpen, weatherAt, weatherLeft, linkCost, buyLink,
    routeCount, shipCargo, shipInterval, offlineCap, offlineEff, applyOffline, catchFlare,
    milestoneDone, checkAchievements, format, fmtTime, totalGens, addOil, cargoMult
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LQ = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
