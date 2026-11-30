/* The World screen's map: a flat, hand-illustrated-style chart of the invented land of Windmere (pure art, no game logic).
 * Six provinces on one island plus the Storm Isles offshore, a river, landmarks, a dotted travel route in unlock order,
 * fog over locked provinces. Pin positions are in the 360x400 map box. */
(function (root) {
  'use strict';
  var VW = 360, VH = 400;
  // unlock order: coast -> desert -> alps -> storm -> city -> arctic
  var PINS = { coast: [74, 252], desert: [188, 306], alps: [132, 158], storm: [54, 94], city: [268, 136], arctic: [190, 48] };
  var TINT = { coast: '#A5E48F', desert: '#F8D88F', alps: '#C9D8EA', city: '#D8C8FF', arctic: '#EAF8FF', storm: '#86D9B0' };
  var POLY = {   // loose province territories (clipped to the coastline); shared edges make the borders
    arctic: [[40, -10], [380, -10], [380, 86], [300, 84], [236, 92], [150, 85], [70, 96]],
    city: [[300, 84], [380, 84], [380, 232], [286, 236], [236, 202], [240, 150], [236, 92]],
    alps: [[70, 96], [150, 85], [236, 92], [240, 150], [236, 202], [200, 216], [120, 206], [80, 190], [50, 140]],
    coast: [[30, 150], [80, 190], [120, 206], [150, 252], [140, 300], [100, 372], [-10, 372], [-10, 150]],
    desert: [[120, 206], [200, 216], [236, 202], [286, 236], [380, 232], [380, 410], [100, 410], [140, 300], [150, 252]]
  };
  var LAND = [[150, 26], [210, 20], [252, 44], [256, 84], [300, 96], [326, 112], [304, 136], [330, 166], [346, 202], [338, 244], [322, 276], [292, 322], [240, 344], [206, 354], [188, 338], [160, 358], [108, 344], [66, 316], [44, 292], [30, 262], [44, 236], [58, 212], [86, 186], [82, 140], [102, 100], [120, 60]];
  var ISLES = [[50, 92, 21, 3], [86, 62, 12, 5], [28, 134, 13, 7], [84, 122, 9, 9], [20, 62, 8, 11]];

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function f(n) { return n.toFixed(1); }
  function smooth(p) {   // closed Catmull-Rom -> cubic bezier
    var n = p.length, d = 'M' + f(p[0][0]) + ',' + f(p[0][1]);
    for (var i = 0; i < n; i++) {
      var a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
      d += ' C' + f(b[0] + (c[0] - a[0]) / 6) + ',' + f(b[1] + (c[1] - a[1]) / 6) + ' ' + f(c[0] - (e[0] - b[0]) / 6) + ',' + f(c[1] - (e[1] - b[1]) / 6) + ' ' + f(c[0]) + ',' + f(c[1]);
    }
    return d + 'Z';
  }
  function blob(cx, cy, r, seed) { var R = rng(seed), pts = []; for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2, rr = r * (0.75 + R() * 0.4); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.82]); } return smooth(pts); }
  function poly(pts) { return pts.map(function (q) { return q[0] + ',' + q[1]; }).join(' '); }
  function mark(box, n, seed, fn) { var R = rng(seed), s = ''; for (var i = 0; i < n; i++) s += fn(box[0] + R() * (box[2] - box[0]), box[1] + R() * (box[3] - box[1]), R()); return s; }
  function tri(x, y, w, h, fill, snow) {
    return '<path d="M' + f(x - w / 2) + ',' + f(y) + ' L' + f(x) + ',' + f(y - h) + ' L' + f(x + w / 2) + ',' + f(y) + 'Z" fill="' + fill + '"/><path d="M' + f(x) + ',' + f(y - h) + ' L' + f(x + w / 2) + ',' + f(y) + ' L' + f(x + w * 0.08) + ',' + f(y) + 'Z" fill="rgba(40,60,110,.12)"/>' +
      (snow ? '<path d="M' + f(x - w * 0.17) + ',' + f(y - h * 0.66) + ' L' + f(x) + ',' + f(y - h) + ' L' + f(x + w * 0.17) + ',' + f(y - h * 0.66) + ' L' + f(x + w * 0.06) + ',' + f(y - h * 0.72) + ' L' + f(x - w * 0.02) + ',' + f(y - h * 0.62) + ' L' + f(x - w * 0.09) + ',' + f(y - h * 0.7) + 'Z" fill="#fff"/>' : '');
  }
  function cloud(x, y, s, op) { return '<g opacity="' + op + '" fill="#fff"><circle cx="' + x + '" cy="' + y + '" r="' + 11 * s + '"/><circle cx="' + (x - 12 * s) + '" cy="' + (y + 4 * s) + '" r="' + 8 * s + '"/><circle cx="' + (x + 13 * s) + '" cy="' + (y + 4 * s) + '" r="' + 9 * s + '"/><rect x="' + (x - 20 * s) + '" y="' + (y + 4 * s) + '" width="' + 42 * s + '" height="' + 8 * s + '" rx="' + 4 * s + '"/></g>'; }

  /** world = Store.worldView(); unlocked(id) tells which provinces are open. */
  function svg(unlocked) {
    var land = smooth(LAND), s = '', i, R, id;
    var order = ['coast', 'desert', 'alps', 'storm', 'city', 'arctic'];
    s += '<svg viewBox="0 0 ' + VW + ' ' + VH + '" class="wmap-svg" role="img" aria-label="Map of Windmere"><defs>' +
      '<linearGradient id="wmSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9E6FF"/><stop offset="1" stop-color="#5FC1F1"/></linearGradient>' +
      '<linearGradient id="wmFog" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F8FF" stop-opacity=".6"/><stop offset="1" stop-color="#DCE6F5" stop-opacity=".5"/></linearGradient>' +
      '<clipPath id="wmLand"><path d="' + land + '"/></clipPath><clipPath id="wmFrame"><rect width="' + VW + '" height="' + VH + '" rx="22"/></clipPath></defs><g clip-path="url(#wmFrame)">' +
      '<rect width="' + VW + '" height="' + VH + '" fill="url(#wmSea)"/>';
    // sea texture: wave dashes and sparkles
    s += '<g class="waves" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2" opacity=".55">' + mark([4, 4, 356, 396], 70, 21, function (x, y) { return '<path d="M' + f(x) + ',' + f(y) + ' q4,-4 8,0 t8,0"/>'; }) + '</g>';
    s += '<g fill="#fff" opacity=".7">' + mark([6, 6, 354, 394], 18, 8, function (x, y, r) { return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(0.8 + r * 1.2) + '"/>'; }) + '</g>';
    // shallow water + foam around the coastlines
    s += '<path d="' + land + '" fill="none" stroke="#CDF6FF" stroke-width="24" stroke-linejoin="round" opacity=".5"/><path d="' + land + '" fill="none" stroke="#fff" stroke-width="11" stroke-linejoin="round" opacity=".7"/>';
    ISLES.forEach(function (o) { s += '<path d="' + blob(o[0], o[1], o[2] + 9, o[3]) + '" fill="#CDF6FF" opacity=".55"/>'; });
    // Storm Isles
    ISLES.forEach(function (o) { s += '<path d="' + blob(o[0], o[1], o[2] + 2.5, o[3]) + '" fill="#F6E3B0"/><path d="' + blob(o[0], o[1], o[2], o[3]) + '" fill="' + TINT.storm + '"/>'; });
    s += '<g stroke="#6B4A2B" stroke-width="2.5" stroke-linecap="round" fill="none"><path d="M86,66 q2,-10 -2,-16"/><path d="M82,126 q2,-9 -1,-14"/></g><g fill="#3BA06B"><circle cx="84" cy="48" r="5"/><circle cx="80" cy="111" r="4.5"/></g>';
    // mainland: sand rim, grass, provinces, texture
    s += '<path d="' + land + '" fill="#F6E3B0" stroke="#F6E3B0" stroke-width="7" stroke-linejoin="round"/><path d="' + land + '" fill="#BFE8A0"/>';
    s += '<g clip-path="url(#wmLand)">';
    ['coast', 'desert', 'alps', 'city', 'arctic'].forEach(function (k) {
      var un = unlocked(k);
      s += '<polygon points="' + poly(POLY[k]) + '" fill="' + TINT[k] + '" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 5" stroke-linejoin="round" class="prov' + (un ? '' : ' locked') + '" data-prov="' + k + '"/>';
    });
    // texture per province
    s += '<g opacity=".55" fill="#4E8F4B">' + mark([20, 190, 130, 345], 26, 33, function (x, y) { return '<path d="M' + f(x) + ',' + f(y) + ' l2,-5 l2,5 z"/>'; }) + '</g>';                                                  // coast grass tufts
    s += '<g>' + mark([22, 195, 125, 330], 11, 41, function (x, y, r) { return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(4 + r * 3) + '" fill="#58B15A"/><circle cx="' + f(x - 1) + '" cy="' + f(y - 1.5) + '" r="' + f(2 + r * 2) + '" fill="#79CD72"/>'; }) + '</g>';
    s += '<g fill="none" stroke="#E2B766" stroke-width="2" stroke-linecap="round" opacity=".9">' + mark([160, 250, 335, 345], 15, 17, function (x, y) { return '<path d="M' + f(x) + ',' + f(y) + ' q8,-9 16,0"/>'; }) + '</g>';       // dunes
    s += '<g fill="#fff" opacity=".9">' + mark([60, 4, 280, 80], 26, 5, function (x, y, r) { return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(1 + r * 1.6) + '"/>'; }) + '</g>';                               // arctic snow
    s += '<g fill="#E9B8A0">' + mark([238, 100, 330, 215], 14, 77, function (x, y) { return '<rect x="' + f(x) + '" y="' + f(y) + '" width="5" height="5" rx="1"/>'; }) + '</g>';                                          // city roofs
    // river from the Alps to the Lantern Bay
    s += '<path d="M150,176 C172,196 190,166 214,176 S262,150 300,134" fill="none" stroke="#8FD8F7" stroke-width="6" stroke-linecap="round"/><path d="M150,176 C172,196 190,166 214,176 S262,150 300,134" fill="none" stroke="#C9F0FF" stroke-width="2" stroke-linecap="round"/>';
    s += '</g>';
    // coast line stroke
    s += '<path d="' + land + '" fill="none" stroke="#9A8450" stroke-width="1.4" stroke-linejoin="round" opacity=".55"/>';
    // landmarks
    s += tri(96, 124, 40, 34, '#97A9C6', 1) + tri(170, 122, 46, 40, '#8EA1C0', 1) + tri(188, 160, 36, 28, '#A5B6D0', 1) + tri(92, 168, 34, 26, '#A5B6D0', 1) + tri(205, 108, 26, 20, '#A5B6D0', 1);          // Frostpeak range
    s += '<g><path d="M96,222 l4,-26 l5,0 l4,26z" fill="#fff"/><rect x="98.5" y="206" width="8" height="5" fill="#FF5D73"/><rect x="98" y="190" width="9" height="6" rx="2" fill="#FFD166"/></g>';                     // lighthouse
    s += '<g><path d="M232,326 l22,-22 l22,22z" fill="#E9B968"/><path d="M254,304 l22,22 h-22z" fill="#CF9A4F"/><path d="M286,330 l12,-12 l12,12z" fill="#E9B968"/><rect x="146" y="322" width="6" height="22" fill="#4F9D69"/><rect x="140" y="328" width="6" height="3" fill="#4F9D69"/><rect x="146" y="324" width="12" height="3" fill="#4F9D69"/></g>';   // pyramids + cactus
    s += '<g><rect x="296" y="168" width="10" height="26" fill="#4C4789"/><rect x="309" y="176" width="9" height="18" fill="#6B64B5"/><rect x="284" y="178" width="9" height="16" fill="#6B64B5"/><rect x="298" y="160" width="6" height="8" fill="#4C4789"/><circle cx="301" cy="157" r="2" fill="#FF5D73"/>' +
      '<circle cx="262" cy="108" r="4" fill="#FF5D8F"/><circle cx="276" cy="106" r="4" fill="#FFD166"/><circle cx="290" cy="108" r="4" fill="#7DE2FF"/><path d="M258,102 q18,-6 36,0" fill="none" stroke="#6B64B5" stroke-width="1.2"/></g>';   // city towers + lantern string
    s += '<g><path d="M222,70 a14,12 0 0 1 28,0z" fill="#fff"/><path d="M222,70 a14,12 0 0 1 28,0z" fill="none" stroke="#A5CBE6" stroke-width="1.5"/><rect x="232" y="64" width="8" height="6" rx="3" fill="#7FA9CC"/></g>' +
      '<path d="M132,32 q18,-16 36,-4 t36,-6 t36,2" fill="none" stroke="#7BFFC8" stroke-width="5" stroke-linecap="round" opacity=".7"/><path d="M140,40 q16,-14 32,-4 t34,-6" fill="none" stroke="#C1A6FF" stroke-width="4" stroke-linecap="round" opacity=".6"/>';   // igloo + aurora
    // dotted travel route in unlock order (bright where reachable, dim beyond)
    var P = order.map(function (k) { return PINS[k]; }), bend = [[0, -30], [-40, 10], [-70, 30], [60, 50], [-10, 40]];
    for (i = 0; i < P.length - 1; i++) {
      var a = P[i], b = P[i + 1], mx = (a[0] + b[0]) / 2 + bend[i][0] * 0.6, my = (a[1] + b[1]) / 2 + bend[i][1] * 0.6, d = 'M' + a[0] + ',' + a[1] + ' Q' + f(mx) + ',' + f(my) + ' ' + b[0] + ',' + b[1], open = unlocked(order[i + 1]);
      s += '<g opacity="' + (open ? 1 : 0.5) + '" fill="none" stroke-linecap="round"><path d="' + d + '" stroke="rgba(60,70,120,.35)" stroke-width="6" stroke-dasharray="0.1 9"/><path d="' + d + '" stroke="' + (open ? '#fff' : '#E8EEF8') + '" stroke-width="3.5" stroke-dasharray="0.1 9"/></g>';
    }
    // fog over locked provinces (and the isles)
    ['desert', 'alps', 'city', 'arctic', 'coast'].forEach(function (k) {
      if (unlocked(k)) return;
      s += '<g clip-path="url(#wmLand)"><polygon points="' + poly(POLY[k]) + '" fill="url(#wmFog)"/></g>';
      var c = PINS[k]; s += '<g class="fog">' + cloud(c[0] - 38, c[1] + 18, 1.1, 0.9) + cloud(c[0] + 36, c[1] - 20, 0.9, 0.85) + cloud(c[0] + 8, c[1] + 42, 0.8, 0.8) + '</g>';
    });
    if (!unlocked('storm')) { s += '<path d="' + blob(52, 98, 46, 99) + '" fill="url(#wmFog)"/><g class="fog">' + cloud(34, 96, 1.2, 0.95) + cloud(70, 76, 1, 0.9) + cloud(62, 118, 0.9, 0.9) + '</g>'; }
    else { s += '<g opacity=".95">' + cloud(90, 28, 0.8, 0.85) + '<path d="M96,40 l-5,9 h5 l-4,9 l10,-12 h-6 l4,-6z" fill="#FFD84D"/></g>'; }
    // drifting clouds, compass rose, title ribbon
    s += '<g class="drift">' + cloud(300, 30, 0.9, 0.8) + cloud(300, 372, 1, 0.75) + '</g>';
    s += '<g transform="translate(36 358)"><circle r="19" fill="rgba(255,255,255,.75)" stroke="#6E8FB5" stroke-width="1.5"/><path d="M0,-17 L4,0 L0,17 L-4,0Z" fill="#FF5D73"/><path d="M-17,0 L0,-4 L17,0 L0,4Z" fill="#6E8FB5"/><text y="-22" text-anchor="middle" font-size="10" font-weight="700" fill="#4B6A92">N</text></g>';
    s += '<g transform="translate(18 14)"><path d="M0,0 h116 l-9,15 l9,15 h-116 l9,-15z" fill="#FFF7DC" stroke="#C79A4B" stroke-width="2"/><text x="58" y="21" text-anchor="middle" font-size="17" font-weight="700" fill="#7A4E1D" letter-spacing=".5">Windmere</text></g>';
    s += '</g></svg>';
    return s;
  }
  root.KCWorldMap = { svg: svg, PINS: PINS, VW: VW, VH: VH };
})(this);
