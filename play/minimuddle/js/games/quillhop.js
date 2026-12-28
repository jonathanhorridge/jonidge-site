/* Quillhop (original presentation of the public-domain link-the-pairs path puzzle): a page of squared paper holds pairs of ink pots,
 * each pair in its own ink colour and marked with its own little shape.
 * Drag from an ink pot, or from the end of its ink line, through neighbouring squares to reach the matching pot.
 * Ink lines never cross or share a square. The page is finished when every pair is linked and every square is filled with ink.
 * Undo is free. Solo: 6 pages, strokes add up, fewer is better.
 * Page, ink pots and ink lines drawn in code. */
(function () {
  'use strict';
  var U = MG_U, PAGES = 6;
  var INKS = ['#E8553E', '#3E8FE8', '#F2C230', '#4CB86A', '#B565D8', '#F28C28', '#3EC6C6', '#E86AA6'];
  var L = MG.logic.quill = {
    PAGES: PAGES,
    plan: function (k) { return [{ n: 5, pairs: 4 }, { n: 5, pairs: 5 }, { n: 6, pairs: 5 }, { n: 6, pairs: 6 }, { n: 7, pairs: 6 }, { n: 7, pairs: 7 }][k]; },
    nb: function (n, i) {
      var x = i % n, y = Math.floor(i / n), out = [];
      if (y > 0) out.push(i - n); if (x < n - 1) out.push(i + 1); if (y < n - 1) out.push(i + n); if (x > 0) out.push(i - 1);
      return out;
    },
    adj: function (n, a, b) { return Math.abs(a % n - b % n) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1; },
    /** random Hamiltonian path via backbite moves on a snake */
    hamilton: function (n, rnd) {
      var path = [], x, y;
      for (y = 0; y < n; y++) { if (y % 2 === 0) for (x = 0; x < n; x++) path.push(y * n + x); else for (x = n - 1; x >= 0; x--) path.push(y * n + x); }
      var pos = new Array(n * n);
      function reindex() { for (var i = 0; i < path.length; i++) pos[path[i]] = i; }
      reindex();
      var iters = n * n * 30;
      for (var t = 0; t < iters; t++) {
        var end = rnd() < .5 ? 0 : path.length - 1;
        var e = path[end], nbs = L.nb(n, e), pick = nbs[Math.floor(rnd() * nbs.length)], j = pos[pick];
        if (end === 0) { if (j <= 1) continue; var seg = path.slice(0, j).reverse(); path = seg.concat(path.slice(j)); }
        else { if (j >= path.length - 2) continue; var seg2 = path.slice(j + 1).reverse(); path = path.slice(0, j + 1).concat(seg2); }
        reindex();
      }
      return path;
    },
    /** split a path into k contiguous pieces, each at least 3 cells */
    split: function (path, k, rnd) {
      var n = path.length;
      for (var tries = 0; tries < 200; tries++) {
        var cuts = [], ok = true;
        while (cuts.length < k - 1) { var c = 3 + Math.floor(rnd() * (n - 6)); if (cuts.indexOf(c) < 0) cuts.push(c); }
        cuts.sort(function (a, b) { return a - b; });
        var bounds = [0].concat(cuts, [n]), parts = [];
        for (var i = 0; i < bounds.length - 1; i++) { var len = bounds[i + 1] - bounds[i]; if (len < 3) ok = false; parts.push(path.slice(bounds[i], bounds[i + 1])); }
        if (ok && parts.length === k) return parts;
      }
      // even split fallback
      var parts2 = [], size = Math.floor(n / k);
      for (var q = 0; q < k; q++) parts2.push(path.slice(q * size, q === k - 1 ? n : (q + 1) * size));
      return parts2;
    },
    make: function (k, rnd) {
      var P = L.plan(k), path = L.hamilton(P.n, rnd), parts = L.split(path, P.pairs, rnd);
      var pairs = parts.map(function (seg, c) { return { c: c, a: seg[0], b: seg[seg.length - 1], solution: seg }; });
      return { n: P.n, pairs: pairs };
    },
    /** state: owner[cell] = colour or -1, paths[c] = array of cells from pot a */
    fresh: function (P) {
      var owner = new Array(P.n * P.n).fill(-1), paths = P.pairs.map(function () { return []; });
      P.pairs.forEach(function (p) { owner[p.a] = p.c; owner[p.b] = p.c; });
      return { owner: owner, paths: paths };
    },
    clone: function (S) { return { owner: S.owner.slice(), paths: S.paths.map(function (p) { return p.slice(); }) }; },
    isPot: function (P, i) { for (var c = 0; c < P.pairs.length; c++) if (P.pairs[c].a === i || P.pairs[c].b === i) return c; return -1; },
    linked: function (P, S, c) {
      var p = S.paths[c]; if (p.length < 2) return false;
      var a = P.pairs[c].a, b = P.pairs[c].b, s = p[0], e = p[p.length - 1];
      return (s === a && e === b) || (s === b && e === a);
    },
    filled: function (S) { return S.owner.every(function (v) { return v >= 0; }); },
    solved: function (P, S) { if (!L.filled(S)) return false; for (var c = 0; c < P.pairs.length; c++) if (!L.linked(P, S, c)) return false; return true; },
    linkedCount: function (P, S) { var n = 0; for (var c = 0; c < P.pairs.length; c++) if (L.linked(P, S, c)) n++; return n; },
    stars: function (strokes, par) { return strokes <= Math.ceil(par * 1.5) ? 3 : strokes <= Math.ceil(par * 2.5) ? 2 : 1; }
  };

  function shape(g, x, y, r, c, col) {
    g.fillStyle = col || '#fff';
    var k = c % 8;
    g.beginPath();
    if (k === 0) U.circle(g, x, y, r);
    else if (k === 1) { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); }
    else if (k === 2) { g.rect(x - r * .8, y - r * .8, r * 1.6, r * 1.6); }
    else if (k === 3) { g.moveTo(x, y - r); g.lineTo(x + r * .95, y + r * .75); g.lineTo(x - r * .95, y + r * .75); g.closePath(); }
    else if (k === 4) { for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
    else if (k === 5) { g.moveTo(x, y - r); g.lineTo(x + r, y + r * .8); g.lineTo(x - r, y + r * .8); g.closePath(); g.moveTo(x, y + r); }
    else if (k === 6) { for (var j = 0; j < 6; j++) { var a2 = j * Math.PI / 3; g.lineTo(x + Math.cos(a2) * r, y + Math.sin(a2) * r); } g.closePath(); }
    else { g.moveTo(x, y - r); g.lineTo(x + r * .6, y); g.lineTo(x, y + r); g.lineTo(x - r * .6, y); g.closePath(); }
    g.fill();
  }
  function pot(g, x, y, s, c, done) {
    var col = INKS[c % INKS.length];
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x + 1.5, y + s * .36, s * .34, s * .1, 0, 0, U.TAU); g.fill();
    // ink pot body
    var gr = g.createRadialGradient(x - s * .1, y - s * .1, s * .05, x, y, s * .42); gr.addColorStop(0, U.shade(col, 40)); gr.addColorStop(1, U.shade(col, -25));
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y + s * .04, s * .36, s * .32, 0, 0, U.TAU); g.fill();
    g.fillStyle = '#F4EBD8'; g.beginPath(); g.ellipse(x, y - s * .2, s * .22, s * .08, 0, 0, U.TAU); g.fill();
    g.fillStyle = col; g.beginPath(); g.ellipse(x, y - s * .2, s * .16, s * .05, 0, 0, U.TAU); g.fill();
    shape(g, x, y + s * .06, s * .13, c, '#FFF8EA');
    if (done) { g.strokeStyle = '#FFF3C4'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + s * .02, s * .44, s * .4, 0, 0, U.TAU); g.stroke(); }
  }

  MG.register({
    id: 'quill', name: 'Quillhop', color: '#EEFFDD', duo: null, solo: 'score', soloNote: 'fewest strokes', countdown: false, lowerIsBetter: true, batch: 10,
    tagline: 'Link the matching ink pots and fill the page.',
    rules: ['A page of squared paper holds pairs of ink pots. Each pair has its own ink colour and its own little shape.', 'Drag from an ink pot, or from the end of its ink line, through neighbouring squares to the matching pot.', 'Ink lines never cross and never share a square. Dragging over another line cuts that line back.', 'The page is finished when every pair is linked and every square is filled with ink.', 'Undo is free.', 'Six pages. Fewer strokes earns more stars.'],
    bestFmt: function (v) { return U.pl(v, 'stroke'); },
    icon: function (g, s) {
      g.fillStyle = '#F6EFDD'; U.rr(g, s * .08, s * .08, s * .84, s * .84, s * .12); g.fill();
      g.strokeStyle = 'rgba(120,100,70,.25)'; g.lineWidth = 1;
      for (var i = 1; i < 5; i++) { g.beginPath(); g.moveTo(s * (.08 + i * .168), s * .08); g.lineTo(s * (.08 + i * .168), s * .92); g.stroke(); g.beginPath(); g.moveTo(s * .08, s * (.08 + i * .168)); g.lineTo(s * .92, s * (.08 + i * .168)); g.stroke(); }
      g.strokeStyle = INKS[1]; g.lineWidth = s * .07; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(s * .25, s * .25); g.lineTo(s * .25, s * .58); g.lineTo(s * .58, s * .58); g.lineTo(s * .58, s * .75); g.stroke();
      g.strokeStyle = INKS[0]; g.beginPath(); g.moveTo(s * .75, s * .25); g.lineTo(s * .75, s * .42); g.lineTo(s * .42, s * .42); g.stroke();
      pot(g, s * .25, s * .25, s * .26, 1); pot(g, s * .58, s * .75, s * .26, 1);
      pot(g, s * .75, s * .25, s * .26, 0); pot(g, s * .42, s * .42, s * .26, 0);
    },
    create: function (api) {
      var W = api.W, H = api.H, rnd = api.rng;
      var land = H < 520 && W > H * 1.3, side = land ? Math.min(220, W * .28) : 0;
      var seeds = []; for (var i = 0; i < PAGES; i++) seeds.push(Math.floor(rnd() * 1e9) + 1);
      var cache = [];
      function page(k) { if (!cache[k]) cache[k] = L.make(k, U.rng(seeds[k])); return cache[k]; }
      var level = 0, P = page(0), S = L.fresh(P), hist = [], strokes = 0, total = 0, parTotal = 0, over = false, solvedNow = false, doneT = 0, drag = null;
      function geo() {
        var short = !land && H < 640;
        // short phones: page starts right under the HUD, Undo sits lower (still above the first-play hint), thin paper edge, full width
        // landscape: use more of the height above the first-play hint; so 7x7 pages get squares >= 44 px
        var top = land ? api.safeTop + 2 : api.safeTop + (short ? 90 : 104), bottom = H - api.safeBottom - (land ? 58 : short ? 146 : (H < 640 ? 104 : 72) + 56);
        var left = land ? side + 8 : short ? 6 : 8, wid = W - left - (short ? 6 : 8);   // short phones: 6 px keeps the 6 px paper edge on screen
        var cell = Math.min(wid / P.n, (bottom - top) / P.n, 92);
        return { cell: cell, x0: left + (wid - cell * P.n) / 2, y0: top + (bottom - top - cell * P.n) / 2, top: top, bottom: bottom };
      }
      function undoBtn() {
        if (land) { var w = Math.min(side - 28, 160); return { x: side / 2 + 8 - w / 2, y: api.safeTop + 214, w: w, h: 46 }; }
        var w2 = Math.min(170, W * .44); return { x: W / 2 - w2 / 2, y: H - api.safeBottom - (H < 640 ? 96 : 72) - 46, w: w2, h: 46 };   // short phones: Undo sits slightly lower, still above the 3-line first-play hint
      }
      function inRect(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
      function cellAt(x, y) {
        var G = geo(), cx = Math.floor((x - G.x0) / G.cell), cy = Math.floor((y - G.y0) / G.cell);
        if (cx < 0 || cy < 0 || cx >= P.n || cy >= P.n) return -1;
        return cy * P.n + cx;
      }
      function snapshot() { hist.push({ S: L.clone(S), strokes: strokes }); if (hist.length > 200) hist.shift(); }
      function clearPath(c) {
        S.paths[c].forEach(function (i) { if (L.isPot(P, i) < 0) S.owner[i] = -1; });
        S.paths[c] = [];
      }
      /** cut colour c's path so that it ends before cell i (i is being taken by another colour) */
      function cutAt(c, i) {
        var p = S.paths[c], k = p.indexOf(i);
        if (k < 0) return;
        for (var j = k; j < p.length; j++) if (L.isPot(P, p[j]) < 0) S.owner[p[j]] = -1;
        S.paths[c] = p.slice(0, k);
      }
      function startDrag(i) {
        var pot = L.isPot(P, i);
        if (pot >= 0) {
          snapshot(); strokes++;
          clearPath(pot);
          S.paths[pot] = [i];
          drag = { c: pot };
          api.sfx('tap'); api.haptic('light');
          return;
        }
        // start from the end of an existing line, or from a cell on a line (cuts the line back to there)
        var c = S.owner[i];
        if (c < 0) return;
        var p = S.paths[c], k = p.indexOf(i);
        if (k < 0) return;
        snapshot(); strokes++;
        // continue from the nearer end: if tapped cell is not an end, cut forward part
        if (k < p.length - 1) {
          // if the path starts at a pot and the tapped cell is closer to the start, reverse so the tapped cell becomes the end
          if (k === 0) { p = p.slice().reverse(); S.paths[c] = p; k = p.length - 1; }
          else { for (var j = k + 1; j < p.length; j++) if (L.isPot(P, p[j]) < 0) S.owner[p[j]] = -1; S.paths[c] = p.slice(0, k + 1); }
        }
        drag = { c: c };
        api.sfx('tap');
      }
      function extend(i) {
        if (!drag || i < 0) return;
        var c = drag.c, p = S.paths[c];
        if (!p.length) return;
        var end = p[p.length - 1];
        if (i === end) return;
        // back up
        var k = p.indexOf(i);
        if (k >= 0) {
          for (var j = k + 1; j < p.length; j++) if (L.isPot(P, p[j]) < 0) S.owner[p[j]] = -1;
          S.paths[c] = p.slice(0, k + 1);
          return;
        }
        if (!L.adj(P.n, end, i)) return;
        // cannot leave a completed link? allowed: extending past partner is not allowed if end is the partner pot
        var pot = L.isPot(P, end);
        if (pot === c && p.length > 1) return;
        var other = L.isPot(P, i);
        if (other >= 0 && other !== c) return;
        if (S.owner[i] >= 0 && S.owner[i] !== c && other < 0) cutAt(S.owner[i], i);
        if (other === c) {
          // reached the matching pot
          p.push(i); api.sfx('score'); api.haptic('light');
          return;
        }
        S.owner[i] = c; p.push(i);
        api.sfx('soft');
      }
      function endDrag() {
        if (!drag) return;
        drag = null;
        if (L.solved(P, S)) { solvedNow = true; doneT = 0; api.sfx('perfect'); api.haptic('success'); var G = geo(); api.celebrate(G.x0 + G.cell * P.n / 2, G.y0 + G.cell * P.n / 2, INKS.slice(0, 4).concat(['#fff'])); }
      }
      function undo() {
        if (!hist.length || over) { api.sfx('soft'); return; }
        var h = hist.pop(); S = h.S; strokes = h.strokes; solvedNow = false; drag = null; api.sfx('whoosh'); api.haptic('light');
      }
      function nextLevel() {
        total += strokes; parTotal += P.pairs.length;
        if (level + 1 >= PAGES) {
          over = true; var st = L.stars(total, parTotal);
          api.end({ score: total, stars: st, title: U.pl(total, 'stroke'), detail: '{0} pages filled'.replace('{0}', PAGES), coins: [8, 16, 28, 42][st], delay: 600 });
          return;
        }
        level++; P = page(level); S = L.fresh(P); hist = []; strokes = 0; solvedNow = false;
      }
      return {
        debug: function () { var G = geo(); return { level: level, n: P.n, pairs: P.pairs.map(function (p) { return { c: p.c, a: p.a, b: p.b, solution: p.solution.slice() }; }), owner: S.owner.slice(), paths: S.paths.map(function (p) { return p.slice(); }), strokes: strokes, hist: hist.length, solved: solvedNow, over: over, cell: G.cell, x0: G.x0, y0: G.y0, undo: undoBtn(), linked: L.linkedCount(P, S), total: total }; },
        update: function (dt) { if (solvedNow && !over) { doneT += dt; if (doneT > 1.3) nextLevel(); } },
        down: function (id, x, y) {
          if (over || solvedNow) return;
          if (inRect(undoBtn(), x, y)) { undo(); return; }
          var i = cellAt(x, y); if (i >= 0) startDrag(i);
        },
        move: function (id, x, y) { if (!drag || over) return; extend(cellAt(x, y)); },
        up: function () { endDrag(); },
        draw: function (g) {
          var th = api.theme, G = geo(), c = G.cell, n = P.n;
          var shown = Math.min(level + 1, PAGES);
          if (land) {
            var lx = side / 2 + 8;
            U.text(g, 'Page {0} / {1}'.replace('{0}', shown).replace('{1}', PAGES), lx, api.safeTop + 84, 22, th.ink, 'center', 900);
            U.text(g, U.pl(strokes, 'stroke'), lx, api.safeTop + 118, 17, th.soft, 'center', 800);
            U.text(g, 'Linked {0} / {1}'.replace('{0}', L.linkedCount(P, S)).replace('{1}', P.pairs.length), lx, api.safeTop + 146, 15, th.soft, 'center', 800);
          } else {
            U.text(g, 'Page {0} / {1}'.replace('{0}', shown).replace('{1}', PAGES), Math.max(W * .36, 124), api.safeTop + 44, 22, th.ink, 'center', 900);
            U.text(g, U.pl(strokes, 'stroke'), W * .76, api.safeTop + 44, 17, th.soft, 'center', 800);
            U.text(g, 'Linked {0} / {1}'.replace('{0}', L.linkedCount(P, S)).replace('{1}', P.pairs.length), W / 2, api.safeTop + 80, 15, th.soft, 'center', 800);
          }
          // paper
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, G.x0 - 6 + 2, G.y0 - 6 + 6, c * n + 12, c * n + 12, 14); g.fill();
          g.fillStyle = '#F7F0DE'; U.rr(g, G.x0 - 6, G.y0 - 6, c * n + 12, c * n + 12, 14); g.fill();
          g.strokeStyle = 'rgba(120,96,60,.28)'; g.lineWidth = 1;
          for (var k = 0; k <= n; k++) {
            g.beginPath(); g.moveTo(G.x0 + k * c, G.y0); g.lineTo(G.x0 + k * c, G.y0 + n * c); g.stroke();
            g.beginPath(); g.moveTo(G.x0, G.y0 + k * c); g.lineTo(G.x0 + n * c, G.y0 + k * c); g.stroke();
          }
          function ctr(i) { return { x: G.x0 + (i % n) * c + c / 2, y: G.y0 + Math.floor(i / n) * c + c / 2 }; }
          // ink fills
          for (var i2 = 0; i2 < n * n; i2++) {
            var oc = S.owner[i2];
            if (oc < 0 || L.isPot(P, i2) >= 0) continue;
            var q = ctr(i2);
            g.fillStyle = INKS[oc % INKS.length]; g.globalAlpha = .28;
            U.rr(g, q.x - c * .46, q.y - c * .46, c * .92, c * .92, c * .12); g.fill(); g.globalAlpha = 1;
          }
          // ink lines
          S.paths.forEach(function (p, col) {
            if (p.length < 2) return;
            g.strokeStyle = INKS[col % INKS.length]; g.lineWidth = Math.max(6, c * .3); g.lineCap = 'round'; g.lineJoin = 'round';
            g.beginPath();
            p.forEach(function (i3, ix) { var q = ctr(i3); if (ix) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); });
            g.stroke();
          });
          // pots
          P.pairs.forEach(function (pr) {
            var done = L.linked(P, S, pr.c);
            [pr.a, pr.b].forEach(function (i4) { var q = ctr(i4); pot(g, q.x, q.y, c * .9, pr.c, done); });
          });
          var ub = undoBtn(), can = hist.length > 0 && !solvedNow;
          g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, ub.x, ub.y + 3, ub.w, ub.h, 14); g.fill();
          g.fillStyle = can ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)'; U.rr(g, ub.x, ub.y, ub.w, ub.h, 14); g.fill();
          U.text(g, 'Undo', ub.x + ub.w / 2, ub.y + ub.h / 2, 18, can ? th.ink : th.soft, 'center', 900);
          if (solvedNow) U.text(g, 'Every pot is linked!', land ? side + (W - side) / 2 : W / 2, land ? Math.min(H - api.safeBottom - 20, G.y0 + G.cell * n + 26) : (!land && H < 640) ? ub.y + ub.h + 24 : ub.y - 18, 16, '#FFE39A', 'center', 800);
        }
      };
    }
  });
})();
