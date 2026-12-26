(() => {
  "use strict";
  const KEY = "jonidge.unitswift.v1";
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---------- data ----------
  const CURRENCIES = [
    ["USD", "US dollar", 1], ["EUR", "Euro", 0.92], ["CHF", "Swiss franc", 0.88], ["GBP", "Pound sterling", 0.79],
    ["JPY", "Japanese yen", 150], ["CAD", "Canadian dollar", 1.36], ["AUD", "Australian dollar", 1.52], ["NZD", "NZ dollar", 1.66],
    ["SEK", "Swedish krona", 10.5], ["NOK", "Norwegian krone", 10.8], ["DKK", "Danish krone", 6.87], ["PLN", "Polish złoty", 3.95],
    ["CZK", "Czech koruna", 23.2], ["CNY", "Chinese yuan", 7.2], ["INR", "Indian rupee", 83.5], ["SGD", "Singapore dollar", 1.34],
    ["HKD", "Hong Kong dollar", 7.8], ["MXN", "Mexican peso", 17.1], ["BRL", "Brazilian real", 5.0], ["ZAR", "South African rand", 18.5],
    ["KRW", "South Korean won", 1350], ["THB", "Thai baht", 35.5], ["IDR", "Indonesian rupiah", 15800], ["MYR", "Malaysian ringgit", 4.6],
    ["PHP", "Philippine peso", 57], ["VND", "Vietnamese dong", 25000], ["TWD", "New Taiwan dollar", 32], ["ARS", "Argentine peso", 950],
    ["CLP", "Chilean peso", 940], ["COP", "Colombian peso", 4000], ["PEN", "Peruvian sol", 3.75], ["TRY", "Turkish lira", 34],
    ["AED", "UAE dirham", 3.67], ["SAR", "Saudi riyal", 3.75], ["ILS", "Israeli new shekel", 3.7], ["EGP", "Egyptian pound", 49],
    ["HUF", "Hungarian forint", 360], ["RON", "Romanian leu", 4.6], ["BGN", "Bulgarian lev", 1.8], ["ISK", "Icelandic króna", 138],
  ];
  // grams per millilitre
  const INGREDIENTS = [
    ["water", "Water", 1.0], ["flour", "Flour (all-purpose)", 0.5297], ["sugar", "Sugar (granulated)", 0.8454], ["powdered", "Powdered sugar", 0.507],
    ["brown", "Brown sugar (packed)", 0.93], ["butter", "Butter", 0.9594], ["milk", "Milk", 1.03], ["rice", "Rice (uncooked)", 0.782],
    ["oil", "Vegetable oil", 0.92], ["honey", "Honey", 1.42], ["salt", "Salt (table)", 1.217], ["cocoa", "Cocoa powder", 0.43],
    ["oats", "Oats (rolled)", 0.38], ["cream", "Heavy cream", 0.994],
    ["breadflour", "Bread flour", 0.53], ["cake", "Cake flour", 0.48], ["cornstarch", "Cornstarch", 0.54], ["yeast", "Yeast (dry)", 0.62],
    ["bakingpowder", "Baking powder", 0.9], ["bakingsoda", "Baking soda", 0.96], ["cornsyrup", "Corn syrup", 1.38], ["maple", "Maple syrup", 1.32],
    ["molasses", "Molasses", 1.4], ["olive", "Olive oil", 0.91], ["coconut", "Coconut oil", 0.92], ["yogurt", "Yogurt", 1.03],
    ["sourcream", "Sour cream", 0.98], ["buttermilk", "Buttermilk", 1.03], ["condmilk", "Condensed milk", 1.28], ["peanut", "Peanut butter", 1.09],
    ["jam", "Jam", 1.33], ["riceCK", "Rice (cooked)", 0.75], ["pasta", "Pasta (dry)", 0.42], ["quinoa", "Quinoa", 0.72],
    ["almond", "Almonds (whole)", 0.6], ["walnut", "Walnuts (chopped)", 0.5], ["choc", "Chocolate chips", 0.72], ["raisin", "Raisins", 0.62],
    ["cornmeal", "Cornmeal", 0.66], ["breadcrumb", "Breadcrumbs", 0.45],
  ];
  const CUP = 236.5882365;
  const VOL = { ml: 1, l: 1000, tsp: 4.92892159375, tbsp: 14.78676478125, cup: CUP, floz: 29.5735295625, pint: 473.176473, quart: 946.352946, gal: 3785.411784 };
  const MASS = { g: 1, kg: 1000, mg: 0.001, oz: 28.349523125, lb: 453.59237 };

  const linear = (units) => ({ units });
  const CATS = [
    { id: "currency", name: "Currency", icon: "💱", pro: false, from: "CHF", to: "EUR" },
    { id: "cooking", name: "Cooking", icon: "🥄", pro: false, from: "cup", to: "g" },
    { id: "length", name: "Length", icon: "📏", pro: false, from: "cm", to: "in", base: "m", units: [
      ["mm", "Millimetre", 0.001], ["cm", "Centimetre", 0.01], ["m", "Metre", 1], ["km", "Kilometre", 1000],
      ["in", "Inch", 0.0254], ["ft", "Foot", 0.3048], ["yd", "Yard", 0.9144], ["mi", "Mile", 1609.344], ["nmi", "Nautical mile", 1852] ] },
    { id: "weight", name: "Weight", icon: "⚖️", pro: false, from: "kg", to: "lb", base: "kg", units: [
      ["mg", "Milligram", 1e-6], ["g", "Gram", 0.001], ["kg", "Kilogram", 1], ["t", "Tonne", 1000],
      ["oz", "Ounce", 0.028349523125], ["lb", "Pound", 0.45359237], ["st", "Stone", 6.35029318] ] },
    { id: "temperature", name: "Temperature", icon: "🌡️", pro: false, from: "c", to: "f", units: [["c", "Celsius"], ["f", "Fahrenheit"], ["k", "Kelvin"]] },
    { id: "area", name: "Area", icon: "⬛", pro: false, from: "m2", to: "ft2", base: "m2", units: [
      ["mm2", "Square millimetre", 1e-6], ["cm2", "Square centimetre", 1e-4], ["m2", "Square metre", 1], ["ha", "Hectare", 1e4], ["km2", "Square kilometre", 1e6],
      ["in2", "Square inch", 0.00064516], ["ft2", "Square foot", 0.09290304], ["yd2", "Square yard", 0.83612736], ["ac", "Acre", 4046.8564224], ["mi2", "Square mile", 2589988.110336] ] },
    { id: "volume", name: "Volume", icon: "🧪", pro: false, from: "l", to: "gal", base: "l", units: [
      ["ml", "Millilitre", 0.001], ["l", "Litre", 1], ["m3", "Cubic metre", 1000], ["tsp", "Teaspoon (US)", 0.00492892159375], ["tbsp", "Tablespoon (US)", 0.01478676478125],
      ["cup", "Cup (US)", 0.2365882365], ["floz", "Fluid ounce (US)", 0.0295735295625], ["pint", "Pint (US)", 0.473176473], ["quart", "Quart (US)", 0.946352946], ["gal", "Gallon (US)", 3.785411784],
      ["pinti", "Pint (imperial)", 0.56826125], ["gali", "Gallon (imperial)", 4.54609] ] },
    { id: "speed", name: "Speed", icon: "🚀", pro: false, from: "kmh", to: "mph", base: "ms", units: [
      ["ms", "Metre/second", 1], ["kmh", "Kilometre/hour", 1 / 3.6], ["mph", "Mile/hour", 0.44704], ["kn", "Knot", 0.514444], ["fts", "Foot/second", 0.3048] ] },
    { id: "data", name: "Data Storage", icon: "💾", pro: true, from: "GB", to: "MB", base: "B", units: [
      ["b", "Bit", 0.125], ["B", "Byte", 1], ["KB", "Kilobyte (1000)", 1e3], ["MB", "Megabyte (1000)", 1e6], ["GB", "Gigabyte (1000)", 1e9], ["TB", "Terabyte (1000)", 1e12],
      ["KiB", "Kibibyte (1024)", 1024], ["MiB", "Mebibyte (1024)", 1048576], ["GiB", "Gibibyte (1024)", 1073741824] ] },
    { id: "time", name: "Time & Zones", icon: "🕒", pro: true, from: "h", to: "min", base: "s", units: [
      ["ms", "Millisecond", 0.001], ["s", "Second", 1], ["min", "Minute", 60], ["h", "Hour", 3600], ["d", "Day", 86400], ["wk", "Week", 604800], ["mo", "Month (avg)", 2629746], ["yr", "Year (avg)", 31556952] ] },
    { id: "sizes", name: "Clothing & Shoes", icon: "👟", pro: true, from: "shoe:us", to: "shoe:eu" },
    { id: "discount", name: "Discount & Tax", icon: "🏷️", pro: false },
    { id: "energy", name: "Energy", icon: "⚡", pro: true, from: "kwh", to: "kcal", base: "J", units: [
      ["J", "Joule", 1], ["kJ", "Kilojoule", 1000], ["cal", "Calorie", 4.184], ["kcal", "Kilocalorie", 4184],
      ["Wh", "Watt-hour", 3600], ["kwh", "Kilowatt-hour", 3.6e6], ["btu", "BTU", 1055.05585262], ["ftlb", "Foot-pound", 1.3558179483] ] },
    { id: "power", name: "Power", icon: "🔌", pro: true, from: "kw", to: "hp", base: "W", units: [
      ["W", "Watt", 1], ["kw", "Kilowatt", 1000], ["MW", "Megawatt", 1e6], ["hp", "Horsepower (metric)", 735.49875],
      ["hpi", "Horsepower (mechanical)", 745.699871582], ["btuh", "BTU/hour", 0.29307107] ] },
    { id: "pressure", name: "Pressure", icon: "🎈", pro: true, from: "bar", to: "psi", base: "Pa", units: [
      ["Pa", "Pascal", 1], ["kPa", "Kilopascal", 1000], ["bar", "Bar", 1e5], ["mbar", "Millibar", 100],
      ["psi", "Pound/square inch", 6894.757293168], ["atm", "Atmosphere", 101325], ["mmhg", "Millimetre of mercury", 133.322387415], ["inhg", "Inch of mercury", 3386.389] ] },
    { id: "torque", name: "Torque", icon: "🔧", pro: true, from: "nm", to: "lbft", base: "Nm", units: [
      ["Nm", "Newton-metre", 1], ["nm", "Newton-metre", 1], ["ncm", "Newton-centimetre", 0.01], ["kgfm", "Kilogram-force metre", 9.80665],
      ["lbft", "Pound-foot", 1.3558179483], ["lbin", "Pound-inch", 0.1129848290], ["ozin", "Ounce-inch", 0.0070615518] ] },
    { id: "fuel", name: "Fuel Economy", icon: "⛽", pro: true, from: "l100", to: "mpgus", base: "l100", units: [
      ["l100", "Litres/100 km", 1], ["kml", "Kilometres/litre", 1], ["mpgus", "Miles/gallon (US)", 1], ["mpguk", "Miles/gallon (UK)", 1] ] },
    { id: "angle", name: "Angle", icon: "📐", pro: true, from: "deg", to: "rad", base: "deg", units: [
      ["deg", "Degree", 1], ["rad", "Radian", 57.2957795131], ["grad", "Gradian", 0.9], ["turn", "Turn", 360], ["arcmin", "Arcminute", 1 / 60], ["arcsec", "Arcsecond", 1 / 3600] ] },
    { id: "frequency", name: "Frequency", icon: "〰️", pro: true, from: "hz", to: "rpm", base: "Hz", units: [
      ["Hz", "Hertz", 1], ["hz", "Hertz", 1], ["kHz", "Kilohertz", 1000], ["MHz", "Megahertz", 1e6], ["GHz", "Gigahertz", 1e9], ["rpm", "Revolutions/minute", 1 / 60] ] },
    { id: "density", name: "Cooking Density", icon: "🫙", pro: true, from: "cup", to: "g" },
    { id: "type", name: "Typography", icon: "🔤", pro: true, from: "px", to: "pt", base: "px", units: [
      ["px", "Pixel (CSS)", 1], ["pt", "Point", 96 / 72], ["pc", "Pica", 16], ["in", "Inch", 96], ["cm", "Centimetre", 96 / 2.54], ["mm", "Millimetre", 96 / 25.4], ["em", "Em (16 px)", 16] ] },
    { id: "pace", name: "Pace", icon: "🏃", pro: true, from: "minkm", to: "minmi", base: "minkm", units: [
      ["minkm", "Minutes/km", 1], ["minmi", "Minutes/mile", 1], ["kmh", "Kilometres/hour", 1], ["mph", "Miles/hour", 1] ] },
    { id: "datarate", name: "Data Rate", icon: "📶", pro: true, from: "mbps", to: "MBs", base: "bps", units: [
      ["bps", "Bit/second", 1], ["kbps", "Kilobit/second", 1e3], ["mbps", "Megabit/second", 1e6], ["gbps", "Gigabit/second", 1e9],
      ["KBs", "Kilobyte/second", 8e3], ["MBs", "Megabyte/second", 8e6], ["GBs", "Gigabyte/second", 8e9] ] },
    { id: "kidshoe", name: "Kids Shoe Sizes", icon: "🧒", pro: true, from: "kid:eu", to: "kid:us" },
    { id: "custom", name: "Custom Units", icon: "🧩", pro: true, from: "base", to: "base" },
  ];
  const KID_SHOE = [
    [1, 0.5, 16, 8.3], [2, 1.5, 17, 9], [3, 2.5, 18, 9.7], [4, 3.5, 19, 10.4], [5, 4.5, 20, 11.1], [6, 5.5, 22, 12.4],
    [7, 6.5, 23, 13.1], [8, 7.5, 24, 13.8], [9, 8.5, 25, 14.5], [10, 9.5, 27, 15.8], [11, 10.5, 28, 16.5], [12, 11.5, 30, 17.8], [13, 12.5, 31, 18.5],
  ];
  const KID_UNITS = [["kid:us", "Kids US"], ["kid:uk", "Kids UK"], ["kid:eu", "Kids EU"], ["kid:cm", "Foot cm"]];
  const FRIEND_KEY = "jonidge.unitswift.friendPack";
  let friendPack = false;
  try { friendPack = localStorage.getItem(FRIEND_KEY) === "1"; } catch (e) {}
  const COOK_UNITS = [["tsp", "Teaspoon"], ["tbsp", "Tablespoon"], ["cup", "Cup (US)"], ["floz", "Fluid ounce"], ["ml", "Millilitre"], ["l", "Litre"], ["g", "Gram"], ["kg", "Kilogram"], ["oz", "Ounce (weight)"], ["lb", "Pound"]];
  // Shoe size tables (approximate, unisex adult). Each row: US, UK, EU, cm
  const SHOE = [
    [4, 3, 35, 22], [4.5, 3.5, 35.5, 22.4], [5, 4, 36, 22.9], [5.5, 4.5, 36.5, 23.3], [6, 5, 37, 23.7], [6.5, 5.5, 38, 24.1],
    [7, 6, 38.5, 24.5], [7.5, 6.5, 39, 25], [8, 7, 40, 25.4], [8.5, 7.5, 40.5, 25.8], [9, 8, 41, 26.2], [9.5, 8.5, 42, 26.7],
    [10, 9, 42.5, 27.1], [10.5, 9.5, 43, 27.5], [11, 10, 44, 27.9], [11.5, 10.5, 44.5, 28.3], [12, 11, 45, 28.8], [13, 12, 46, 29.6],
  ];
  const CLOTHES = [
    ["XXS", 32, 4, 36], ["XS", 34, 6, 38], ["S", 36, 8, 40], ["M", 38, 10, 42], ["L", 40, 12, 44], ["XL", 42, 14, 46], ["XXL", 44, 16, 48], ["3XL", 46, 18, 50],
  ];
  const SIZE_UNITS = [["shoe:us", "Shoe US"], ["shoe:uk", "Shoe UK"], ["shoe:eu", "Shoe EU"], ["shoe:cm", "Shoe cm (foot)"], ["cloth:letter", "Clothing letter"], ["cloth:eu", "Clothing EU"], ["cloth:us", "Clothing US/UK"], ["cloth:it", "Clothing IT"]];
  const ZONES = [
    ["Europe/Zurich", "Zurich"], ["Europe/London", "London"], ["Europe/Paris", "Paris"], ["Europe/Berlin", "Berlin"], ["America/New_York", "New York"],
    ["America/Los_Angeles", "Los Angeles"], ["America/Sao_Paulo", "São Paulo"], ["Asia/Dubai", "Dubai"], ["Asia/Kolkata", "Kolkata"], ["Asia/Shanghai", "Shanghai"],
    ["Asia/Tokyo", "Tokyo"], ["Australia/Sydney", "Sydney"], ["Pacific/Auckland", "Auckland"], ["UTC", "UTC"],
  ];
  const THEMES = [
    { id: "amber", name: "Amber", pro: false, c: ["#ffb23f", "#6aa8ff", "#0e1424"] },
    { id: "mint", name: "Mint", pro: false, c: ["#4fd1a5", "#9be7c4", "#0b1c1a"] },
    { id: "grape", name: "Grape", pro: false, c: ["#c59bff", "#ff9bd6", "#170f26"] },
    { id: "coral", name: "Coral", pro: true, c: ["#ff8a70", "#ffc46b", "#21110f"] },
    { id: "lime", name: "Lime", pro: true, c: ["#b6e34d", "#5fd3a8", "#121a0c"] },
    { id: "mono", name: "Mono", pro: true, c: ["#ededed", "#a6a6a6", "#0f0f10"] },
    { id: "paper", name: "Paper", pro: true, c: ["#e07b1a", "#2f6fd6", "#f4f1ea"] },
    { id: "ocean", name: "Ocean", pro: true, c: ["#3fd0e0", "#4f8cff", "#051826"] },
    { id: "rose", name: "Rose", pro: true, c: ["#ff9cc0", "#c9a0ff", "#1f0f18"] },
    { id: "fp-lagoon", name: "Friend Lagoon", pro: false, friend: true, c: ["#3ee0c4", "#7ab8ff", "#06202a"] },
    { id: "fp-honey", name: "Friend Honey", pro: false, friend: true, c: ["#f0b429", "#ff8a5c", "#241806"] },
    { id: "fp-orchid", name: "Friend Orchid", pro: false, friend: true, c: ["#e08cff", "#ffb3e6", "#1c0c28"] },
  ];
  const FREE_PINS = 4;
  const FREE_HISTORY = 15;

  const defaultRates = () => { const r = {}; CURRENCIES.forEach(([c, , v]) => (r[c] = v)); return r; };
  const defaults = () => ({
    cat: "length", theme: "amber", pro: false, rates: defaultRates(), ingredient: "flour", sizeMode: "shoe",
    sel: {}, values: {}, pins: [], history: [], favUnits: {}, discount: { price: "100", disc: "20", disc2: "", tax: "", cost: "", qty: "1" },
    zoneFrom: "Europe/Zurich", zoneTo: "America/New_York",
  });
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      const s = defaults();
      if (!raw || typeof raw !== "object") return s;
      Object.assign(s, raw);
      s.rates = Object.assign(defaultRates(), raw.rates || {});
      for (const k of ["sel", "values", "favUnits", "discount"]) if (!s[k] || typeof s[k] !== "object") s[k] = defaults()[k];
      s.discount = Object.assign(defaults().discount, s.discount);
      for (const k of ["pins", "history"]) if (!Array.isArray(s[k])) s[k] = [];
      if (!CATS.some((c) => c.id === s.cat)) s.cat = "length";
      if (!Array.isArray(s.customUnits)) s.customUnits = [];
      if (!THEMES.some((t) => t.id === s.theme) || ((THEMES.find((t) => t.id === s.theme) || {}).friend && !friendPack)) s.theme = "amber";
      return s;
    } catch (e) { return defaults(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  let state = load();
  const isPro = () => !!state.pro;
  const catById = (id) => CATS.find((c) => c.id === id) || CATS[2];
  const locked = (c) => c.pro && !isPro();

  function unitsFor(catId) {
    if (catId === "currency") return CURRENCIES.map(([c, n]) => [c, c + " · " + n]);
    if (catId === "cooking") return COOK_UNITS;
    if (catId === "sizes") return SIZE_UNITS;
    if (catId === "density") return COOK_UNITS;
    if (catId === "kidshoe") return KID_UNITS;
    if (catId === "custom") {
      const cu = Array.isArray(state.customUnits) ? state.customUnits : [];
      return [["base", "Base unit"]].concat(cu.map((u) => [u.id, u.name]));
    }
    return catById(catId).units.map((u) => [u[0], u[1]]);
  }
  function unitName(catId, u) { const f = unitsFor(catId).find((x) => x[0] === u); return f ? f[1] : u; }
  function shortUnit(catId, u) {
    if (catId === "currency") return u;
    if (catId === "sizes") { const f = SIZE_UNITS.find((x) => x[0] === u); return f ? f[1] : u; }
    if (catId === "temperature") return { c: "°C", f: "°F", k: "K" }[u];
    return u.replace("2", "²").replace("3", "³");
  }
  function sel(catId) {
    const c = catById(catId);
    if (!state.sel[catId]) state.sel[catId] = { from: c.from, to: c.to };
    const us = unitsFor(catId).map((u) => u[0]);
    if (!us.includes(state.sel[catId].from)) state.sel[catId].from = us[0];
    if (!us.includes(state.sel[catId].to)) state.sel[catId].to = us[1] || us[0];
    return state.sel[catId];
  }

  // ---------- conversion ----------
  const num = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isFinite(n) ? n : 0; };
  function toC(u, v) { return u === "c" ? v : u === "f" ? ((v - 32) * 5) / 9 : v - 273.15; }
  function fromC(u, c) { return u === "c" ? c : u === "f" ? (c * 9) / 5 + 32 : c + 273.15; }
  const density = () => { const f = INGREDIENTS.find((i) => i[0] === state.ingredient) || INGREDIENTS[0]; return f[2]; };
  function cookToMl(u, v) {
    if (VOL[u] !== undefined) return v * VOL[u];
    return (v * MASS[u]) / density();
  }
  function cookFromMl(u, ml) {
    if (VOL[u] !== undefined) return ml / VOL[u];
    return (ml * density()) / MASS[u];
  }
  // sizes
  function interp(x, xi, yi) {
    const n = xi.length;
    if (x <= xi[0]) { const s = (yi[1] - yi[0]) / (xi[1] - xi[0]); return yi[0] + (x - xi[0]) * s; }
    if (x >= xi[n - 1]) { const s = (yi[n - 1] - yi[n - 2]) / (xi[n - 1] - xi[n - 2]); return yi[n - 1] + (x - xi[n - 1]) * s; }
    for (let i = 0; i < n - 1; i++) if (x >= xi[i] && x <= xi[i + 1]) { const t = (x - xi[i]) / (xi[i + 1] - xi[i]); return yi[i] + t * (yi[i + 1] - yi[i]); }
    return yi[0];
  }
  const shoeIdx = { "shoe:us": 0, "shoe:uk": 1, "shoe:eu": 2, "shoe:cm": 3 };
  function shoeConvert(from, to, v) {
    const fi = shoeIdx[from], ti = shoeIdx[to];
    const xs = SHOE.map((r) => r[fi]);
    return interp(v, xs, SHOE.map((r) => r[ti]));
  }
  const clothIdx = { "cloth:eu": 1, "cloth:us": 2, "cloth:it": 3 };
  function clothRow(from, v) {
    if (from === "cloth:letter") {
      const s = String(v).trim().toUpperCase();
      let i = CLOTHES.findIndex((r) => r[0] === s);
      if (i < 0) i = clamp(Math.round(num(v)), 0, CLOTHES.length - 1);
      return i;
    }
    const ci = clothIdx[from];
    let best = 0, bd = Infinity;
    CLOTHES.forEach((r, i) => { const dd = Math.abs(r[ci] - v); if (dd < bd) { bd = dd; best = i; } });
    return best;
  }
  function convert(catId, from, to, v) {
    if (catId === "currency") return (v / state.rates[from]) * state.rates[to];
    if (catId === "cooking" || catId === "density") return cookFromMl(to, cookToMl(from, v));
    if (catId === "fuel") return fuelConvert(from, to, v);
    if (catId === "pace") return paceConvert(from, to, v);
    if (catId === "kidshoe") return kidConvert(from, to, v);
    if (catId === "custom") return customConvert(from, to, v);
    if (catId === "temperature") return fromC(to, toC(from, v));
    if (catId === "sizes") {
      const fk = from.split(":")[0], tk = to.split(":")[0];
      if (fk === "shoe" && tk === "shoe") return shoeConvert(from, to, v);
      if (fk === "cloth" && tk === "cloth") { const r = CLOTHES[clothRow(from, v)]; return to === "cloth:letter" ? r[0] : r[clothIdx[to]]; }
      return NaN;
    }
    const c = catById(catId);
    const fu = c.units.find((u) => u[0] === from), tu = c.units.find((u) => u[0] === to);
    return (v * fu[2]) / tu[2];
  }
  function fuelToL100(u, v) {
    if (u === "l100") return v;
    if (u === "kml") return v ? 100 / v : NaN;
    if (u === "mpgus") return v ? 235.214583 / v : NaN;
    if (u === "mpguk") return v ? 282.480936 / v : NaN;
    return v;
  }
  function fuelFromL100(u, l) {
    if (u === "l100") return l;
    if (!l) return NaN;
    if (u === "kml") return 100 / l;
    if (u === "mpgus") return 235.214583 / l;
    if (u === "mpguk") return 282.480936 / l;
    return l;
  }
  function fuelConvert(from, to, v) { return fuelFromL100(to, fuelToL100(from, v)); }
  function paceToMinkm(u, v) {
    if (u === "minkm") return v;
    if (u === "minmi") return v / 1.609344;
    if (u === "kmh") return v ? 60 / v : NaN;
    if (u === "mph") return v ? 60 / (v * 1.609344) : NaN;
    return v;
  }
  function paceFromMinkm(u, m) {
    if (u === "minkm") return m;
    if (u === "minmi") return m * 1.609344;
    if (!m) return NaN;
    if (u === "kmh") return 60 / m;
    if (u === "mph") return 60 / (m * 1.609344);
    return m;
  }
  function paceConvert(from, to, v) { return paceFromMinkm(to, paceToMinkm(from, v)); }
  function kidConvert(from, to, v) {
    const idx = { "kid:us": 0, "kid:uk": 1, "kid:eu": 2, "kid:cm": 3 };
    const fi = idx[from], ti = idx[to];
    return interp(v, KID_SHOE.map((r) => r[fi]), KID_SHOE.map((r) => r[ti]));
  }
  function customFactor(id) {
    if (id === "base") return 1;
    const u = (state.customUnits || []).find((x) => x.id === id);
    return u ? u.factor : NaN;
  }
  function customConvert(from, to, v) { return (v * customFactor(from)) / customFactor(to); }
  function fmtNum(n, catId) {
    if (typeof n === "string") return n;
    if (!isFinite(n)) return "–";
    const a = Math.abs(n);
    if (a !== 0 && (a >= 1e12 || a < 1e-6)) return n.toExponential(4);
    let d = catId === "currency" ? 4 : 6;
    if (catId === "currency" && a >= 1000) d = 2;
    if (catId === "sizes") d = 1;
    let s = n.toFixed(d);
    s = s.replace(/\.?0+$/, "");
    const parts = s.split(".");
    parts[0] = Number(parts[0]).toLocaleString("en-US");
    return parts.join(".");
  }

  // ---------- state helpers ----------
  let activeSide = "from";
  const curCat = () => catById(state.cat);
  function valueStr(catId) { return state.values[catId] == null ? "1" : String(state.values[catId]); }
  function inputValue(catId) {
    const s = valueStr(catId);
    if (catId === "sizes" && sel(catId).from === "cloth:letter") return s;
    return num(s);
  }

  // ---------- rendering ----------
  function renderCats() {
    const box = $("cats"); box.innerHTML = "";
    CATS.forEach((c) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(c.id === state.cat));
      b.setAttribute("aria-checked", String(c.id === state.cat));
      b.textContent = c.icon + " " + c.name;
      if (locked(c)) { const p = document.createElement("span"); p.className = "pro-badge"; p.textContent = "PRO"; b.appendChild(p); }
      b.addEventListener("click", () => {
        if (locked(c)) return openPaywall(c.name + " converter");
        state.cat = c.id; save(); renderAll();
      });
      box.appendChild(b);
    });
  }
  function fillSelect(el, catId, val) {
    el.innerHTML = "";
    unitsFor(catId).forEach(([u, n]) => { const o = document.createElement("option"); o.value = u; o.textContent = n; el.appendChild(o); });
    el.value = val;
  }
  function renderConverter() {
    const c = curCat();
    $("catTitle").textContent = c.icon + " " + c.name;
    const isDisc = c.id === "discount";
    $("unitUI").hidden = isDisc;
    $("discountUI").hidden = !isDisc;
    $("ratesUI").hidden = c.id !== "currency";
    $("compareCard").hidden = isDisc;
    $("discountResult").hidden = !isDisc;
    $("pinBtn").hidden = isDisc;
    if (isDisc) { renderDiscount(); return; }
    const s = sel(c.id);
    $("ingredientRow").hidden = c.id !== "cooking" && c.id !== "density";
    if (c.id === "cooking" || c.id === "density") {
      const ig = $("ingredient"); ig.innerHTML = "";
      INGREDIENTS.forEach(([id, n, dd]) => { const o = document.createElement("option"); o.value = id; o.textContent = n + " · " + dd.toFixed(2) + " g/ml"; ig.appendChild(o); });
      ig.value = state.ingredient;
    }
    fillSelect($("fromUnit"), c.id, s.from);
    fillSelect($("toUnit"), c.id, s.to);
    $("fromBox").classList.toggle("active", activeSide === "from");
    $("toBox").classList.toggle("active", activeSide === "to");
    if (c.id === "currency") renderRates();
    renderValues();
    renderFavUnits();
    renderPinBtn();
  }
  function dispInput(catId) {
    const s = valueStr(catId);
    if (/^-?\d*\.\d{7,}$/.test(s)) return fmtNum(Number(s), catId);
    return s || "0";
  }
  function computeSides() {
    const c = curCat();
    const s = sel(c.id);
    const v = inputValue(c.id);
    if (activeSide === "from") {
      return { fromVal: valueStr(c.id), toVal: convert(c.id, s.from, s.to, v), fromNum: v };
    }
    const f = convert(c.id, s.to, s.from, v);
    return { fromVal: fmtNum(f, c.id).replace(/,/g, ""), toVal: valueStr(c.id), fromNum: f };
  }
  function renderValues() {
    const c = curCat();
    if (c.id === "discount") return;
    const s = sel(c.id);
    const r = computeSides();
    if (activeSide === "from") {
      $("fromValue").textContent = dispInput(c.id);
      $("toValue").textContent = typeof r.toVal === "string" ? r.toVal : fmtNum(r.toVal, c.id);
    } else {
      $("toValue").textContent = dispInput(c.id);
      $("fromValue").textContent = fmtNum(r.fromNum, c.id);
    }
    // formula
    let f = "";
    if (c.id === "sizes") {
      f = s.from.split(":")[0] !== s.to.split(":")[0] ? "Choose two shoe units or two clothing units." : "Approximate size conversion — check the maker's chart.";
    } else {
      if (c.id === "temperature") {
        const zero = convert(c.id, s.from, s.to, 0), oneD = convert(c.id, s.from, s.to, 1) - zero;
        f = "0 " + shortUnit(c.id, s.from) + " = " + fmtNum(zero, c.id) + " " + shortUnit(c.id, s.to) + " · each 1 " + shortUnit(c.id, s.from) + " step = " + fmtNum(oneD, c.id) + " " + shortUnit(c.id, s.to);
      } else {
        const one = convert(c.id, s.from, s.to, 1);
        f = "1 " + shortUnit(c.id, s.from) + " = " + (typeof one === "string" ? one : fmtNum(one, c.id)) + " " + shortUnit(c.id, s.to);
      }
      if (c.id === "cooking" || c.id === "density") f += " · " + (INGREDIENTS.find((i) => i[0] === state.ingredient) || INGREDIENTS[0])[1];
      if (c.id === "currency") f += " · offline reference rate";
    }
    $("formula").textContent = f;
    renderCompare(r.fromNum);
    if (c.id === "time") renderZones();
  }
  function renderCompare(fromNum) {
    const c = curCat();
    const s = sel(c.id);
    const ul = $("compare"); ul.innerHTML = "";
    $("compareTitle").textContent = "All units";
    $("compareFrom").textContent = fmtNum(fromNum, c.id) + " " + shortUnit(c.id, s.from);
    let units = unitsFor(c.id);
    if (c.id === "sizes") { const k = s.from.split(":")[0]; units = units.filter((u) => u[0].startsWith(k)); }
    units.forEach(([u, n]) => {
      const li = document.createElement("li");
      if (u === s.from) li.className = "src";
      const v = convert(c.id, s.from, u, fromNum);
      const name = document.createElement("span"); name.className = "u"; name.textContent = n;
      const b = document.createElement("b"); b.textContent = typeof v === "string" ? v : fmtNum(v, c.id);
      const star = document.createElement("button"); star.type = "button";
      const favs = state.favUnits[c.id] || [];
      star.textContent = favs.includes(u) ? "★" : "☆"; star.className = favs.includes(u) ? "on" : "";
      star.setAttribute("aria-label", "Favorite unit " + n);
      star.addEventListener("click", (e) => { e.stopPropagation(); toggleFavUnit(c.id, u); });
      li.append(name, b, star);
      li.addEventListener("click", () => { s.to = u; activeSide = "from"; state.values[c.id] = String(fromNum); save(); renderConverter(); });
      ul.appendChild(li);
    });
  }
  function renderZones() {
    const ul = $("compare");
    const head = document.createElement("li"); head.className = "zone-head";
    const lab = document.createElement("span"); lab.className = "u"; lab.textContent = "World time zones (current time)";
    head.appendChild(lab); ul.appendChild(head);
    const now = new Date();
    ZONES.forEach(([tz, name]) => {
      const li = document.createElement("li");
      const n = document.createElement("span"); n.className = "u"; n.textContent = name;
      const b = document.createElement("b");
      try { b.textContent = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", weekday: "short" }).format(now); } catch (e) { b.textContent = "–"; }
      const sp = document.createElement("span");
      li.append(n, b, sp); ul.appendChild(li);
    });
  }
  function toggleFavUnit(catId, u) {
    const f = state.favUnits[catId] || (state.favUnits[catId] = []);
    const i = f.indexOf(u);
    if (i >= 0) f.splice(i, 1); else f.push(u);
    save(); renderFavUnits(); renderValues();
  }
  function renderFavUnits() {
    const c = curCat();
    const box = $("favUnits"); box.innerHTML = "";
    const f = state.favUnits[c.id] || [];
    if (!f.length) { const s = document.createElement("span"); s.className = "muted small"; s.textContent = "Tap ☆ next to a unit below to add favorite units here."; box.appendChild(s); return; }
    const s = sel(c.id);
    f.forEach((u) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = "★ " + shortUnit(c.id, u);
      if (u === s.to) b.className = "on";
      b.addEventListener("click", () => { s.to = u; save(); renderConverter(); });
      box.appendChild(b);
    });
  }
  function renderRates() {
    const box = $("ratesList");
    const active = document.activeElement;
    if (active && box.contains(active)) return; // don't clobber while typing
    box.innerHTML = "";
    CURRENCIES.forEach(([code, name]) => {
      const lab = document.createElement("label"); lab.title = name;
      const s = document.createElement("span"); s.textContent = code;
      const i = document.createElement("input"); i.type = "text"; i.inputMode = "decimal"; i.value = String(state.rates[code]); i.setAttribute("aria-label", code + " rate per USD");
      if (code === "USD") i.readOnly = true;
      i.addEventListener("change", () => { const v = num(i.value); if (v > 0) state.rates[code] = v; save(); i.value = String(state.rates[code]); renderValues(); renderPins(); });
      lab.append(s, i); box.appendChild(lab);
    });
  }

  // discount
  function renderDiscount() {
    const dd = state.discount;
    $("dPrice").value = dd.price; $("dDisc").value = dd.disc; $("dDisc2").value = dd.disc2; $("dTax").value = dd.tax; $("dCost").value = dd.cost; $("dQty").value = dd.qty;
    const q = $("dQuick"); q.innerHTML = "";
    [5, 10, 15, 20, 25, 30, 40, 50, 70].forEach((p) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = "-" + p + "%";
      b.setAttribute("aria-checked", String(num(dd.disc) === p));
      b.addEventListener("click", () => { dd.disc = String(p); save(); renderDiscount(); });
      q.appendChild(b);
    });
    renderDiscountResult();
  }
  function discountCalc() {
    const dd = state.discount;
    const price = Math.max(0, num(dd.price));
    const d1 = clamp(num(dd.disc), 0, 100), d2 = clamp(num(dd.disc2), 0, 100);
    const tax = Math.max(0, num(dd.tax));
    const qty = Math.max(1, Math.round(num(dd.qty) || 1));
    const after = price * (1 - d1 / 100) * (1 - d2 / 100);
    const taxAmt = after * tax / 100;
    const final = after + taxAmt;
    const cost = num(dd.cost);
    return { price, after, save: price - after, taxAmt, final, qty, total: final * qty, cost, margin: cost > 0 && after > 0 ? ((after - cost) / after) * 100 : null, markup: cost > 0 ? ((after - cost) / cost) * 100 : null };
  }
  const money = (n) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function renderDiscountResult() {
    const r = discountCalc();
    $("dFinal").textContent = money(r.final);
    $("dSave").textContent = money(r.save) + (r.price ? " (" + ((r.save / r.price) * 100).toFixed(1) + "%)" : "");
    $("dAfter").textContent = money(r.after);
    $("dTaxAmt").textContent = money(r.taxAmt);
    $("dUnit").textContent = money(r.final);
    $("dTotal").textContent = money(r.total) + " × " + r.qty;
    $("dMargin").textContent = r.margin == null ? "–" : r.margin.toFixed(1) + "%";
    $("dMarkup").textContent = r.markup == null ? "–" : r.markup.toFixed(1) + "%";
  }
  function discountSummary() {
    const r = discountCalc(); const dd = state.discount;
    return ["UnitSwift · Discount calculation", "Original price: " + money(r.price), "Discount: " + (num(dd.disc) || 0) + "%" + (num(dd.disc2) ? " + " + num(dd.disc2) + "%" : ""),
      "Savings: " + money(r.save), "Price after discount: " + money(r.after), "Tax (" + (num(dd.tax) || 0) + "%): " + money(r.taxAmt), "You pay: " + money(r.final),
      "Quantity " + r.qty + " total: " + money(r.total)].join("\n");
  }

  // pins
  function pinKey(p) { return [p.cat, p.from, p.to, p.ingredient || ""].join("|"); }
  function currentPin() {
    const c = curCat(); const s = sel(c.id);
    return { cat: c.id, from: s.from, to: s.to, ingredient: c.id === "cooking" ? state.ingredient : "" };
  }
  function renderPinBtn() {
    const k = pinKey(currentPin());
    const on = state.pins.some((p) => pinKey(p) === k);
    $("pinBtn").textContent = on ? "★ Pinned" : "☆ Pin";
    $("pinBtn").setAttribute("aria-pressed", String(on));
  }
  function renderPins() {
    const box = $("pins"); box.innerHTML = "";
    $("pinsCount").textContent = state.pins.length + " pinned" + (!isPro() ? " · " + state.pins.length + "/" + FREE_PINS + " free" : "");
    if (!state.pins.length) { const s = document.createElement("span"); s.className = "muted small"; s.textContent = "Pin a conversion with ☆ to keep it here."; box.appendChild(s); return; }
    state.pins.forEach((p, i) => {
      const c = catById(p.cat);
      const b = document.createElement("div"); b.className = "pin"; b.setAttribute("role", "button"); b.tabIndex = 0;
      const sm = document.createElement("small"); sm.textContent = c.icon + " " + shortUnit(p.cat, p.from) + " → " + shortUnit(p.cat, p.to);
      const v = document.createElement("b");
      const val = p.cat === "sizes" && p.from === "cloth:letter" ? "M" : 1;
      const r = locked(c) ? null : convert(p.cat, p.from, p.to, val);
      v.textContent = locked(c) ? "Pro" : "1 = " + (typeof r === "string" ? r : fmtNum(r, p.cat));
      const x = document.createElement("button"); x.type = "button"; x.className = "unpin"; x.textContent = "✕"; x.setAttribute("aria-label", "Unpin");
      x.addEventListener("click", (e) => { e.stopPropagation(); state.pins.splice(i, 1); save(); renderPins(); renderPinBtn(); });
      const open = () => {
        if (locked(c)) return openPaywall(c.name + " converter");
        state.cat = p.cat; state.sel[p.cat] = { from: p.from, to: p.to }; if (p.ingredient) state.ingredient = p.ingredient;
        activeSide = "from"; save(); renderAll();
      };
      b.addEventListener("click", open);
      b.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });
      b.append(sm, v, x); box.appendChild(b);
    });
  }

  // history
  let histTimer = 0;
  function scheduleHistory() {
    clearTimeout(histTimer);
    histTimer = setTimeout(addHistory, 1400);
  }
  function addHistory() {
    const c = curCat();
    let entry;
    if (c.id === "discount") {
      const r = discountCalc();
      entry = { cat: c.id, text: "Price " + money(r.price) + " −" + (num(state.discount.disc) || 0) + "% → " + money(r.final) };
    } else {
      const s = sel(c.id);
      const r = computeSides();
      const fromShown = activeSide === "from" ? valueStr(c.id) : fmtNum(r.fromNum, c.id);
      const toShown = activeSide === "from" ? (typeof r.toVal === "string" ? r.toVal : fmtNum(r.toVal, c.id)) : valueStr(c.id);
      const fShown = /^-?\d*\.\d{7,}$/.test(String(fromShown)) ? fmtNum(Number(fromShown), c.id) : fromShown;
      const tShown = /^-?\d*\.\d{7,}$/.test(String(toShown)) ? fmtNum(Number(toShown), c.id) : toShown;
      entry = { cat: c.id, from: s.from, to: s.to, value: fromShown, ingredient: state.ingredient, text: fShown + " " + shortUnit(c.id, s.from) + " = " + tShown + " " + shortUnit(c.id, s.to) };
    }
    if (state.history[0] && state.history[0].text === entry.text) return;
    entry.ts = Date.now();
    state.history.unshift(entry);
    const limit = isPro() ? 100 : FREE_HISTORY;
    state.history = state.history.slice(0, limit);
    save(); renderHistory();
  }
  function renderHistory() {
    const ul = $("history"); ul.innerHTML = "";
    if (!state.history.length) { ul.innerHTML = '<li class="empty">No conversions yet.</li>'; return; }
    state.history.forEach((h) => {
      const li = document.createElement("li");
      const s = document.createElement("span"); s.textContent = catById(h.cat).icon + " " + h.text;
      const t = document.createElement("small"); t.textContent = new Date(h.ts).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
      li.append(s, t);
      li.addEventListener("click", () => {
        const c = catById(h.cat);
        if (locked(c)) return openPaywall(c.name + " converter");
        state.cat = h.cat;
        if (h.from) { state.sel[h.cat] = { from: h.from, to: h.to }; state.values[h.cat] = String(h.value).replace(/,/g, ""); if (h.ingredient) state.ingredient = h.ingredient; }
        activeSide = "from"; save(); renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      ul.appendChild(li);
    });
  }

  // themes
  function renderThemes() {
    const g = $("themeGrid"); g.innerHTML = "";
    THEMES.forEach((t) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "theme-swatch"; b.setAttribute("aria-pressed", String(t.id === state.theme));
      const i = document.createElement("i"); i.style.background = "linear-gradient(135deg," + t.c[0] + " 0 50%," + t.c[1] + " 50% 75%," + t.c[2] + " 75%)";
      b.appendChild(i);
      const s = document.createElement("span"); s.textContent = t.name; b.appendChild(s);
      if (t.pro && !isPro()) { const p = document.createElement("span"); p.className = "pro-badge"; p.textContent = "PRO"; b.appendChild(p); }
      if (t.friend) { b.classList.add("friend-swatch"); const p = document.createElement("span"); p.className = "pro-badge"; p.textContent = friendPack ? "FRIEND" : "🎁"; b.appendChild(p); }
      b.addEventListener("click", () => { if (t.friend && !friendPack) { toast("Friend Pack theme: share an invite or redeem a friend code to unlock."); return; } if (t.pro && !isPro()) return openPaywall(t.name + " theme"); applyTheme(t.id); renderThemes(); });
      g.appendChild(b);
    });
  }
  function applyTheme(id) {
    const t = THEMES.find((x) => x.id === id) || THEMES[0];
    if ((t.pro && !isPro()) || (t.friend && !friendPack)) id = "amber";
    state.theme = id; save();
    if (id === "amber") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", id);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", (THEMES.find((x) => x.id === id) || THEMES[0]).c[2]);
  }
  function renderAll() { renderCats(); renderConverter(); renderPins(); renderHistory(); renderThemes(); }

  // helpers
  let toastTimer = 0;
  function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200); }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); toast("Copied"); return; } catch (e) {}
    try { const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); toast("Copied"); } catch (e) { toast("Copy isn't available here"); }
  }
  function openModal(id) { $(id).hidden = false; }
  function closeModal(id) { $(id).hidden = true; }

  // monetization
  const SLUG = "unit-swift";
  function buildMonetizationUI() {
    $("proModal").querySelector(".modal").innerHTML = '<div class="modal-head"><h3 id="proTitle">UnitSwift Pro</h3><button class="icon-btn" type="button" data-close="proModal" aria-label="Close">✕</button></div>' +
      '<p class="pay-lead" id="payLead">Unlock every category, theme and unlimited pins.</p>' +
      '<ul class="pro-list">' +
      '<li><span>🧰</span><div><b>All ' + CATS.length + ' categories</b><small>Adds Data Storage, Time &amp; Zones and Clothing &amp; Shoes</small></div></li>' +
      '<li><span>📌</span><div><b>Unlimited pinned quick widgets</b><small>Free tier pins up to ' + FREE_PINS + '</small></div></li>' +
      '<li><span>🕘</span><div><b>Full calculation history</b><small>Up to 100 entries instead of ' + FREE_HISTORY + '</small></div></li>' +
      '<li><span>🎨</span><div><b>All 9 color themes</b><small>Free tier includes 3 themes</small></div></li>' +
      '<li><span>🚫</span><div><b>No ads</b><small>A clean converter screen</small></div></li>' +
      '</ul>' +
      '<div class="plans" role="radiogroup" aria-label="Plan">' +
      '<button type="button" class="plan" data-plan="monthly" role="radio" aria-checked="false"><b>Monthly</b><span class="price">$2.99</span><small>per month</small></button>' +
      '<button type="button" class="plan best" data-plan="yearly" role="radio" aria-checked="true"><em>Best Value</em><b>Yearly</b><span class="price">$14.99</span><small>per year</small></button>' +
      '<button type="button" class="plan" data-plan="lifetime" role="radio" aria-checked="false"><b>Lifetime</b><span class="price">$29.99</span><small>one-time</small></button>' +
      '</div>' +
      '<button class="btn btn-primary pay-cta" id="payCta" type="button">Continue with Yearly</button>' +
      '<div class="pay-links"><button class="link-btn" id="restoreBtn" type="button">Restore Purchases</button></div>' +
      '<div class="demo-box"><label class="switch"><input type="checkbox" id="demoPro"><span></span> Demo Mode on Web: Toggle Pro Preview</label><small class="muted">Preview only — no billing, no purchase.</small></div>' +
      '<p class="pay-legal muted"><a href="../../' + SLUG + '/privacy/">Privacy Policy</a> · <a href="../../' + SLUG + '/terms/">Terms</a></p>';
    $("proModal").querySelector("[data-close]").addEventListener("click", () => closeModal("proModal"));
    const ad = document.createElement("div"); ad.className = "ad-slot"; ad.id = "adSlot";
    ad.innerHTML = '<span>Ad Space — Free Tier · Remove with Pro</span><button type="button" class="link-btn" id="adRemove">Go Pro</button>';
    document.body.appendChild(ad);
    const info = document.createElement("section"); info.className = "card info-card"; info.id = "settingsInfo";
    info.innerHTML = '<h3>Settings &amp; info</h3>' +
      '<div class="info-row"><span>Plan</span><b id="planLabel">Free</b></div>' +
      '<div class="info-actions"><button class="btn" id="infoPro" type="button">UnitSwift Pro</button><button class="btn" id="infoRestore" type="button">Restore Purchases</button></div>' +
      '<p class="info-links"><a href="../../' + SLUG + '/privacy/">Privacy Policy</a> · <a href="../../' + SLUG + '/terms/">Terms</a> · <a href="mailto:jonidge@yahoo.com">jonidge@yahoo.com</a></p>' +
      '<p class="muted small">UnitSwift by Jonidge · An offline calculator. Currency values use editable reference rates, not live market rates, and are not financial advice.</p>';
    document.querySelector(".side").appendChild(info);
  }
  let selectedPlan = "yearly";
  function openPaywall(reason) { $("payLead").textContent = reason ? reason + " is part of UnitSwift Pro." : "Unlock every category, theme and unlimited pins."; $("demoPro").checked = isPro(); openModal("proModal"); }
  function setPro(on, source) {
    state.pro = !!on;
    if (!state.pro && locked(curCat())) state.cat = "length";
    save(); applyTheme(state.theme); applyProUI();
    window.dispatchEvent(new CustomEvent("jonidge:prochange", { detail: { pro: state.pro, source: source || "app" } }));
  }
  function applyProUI() {
    const pro = isPro();
    $("adSlot").hidden = pro;
    document.body.classList.toggle("has-ad", !pro);
    $("planLabel").textContent = pro ? "Pro (preview)" : "Free";
    $("proBtn").textContent = pro ? "Pro ✓" : "Pro";
    const dp = $("demoPro"); if (dp) dp.checked = pro;
    renderAll();
  }
  function restore() {
    let stored = false;
    try { stored = !!JSON.parse(localStorage.getItem(KEY) || "{}").pro; } catch (e) {}
    if (stored || isPro()) { setPro(true, "restore"); toast("Pro preview restored"); }
    else toast("No previous purchase found on this device (demo)");
  }

  // keypad
  function press(k) {
    const c = curCat();
    if (c.id === "discount") return;
    let s = valueStr(c.id);
    const letter = c.id === "sizes" && sel(c.id).from === "cloth:letter" && activeSide === "from";
    if (k === "clear") s = "0";
    else if (k === "back") s = s.length > 1 ? s.slice(0, -1) : "0";
    else if (k === "sign") s = s.startsWith("-") ? s.slice(1) : (s === "0" ? s : "-" + s);
    else if (k === ".") { if (!s.includes(".")) s += "."; }
    else if (k === "copy") { copyText($("toValue").textContent); return; }
    else {
      if (letter && /[0-9]/.test(k)) { /* allow numeric index */ }
      if (s === "0") s = k; else if (s === "-0") s = "-" + k; else if (s.replace(/[^0-9]/g, "").length < 15) s += k;
    }
    state.values[c.id] = s;
    save(); renderValues(); scheduleHistory();
  }

  function bind() {
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) closeModal(m.id); }));
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-close]"); if (b) closeModal(b.dataset.close); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") document.querySelectorAll(".modal-backdrop").forEach((m) => { if (!m.hidden) closeModal(m.id); });
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (/INPUT|SELECT|TEXTAREA/.test(tag)) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "." || e.key === ",") press(".");
      else if (e.key === "Backspace") press("back");
      else if (e.key === "Delete") press("clear");
    });
    $("keypad").addEventListener("click", (e) => { const b = e.target.closest("button[data-k]"); if (b) press(b.dataset.k); });
    $("fromBox").addEventListener("click", (e) => { if (e.target.tagName === "SELECT") return; if (activeSide !== "from") { const r = computeSides(); state.values[state.cat] = String(Math.round(r.fromNum * 1e10) / 1e10); activeSide = "from"; renderConverter(); } });
    $("toBox").addEventListener("click", (e) => { if (e.target.tagName === "SELECT") return; if (activeSide !== "to") { const r = computeSides(); state.values[state.cat] = typeof r.toVal === "string" ? r.toVal : String(Math.round(r.toVal * 1e10) / 1e10); activeSide = "to"; renderConverter(); } });
    $("fromUnit").addEventListener("change", (e) => { sel(state.cat).from = e.target.value; activeSide = "from"; save(); renderConverter(); scheduleHistory(); });
    $("toUnit").addEventListener("change", (e) => { sel(state.cat).to = e.target.value; save(); renderConverter(); scheduleHistory(); });
    $("swapBtn").addEventListener("click", () => {
      const s = sel(state.cat);
      const r = computeSides();
      const t = s.from; s.from = s.to; s.to = t;
      // keep the displayed result as the new input
      const shown = activeSide === "from" ? r.toVal : r.fromNum;
      state.values[state.cat] = typeof shown === "string" ? shown : String(Math.round(shown * 1e10) / 1e10);
      activeSide = "from";
      save(); renderConverter(); scheduleHistory();
    });
    $("ingredient").addEventListener("change", (e) => { state.ingredient = e.target.value; save(); renderConverter(); scheduleHistory(); });
    $("pinBtn").addEventListener("click", () => {
      const p = currentPin(); const k = pinKey(p);
      const i = state.pins.findIndex((x) => pinKey(x) === k);
      if (i >= 0) { state.pins.splice(i, 1); toast("Unpinned"); }
      else {
        if (!isPro() && state.pins.length >= FREE_PINS) return openPaywall("Unlimited pinned widgets");
        state.pins.push(p); toast("Pinned to quick widgets");
      }
      save(); renderPins(); renderPinBtn();
    });
    $("ratesReset").addEventListener("click", () => { state.rates = defaultRates(); save(); renderRates(); renderValues(); renderPins(); toast("Reference rates reset"); });
    ["dPrice", "dDisc", "dDisc2", "dTax", "dCost", "dQty"].forEach((id) => {
      const key = { dPrice: "price", dDisc: "disc", dDisc2: "disc2", dTax: "tax", dCost: "cost", dQty: "qty" }[id];
      $(id).addEventListener("input", (e) => { state.discount[key] = e.target.value; save(); renderDiscountResult(); scheduleHistory(); });
    });
    $("dCopy").addEventListener("click", () => copyText(discountSummary()));
    $("histClear").addEventListener("click", () => { state.history = []; save(); renderHistory(); });
    $("themeBtn").addEventListener("click", () => { renderThemes(); openModal("themeModal"); });
    $("proBtn").addEventListener("click", () => openPaywall());
    document.querySelectorAll(".plan").forEach((p) => p.addEventListener("click", () => {
      selectedPlan = p.dataset.plan;
      document.querySelectorAll(".plan").forEach((x) => x.setAttribute("aria-checked", String(x === p)));
      $("payCta").textContent = "Continue with " + p.querySelector("b").textContent;
    }));
    $("payCta").addEventListener("click", () => window.JonidgeMonetization.purchase(selectedPlan));
    $("restoreBtn").addEventListener("click", restore);
    $("infoRestore").addEventListener("click", restore);
    $("infoPro").addEventListener("click", () => openPaywall());
    $("adRemove").addEventListener("click", () => openPaywall("Removing ads"));
    $("demoPro").addEventListener("change", (e) => { setPro(e.target.checked, "demo"); toast(e.target.checked ? "Pro preview ON" : "Pro preview OFF — Free tier"); });
  }

  buildMonetizationUI();
  bind();
  applyTheme(state.theme);
  applyProUI();
  setInterval(() => { if (state.cat === "time") renderValues(); }, 30000);

  window.JonidgeMonetization = {
    app: SLUG, isPro,
    setProPreview: (on) => setPro(!!on, "hook"),
    purchase: (plan) => {
      window.dispatchEvent(new CustomEvent("jonidge:purchase", { detail: { app: SLUG, plan } }));
      toast("Demo mode: purchases aren't active on the web. Use the Pro Preview switch to try Pro.");
      return Promise.resolve({ ok: false, demo: true, plan });
    },
    restorePurchases: () => { restore(); return Promise.resolve({ pro: isPro(), demo: true }); },
    showPaywall: () => openPaywall(),
    adSlot: () => $("adSlot"),
  };
  window.UnitSwift = { getState: () => state, convert, discountCalc,
    counts: () => ({ categories: CATS.length, currencies: CURRENCIES.length, ingredients: INGREDIENTS.length, themes: THEMES.filter((t) => !t.friend).length, friendThemes: THEMES.filter((t) => t.friend).length }),
    api: { $, state: () => state, save, isPro, openPaywall, toast, CATS, CURRENCIES, INGREDIENTS, THEMES, convert, fmtNum, unitsFor, sel, renderAll, applyTheme, num,
      friendPack: () => friendPack, setFriendPack: (on) => { friendPack = !!on; try { localStorage.setItem(FRIEND_KEY, friendPack ? "1" : "0"); } catch (e) {} renderThemes(); } }
  };
})();

// Offline support: cache the app shell (relative paths, works under any subfolder)
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
