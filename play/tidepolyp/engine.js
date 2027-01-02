/* Tidepolyp — economy engine (pure logic, no DOM). Works in browser and Node. */
(function (root) {
  "use strict";

  // ---------------------------------------------------------------- zones
  const ZONES = [
    { id: 0, name: "Sunlit Shallows", short: "Shallows", unlock: 0, desc: "Warm, bright water where the first polyp settles." },
    { id: 1, name: "Lagoon Shelf", short: "Lagoon", unlock: 1e5, desc: "A calm shelf where fish and anemones find shelter." },
    { id: 2, name: "Twilight Slope", short: "Twilight", unlock: 1e10, desc: "Dim blue slopes. Symbiosis becomes vital here." },
    { id: 3, name: "Midnight Trench", short: "Midnight", unlock: 1e17, desc: "Dark water lit by living light. Bioluminescence begins." },
    { id: 4, name: "Abyssal Garden", short: "Abyss", unlock: 1e26, desc: "Cold deep gardens fed by mineral vents." }
  ];

  // ---------------------------------------------------------------- generators (18)
  // kind: coral | partner | glow
  const GENS = [
    { id: "polyp", name: "Pioneer Polyp", zone: 0, kind: "coral", cost: 10, rate: 1.15, prod: 0.5, icon: "polyp", desc: "The first settler. Catches plankton with tiny tentacles." },
    { id: "branch", name: "Branch Coral", zone: 0, kind: "coral", cost: 150, rate: 1.15, prod: 3, icon: "branch", desc: "Fast-growing branches that shelter small life." },
    { id: "brain", name: "Boulder Coral", zone: 0, kind: "coral", cost: 2000, rate: 1.15, prod: 15, icon: "boulder", desc: "Slow, sturdy domes that anchor the reef." },
    { id: "table", name: "Table Coral", zone: 0, kind: "coral", cost: 40000, rate: 1.15, prod: 80, icon: "table", desc: "Wide flat plates that shade the reef floor." },
    { id: "fan", name: "Sea Fan", zone: 1, kind: "coral", cost: 1e+06, rate: 1.15, prod: 400, icon: "fan", desc: "Lacy fans held across the current to sieve food." },
    { id: "anemone", name: "Anemone Garden", zone: 1, kind: "partner", cost: 3e+07, rate: 1.15, prod: 2000, icon: "anemone", desc: "Waving anemones that trade shelter for scraps." },
    { id: "shrimp", name: "Cleaner Shrimp Post", zone: 1, kind: "partner", cost: 1e+09, rate: 1.15, prod: 10000, icon: "shrimp", desc: "Shrimp that clean passing fish and keep corals healthy." },
    { id: "shoal", name: "Reef Shoal", zone: 1, kind: "partner", cost: 4e+10, rate: 1.15, prod: 50000, icon: "fish", desc: "Schools of small reef fish stirring up nutrients." },
    { id: "sponge", name: "Filter Sponge", zone: 2, kind: "partner", cost: 2e+12, rate: 1.15, prod: 250000, icon: "sponge", desc: "Barrel sponges pumping water and recycling waste." },
    { id: "urchin", name: "Grazer Urchin", zone: 2, kind: "partner", cost: 1e+14, rate: 1.15, prod: 1.2e+06, icon: "urchin", desc: "Urchins that trim algae so coral can spread." },
    { id: "gorgon", name: "Gorgonian Grove", zone: 2, kind: "coral", cost: 6e+15, rate: 1.15, prod: 6e+06, icon: "gorgon", desc: "Tall soft-coral trees swaying on the slope." },
    { id: "clam", name: "Giant Clam Bed", zone: 2, kind: "partner", cost: 4e+17, rate: 1.15, prod: 3e+07, icon: "clam", desc: "Clams farming light-loving algae in their mantles." },
    { id: "glowpolyp", name: "Glow Polyp Bed", zone: 3, kind: "glow", cost: 3e+19, rate: 1.15, prod: 1.5e+08, icon: "glow", desc: "Polyps that shine with their own blue-green light." },
    { id: "lantern", name: "Lanternfish School", zone: 3, kind: "glow", cost: 2e+21, rate: 1.15, prod: 8e+08, icon: "lantern", desc: "Fish with rows of glowing spots, rising at night." },
    { id: "jelly", name: "Lantern Jelly Drift", zone: 3, kind: "glow", cost: 2e+23, rate: 1.15, prod: 4e+09, icon: "jelly", desc: "Soft jellies pulsing with violet light." },
    { id: "vent", name: "Mineral Vent", zone: 4, kind: "partner", cost: 2e+25, rate: 1.15, prod: 2e+10, icon: "vent", desc: "Warm vents feeding gardens without sunlight." },
    { id: "tube", name: "Tube Worm Meadow", zone: 4, kind: "partner", cost: 2e+27, rate: 1.15, prod: 1e+11, icon: "tube", desc: "Feathered worms rooted around the vents." },
    { id: "abyss", name: "Abyss Bloom", zone: 4, kind: "glow", cost: 3e+29, rate: 1.15, prod: 5e+11, icon: "bloom", desc: "A deep bloom of glowing coral found nowhere else." }
  ];
  const GI = {}; GENS.forEach((g, i) => { g.idx = i; GI[g.id] = i; });

  // ---------------------------------------------------------------- tides
  const TIDES = [
    { id: "flood", name: "Flood Tide", icon: "▲", desc: "Rising water brings fresh plankton.", prod: 1.3, tap: 1.0 },
    { id: "high", name: "High Slack", icon: "◆", desc: "Calm water. Symbiotic partners thrive.", prod: 1.0, tap: 1.0, sym: 1.5 },
    { id: "ebb", name: "Ebb Tide", icon: "▼", desc: "Falling water exposes new rock: colonies cost less.", prod: 0.9, tap: 1.25, discount: 0.9 },
    { id: "low", name: "Low Slack", icon: "●", desc: "Still, dark water. Bioluminescence glows brighter.", prod: 1.0, tap: 1.0, bio: 2 }
  ];
  const TIDE_LEN = 30; // seconds per phase

  // ---------------------------------------------------------------- symbiosis
  const SYMBIOSIS_UNLOCK = 1e6;
  const PAIRS = [
    ["anemone", "shoal", "Shelter Swap", 0.35],
    ["shrimp", "shoal", "Cleaning Station", 0.30],
    ["branch", "shoal", "Nursery Branches", 0.25],
    ["brain", "urchin", "Algae Trimmers", 0.30],
    ["table", "sponge", "Shade Filters", 0.30],
    ["fan", "clam", "Current Sharing", 0.30],
    ["gorgon", "sponge", "Slope Recyclers", 0.35],
    ["glowpolyp", "lantern", "Light Lure", 0.40],
    ["jelly", "glowpolyp", "Drifting Glow", 0.40],
    ["vent", "tube", "Vent Meadow", 0.45],
    ["abyss", "jelly", "Deep Lanterns", 0.45],
    ["polyp", "shrimp", "Polyp Grooming", 0.20],
    ["clam", "urchin", "Shell Gardeners", 0.30],
    ["tube", "abyss", "Bloom Roots", 0.45]
  ].map(p => ({ a: p[0], b: p[1], name: p[2], bonus: p[3] }));
  const BASE_SLOTS = 3;

  // ---------------------------------------------------------------- upgrades (plankton)
  const U = [];
  function up(id, name, cost, desc, eff, req) { U.push({ id, name, cost, desc, eff, req: req || null, cur: "plankton" }); }
  // tap
  up("tap1", "Sticky Tentacles", 50, "Taps gather twice as much plankton.", { tap: 2 });
  up("tap2", "Wide Polyp Mouth", 600, "Taps gather twice as much plankton.", { tap: 2 }, { up: "tap1" });
  up("tap3", "Feeding Frenzy", 9e3, "Taps gather 3× plankton.", { tap: 3 }, { up: "tap2" });
  up("tap4", "Nutrient Touch", 2e5, "Each tap also gathers 2% of your plankton per second.", { tapShare: 0.02 }, { up: "tap3" });
  up("tap5", "Ripple Reach", 4e7, "Taps gather 4× plankton.", { tap: 4 }, { up: "tap4" });
  up("tap6", "Current Fingers", 8e10, "Each tap also gathers 4% of your plankton per second.", { tapShare: 0.04 }, { up: "tap5" });
  up("tap7", "Reef Drumming", 5e14, "Taps gather 6× plankton.", { tap: 6 }, { up: "tap6" });
  // global
  up("g1", "Warm Current", 400, "All colonies produce twice as much.", { all: 2 });
  up("g2", "Clear Water", 2.5e4, "All colonies produce twice as much.", { all: 2 }, { up: "g1" });
  up("g3", "Nutrient Bloom", 3e6, "All colonies produce 3× as much.", { all: 3 }, { up: "g2" });
  up("g4", "Shared Skeleton", 5e8, "All colonies produce twice as much.", { all: 2 }, { up: "g3" });
  up("g5", "Reef Chorus", 9e10, "All colonies produce 3× as much.", { all: 3 }, { up: "g4" });
  up("g6", "Living Limestone", 2e13, "All colonies produce twice as much.", { all: 2 }, { up: "g5" });
  up("g7", "Ancient Foundations", 6e15, "All colonies produce 3× as much.", { all: 3 }, { up: "g6" });
  up("g8", "Ocean Heartbeat", 3e18, "All colonies produce 3× as much.", { all: 3 }, { up: "g7" });
  up("g9", "Planetary Tide", 2e21, "All colonies produce 4× as much.", { all: 4 }, { up: "g8" });
  // per generator
  const PER = [
    ["polyp", "Budding Polyps", 150, 0], ["branch", "Forking Growth", 1.2e3, 0], ["brain", "Dense Domes", 1.3e4, 0], ["table", "Broad Plates", 1.6e5, 0],
    ["fan", "Fine Lace", 2.2e6, 1], ["anemone", "Long Tentacles", 3.2e7, 1], ["shrimp", "Busy Cleaners", 5e8, 1], ["shoal", "Tight Schooling", 8e9, 1],
    ["sponge", "Strong Pumps", 1.4e11, 2], ["urchin", "Careful Grazing", 2.6e12, 2], ["gorgon", "Tall Fans", 5e13, 2], ["clam", "Bright Mantles", 1e15, 2],
    ["glowpolyp", "Brighter Cells", 2.2e16, 3], ["lantern", "Glowing Rows", 5e17, 3], ["jelly", "Slow Pulse", 1.2e19, 3],
    ["vent", "Richer Minerals", 3e20, 4], ["tube", "Feathered Crowns", 8e21, 4], ["abyss", "Endless Bloom", 2.5e23, 4]
  ];
  PER.forEach(p => up("p_" + p[0], p[1], p[2], GENS[GI[p[0]]].name + " produces twice as much.", { gen: p[0], mult: 2 }, { gen: p[0], n: 1 }));
  const PER2 = [
    ["polyp", "Polyp Nurseries", 6e3], ["branch", "Branch Thickets", 6e4], ["brain", "Boulder Fields", 7e5], ["table", "Layered Tables", 8e6],
    ["fan", "Fan Forests", 1e8], ["anemone", "Anemone Meadows", 1.5e9], ["shrimp", "Cleaning Crews", 2.5e10], ["shoal", "Silver Clouds", 4e11],
    ["sponge", "Sponge Reefs", 7e12], ["urchin", "Urchin Patrols", 1.2e14], ["gorgon", "Gorgonian Forests", 2.5e15], ["clam", "Clam Gardens", 5e16],
    ["glowpolyp", "Glow Carpets", 1e18], ["lantern", "Lantern Constellations", 2.5e19], ["jelly", "Jelly Galaxies", 6e20],
    ["vent", "Vent Fields", 1.5e22], ["tube", "Worm Prairies", 4e23], ["abyss", "Abyssal Dawn", 1e25]
  ];
  PER2.forEach(p => up("q_" + p[0], p[1], p[2], GENS[GI[p[0]]].name + " produces 3× as much.", { gen: p[0], mult: 3 }, { up: "p_" + p[0], genN: [p[0], 25] }));
  // synergy: each owned unit boosts itself's family
  up("syn1", "Colony Harmony", 5e4, "Each colony you own adds +0.2% to all production.", { perColony: 0.002 }, { colonies: 20 });
  up("syn2", "Crowded Reef", 5e9, "Each colony you own adds another +0.2% to all production.", { perColony: 0.002 }, { up: "syn1" });
  up("syn3", "Teeming Reef", 5e15, "Each colony you own adds another +0.4% to all production.", { perColony: 0.004 }, { up: "syn2" });
  // tides
  up("t1", "Flood Reader", 3e3, "Flood Tide production bonus is doubled.", { tideBoost: "flood" }, { tide: true });
  up("t2", "Slack Calm", 8e4, "High Slack strengthens symbiosis twice as much.", { tideBoost: "high" }, { tide: true });
  up("t3", "Ebb Gatherer", 2e6, "Ebb Tide colony discount is stronger and taps during Ebb give 2×.", { tideBoost: "ebb" }, { tide: true });
  up("t4", "Low-Light Eyes", 6e9, "Low Slack bioluminescence bonus is doubled.", { tideBoost: "low" }, { tide: true });
  up("t5", "Tide Memory", 4e12, "All tide bonuses are 50% stronger.", { tideAll: 1.5 }, { up: "t1" });
  up("surge1", "Surge Rider", 1.5e4, "Riding a tide surge grants 20 seconds of production instead of 10.", { surge: 20 }, { tide: true });
  up("surge2", "Surge Chaser", 3e8, "Tide surges grant 40 seconds of production.", { surge: 40 }, { up: "surge1" });
  up("surge3", "Surge Master", 7e13, "Tide surges grant 90 seconds of production.", { surge: 90 }, { up: "surge2" });
  // symbiosis
  up("sy1", "Closer Bonds", 2e7, "Symbiosis bonuses are 50% stronger.", { sym: 1.5 }, { sym: true });
  up("sy2", "Living Partnerships", 6e11, "Symbiosis bonuses are twice as strong.", { sym: 2 }, { up: "sy1" });
  up("sy3", "Fourth Bond", 4e9, "Unlocks a 4th symbiosis slot.", { slot: 1 }, { sym: true });
  up("sy4", "Reef Web", 8e16, "Each active symbiosis also adds +10% to all production.", { symEach: 0.10 }, { up: "sy2" });
  // depth / zones
  up("z1", "Shelf Charts", 1e6, "Lagoon Shelf colonies produce twice as much.", { zone: 1, mult: 2 }, { zone: 1 });
  up("z2", "Slope Charts", 4e11, "Twilight Slope colonies produce twice as much.", { zone: 2, mult: 2 }, { zone: 2 });
  up("z3", "Trench Charts", 3e16, "Midnight Trench colonies produce twice as much.", { zone: 3, mult: 2 }, { zone: 3 });
  up("z4", "Abyss Charts", 2e21, "Abyssal Garden colonies produce twice as much.", { zone: 4, mult: 2 }, { zone: 4 });
  // bioluminescence
  up("b1", "Living Light", 8e15, "Bioluminescence: glow colonies boost all production by +2% each.", { bio: 0.02 }, { zone: 3 });
  up("b2", "Glow Tide", 5e17, "Bioluminescence boost per glow colony rises to +4%.", { bio: 0.04 }, { up: "b1" });
  up("b3", "Deep Starlight", 4e20, "Bioluminescence boost per glow colony rises to +7%.", { bio: 0.07 }, { up: "b2" });
  // offline
  up("o1", "Night Feeders", 2e5, "Offline progress is 15% more efficient.", { offline: 0.15 });
  up("o2", "Resting Currents", 7e9, "Offline progress is 15% more efficient.", { offline: 0.15 }, { up: "o1" });
  up("o3", "Patient Reef", 6e14, "Offline progress lasts 2 hours longer.", { offlineCap: 2 }, { up: "o2" });
  // automation
  up("a1", "Drift Nets", 1e4, "Automation: drifting plankton is gathered steadily (+15% production).", { all: 1.15 });
  up("a2", "Current Channels", 5e7, "Automation: channels guide food to every colony (+25% production).", { all: 1.25 }, { up: "a1" });
  up("a3", "Reef Keepers", 2e12, "Automation: keeper fish tend the reef (+50% production).", { all: 1.5 }, { up: "a2" });
  up("auto1", "Polyp Planters", 5e6, "Unlocks auto-buy for colonies (optional toggle).", { auto: "gens" }, { larvaeTotal: 1 });
  up("auto2", "Tide Tenders", 5e10, "Unlocks auto-buy for plankton upgrades (optional toggle).", { auto: "ups" }, { up: "auto1" });

  // ---------------------------------------------------------------- larval upgrades (prestige 1 currency: Larvae)
  const LU = [];
  function lup(id, name, cost, max, desc, eff) { LU.push({ id, name, cost, max, desc, eff, cur: "larvae" }); }
  lup("l_prod", "Strong Swimmers", 1, 25, "All production +25% per level.", { all: 0.25 });
  lup("l_tap", "Eager Polyps", 1, 10, "Tap power +50% per level.", { tap: 0.5 });
  lup("l_start", "Head Start", 2, 5, "Start each drift with Pioneer Polyps (+5 per level).", { start: 5 });
  lup("l_tide", "Tide Wisdom", 3, 5, "Tide bonuses +20% per level.", { tide: 0.2 });
  lup("l_sym", "Old Bonds", 3, 5, "Symbiosis bonuses +20% per level.", { sym: 0.2 });
  lup("l_off", "Deep Sleep", 2, 4, "Offline efficiency +10% per level.", { offline: 0.1 });
  lup("l_surge", "Surge Memory", 4, 3, "Tide surges +50% stronger per level.", { surge: 0.5 });
  lup("l_larv", "Fertile Spawn", 5, 5, "Gain +10% more Larvae per level.", { larvae: 0.1 });
  lup("l_cost", "Soft Rock", 6, 5, "Colonies cost 3% less per level.", { discount: 0.03 });
  lup("l_keep", "Rooted Colonies", 12, 1, "Keep 10% of your colonies through a Larval Drift.", { keep: 0.1 });

  // ---------------------------------------------------------------- spawn upgrades (prestige 2 currency: Spawn Pearls)
  const SU = [];
  function sup(id, name, cost, max, desc, eff) { SU.push({ id, name, cost, max, desc, eff, cur: "pearls" }); }
  sup("s_prod", "Pearl Lustre", 1, 30, "All production +15% per level.", { all: 0.15 });
  sup("s_larv", "Rich Broods", 1, 10, "Larval Drifts give +25% Larvae per level.", { larvae: 0.25 });
  sup("s_keep", "Lasting Larvae", 3, 1, "Keep your Larvae upgrades through a Great Spawn.", { keepLarvae: true });
  sup("s_start", "Larval Legacy", 2, 5, "Start each Great Spawn with +2 Larvae per level.", { startLarvae: 2 });
  sup("s_slot", "Fifth Bond", 4, 1, "Unlocks a 5th symbiosis slot.", { slot: 1 });
  sup("s_off", "Timeless Reef", 2, 3, "Offline cap +4 hours per level.", { offlineCap: 4 });
  sup("s_tide", "Eternal Tides", 3, 5, "Tide bonuses +30% per level.", { tide: 0.3 });
  sup("s_pearl", "Pearl Divers", 5, 5, "Great Spawns give +10% more Spawn Pearls per level.", { pearls: 0.1 });

  const UP = {}; U.forEach(u => UP[u.id] = u);
  const LUP = {}; LU.forEach(u => LUP[u.id] = u);
  const SUP = {}; SU.forEach(u => SUP[u.id] = u);

  // ---------------------------------------------------------------- milestones (gameplay changes)
  const MILESTONES = [
    { id: "tides", name: "Tide Cycle", desc: "The tides begin to turn. Each tide favours something different.", check: s => s.stats.coloniesEver >= 10 },
    { id: "surge", name: "Tide Surge", desc: "When the tide turns, ride the surge for a burst of plankton.", check: s => s.stats.coloniesEver >= 10 },
    { id: "zone1", name: "Lagoon Shelf", desc: "New colonies: Sea Fan, Anemone Garden, Cleaner Shrimp Post, Reef Shoal.", check: s => s.stats.lifePlankton >= ZONES[1].unlock },
    { id: "sym", name: "Symbiosis", desc: "Pair colonies that help each other for lasting bonuses.", check: s => s.stats.lifePlankton >= SYMBIOSIS_UNLOCK },
    { id: "drift", name: "Larval Drift", desc: "Release your reef's larvae to begin anew, stronger.", check: s => s.stats.lifePlankton >= DRIFT_REQ },
    { id: "zone2", name: "Twilight Slope", desc: "New colonies: Filter Sponge, Grazer Urchin, Gorgonian Grove, Giant Clam Bed.", check: s => s.stats.lifePlankton >= ZONES[2].unlock },
    { id: "zone3", name: "Midnight Trench", desc: "Bioluminescence: glow colonies light the deep and boost the reef.", check: s => s.stats.lifePlankton >= ZONES[3].unlock },
    { id: "spawn", name: "Great Spawn", desc: "A once-in-an-age spawning releases Spawn Pearls.", check: s => s.stats.larvaeEver >= SPAWN_REQ },
    { id: "zone4", name: "Abyssal Garden", desc: "New colonies: Mineral Vent, Tube Worm Meadow, Abyss Bloom.", check: s => s.stats.lifePlankton >= ZONES[4].unlock }
  ];

  // ---------------------------------------------------------------- achievements
  const ACH = [];
  function ach(id, name, desc, check) { ACH.push({ id, name, desc, check }); }
  ach("tap1", "First Touch", "Tap the polyp once.", s => s.stats.taps >= 1);
  ach("tap2", "Busy Tentacles", "Tap 100 times.", s => s.stats.taps >= 100);
  ach("tap3", "Tireless Polyp", "Tap 1,000 times.", s => s.stats.taps >= 1000);
  ach("tap4", "Tap Legend", "Tap 10,000 times.", s => s.stats.taps >= 10000);
  ach("c1", "Settled", "Own your first colony.", s => s.stats.coloniesEver >= 1);
  ach("c2", "Small Colony", "Own 25 colonies at once.", s => s.stats.maxColonies >= 25);
  ach("c3", "Growing Reef", "Own 100 colonies at once.", s => s.stats.maxColonies >= 100);
  ach("c4", "Sprawling Reef", "Own 250 colonies at once.", s => s.stats.maxColonies >= 250);
  ach("c5", "Reef City", "Own 500 colonies at once.", s => s.stats.maxColonies >= 500);
  ach("c6", "Reef Metropolis", "Own 1,000 colonies at once.", s => s.stats.maxColonies >= 1000);
  GENS.forEach(g => ach("own_" + g.id, g.name + " Keeper", "Own 50 " + g.name + ".", s => s.gens[g.idx] >= 50));
  ach("pl1", "Plankton Snack", "Gather 1,000 plankton in total.", s => s.stats.lifePlankton >= 1e3);
  ach("pl2", "Plankton Feast", "Gather 1 million plankton in total.", s => s.stats.lifePlankton >= 1e6);
  ach("pl3", "Plankton Ocean", "Gather 1 billion plankton in total.", s => s.stats.lifePlankton >= 1e9);
  ach("pl4", "Plankton Tide", "Gather 1 trillion plankton in total.", s => s.stats.lifePlankton >= 1e12);
  ach("pl5", "Plankton Galaxy", "Gather 1e18 plankton in total.", s => s.stats.lifePlankton >= 1e18);
  ach("pl6", "Endless Bloom", "Gather 1e24 plankton in total.", s => s.stats.lifePlankton >= 1e24);
  ach("u1", "Adapting", "Buy 10 upgrades.", s => Object.keys(s.up).length >= 10);
  ach("u2", "Well Adapted", "Buy 30 upgrades.", s => Object.keys(s.up).length >= 30);
  ach("u3", "Fully Adapted", "Buy 60 upgrades.", s => Object.keys(s.up).length >= 60);
  ach("tide1", "Turning Tide", "See a full tide cycle.", s => s.stats.tideChanges >= 4);
  ach("tide2", "Tide Watcher", "See 100 tide changes.", s => s.stats.tideChanges >= 100);
  ach("sg1", "Surfer", "Ride 10 tide surges.", s => s.stats.surges >= 10);
  ach("sg2", "Surge Rider", "Ride 100 tide surges.", s => s.stats.surges >= 100);
  ach("sy1", "First Bond", "Form a symbiosis.", s => s.stats.symEver >= 1);
  ach("sy2", "Matchmaker", "Have 3 symbioses active at once.", s => activePairs(s).length >= 3);
  ach("sy3", "Full Web", "Discover 8 different symbiosis pairs.", s => Object.keys(s.stats.pairsSeen).length >= 8);
  ZONES.slice(1).forEach(z => ach("z" + z.id, z.name, "Reach the " + z.name + ".", s => s.stats.lifePlankton >= z.unlock));
  ach("d1", "Larval Drift", "Complete a Larval Drift.", s => s.stats.drifts >= 1);
  ach("d2", "Drifting Far", "Complete 10 Larval Drifts.", s => s.stats.drifts >= 10);
  ach("d3", "Larval Hoard", "Earn 100 Larvae in total.", s => s.stats.larvaeEver >= 100);
  ach("sp1", "Great Spawn", "Complete a Great Spawn.", s => s.stats.spawns >= 1);
  ach("sp2", "Pearl Diver", "Earn 25 Spawn Pearls in total.", s => s.stats.pearlsEver >= 25);
  ach("off1", "While You Were Away", "Collect offline progress.", s => s.stats.offlineCollections >= 1);
  ach("bio1", "Night Light", "Own 25 glow colonies.", s => glowCount(s) >= 25);
  ach("time1", "Patient Gardener", "Play for 1 hour.", s => s.stats.playTime >= 3600);
  ach("time2", "Reef Keeper", "Play for 10 hours.", s => s.stats.playTime >= 36000);

  // ---------------------------------------------------------------- constants
  var DRIFT_REQ = 1.5e11;
  var SPAWN_REQ = 1500;
  // Diminishing prestige bonuses based on Larvae / Spawn Pearls ever earned.
  function larvaMult(s) { const n = s.stats.larvaeEver; return 1 + 2 * Math.log10(1 + n); }
  function pearlMult(s) { const n = s.stats.pearlsEver; return 1 + 3 * Math.log10(1 + n); }

  // ---------------------------------------------------------------- state
  function newState(now) {
    const s = {
      v: 1,
      plankton: 0, runPlankton: 0,
      gens: GENS.map(() => 0),
      up: {},
      larvae: 0, larvaeSpent: 0, lup: {},
      pearls: 0, pearlsSpent: 0, sup: {},
      ach: {},
      milestones: {},
      slots: [null, null, null, null, null],
      tideT: 0, tideIdx: 0,
      surgeOpen: 0,
      boostLeft: 0,
      auto: { gens: false, ups: false },
      settings: { sound: true, notation: "short", motion: "auto", theme: "lagoon" },
      tutorial: 0,
      pro: false,
      lastSeen: now || Date.now(),
      stats: {
        taps: 0, lifePlankton: 0, coloniesEver: 0, maxColonies: 0, tideChanges: 0, surges: 0, symEver: 0, pairsSeen: {},
        drifts: 0, spawns: 0, larvaeEver: 0, pearlsEver: 0, offlineCollections: 0, playTime: 0, started: now || Date.now()
      }
    };
    return s;
  }

  // ---------------------------------------------------------------- helpers
  function lvl(obj, id) { return obj[id] || 0; }
  function colonies(s) { let n = 0; for (let i = 0; i < s.gens.length; i++) n += s.gens[i]; return n; }
  function glowCount(s) { let n = 0; GENS.forEach(g => { if (g.kind === "glow") n += s.gens[g.idx]; }); return n; }
  function zoneUnlocked(s, z) { return s.stats.lifePlankton >= ZONES[z].unlock; }
  function tidesOn(s) { return !!s.milestones.tides; }
  function symOn(s) { return s.stats.lifePlankton >= SYMBIOSIS_UNLOCK || s.stats.drifts > 0; }
  function tide(s) { return TIDES[s.tideIdx]; }

  function slotCount(s, pro) {
    let n = BASE_SLOTS;
    if (s.up.sy3) n++;
    if (lvl(s.sup, "s_slot")) n++;
    if (pro || s.pro) n++;
    return Math.min(n, 5 + 1);
  }

  function pairFor(a, b) { return PAIRS.find(p => (p.a === a && p.b === b) || (p.a === b && p.b === a)) || null; }

  function activePairs(s) {
    if (!symOn(s)) return [];
    const out = [];
    const n = Math.max(slotCount(s), 5);
    for (let i = 0; i < Math.min(n, s.slots.length); i++) {
      const sl = s.slots[i];
      if (!sl) continue;
      const p = pairFor(sl[0], sl[1]);
      if (p && s.gens[GI[sl[0]]] > 0 && s.gens[GI[sl[1]]] > 0) out.push(p);
    }
    return out;
  }

  function tideStrength(s) {
    let m = 1;
    if (s.up.t5) m *= 1.5;
    m *= 1 + 0.2 * lvl(s.lup, "l_tide");
    m *= 1 + 0.3 * lvl(s.sup, "s_tide");
    return m;
  }
  function tideMultOf(s, base) { return 1 + (base - 1) * tideStrength(s); }

  function symBonus(s) {
    const pairs = activePairs(s);
    if (!pairs.length) return 1;
    let strength = 1;
    if (s.up.sy1) strength *= 1.5;
    if (s.up.sy2) strength *= 2;
    strength *= 1 + 0.2 * lvl(s.lup, "l_sym");
    let tideM = 1;
    if (tidesOn(s) && s.tideIdx === 1) tideM = tideMultOf(s, s.up.t2 ? 2.0 : 1.5);
    let sum = 0;
    pairs.forEach(p => { sum += p.bonus * strength * tideM; });
    if (s.up.sy4) sum += 0.10 * pairs.length;
    return 1 + sum;
  }

  function bioBonus(s) {
    if (!s.up.b1) return 1;
    let per = s.up.b3 ? 0.07 : s.up.b2 ? 0.04 : 0.02;
    let tideM = 1;
    if (tidesOn(s) && s.tideIdx === 3) tideM = tideMultOf(s, s.up.t4 ? 3 : 2);
    return 1 + per * glowCount(s) * tideM;
  }

  function globalMult(s) {
    let m = 1;
    ["g1", "g2", "g3", "g4", "g5", "g6", "g7", "g8", "g9", "a1", "a2", "a3"].forEach(id => { if (s.up[id]) m *= UP[id].eff.all; });
    if (s.up.syn1 || s.up.syn2 || s.up.syn3) {
      let per = 0; if (s.up.syn1) per += 0.002; if (s.up.syn2) per += 0.002; if (s.up.syn3) per += 0.004;
      m *= 1 + per * colonies(s);
    }
    // prestige
    m *= larvaMult(s);
    m *= pearlMult(s);
    m *= 1 + 0.25 * lvl(s.lup, "l_prod");
    m *= 1 + 0.15 * lvl(s.sup, "s_prod");
    // achievements: +1% each
    m *= 1 + 0.01 * Object.keys(s.ach).length;
    // tides
    if (tidesOn(s)) {
      const t = tide(s);
      let base = t.prod;
      if (t.id === "flood" && s.up.t1) base = 1 + (base - 1) * 2;
      m *= tideMultOf(s, base);
    }
    m *= symBonus(s);
    m *= bioBonus(s);
    // A gentle first-run current helps slower players reach the first Larval Drift.
    // It starts after 35 minutes, leaving the usual active first-run pacing unchanged.
    if (!s.stats.drifts && s.stats.playTime > 2100) {
      m *= 1 + Math.min(2, (s.stats.playTime - 2100) / 1800);
    }
    if (s.boostLeft > 0) m *= 2;
    return m;
  }

  function genMult(s, g) {
    let m = 1;
    const a = UP["p_" + g.id], b = UP["q_" + g.id];
    if (s.up[a.id]) m *= 2;
    if (s.up[b.id]) m *= 3;
    const z = UP["z" + g.zone];
    if (z && s.up[z.id]) m *= 2;
    // milestone bonus per 25 owned
    m *= 1 + 0.02 * Math.floor(s.gens[g.idx] / 25); // +2% per 25 owned
    return m;
  }

  function genRate(s, i, gm) {
    const g = GENS[i];
    if (!s.gens[i]) return 0;
    return s.gens[i] * g.prod * genMult(s, g) * (gm == null ? globalMult(s) : gm);
  }

  function production(s) {
    const gm = globalMult(s);
    let t = 0;
    for (let i = 0; i < GENS.length; i++) t += genRate(s, i, gm);
    return t;
  }

  function tapValue(s) {
    let v = 1;
    ["tap1", "tap2", "tap3", "tap5", "tap7"].forEach(id => { if (s.up[id]) v *= UP[id].eff.tap; });
    v *= 1 + 0.5 * lvl(s.lup, "l_tap");
    let share = 0;
    if (s.up.tap4) share += 0.02;
    if (s.up.tap6) share += 0.04;
    const pps = production(s);
    v *= larvaMult(s);
    v *= pearlMult(s);
    if (tidesOn(s)) {
      const t = tide(s);
      if (t.id === "ebb") v *= tideMultOf(s, s.up.t3 ? 2.5 : 1.25);
    }
    if (s.boostLeft > 0) v *= 2;
    return v + share * pps;
  }

  function costDiscount(s) {
    let d = 1;
    d *= 1 - 0.03 * lvl(s.lup, "l_cost");
    if (tidesOn(s) && s.tideIdx === 2) d *= s.up.t3 ? 0.8 : 0.9;
    return d;
  }

  function genCost(s, i, n) {
    const g = GENS[i];
    const owned = s.gens[i];
    n = n == null ? 1 : n;
    const r = g.rate;
    return g.cost * Math.pow(r, owned) * (Math.pow(r, n) - 1) / (r - 1) * costDiscount(s);
  }

  function maxAffordable(s, i) {
    const g = GENS[i];
    const r = g.rate;
    const first = g.cost * Math.pow(r, s.gens[i]) * costDiscount(s);
    if (s.plankton < first) return 0;
    const n = Math.floor(Math.log(1 + s.plankton * (r - 1) / first) / Math.log(r));
    return Math.max(0, n);
  }

  function upgradeVisible(s, u) {
    const r = u.req;
    if (!r) return true;
    if (r.up && !s.up[r.up]) return false;
    if (r.gen && s.gens[GI[r.gen]] < (r.n || 1) && !s.stats.drifts) return false;
    if (r.genN && s.gens[GI[r.genN[0]]] < r.genN[1] && !(s.up[u.id])) return false;
    if (r.colonies && s.stats.maxColonies < r.colonies) return false;
    if (r.tide && !tidesOn(s)) return false;
    if (r.sym && !symOn(s)) return false;
    if (r.zone && !zoneUnlocked(s, r.zone)) return false;
    if (r.larvaeTotal && s.stats.larvaeEver < r.larvaeTotal && s.stats.drifts < r.larvaeTotal) return false;
    return true;
  }

  // ---------------------------------------------------------------- actions
  function gain(s, amt) { if (!(amt > 0)) return; s.plankton += amt; s.runPlankton += amt; s.stats.lifePlankton += amt; }

  function tap(s) { const v = tapValue(s); gain(s, v); s.stats.taps++; return v; }

  function buyGen(s, i, n) {
    if (!zoneUnlocked(s, GENS[i].zone)) return 0;
    if (n === "max") n = maxAffordable(s, i);
    if (!(n > 0)) return 0;
    const c = genCost(s, i, n);
    if (s.plankton < c) return 0;
    s.plankton -= c;
    s.gens[i] += n;
    s.stats.coloniesEver += n;
    const col = colonies(s); if (col > s.stats.maxColonies) s.stats.maxColonies = col;
    return n;
  }

  function buyUp(s, id) {
    const u = UP[id];
    if (!u || s.up[id] || !upgradeVisible(s, u) || s.plankton < u.cost) return false;
    s.plankton -= u.cost; s.up[id] = 1; return true;
  }

  function lCost(u, owned) { return Math.ceil(u.cost * Math.pow(1.6, owned)); }
  function buyLup(s, id) {
    const u = LUP[id]; if (!u) return false;
    const o = lvl(s.lup, id); if (o >= u.max) return false;
    const c = lCost(u, o); if (s.larvae < c) return false;
    s.larvae -= c; s.larvaeSpent += c; s.lup[id] = o + 1; return true;
  }
  function sCost(u, owned) { return Math.ceil(u.cost * Math.pow(1.7, owned)); }
  function buySup(s, id) {
    const u = SUP[id]; if (!u) return false;
    const o = lvl(s.sup, id); if (o >= u.max) return false;
    const c = sCost(u, o); if (s.pearls < c) return false;
    s.pearls -= c; s.sup[id] = o + 1; return true;
  }

  function setSlot(s, i, pair) {
    if (i < 0 || i >= s.slots.length) return false;
    if (pair) {
      if (pair[0] === pair[1]) return false;
      const p = pairFor(pair[0], pair[1]);
      if (!p) return false;
      // no duplicate pair in other slots
      for (let k = 0; k < s.slots.length; k++) if (k !== i && s.slots[k] && pairFor(s.slots[k][0], s.slots[k][1]) === p) return false;
      s.slots[i] = [pair[0], pair[1]];
      s.stats.symEver++;
      s.stats.pairsSeen[p.a + "|" + p.b] = 1;
    } else s.slots[i] = null;
    return true;
  }

  // Claimable Larvae are based on lifetime plankton, minus Larvae already claimed in earlier drifts (before bonuses), so drifting twice in a row gives nothing.
  function larvaeTotalClaim(s) {
    if (s.stats.lifePlankton < DRIFT_REQ) return 0;
    return Math.floor(Math.pow(s.stats.lifePlankton / DRIFT_REQ, 0.5));
  }
  function larvaeGain(s) {
    if (s.runPlankton < DRIFT_REQ) return 0;
    const base = larvaeTotalClaim(s) - (s.stats.larvaeClaimed || 0);
    if (base <= 0) return 0;
    const n = Math.floor(base * (1 + 0.1 * lvl(s.lup, "l_larv")) * (1 + 0.25 * lvl(s.sup, "s_larv")));
    return Math.max(1, n);
  }
  function pearlsTotalClaim(s) {
    if (s.stats.larvaeEver < SPAWN_REQ) return 0;
    return Math.floor(Math.pow(s.stats.larvaeEver / SPAWN_REQ, 0.6));
  }
  function pearlsGain(s) {
    const total = s.larvae + s.larvaeSpent;
    if (total < SPAWN_REQ) return 0;
    const base = pearlsTotalClaim(s) - (s.stats.pearlsClaimed || 0);
    if (base <= 0) return 0;
    const n = Math.floor(base * (1 + 0.1 * lvl(s.sup, "s_pearl")));
    return Math.max(1, n);
  }

  function resetRun(s, keepFrac) {
    s.plankton = 0; s.runPlankton = 0;
    s.gens = s.gens.map(n => Math.floor(n * (keepFrac || 0)));
    s.up = {};
    s.tideT = 0; s.tideIdx = 0; s.surgeOpen = 0;
    const start = 5 * lvl(s.lup, "l_start");
    s.gens[0] += start;
    const col = colonies(s); if (col > s.stats.maxColonies) s.stats.maxColonies = col;
  }

  function larvalDrift(s) {
    const n = larvaeGain(s);
    if (n <= 0) return 0;
    s.stats.larvaeClaimed = larvaeTotalClaim(s);
    s.larvae += n; s.stats.larvaeEver += n; s.stats.drifts++;
    resetRun(s, lvl(s.lup, "l_keep") ? 0.1 : 0);
    checkMilestones(s);
    return n;
  }

  function greatSpawn(s) {
    const n = pearlsGain(s);
    if (n <= 0) return 0;
    s.stats.pearlsClaimed = pearlsTotalClaim(s);
    s.pearls += n; s.stats.pearlsEver += n; s.stats.spawns++;
    const keepL = !!lvl(s.sup, "s_keep");
    if (!keepL) { s.lup = {}; }
    s.larvae = 2 * lvl(s.sup, "s_start"); s.larvaeSpent = 0;
    s.slots = [null, null, null, null, null];
    resetRun(s, 0);
    checkMilestones(s);
    return n;
  }

  function rideSurge(s) {
    if (!tidesOn(s) || s.surgeOpen <= 0) return 0;
    s.surgeOpen = 0;
    let secs = s.up.surge3 ? 90 : s.up.surge2 ? 40 : s.up.surge1 ? 20 : 10;
    secs *= 1 + 0.5 * lvl(s.lup, "l_surge");
    const amt = Math.max(production(s) * secs, tapValue(s) * 10);
    gain(s, amt);
    s.stats.surges++;
    return amt;
  }

  // ---------------------------------------------------------------- time
  function tick(s, dt) {
    if (!(dt > 0)) return;
    if (dt > 1e7) dt = 1e7;
    s.stats.playTime += dt;
    if (s.boostLeft > 0) s.boostLeft = Math.max(0, s.boostLeft - dt);
    // tides
    if (tidesOn(s)) {
      s.tideT += dt;
      let guard = 0;
      while (s.tideT >= TIDE_LEN && guard++ < 1000) {
        s.tideT -= TIDE_LEN;
        s.tideIdx = (s.tideIdx + 1) % TIDES.length;
        s.stats.tideChanges++;
        s.surgeOpen = 6;
      }
      if (s.surgeOpen > 0) s.surgeOpen = Math.max(0, s.surgeOpen - dt);
    } else if (s.stats.coloniesEver >= 10) {
      checkMilestones(s);
    }
    gain(s, production(s) * dt);
  }

  function offlineCap(s) {
    let h = 4;
    if (s.up.o3) h += 2;
    h += 4 * lvl(s.sup, "s_off");
    if (s.pro) h += 8;
    return h * 3600;
  }
  function offlineEff(s) {
    let e = 0.5;
    if (s.up.o1) e += 0.15;
    if (s.up.o2) e += 0.15;
    e += 0.1 * lvl(s.lup, "l_off");
    return Math.min(1, e);
  }
  function applyOffline(s, seconds) {
    if (!(seconds > 60)) return null;
    const cap = offlineCap(s);
    const used = Math.min(seconds, cap);
    const pps = production(s);
    const amt = pps * used * offlineEff(s);
    gain(s, amt);
    s.stats.offlineCollections++;
    // tides advance too
    if (tidesOn(s)) { s.tideT = (s.tideT + used) % TIDE_LEN; }
    return { away: seconds, counted: used, capped: seconds > cap, amount: amt, eff: offlineEff(s), cap };
  }

  // ---------------------------------------------------------------- checks
  function checkMilestones(s) {
    const fresh = [];
    MILESTONES.forEach(m => { if (!s.milestones[m.id] && m.check(s)) { s.milestones[m.id] = 1; fresh.push(m); } });
    return fresh;
  }
  function checkAch(s) {
    const fresh = [];
    ACH.forEach(a => { if (!s.ach[a.id] && a.check(s)) { s.ach[a.id] = 1; fresh.push(a); } });
    return fresh;
  }

  // ---------------------------------------------------------------- save
  function serialize(s) { return JSON.stringify(s); }
  function encode(s) {
    const json = JSON.stringify(s);
    if (typeof btoa === "function") return "TP1." + btoa(unescape(encodeURIComponent(json)));
    return "TP1." + Buffer.from(json, "utf8").toString("base64");
  }
  function decode(str) {
    str = String(str || "").trim();
    let json;
    if (str.startsWith("TP1.")) {
      const b = str.slice(4);
      json = typeof atob === "function" ? decodeURIComponent(escape(atob(b))) : Buffer.from(b, "base64").toString("utf8");
    } else json = str;
    const obj = JSON.parse(json);
    return migrate(obj);
  }
  function migrate(obj) {
    if (!obj || typeof obj !== "object" || !Array.isArray(obj.gens)) throw new Error("Not a Tidepolyp save");
    const base = newState(obj.lastSeen);
    const s = Object.assign(base, obj);
    s.stats = Object.assign(base.stats, obj.stats || {});
    s.settings = Object.assign(base.settings, obj.settings || {});
    s.auto = Object.assign(base.auto, obj.auto || {});
    while (s.gens.length < GENS.length) s.gens.push(0);
    s.gens = s.gens.map(n => (typeof n === "number" && isFinite(n) && n >= 0) ? Math.floor(n) : 0);
    while (s.slots.length < 6) s.slots.push(null);
    ["plankton", "runPlankton", "larvae", "pearls"].forEach(k => { if (typeof s[k] !== "number" || !isFinite(s[k]) || s[k] < 0) s[k] = 0; });
    return s;
  }

  // ---------------------------------------------------------------- numbers
  const SUFFIX = ["", "K", "M", "B", "T"];
  function suffixFor(tier) {
    if (tier < SUFFIX.length) return SUFFIX[tier];
    let n = tier - SUFFIX.length; // 0 -> aa
    let out = "";
    do { out = String.fromCharCode(97 + (n % 26)) + out; n = Math.floor(n / 26); } while (n > 0);
    while (out.length < 2) out = "a" + out;
    return out;
  }
  function fmt(n, notation) {
    if (n == null || isNaN(n)) return "0";
    if (!isFinite(n)) return "∞";
    const neg = n < 0; n = Math.abs(n);
    let out;
    if (n < 1000) {
      out = n < 10 && n !== Math.floor(n) ? n.toFixed(1) : Math.floor(n).toString();
      if (n < 100 && n >= 10 && n !== Math.floor(n)) out = n.toFixed(1);
    } else if (notation === "sci") {
      const e = Math.floor(Math.log10(n));
      out = (n / Math.pow(10, e)).toFixed(2) + "e" + e;
    } else {
      let tier = Math.floor(Math.log10(n) / 3);
      let v = n / Math.pow(10, tier * 3);
      if (v >= 999.995) { tier++; v /= 1000; }
      out = v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0) + suffixFor(tier);
    }
    return (neg ? "-" : "") + out;
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    if (d) return d + "d " + h + "h";
    if (h) return h + "h " + m + "m";
    if (m) return m + "m " + s + "s";
    return s + "s";
  }

  const api = {
    ZONES, GENS, GI, TIDES, TIDE_LEN, PAIRS, U, LU, SU, UP, LUP, SUP, ACH, MILESTONES, DRIFT_REQ, SPAWN_REQ, SYMBIOSIS_UNLOCK,
    newState, colonies, glowCount, zoneUnlocked, tidesOn, symOn, slotCount, pairFor, activePairs, globalMult, production, genRate, tapValue,
    genCost, maxAffordable, costDiscount, upgradeVisible, tap, buyGen, buyUp, buyLup, buySup, lCost, sCost, setSlot, larvaeGain, pearlsGain, larvaMult, pearlMult,
    larvalDrift, greatSpawn, rideSurge, tick, applyOffline, offlineCap, offlineEff, checkMilestones, checkAch, serialize, encode, decode, migrate,
    fmt, fmtTime, gain, symBonus, bioBonus
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TP = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
