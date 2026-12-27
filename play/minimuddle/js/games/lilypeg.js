/* Lilypeg (original presentation of the public-domain peg-solitaire puzzle): little frogs sit on lily pads in a pond shaped like a cross.
 * Tap a frog, then tap a glowing empty pad two pads away: the frog hops over its neighbour and the hopped frog dives away.
 * Keep hopping until no frog can hop. Leave as few frogs as you can; one frog resting on the middle pad is perfect.
 * Undo is free and brings the last frog back. Solo: one pond, frogs left at the end, fewer is better. Pads and frogs drawn in code. */
(function () {
  'use strict';
  var U = MG_U, N = 7;
  var L = MG.logic.lily = {
    N: N,
    valid: function (r, c) { if (r < 0 || c < 0 || r >= N || c >= N) return false; var mr = r >= 2 && r <= 4, mc = c >= 2 && c <= 4; return mr || mc; },
    /** board: array of 49 cells, -1 = not a pad, 0 = empty pad, 1 = frog. Start: every pad holds a frog except the middle. */
    start: function () { var b = []; for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) b.push(L.valid(r, c) ? (r === 3 && c === 3 ? 0 : 1) : -1); return b; },
    DIRS: [[0, 1], [0, -1], [1, 0], [-1, 0]],
    /** legal hop from (r,c) in direction d: frog here, frog next, empty pad beyond */
    canHop: function (b, r, c, d) {
      var dr = L.DIRS[d][0], dc = L.DIRS[d][1];
      if (!L.valid(r, c) || b[r * N + c] !== 1) return false;
      if (!L.valid(r + 2 * dr, c + 2 * dc)) return false;
      return b[(r + dr) * N + c + dc] === 1 && b[(r + 2 * dr) * N + c + 2 * dc] === 0;
    },
    hopsFrom: function (b, r, c) { var out = []; for (var d = 0; d < 4; d++) if (L.canHop(b, r, c, d)) out.push(d); return out; },
    hop: function (b, r, c, d) {
      var dr = L.DIRS[d][0], dc = L.DIRS[d][1], n = b.slice();
      n[r * N + c] = 0; n[(r + dr) * N + c + dc] = 0; n[(r + 2 * dr) * N + c + 2 * dc] = 1; return n;
    },
    anyMove: function (b) { for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (L.hopsFrom(b, r, c).length) return true; return false; },
    frogs: function (b) { var k = 0; for (var i = 0; i < b.length; i++) if (b[i] === 1) k++; return k; },
    perfect: function (b) { return L.frogs(b) === 1 && b[3 * N + 3] === 1; },
    stars: function (left) { return left <= 1 ? 3 : left <= 3 ? 2 : left <= 5 ? 1 : 0; }
  };
  function pad(g, x, y, s, empty, glow) {
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x + 1.5, y + 3, s * .46, s * .4, 0, 0, U.TAU); g.fill();
    g.fillStyle = empty ? '#3E8C62' : '#5FB878'; g.beginPath(); g.ellipse(x, y, s * .46, s * .4, 0, 0, U.TAU); g.fill();
    g.fillStyle = empty ? '#357A55' : '#4FA56A'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * .46, y - s * .1); g.lineTo(x + s * .4, y + s * .12); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(20,70,45,.45)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, s * .46, s * .4, 0, 0, U.TAU); g.stroke();
    if (glow) { g.strokeStyle = '#FFE39A'; g.lineWidth = 3; g.setLineDash([5, 4]); g.beginPath(); g.ellipse(x, y, s * .4, s * .34, 0, 0, U.TAU); g.stroke(); g.setLineDash([]); }
  }
  function frog(g, x, y, s, sel, col) {
    var body = col || '#8ED14F';
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x + 1, y + s * .2, s * .34, s * .12, 0, 0, U.TAU); g.fill();
    // feet
    g.fillStyle = U.shade(body, -25); g.beginPath(); g.ellipse(x - s * .27, y + s * .12, s * .12, s * .07, -.4, 0, U.TAU); g.fill(); g.beginPath(); g.ellipse(x + s * .27, y + s * .12, s * .12, s * .07, .4, 0, U.TAU); g.fill();
    // body
    var gr = g.createLinearGradient(0, y - s * .3, 0, y + s * .25); gr.addColorStop(0, U.shade(body, 22)); gr.addColorStop(1, U.shade(body, -12));
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, s * .3, s * .24, 0, 0, U.TAU); g.fill();
    g.fillStyle = 'rgba(255,250,210,.55)'; g.beginPath(); g.ellipse(x, y + s * .08, s * .17, s * .11, 0, 0, U.TAU); g.fill();
    // eyes
    [-1, 1].forEach(function (k) { g.fillStyle = U.shade(body, 10); U.circle(g, x + k * s * .15, y - s * .2, s * .1); g.fill(); g.fillStyle = '#fff'; U.circle(g, x + k * s * .15, y - s * .21, s * .07); g.fill(); g.fillStyle = '#1E2A1A'; U.circle(g, x + k * s * .15, y - s * .21, s * .035); g.fill(); });
    g.strokeStyle = 'rgba(30,50,20,.6)'; g.lineWidth = Math.max(1, s * .025); g.beginPath(); g.arc(x, y - s * .02, s * .1, .25 * Math.PI, .75 * Math.PI); g.stroke();
    if (sel) { g.strokeStyle = '#FFE39A'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, s * .42, s * .38, 0, 0, U.TAU); g.stroke(); }
  }
  MG.register({
    id: 'lily', name: 'Lilypeg', color: '#004D40', duo: null, solo: 'score', soloNote: 'fewest frogs left', countdown: false, lowerIsBetter: true, batch: 8,
    tagline: 'Hop the frogs and leave as few as you can.',
    rules: ['Little frogs sit on lily pads in a pond shaped like a cross. The middle pad is empty.', 'Tap a frog, then tap a glowing empty pad two pads away.', 'The frog hops over its neighbour onto the empty pad, and the hopped frog dives away.', 'Hops go straight across or up and down, never diagonally.', 'Keep hopping until no frog can hop. Leave as few frogs as you can; one frog on the middle pad is perfect.', 'Undo is free and brings the last frog back.'],
    bestFmt: function (v) { return v === 1 ? '1 frog left' : '{0} frogs left'.replace('{0}', v); },
    icon: function (g, s) {
      g.fillStyle = '#1F5E78'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      [[.3, .32], [.5, .32], [.7, .32], [.5, .52], [.3, .72], [.5, .72], [.7, .72]].forEach(function (p) { pad(g, s * p[0], s * p[1], s * .24, false); });
      frog(g, s * .3, s * .3, s * .24); frog(g, s * .5, s * .3, s * .24); frog(g, s * .5, s * .7, s * .24);
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = s * .02; g.setLineDash([s * .03, s * .03]); g.beginPath(); g.moveTo(s * .5, s * .3); g.quadraticCurveTo(s * .6, s * .12, s * .7, s * .3); g.stroke(); g.setLineDash([]);
    },
    create: function (api) {
      var W = api.W, H = api.H;
      var land = H < 520 && W > H * 1.3;
      var b = L.start(), hist = [], moves = 0, sel = -1, over = false, stuck = false, doneT = 0, t = 0, anim = null, shake = 0, shakeCell = -1, msg = '', msgT = 0;
      var side = land ? Math.min(230, W * .3) : 0;
      var short = !land && H < 640;
      function geo() {
        // short phones: full width (thin pond rim) and a taller pond, with Undo lower but still above the first-play hint, so pads are >= 44 px apart
        var top = land ? api.safeTop + 10 : api.safeTop + (short ? 88 : 104), bottom = H - api.safeBottom - (land ? 50 : short ? 146 : 72 + 56);
        var left = land ? side + 10 : short ? 2 : 10, wid = W - left - (land ? 10 : short ? 2 : 10);
        var rim = short ? .05 : .18, span = short ? N + 2 * rim : N;   // only short phones count the pond rim against the fit
        var cell = Math.min(wid / span, (bottom - top) / span, 110);
        return { cell: cell, x0: left + (wid - cell * N) / 2, y0: top + (bottom - top - cell * N) / 2, top: top, bottom: bottom, rim: rim };
      }
      function cx(G, c) { return G.x0 + (c + .5) * G.cell; }
      function cy(G, r) { return G.y0 + (r + .5) * G.cell; }
      function undoBtn() {
        if (land) { var w = Math.min(side - 28, 170); return { x: side / 2 + 8 - w / 2, y: api.safeTop + 214, w: w, h: 46 }; }
        var w2 = Math.min(170, W * .44); return { x: W / 2 - w2 / 2, y: H - api.safeBottom - (H < 640 ? 96 : 72) - 46, w: w2, h: 46 };   // short phones: Undo sits slightly lower, still above the two-line first-play hint
      }
      function inRect(q, x, y) { return x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h; }
      function checkStuck() { if (!L.anyMove(b)) { stuck = true; doneT = 0; sel = -1; var left = L.frogs(b), G = geo(); if (L.perfect(b)) { api.sfx('perfect'); api.haptic('success'); api.celebrate(cx(G, 3), cy(G, 3), ['#8ED14F', '#FFE39A', '#FFB3D1', '#fff']); } else { api.sfx(left <= 3 ? 'score' : 'soft'); } } }
      function finish() {
        over = true; var left = L.frogs(b), st = L.stars(left);
        api.end({ score: left, stars: st, title: left === 1 ? '1 frog left' : '{0} frogs left'.replace('{0}', left), detail: L.perfect(b) ? 'Perfect! One frog on the middle pad' : left === 1 ? 'One frog left, but not on the middle pad' : '{0} hops'.replace('{0}', moves), coins: [8, 16, 28, 42][st], delay: 700 });
      }
      function targets() {
        if (sel < 0) return [];
        var r = Math.floor(sel / N), c = sel % N;
        return L.hopsFrom(b, r, c).map(function (d) { return { d: d, r: r + 2 * L.DIRS[d][0], c: c + 2 * L.DIRS[d][1] }; });
      }
      function undo() {
        if (!hist.length) { api.sfx('soft'); return; }
        b = hist.pop(); moves--; sel = -1; stuck = false; anim = null; api.sfx('whoosh'); api.haptic('light');
      }
      return {
        debug: function () { var G = geo(); return { b: b.slice(), moves: moves, sel: sel, over: over, stuck: stuck, frogs: L.frogs(b), cell: G.cell, x0: G.x0, y0: G.y0, undo: undoBtn(), land: land, targets: targets(), hist: hist.length }; },
        update: function (dt) {
          t += dt; shake = Math.max(0, shake - dt); if (msgT > 0) msgT -= dt;
          if (anim) { anim.t += dt * 3.2; if (anim.t >= 1) anim = null; }
          if (stuck && !over) { doneT += dt; if (doneT > 1.8) finish(); }
        },
        down: function (id, x, y) {
          if (over) return;
          if (inRect(undoBtn(), x, y)) { undo(); return; }
          if (stuck) return;
          var G = geo(), c = Math.floor((x - G.x0) / G.cell), r = Math.floor((y - G.y0) / G.cell);
          if (!L.valid(r, c)) { sel = -1; return; }
          var j = r * N + c;
          if (sel >= 0) {
            var tg = targets().filter(function (q) { return q.r === r && q.c === c; })[0];
            if (tg) {
              var sr = Math.floor(sel / N), sc = sel % N;
              hist.push(b); anim = { fr: sr, fc: sc, tr: r, tc: c, t: 0 }; b = L.hop(b, sr, sc, tg.d); moves++; sel = -1;
              api.sfx('hop'); api.haptic('light'); checkStuck(); return;
            }
            if (j === sel) { sel = -1; api.sfx('soft'); return; }
          }
          if (b[j] === 1) {
            sel = j; api.sfx('blip', 1); api.haptic('light');
            if (!L.hopsFrom(b, r, c).length) { msg = 'This frog has no hop'; msgT = 1.3; shake = .3; shakeCell = j; }
            return;
          }
          if (sel >= 0) { shake = .3; shakeCell = j; api.sfx('bad'); msg = 'Hop onto a glowing empty pad'; msgT = 1.3; }
          sel = -1;
        },
        draw: function (g) {
          var th = api.theme, G = geo(), left = L.frogs(b);
          if (land) {
            var lx = side / 2 + 8;
            U.text(g, left === 1 ? '1 frog' : '{0} frogs'.replace('{0}', left), lx, api.safeTop + 84, 24, th.ink, 'center', 900);
            U.text(g, U.pl(moves, 'hop'), lx, api.safeTop + 118, 17, th.soft, 'center', 800);
            U.text(g, 'Leave as few as you can', lx, api.safeTop + 150, 14, th.soft, 'center', 800);
          } else {
            U.text(g, left === 1 ? '1 frog' : '{0} frogs'.replace('{0}', left), Math.max(W * .33, 118), api.safeTop + 44, 24, th.ink, 'center', 900);
            U.text(g, U.pl(moves, 'hop'), W * .74, api.safeTop + 44, 17, th.soft, 'center', 800);
            if (!(short && (stuck || msgT > 0 || (sel >= 0 && targets().length)))) U.text(g, 'Leave as few as you can', W / 2, api.safeTop + 80, 15, th.soft, 'center', 800);
          }
          // pond
          var m = G.cell * G.rim;
          g.fillStyle = 'rgba(0,0,0,.22)'; U.rr(g, G.x0 - m + 2, G.y0 - m + 6, G.cell * N + m * 2, G.cell * N + m * 2, G.cell * .5); g.fill();
          var wg = g.createLinearGradient(0, G.y0, 0, G.y0 + G.cell * N); wg.addColorStop(0, '#2C7C9A'); wg.addColorStop(1, '#1C5876');
          g.fillStyle = wg; U.rr(g, G.x0 - m, G.y0 - m, G.cell * N + m * 2, G.cell * N + m * 2, G.cell * .5); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2;
          for (var k = 0; k < 5; k++) { var yy = G.y0 + G.cell * (k * 1.5 + .3); g.beginPath(); g.moveTo(G.x0 + G.cell * .2, yy); g.quadraticCurveTo(G.x0 + G.cell * .6, yy - 4, G.x0 + G.cell, yy); g.stroke(); }
          var tg = targets(), glow = {}; tg.forEach(function (q) { glow[q.r * N + q.c] = 1; });
          // middle pad marker
          g.strokeStyle = 'rgba(255,227,154,.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx(G, 3), cy(G, 3), G.cell * .3, G.cell * .25, 0, 0, U.TAU); g.stroke();
          for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
            var j = r * N + c; if (b[j] < 0) continue;
            var x = cx(G, c) + (shake > 0 && shakeCell === j ? Math.sin(t * 60) * 4 : 0), y = cy(G, r);
            pad(g, x, y, G.cell, b[j] === 0, !!glow[j]);
          }
          for (r = 0; r < N; r++) for (c = 0; c < N; c++) {
            j = r * N + c; if (b[j] !== 1) continue;
            if (anim && anim.tr === r && anim.tc === c && anim.t < 1) continue;
            var fx = cx(G, c) + (shake > 0 && shakeCell === j ? Math.sin(t * 60) * 4 : 0);
            frog(g, fx, cy(G, r) - (sel === j ? G.cell * .08 : 0), G.cell, sel === j);
          }
          if (anim && anim.t < 1) {
            var p = anim.t, ax = U.lerp(cx(G, anim.fc), cx(G, anim.tc), p), ay = U.lerp(cy(G, anim.fr), cy(G, anim.tr), p) - Math.sin(p * Math.PI) * G.cell * .45;
            frog(g, ax, ay, G.cell * (1 + Math.sin(p * Math.PI) * .15), false);
          }
          var ub = undoBtn(), can = hist.length > 0;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, ub.x, ub.y + 3, ub.w, ub.h, 14); g.fill();
          g.fillStyle = can ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)'; U.rr(g, ub.x, ub.y, ub.w, ub.h, 14); g.fill();
          U.text(g, 'Undo', ub.x + ub.w / 2, ub.y + ub.h / 2, 18, can ? th.ink : th.soft, 'center', 900);
          var line = stuck ? (L.perfect(b) ? 'Perfect! One frog on the middle pad' : 'No more hops') : msgT > 0 ? msg : sel >= 0 && tg.length ? 'Now tap a glowing pad' : '';
          if (line) U.text(g, line, land ? side + (W - side) / 2 : W / 2, land ? Math.min(H - api.safeBottom - 20, G.y0 + G.cell * N + 26) : short ? api.safeTop + 80 : ub.y - 18, 16, stuck ? '#FFE39A' : msgT > 0 ? '#FFB3A0' : th.soft, 'center', 800);   // short phones: the pond uses the space above Undo, so status lines use the subtitle row
        }
      };
    }
  });
})();
