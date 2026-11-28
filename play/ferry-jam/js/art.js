/* Harbor art v6: "fjord poster" style. One top-down camera (light from the top-left, every
   shadow falls down-right), flat fills with a single shade band and a thin ink outline.
   Pebble cars, camper vans and double-ended car ferries. All drawn in code (SVG). */
(function (root) {
  'use strict';

  var INK = '#1F2B3D', CREAM = '#FFF6E6', SLATE = '#56606F';
  /* keys stay stable (saves, levels); tones and names are our own */
  var PALETTE = {
    red:    { body: '#EE6A4D', dark: '#B9442C', light: '#F7A08A', name: 'Coral' },
    blue:   { body: '#6F7FE8', dark: '#4352B8', light: '#A9B3F4', name: 'Iris' },
    yellow: { body: '#E8B33A', dark: '#B07F12', light: '#F4D584', name: 'Mustard' },
    green:  { body: '#3FB38A', dark: '#24805F', light: '#8DD9BC', name: 'Mint' },
    orange: { body: '#B65BB0', dark: '#82337E', light: '#D89AD3', name: 'Plum' }
  };
  var NAMES = Object.keys(PALETTE);
  function pal(c) { return PALETTE[c] || PALETTE.red; }

  /* no gradient sprite any more: the v6 look is flat. Kept as an empty hook for callers. */
  function spriteDefs() { return '<svg id="fj-sprite" width="0" height="0" style="position:absolute" aria-hidden="true"></svg>'; }

  function rr(x, y, w, h, r, fill, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '"' + (extra || '') + '/>';
  }
  var SH = { x: 5, y: 7, color: '#0D2A3A', op: 0.26 };
  function shadowUse(d) { return '<path d="' + d + '" transform="translate(' + SH.x + ',' + SH.y + ')" fill="' + SH.color + '" opacity="' + SH.op + '"/>'; }

  /* ---------- vehicles (drawn facing north, then rotated) ---------- */
  function kindOf(car) {
    if ((car.len || 1) >= 2) return 'van';
    var n = 0, s = String(car.id || '');
    for (var i = 0; i < s.length; i++) n += s.charCodeAt(i);
    return (n % 2) ? 'wagon' : 'pebble';
  }
  function pebble(c, kind) {
    var p = pal(c), H = kind === 'pebble' ? 136 : 158, s = '';
    var body = 'M50,4 C82,4 94,18 94,' + (H * 0.3) + ' V' + (H * 0.74) + ' C94,' + (H - 8) + ' 80,' + (H - 4) + ' 50,' + (H - 4) +
      ' C20,' + (H - 4) + ' 6,' + (H - 8) + ' 6,' + (H * 0.74) + ' V' + (H * 0.3) + ' C6,18 18,4 50,4 Z';
    /* wheels peek out at the corners */
    [H * 0.2, H * 0.7].forEach(function (y) { s += rr(1, y, 12, H * 0.15, 5, INK) + rr(87, y, 12, H * 0.15, 5, INK); });
    s += '<path d="' + body + '" fill="' + p.body + '" stroke="' + INK + '" stroke-width="3"/>';
    /* shade band on the right and the tail (light from the top-left) */
    s += '<path d="M80,14 C90,22 92,34 92,' + (H * 0.3) + ' V' + (H * 0.74) + ' C92,' + (H - 10) + ' 80,' + (H - 6) + ' 50,' + (H - 6) + ' C40,' + (H - 6) + ' 30,' + (H - 7) + ' 22,' + (H - 9) + ' C60,' + (H - 14) + ' 82,' + (H - 30) + ' 80,14 Z" fill="' + p.dark + '" opacity=".55"/>';
    /* windscreen, cream roof, rear window */
    var ws = H * 0.24, re = H * (kind === 'pebble' ? 0.66 : 0.7);
    s += '<path d="M20,' + (ws + 12) + ' C30,' + (ws - 2) + ' 70,' + (ws - 2) + ' 80,' + (ws + 12) + ' L76,' + (ws + 22) + ' C64,' + (ws + 16) + ' 36,' + (ws + 16) + ' 24,' + (ws + 22) + ' Z" fill="' + INK + '" opacity=".82"/>';
    s += rr(24, ws + 24, 52, re - ws - 30, 16, CREAM, ' stroke="' + INK + '" stroke-width="2"');
    if (kind === 'wagon') {
      s += '<path d="M34,' + (ws + 32) + ' V' + (re - 14) + ' M50,' + (ws + 32) + ' V' + (re - 14) + ' M66,' + (ws + 32) + ' V' + (re - 14) + '" stroke="' + SLATE + '" stroke-width="3" stroke-linecap="round"/>';
    } else {
      s += rr(44, ws + 30, 12, re - ws - 42, 6, p.body);
    }
    s += '<path d="M26,' + (re + 2) + ' C38,' + (re + 8) + ' 62,' + (re + 8) + ' 74,' + (re + 2) + ' L72,' + (re + 12) + ' C60,' + (re + 16) + ' 40,' + (re + 16) + ' 28,' + (re + 12) + ' Z" fill="' + INK + '" opacity=".7"/>';
    /* round headlights, tail lights, mirrors */
    s += '<circle cx="28" cy="15" r="6" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2"/><circle cx="72" cy="15" r="6" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2"/>';
    s += rr(22, H - 12, 14, 5, 2.5, '#C8322A') + rr(64, H - 12, 14, 5, 2.5, '#C8322A');
    s += '<circle cx="5" cy="' + (ws + 16) + '" r="5" fill="' + p.body + '" stroke="' + INK + '" stroke-width="2"/><circle cx="95" cy="' + (ws + 16) + '" r="5" fill="' + p.body + '" stroke="' + INK + '" stroke-width="2"/>';
    return { w: 100, h: H, svg: s, sil: '<path d="' + body + '"/>' };
  }
  function van(c) {
    var p = pal(c), H = 300, s = '';
    [40, 112, 236].forEach(function (y) { s += rr(1, y, 12, 34, 5, INK) + rr(87, y, 12, 34, 5, INK); });
    var body = 'M22,4 H78 Q94,4 94,22 V284 Q94,296 80,296 H20 Q6,296 6,284 V22 Q6,4 22,4 Z';
    s += '<path d="' + body + '" fill="' + p.body + '" stroke="' + INK + '" stroke-width="3"/>';
    s += '<path d="M84,10 Q92,14 92,24 V282 Q92,294 80,294 H24 Q70,286 84,10 Z" fill="' + p.dark + '" opacity=".5"/>';
    s += '<path d="M14,26 Q50,12 86,26 L82,46 Q50,38 18,46 Z" fill="' + INK + '" opacity=".82"/>';
    /* cream camper roof with a roof box and a skylight */
    s += rr(16, 54, 68, 226, 14, CREAM, ' stroke="' + INK + '" stroke-width="2"');
    s += rr(28, 70, 44, 70, 10, p.body, ' stroke="' + INK + '" stroke-width="2"');
    s += '<path d="M36,84 H64 M36,98 H64 M36,112 H64 M36,126 H64" stroke="' + p.dark + '" stroke-width="2.5" stroke-linecap="round"/>';
    s += rr(34, 168, 32, 32, 6, '#BFD9E6', ' stroke="' + INK + '" stroke-width="2"');
    s += '<circle cx="50" cy="246" r="14" fill="' + INK + '"/><circle cx="50" cy="246" r="6" fill="' + SLATE + '"/>';
    s += '<circle cx="26" cy="15" r="6" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2"/><circle cx="74" cy="15" r="6" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2"/>';
    s += rr(16, 286, 16, 5, 2.5, '#C8322A') + rr(68, 286, 16, 5, 2.5, '#C8322A');
    return { w: 100, h: H, svg: s, sil: '<path d="' + body + '"/>' };
  }

  function wrapCar(inner, dir, cls, noShadow) {
    var rot = { N: 0, E: 90, S: 180, W: 270 }[dir] || 0;
    var horiz = dir === 'E' || dir === 'W';
    var ew = horiz ? inner.h : inner.w, eh = horiz ? inner.w : inner.h;
    var g = 'translate(' + ew / 2 + ',' + eh / 2 + ') rotate(' + rot + ') translate(' + (-inner.w / 2) + ',' + (-inner.h / 2) + ')';
    return '<svg class="' + (cls || 'car-svg') + '" viewBox="-2 -2 ' + (ew + 10) + ' ' + (eh + 10) + '" aria-hidden="true">' +
      (noShadow ? '' : '<g transform="translate(' + SH.x + ',' + SH.y + ')" fill="' + SH.color + '" opacity="' + SH.op + '"><g transform="' + g + '">' + inner.sil + '</g></g>') +
      '<g transform="' + g + '">' + inner.svg + '</g></svg>';
  }
  function carInner(car, kind) {
    if (kind === 'bus') kind = 'van';
    if (kind === 'sedan') kind = 'wagon';
    if (kind === 'mini') kind = 'pebble';
    return kind === 'van' ? van(car.color) : pebble(car.color, kind);
  }
  function carSVG(car, opts) {
    opts = opts || {};
    if (typeof car === 'string') car = { color: car, id: opts.id || 'x' };
    return wrapCar(carInner(car, opts.kind || kindOf(car)), opts.dir || car.dir || 'N', opts.className, opts.noShadow);
  }
  function carShadowSVG(car, opts) {
    opts = opts || {};
    var inner = carInner(car, opts.kind || kindOf(car));
    return '<svg class="car-shadow" viewBox="-2 -2 ' + (inner.w + 10) + ' ' + (inner.h + 10) + '" aria-hidden="true"><g fill="' + SH.color + '" opacity="' + SH.op + '">' + inner.sil + '</g></svg>';
  }

  /* ---------- double-ended car ferry, seen from above (side ramp on the pier side, top) ---------- */
  var FERRY = { vw: 320, vh: 170, deckX0: 84, deckX1: 236, deckY0: 30, deckY1: 128, rampCx: 160, rampW: 58 };
  FERRY.rampX = FERRY.rampCx / FERRY.vw;
  FERRY.rampWf = FERRY.rampW / FERRY.vw;
  FERRY.deckTop = FERRY.deckY0 / FERRY.vh;

  function ferrySlots(capacity) {
    var cap = Math.max(1, Math.min(4, capacity || 1));
    var x0 = FERRY.deckX0 + 6, x1 = FERRY.deckX1 - 6, y0 = 40, y1 = 122, gap = 8;
    var w = Math.min(68, (x1 - x0 - gap * (cap - 1)) / cap);
    var total = w * cap + gap * (cap - 1), start = FERRY.rampCx - total / 2, out = [];
    for (var i = 0; i < cap; i++) {
      var x = start + i * (w + gap);
      out.push({ x: x / FERRY.vw * 100, y: y0 / FERRY.vh * 100, w: w / FERRY.vw * 100, h: (y1 - y0) / FERRY.vh * 100, dir: 'S' });
    }
    return out;
  }
  /* symmetric double-ender: both ends round, no pointed bow */
  var HULL = 'M52,10 H268 C300,10 314,44 314,85 C314,126 300,160 268,160 H52 C20,160 6,126 6,85 C6,44 20,10 52,10 Z';
  var RIM = 'M56,20 H264 C290,20 302,48 302,85 C302,122 290,150 264,150 H56 C30,150 18,122 18,85 C18,48 30,20 56,20 Z';
  function ferryInner(ferry, opts) {
    opts = opts || {};
    var c = PALETTE[ferry.color] ? ferry.color : 'red', p = pal(c), cap = ferry.capacity || 1, s = '';
    if (!opts.noShadow) s += '<path d="' + HULL + '" transform="translate(7,9)" fill="' + SH.color + '" opacity=".3"/>';
    s += '<path d="' + HULL + '" fill="' + p.body + '" stroke="' + INK + '" stroke-width="3.5"/>';
    s += '<path d="M268,14 C296,16 310,46 310,85 C310,124 296,156 268,156 H60 C150,148 296,130 268,14 Z" fill="' + p.dark + '" opacity=".45"/>';
    if (opts.stripe) s += '<path d="' + HULL + '" fill="none" stroke="' + CREAM + '" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round" transform="translate(160,85) scale(.965) translate(-160,-85)"/>';
    s += '<path d="' + RIM + '" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2"/>';
    /* open car deck with painted stalls */
    s += rr(FERRY.deckX0, FERRY.deckY0, FERRY.deckX1 - FERRY.deckX0, FERRY.deckY1 - FERRY.deckY0, 8, SLATE, ' stroke="' + INK + '" stroke-width="2"');
    ferrySlots(cap).forEach(function (sl) {
      var x = sl.x / 100 * FERRY.vw, y = sl.y / 100 * FERRY.vh, w = sl.w / 100 * FERRY.vw, h = sl.h / 100 * FERRY.vh;
      s += rr(x, y, w, h, 10, 'none', ' stroke="' + p.light + '" stroke-width="2.5" stroke-dasharray="7 6"');
    });
    /* side ramp gap in the rim, facing the pier */
    var r0 = FERRY.rampCx - FERRY.rampW / 2;
    s += rr(r0, 8, FERRY.rampW, FERRY.deckY0 - 2, 3, SLATE);
    s += '<path d="M' + (r0 + 10) + ',14 l9,7 9,-7 M' + (r0 + 30) + ',14 l9,7 9,-7" stroke="' + CREAM + '" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    /* a wheelhouse at each end (double-ender) and a passenger strip along the sea side */
    [[30, 54], [268, 54]].forEach(function (q, i) {
      s += rr(q[0] - 10, q[1], 32, 62, 12, CREAM, ' stroke="' + INK + '" stroke-width="2"');
      s += rr(q[0] + (i ? -6 : 14), q[1] + 8, 6, 46, 3, '#2E4660');
    });
    s += rr(96, 134, 128, 18, 9, CREAM, ' stroke="' + INK + '" stroke-width="2"');
    for (var k = 0; k < 7; k++) s += rr(104 + k * 17, 139, 10, 8, 3, '#2E4660');
    /* one round funnel in the ferry colour */
    s += '<circle cx="160" cy="143" r="11" fill="' + p.body + '" stroke="' + INK + '" stroke-width="2.5"/><circle cx="160" cy="143" r="5" fill="' + INK + '"/>';
    /* mooring cleats */
    [[64, 24], [256, 24], [64, 146], [256, 146]].forEach(function (q) { s += rr(q[0] - 5, q[1] - 2.5, 10, 5, 2.5, INK); });
    return s;
  }
  function ferrySVG(ferry, opts) {
    return '<svg class="ferry-svg" viewBox="0 0 ' + FERRY.vw + ' ' + FERRY.vh + '" aria-hidden="true">' + ferryInner(ferry, opts) + '</svg>';
  }
  function nest(svg, x, y, w, h) { return svg.replace('<svg ', '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" '); }
  function loadedFerrySVG(ferry, colors, opts) {
    var s = ferryInner(ferry, opts);
    ferrySlots(ferry.capacity || 1).forEach(function (sl, i) {
      if (!colors || !colors[i]) return;
      s += nest(carSVG({ color: colors[i], id: 'logo' + i }, { dir: 'S', kind: i % 2 ? 'pebble' : 'wagon' }),
        sl.x / 100 * FERRY.vw, sl.y / 100 * FERRY.vh, sl.w / 100 * FERRY.vw, sl.h / 100 * FERRY.vh);
    });
    return '<svg class="ferry-svg" viewBox="0 0 ' + FERRY.vw + ' ' + FERRY.vh + '" aria-hidden="true">' + s + '</svg>';
  }

  /* ---------- tokens, badges ---------- */
  /* harbour token: a brass hexagon with a wave, not a star coin */
  function ticketSVG() {
    return '<svg class="ticket-svg coin-svg" viewBox="0 0 40 40" aria-hidden="true">' +
      '<path d="M20 4 L34 12 V28 L20 36 L6 28 V12 Z" fill="#E2A93B" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M20 8.5 L30.5 14.5 V25.5 L20 31.5 L9.5 25.5 V14.5 Z" fill="#F2C766"/>' +
      '<path d="M11.5 21.5 q2.9-3 5.8 0 t5.8 0 t5.8 0" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="20" cy="14.5" r="2.3" fill="' + INK + '"/></svg>';
  }
  function coinStackSVG(n) {
    n = Math.max(1, Math.min(5, n || 1));
    var s = '<svg class="stack-svg" viewBox="0 0 120 96" aria-hidden="true"><ellipse cx="60" cy="88" rx="50" ry="6" fill="' + INK + '" opacity=".15"/>';
    var piles = [[60, 0]];
    if (n >= 2) piles = [[44, 0], [76, 1]];
    if (n >= 3) piles = [[30, 0], [60, 2], [90, 1]];
    if (n >= 4) piles = [[24, 1], [50, 3], [76, 2], [100, 0]];
    piles.forEach(function (pp) {
      var h = 2 + pp[1] + n;
      for (var i = 0; i < h; i++) {
        var y = 80 - i * 7;
        s += '<path d="M' + (pp[0] - 15) + ' ' + y + ' l7 -5 h16 l7 5 l-7 5 h-16 z" fill="#E2A93B" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>';
      }
    });
    if (n >= 5) s += '<rect x="16" y="44" width="88" height="40" rx="6" fill="#C9673E" stroke="' + INK + '" stroke-width="2.4"/><path d="M16 58 H104" stroke="' + INK + '" stroke-width="2"/><rect x="52" y="52" width="16" height="14" rx="3" fill="#E2A93B" stroke="' + INK + '" stroke-width="2"/>';
    return s + '</svg>';
  }
  function flameSVG() {
    return '<svg class="flame-svg" viewBox="0 0 40 48" aria-hidden="true">' +
      '<path d="M20 3 C25 12 34 17 34 30 C34 40 28 46 20 46 C12 46 6 40 6 30 C6 22 12 18 13 10 C16 16 18 18 19 18 C19 12 18 8 20 3 Z" fill="#EE6A4D" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M20 24 C22 29 27 31 27 36 C27 41 24 44 20 44 C16 44 13 41 13 36 C13 32 16 30 17 27 C18 29 19 29 20 29 Z" fill="#F2C766"/></svg>';
  }
  function lockBadge() {
    return '<svg class="badge-svg" viewBox="0 0 32 32"><rect x="6" y="14" width="20" height="14" rx="3" fill="#F2C766" stroke="' + INK + '" stroke-width="2"/><path d="M10 14 V11 a6 6 0 0 1 12 0 v3" fill="none" stroke="' + INK + '" stroke-width="2.6"/><circle cx="16" cy="21" r="2.2" fill="' + INK + '"/></svg>';
  }
  function keyBadge() {
    return '<svg class="badge-svg" viewBox="0 0 32 32"><circle cx="11" cy="16" r="6.5" fill="#F2C766" stroke="' + INK + '" stroke-width="2"/><circle cx="11" cy="16" r="2.2" fill="' + CREAM + '"/><rect x="16" y="14.2" width="12" height="3.8" rx="1" fill="#F2C766" stroke="' + INK + '" stroke-width="1.6"/><rect x="23" y="17.6" width="2.4" height="4.4" fill="' + INK + '"/><rect x="26.4" y="17.6" width="2.2" height="3.4" fill="' + INK + '"/></svg>';
  }

  /* ---------- quay props, all top-down with the same shadow offset ---------- */
  function crateSVG() {
    /* stacked fish boxes on a pallet */
    return '<svg class="crate-svg" viewBox="0 0 104 104" aria-hidden="true">' + shadowUse('M8,8 H92 V92 H8 Z') +
      '<rect x="8" y="8" width="84" height="84" rx="8" fill="#5C8FA8" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="16" y="16" width="68" height="68" rx="5" fill="#7FB0C6"/>' +
      '<path d="M16,39 H84 M16,61 H84" stroke="' + INK + '" stroke-width="2.4" opacity=".5"/>' +
      '<rect x="38" y="24" width="24" height="8" rx="4" fill="' + INK + '" opacity=".55"/><rect x="38" y="68" width="24" height="8" rx="4" fill="' + INK + '" opacity=".55"/></svg>';
  }
  function coneSVG() {
    return '<svg class="cone-svg" viewBox="0 0 60 60" aria-hidden="true">' + shadowUse('M10,10 H50 V50 H10 Z') +
      '<rect x="10" y="10" width="40" height="40" rx="6" fill="' + INK + '"/>' +
      '<circle cx="30" cy="30" r="15" fill="#EE6A4D" stroke="' + INK + '" stroke-width="2"/><circle cx="30" cy="30" r="9.5" fill="none" stroke="' + CREAM + '" stroke-width="4"/><circle cx="30" cy="30" r="3.5" fill="#B9442C"/></svg>';
  }
  /* fjord pine, seen from above: layered needle stars */
  function pineSVG(flip) {
    function star(r, n, rot) {
      var d = '';
      for (var i = 0; i < n * 2; i++) {
        var a = (i / (n * 2)) * Math.PI * 2 + rot, rad = i % 2 ? r * 0.62 : r;
        d += (i ? 'L' : 'M') + (60 + Math.cos(a) * rad).toFixed(1) + ',' + (60 + Math.sin(a) * rad).toFixed(1);
      }
      return d + 'Z';
    }
    var o = flip ? 0.3 : 0;
    return '<svg class="palm-svg pine-svg" viewBox="0 0 132 132" aria-hidden="true">' +
      '<path d="' + star(50, 9, o) + '" transform="translate(' + (SH.x + 3) + ',' + (SH.y + 4) + ')" fill="' + SH.color + '" opacity="' + SH.op + '"/>' +
      '<path d="' + star(50, 9, o) + '" fill="#2F6B4F" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="' + star(34, 8, o + 0.2) + '" fill="#3F8A63"/>' +
      '<path d="' + star(18, 7, o + 0.4) + '" fill="#62AE7E"/>' +
      '<circle cx="60" cy="60" r="4" fill="#7A5A3A"/></svg>';
  }
  function treeSVG() {
    return '<svg class="palm-svg" viewBox="0 0 110 110" aria-hidden="true">' + shadowUse('M50,10 a40,40 0 1,0 0.1,0 Z') +
      '<circle cx="50" cy="50" r="40" fill="#4E9A6E" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="40" cy="40" r="18" fill="#6CB98A"/><circle cx="62" cy="60" r="12" fill="#3B7D58"/></svg>';
  }
  function flowerBedSVG() {
    /* a granite planter with heather */
    var fl = '', cols = ['#B65BB0', '#D89AD3', CREAM, '#B65BB0', '#8DD9BC'];
    [[22, 20], [40, 28], [58, 18], [76, 26], [96, 20], [30, 34], [66, 34], [88, 34], [110, 28]].forEach(function (s, i) {
      fl += '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="6" fill="#3F8A63"/><circle cx="' + s[0] + '" cy="' + s[1] + '" r="3.4" fill="' + cols[i % cols.length] + '"/>';
    });
    return '<svg class="bed-svg" viewBox="0 0 132 56" aria-hidden="true">' + shadowUse('M6,6 H122 V46 H6 Z') +
      '<rect x="6" y="6" width="116" height="40" rx="10" fill="#A8B0AA" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<rect x="12" y="12" width="104" height="28" rx="7" fill="#5B4636"/>' + fl + '</svg>';
  }
  function rockSVG() {
    var d = 'M14,30 Q12,12 32,10 Q50,4 62,16 Q78,22 72,40 Q66,56 44,54 Q20,56 14,30 Z';
    return '<svg class="rock-svg" viewBox="0 0 90 70" aria-hidden="true">' + shadowUse(d) +
      '<path d="' + d + '" fill="#9AA59E" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<path d="M22,26 Q34,14 52,18 L48,30 Q34,28 22,26 Z" fill="#BCC5BE"/>' +
      '<path d="M44,40 Q54,44 62,36" stroke="' + INK + '" stroke-width="2" fill="none" opacity=".45"/></svg>';
  }
  /* red-ochre boathouse roof, seen from above */
  function boathouseSVG() {
    return '<svg class="boathouse-svg" viewBox="0 0 120 90" aria-hidden="true">' + shadowUse('M8,8 H112 V82 H8 Z') +
      '<rect x="8" y="8" width="104" height="74" rx="4" fill="#A9472F" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<rect x="8" y="45" width="104" height="37" rx="2" fill="#7E3322"/>' +
      '<path d="M8,45 H112" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<path d="M22,8 V45 M36,8 V45 M50,8 V45 M64,8 V45 M78,8 V45 M92,8 V45" stroke="#7E3322" stroke-width="2"/>' +
      '<rect x="84" y="18" width="12" height="12" rx="2" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="1.6"/></svg>';
  }
  function bollardSVG() {
    return '<svg class="bollard-svg" viewBox="0 0 40 40" aria-hidden="true">' + shadowUse('M20,7 a13,13 0 1,0 0.1,0 Z') +
      '<circle cx="20" cy="20" r="13" fill="' + INK + '"/><circle cx="20" cy="20" r="7" fill="#E2A93B"/></svg>';
  }
  function gateSVG() {
    return '<svg class="gate-svg" viewBox="0 0 100 100" aria-hidden="true">' + shadowUse('M6,40 H94 V60 H6 Z') +
      '<rect x="6" y="41" width="88" height="18" rx="9" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<path d="M26,41 V59 M46,41 V59 M66,41 V59 M86,41 V59" stroke="#EE6A4D" stroke-width="8"/>' +
      '<rect x="6" y="41" width="88" height="18" rx="9" fill="none" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<circle cx="12" cy="50" r="11" fill="' + INK + '"/><circle cx="12" cy="50" r="4" fill="#E2A93B"/></svg>';
  }
  function handSVG() {
    return '<svg class="hand-svg" viewBox="0 0 80 90" aria-hidden="true">' +
      '<path d="M28 38 V16 a6 6 0 0 1 12 0 V38" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<path d="M40 36 V30 a6 6 0 0 1 12 0 V38" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<path d="M52 38 V32 a6 6 0 0 1 12 0 V44" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<path d="M18 44 h46 c8 0 14 6 14 14 v8 c0 14-12 22-26 22 h-16 c-16 0-28-8-30-22 v-8 c0-8 6-14 12-14z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2.4"/></svg>';
  }

  /* ---------- logo: a harbour roundel, ring road round the rim, a double-ender at the quay ---------- */
  function logoSVG() {
    var cars = '', i;
    var cols = ['red', 'blue', 'yellow', 'green'];
    for (i = 0; i < 4; i++) {
      var a = -90 + i * 62 - 40;
      var x = 100 + Math.cos(a * Math.PI / 180) * 78, y = 100 + Math.sin(a * Math.PI / 180) * 78;
      cars += '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') rotate(' + (a + 180) + ') translate(-9,-14)">' +
        nest(carSVG({ color: cols[i], id: 'lg' + i }, { dir: 'N', noShadow: true, kind: i % 2 ? 'pebble' : 'wagon' }), 0, 0, 18, 28) + '</g>';
    }
    return '<svg class="logo-mark" viewBox="0 0 200 200" aria-hidden="true">' +
      '<circle cx="100" cy="104" r="96" fill="' + SH.color + '" opacity=".25"/>' +
      '<circle cx="100" cy="100" r="96" fill="' + INK + '"/>' +
      '<circle cx="100" cy="100" r="78" fill="none" stroke="#56606F" stroke-width="26"/>' +
      '<circle cx="100" cy="100" r="78" fill="none" stroke="' + CREAM + '" stroke-width="2.5" stroke-dasharray="8 9"/>' +
      '<circle cx="100" cy="100" r="64" fill="#2B7A99"/>' +
      '<path d="M44,92 q14-8 28 0 t28 0 t28 0 t28 0" fill="none" stroke="#9FD3E0" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M48,140 q13-7 26 0 t26 0 t26 0 t26 0" fill="none" stroke="#9FD3E0" stroke-width="3" stroke-linecap="round" opacity=".6"/>' +
      '<g transform="translate(46,92) scale(.34)">' + ferryInner({ color: 'red', capacity: 2 }, { noShadow: true }) +
        nest(carSVG({ color: 'red', id: 'lg-a' }, { dir: 'S', kind: 'wagon' }), 92, 66, 60, 120) + nest(carSVG({ color: 'red', id: 'lg-b' }, { dir: 'S', kind: 'pebble' }), 166, 66, 60, 120) + '</g>' +
      cars + '</svg>';
  }
  function icon(name, color) {
    var c = color || 'currentColor';
    var icons = {
      back: '<path d="M15 5l-8 7 8 7" fill="none" stroke="' + c + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
      undo: '<path d="M8 9 H15 a5 5 0 1 1 0 10 H10" fill="none" stroke="' + c + '" stroke-width="3" stroke-linecap="round"/><path d="M11 4 L6 9 L11 14" fill="none" stroke="' + c + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
      restart: '<path d="M19 12a7 7 0 1 1-2-5" fill="none" stroke="' + c + '" stroke-width="2.8" stroke-linecap="round"/><path d="M18 3v5h-5" fill="none" stroke="' + c + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
      hint: '<path d="M12 2.5a6.5 6.5 0 0 0-3.6 11.9c.6.8.9 1.5 1 2.6h5.2c.1-1.1.4-1.8 1-2.6A6.5 6.5 0 0 0 12 2.5z" fill="#F2C766" stroke="' + INK + '" stroke-width="1.6"/><path d="M9.8 19h4.4M10.4 21.3h3.2" stroke="' + INK + '" stroke-width="1.8" stroke-linecap="round"/>',
      loop: '<path d="M6 8.5 A7 6 0 1 1 6 15.5" fill="none" stroke="' + c + '" stroke-width="3" stroke-linecap="round"/><path d="M2.6 6.2 L6.2 9 L9 5.2" fill="none" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="10" y="10" width="5" height="4" rx="1.6" fill="' + c + '"/>',
      loopPlus: '<path d="M5 9 A6.5 5.5 0 1 1 5 15" fill="none" stroke="' + c + '" stroke-width="2.8" stroke-linecap="round"/><path d="M2 7 L5.2 9.6 L7.8 6.2" fill="none" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 9.2v5.6M9.2 12h5.6" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"/>',
      dock: '<path d="M4 20 V8 M20 20 V8" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/><path d="M7.5 12.5 l1.3-3.2 h6.4 l1.3 3.2 v4.5 h-9z" fill="none" stroke="' + c + '" stroke-width="2" stroke-linejoin="round"/>',
      lock: '<rect x="6" y="11" width="12" height="9" rx="2" fill="#9AA59E" stroke="' + INK + '" stroke-width="1.5"/><path d="M8.5 11 V8 a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="' + INK + '" stroke-width="1.8" stroke-linecap="round"/>',
      play: '<path d="M8 4.5l12 7.5-12 7.5z" fill="' + c + '" stroke="' + c + '" stroke-width="1.5" stroke-linejoin="round"/>',
      shop: '<path d="M4.5 8.5h15l-1.3 11H5.8z" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linejoin="round"/><path d="M8.5 8.5 V6.5 a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>',
      help: '<circle cx="12" cy="12" r="9" fill="none" stroke="' + c + '" stroke-width="2.2"/><path d="M9.5 10a2.5 2.5 0 1 1 3.2 2.4c-.7.3-1.2.8-1.2 1.6V15" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="18" r="1.1" fill="' + c + '"/>',
      close: '<path d="M6 6l12 12M18 6L6 18" stroke="' + c + '" stroke-width="3" stroke-linecap="round"/>',
      star: '<path d="M12 2.2l2.8 6.2 6.8.7-5.1 4.6 1.5 6.7L12 16.9 6 20.4l1.5-6.7L2.4 9.1l6.8-.7z" fill="#F2C766" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>',
      starOff: '<path d="M12 2.2l2.8 6.2 6.8.7-5.1 4.6 1.5 6.7L12 16.9 6 20.4l1.5-6.7L2.4 9.1l6.8-.7z" fill="#D9D2C3" stroke="#A39B8B" stroke-width="1.4" stroke-linejoin="round"/>',
      gear: '<path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z" fill="none" stroke="' + c + '" stroke-width="2.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"/>',
      plus: '<path d="M12 5v14M5 12h14" stroke="' + c + '" stroke-width="3.4" stroke-linecap="round"/>',
      check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="' + c + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
      snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>',
      gift: '<rect x="4" y="10" width="16" height="10" rx="1.5" fill="#EE6A4D" stroke="' + INK + '" stroke-width="1.5"/><rect x="3" y="7" width="18" height="4" rx="1.2" fill="#F7A08A" stroke="' + INK + '" stroke-width="1.5"/><path d="M12 7v13" stroke="#F2C766" stroke-width="2.6"/>',
      calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="' + CREAM + '" stroke="' + c + '" stroke-width="2"/><path d="M3.5 9.5h17" stroke="' + c + '" stroke-width="2"/><path d="M8 3v4M16 3v4" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>',
      share: '<circle cx="6" cy="12" r="2.6" fill="' + c + '"/><circle cx="18" cy="6" r="2.6" fill="' + c + '"/><circle cx="18" cy="18" r="2.6" fill="' + c + '"/><path d="M8.3 10.8l7.4-3.6M8.3 13.2l7.4 3.6" stroke="' + c + '" stroke-width="2"/>',
      home: '<path d="M4 11.5L12 4.5l8 7" fill="none" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 10.5V19.5h11V10.5" fill="none" stroke="' + c + '" stroke-width="2.6" stroke-linejoin="round"/>',
      ad: '<rect x="3" y="5" width="18" height="13" rx="2.5" fill="none" stroke="' + c + '" stroke-width="2"/><path d="M10 9l5 2.5-5 2.5z" fill="' + c + '"/>'
    };
    return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + (icons[name] || '') + '</svg>';
  }
  function muteIcon(kind, muted) {
    var body = kind === 'bgm'
      ? '<path d="M10 17.5V6l9-2v11.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="7.5" cy="17.5" r="2.6" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.6" fill="currentColor"/>'
      : '<path d="M4 9.5h4l5-4.5v14l-5-4.5H4z" fill="currentColor"/><path d="M16 8.5c2 2 2 5 0 7M18.5 6c3.4 3.4 3.4 8.6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
    var slash = muted ? '<path d="M4 20 L20 4" stroke="#EE6A4D" stroke-width="3" stroke-linecap="round"/>' : '';
    return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + body + slash + '</svg>';
  }

  root.Art = {
    PALETTE: PALETTE, INK: INK, CREAM: CREAM, kindOf: kindOf, carSVG: carSVG, carShadowSVG: carShadowSVG,
    ferrySVG: ferrySVG, loadedFerrySVG: loadedFerrySVG, ferrySlots: ferrySlots, FERRY: FERRY, SHADOW: SH,
    icon: icon, ticketSVG: ticketSVG, coinSVG: ticketSVG, coinStackSVG: coinStackSVG, flameSVG: flameSVG,
    crateSVG: crateSVG, coneSVG: coneSVG, treeSVG: treeSVG, palmSVG: pineSVG, pineSVG: pineSVG, boathouseSVG: boathouseSVG,
    flowerBedSVG: flowerBedSVG, rockSVG: rockSVG, bollardSVG: bollardSVG, logoSVG: logoSVG, handSVG: handSVG,
    lockBadge: lockBadge, keyBadge: keyBadge, gateSVG: gateSVG, muteIcon: muteIcon, spriteDefs: spriteDefs
  };
})(typeof self !== 'undefined' ? self : this);
