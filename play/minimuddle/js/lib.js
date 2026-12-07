/* Shared drawing + maths helpers for every minigame. All art is drawn here in code (original vector shapes). */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  var THEMES = {
    dusk:   { name: 'Dusk',        bg: ['#2B2350', '#40306E'], panel: '#3A2F66', line: 'rgba(255,255,255,.10)', ink: '#FFF6E9', soft: '#B9AEDC', gold: '#FFC94A', dark: false },
    meadow: { name: 'Meadow',      bg: ['#143528', '#1F5239'], panel: '#1B4533', line: 'rgba(255,255,255,.11)', ink: '#F4FFE9', soft: '#C6E8D1', gold: '#FFE07A', dark: false },
    ember:  { name: 'Ember',       bg: ['#4A1F33', '#7A3346'], panel: '#5E2A3E', line: 'rgba(255,255,255,.10)', ink: '#FFF0E6', soft: '#E3AFB8', gold: '#FFCF5C', dark: false },
    deep:   { name: 'Deep Sea',    bg: ['#0F2D47', '#1A5277'], panel: '#173F60', line: 'rgba(255,255,255,.10)', ink: '#EAF8FF', soft: '#9CC6E0', gold: '#FFD25E', dark: false },
    paper:  { name: 'Paper Snow',  bg: ['#EEF2F8', '#D3DDEB'], panel: '#FFFFFF', line: 'rgba(30,40,70,.10)',    ink: '#23304A', soft: '#4A5A78', gold: '#E0A21E', dark: true }
  };
  var P1 = '#FF6F61', P2 = '#35C6C0', P1D = '#C9473D', P2D = '#15706A';
  var U = {
    /** '1 hit' / '2 hits' (rounds the number like a person would read it) */
    pl: function (n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); },
    TAU: TAU, THEMES: THEMES, P1: P1, P2: P2, P1D: P1D, P2D: P2D,
    /** colour-blind palette (Okabe-Ito orange + sky blue) instead of coral + teal; U.cb also switches on the P1/P2 markers */
    cb: false,
    setPalette: function (cb) { U.cb = !!cb; U.P1 = cb ? '#E69F00' : '#FF6F61'; U.P2 = cb ? '#8ED1F5' : '#35C6C0'; U.P1D = cb ? '#A06B00' : '#C9473D'; U.P2D = cb ? '#2F7CAB' : '#15706A'; },
    /** '#RRGGBB' + alpha -> 'rgba(r,g,b,a)' (used by glows/gradients) */
    hexA: function (hex, a) { var n = parseInt(String(hex).replace('#', '').slice(0, 6), 16); if (isNaN(n)) return hex; return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + (a == null ? 1 : +a) + ')'; },
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    dist: function (ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); },
    easeOut: function (t) { return 1 - Math.pow(1 - t, 3); },
    easeBack: function (t) { var c = 1.7; return Math.max(0, 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2)); },
    rng: function (seed) { var a = seed >>> 0 || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
    shuffle: function (arr, r) { r = r || Math.random; for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; },
    rr: function (g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); },
    circle: function (g, x, y, r) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); },
    font: function (size, w) { return (w || 800) + ' ' + Math.round(size) + 'px ui-rounded, "SF Pro Rounded", "Nunito", "Varela Round", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; },
    text: function (g, s, x, y, size, color, align, weight, base) {
      if (U.light) color = color === U.P1 ? U.P1D : color === U.P2 ? U.P2D : color;   // player-coloured words stay readable on the light theme
      g.font = U.font(size, weight); g.fillStyle = color; g.textAlign = align || 'center'; g.textBaseline = base || 'middle'; var out = root.MG_I18N ? root.MG_I18N.tr(s) : s;
      U.fit(g, out, x, size, align || 'center'); g.fillText(out, x, y);
    },
    /** Generic fit-to-width for canvas text (every language): when the line would run past the stage edge (12 px margin) its font shrinks to fit, down to 72%.
     * U.stage = { W, a, e } is set by the shell before each frame (stage width, scale, x offset in device px); text drawn under a scale() other than the stage's is left alone. */
    fit: function (g, str, x, size, align) {
      var st = U.stage; if (!st || !g.getTransform || !str) return;
      var m = g.getTransform(), sc = Math.hypot(m.a, m.b) / st.a; if (!(sc > .96 && sc < 1.04) || Math.abs(m.a) < .7 * Math.hypot(m.a, m.b)) return;   // upright or upside-down only
      var xs = (m.a * x + m.e - st.e) / st.a, dir = m.a > 0 ? 1 : -1, avail = align === 'center' ? 2 * Math.min(xs, st.W - xs) - 16 : (align === 'right' || align === 'end') === (dir > 0) ? xs - 12 : st.W - xs - 12;
      var w = g.measureText(str).width; if (w <= avail || avail < 40) return;
      g.font = g.font.replace(/(\d+(?:\.\d+)?)px/, function (_, n) { return Math.max(+n * .72, Math.floor(+n * avail / w * 10) / 10) + 'px'; });
    },
    /** draw text upright for the top player (rotated 180° about x,y) */
    /** score pill shared by the paddle games (Puckpond, Rallyrim): same size, style and edge inset (SCORE_INSET) everywhere; flip = upright for the far player */
    SCORE_INSET: 40,
    scoreTag: function (g, x, y, n, label, col, flip, soft) {
      g.save(); g.translate(x, y); if (flip) g.rotate(Math.PI);
      g.fillStyle = 'rgba(0,0,0,.24)'; U.rr(g, -31, -30, 62, 62, 16); g.fill();
      U.text(g, String(n), 0, -7, 32, col, 'center', 900); U.text(g, label, 0, 19, 13, soft || 'rgba(255,255,255,.75)', 'center', 800);
      g.restore();
    },
    textFlip: function (g, s, x, y, size, color, flip, weight) {
      if (!flip) return U.text(g, s, x, y, size, color, 'center', weight);
      g.save(); g.translate(x, y); g.rotate(Math.PI); U.text(g, s, 0, 0, size, color, 'center', weight); g.restore();
    },
    bg: function (g, w, h, t) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, t.bg[0]); gr.addColorStop(1, t.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    },
    /** WCAG relative luminance and contrast ratio of two '#RRGGBB' colours */
    lum: function (hex) { var n = parseInt(hex.slice(1), 16), f = function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(n >> 16 & 255) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); },
    contrast: function (a, b) { var x = U.lum(a), y = U.lum(b), hi = Math.max(x, y), lo = Math.min(x, y); return (hi + .05) / (lo + .05); },
    /** GT polish 13: the game's accent colour nudged lighter or darker (same hue) until it reaches `min`:1 contrast against `bg`, so the accent stripe never fades into a theme */
    accentOn: function (hex, bg, min) {
      min = min || 3.2; if (U.contrast(hex, bg) >= min) return hex;
      var toward = U.lum(bg) < .4 ? 255 : 0, n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
      for (var k = 1; k <= 20; k++) { var t = k / 20, c = '#' + (0x1000000 + (Math.round(r + (toward - r) * t) << 16) + (Math.round(g + (toward - g) * t) << 8) + Math.round(b + (toward - b) * t)).toString(16).slice(1); if (U.contrast(c, bg) >= min) return c; }
      return toward ? '#FFFFFF' : '#000000';
    },
    shade: function (hex, amt) {
      amt = Math.round(amt); var n = parseInt(hex.slice(1), 16), r = (n >> 16) + amt, gg = (n >> 8 & 255) + amt, b = (n & 255) + amt;
      return '#' + (0x1000000 + (U.clamp(r, 0, 255) << 16) + (U.clamp(gg, 0, 255) << 8) + U.clamp(b, 0, 255)).toString(16).slice(1);
    },
    /** A cute round critter (original): body, ears, eyes, cheeks. mood: 'happy'|'sleep'|'wow' */
    blob: function (g, x, y, r, color, mood, opt) {
      opt = opt || {};
      g.save(); g.translate(x, y); if (opt.flip) g.rotate(Math.PI);
      g.fillStyle = U.shade(color, -30);
      if (opt.ears !== false) { U.circle(g, -r * .62, -r * .72, r * .32); g.fill(); U.circle(g, r * .62, -r * .72, r * .32); g.fill(); }
      g.fillStyle = color; U.circle(g, 0, 0, r); g.fill();
      g.fillStyle = 'rgba(255,255,255,.22)'; U.circle(g, -r * .35, -r * .4, r * .32); g.fill();
      var ey = -r * .08, ex = r * .36;
      if (mood === 'sleep') { g.strokeStyle = '#2A1E3A'; g.lineWidth = r * .09; g.lineCap = 'round'; g.beginPath(); g.arc(-ex, ey, r * .14, .2, Math.PI - .2); g.stroke(); g.beginPath(); g.arc(ex, ey, r * .14, .2, Math.PI - .2); g.stroke(); }
      else { g.fillStyle = '#2A1E3A'; var er = mood === 'wow' ? r * .17 : r * .13; U.circle(g, -ex, ey, er); g.fill(); U.circle(g, ex, ey, er); g.fill(); g.fillStyle = '#fff'; U.circle(g, -ex + er * .35, ey - er * .35, er * .38); g.fill(); U.circle(g, ex + er * .35, ey - er * .35, er * .38); g.fill(); }
      g.fillStyle = 'rgba(255,120,140,.45)'; U.circle(g, -r * .58, r * .22, r * .14); g.fill(); U.circle(g, r * .58, r * .22, r * .14); g.fill();
      g.strokeStyle = '#2A1E3A'; g.lineWidth = r * .08; g.lineCap = 'round'; g.beginPath();
      if (mood === 'wow') { U.circle(g, 0, r * .3, r * .12); g.stroke(); } else { g.arc(0, r * .18, r * .16, .25, Math.PI - .25); g.stroke(); }
      if (opt.hat) U.hat(g, 0, -r * .92, r, opt.hat);
      g.restore();
    },
    hat: function (g, x, y, r, kind) {
      g.save(); g.translate(x, y);
      if (kind === 'crown') { g.fillStyle = '#FFC94A'; g.beginPath(); g.moveTo(-r * .45, 0); g.lineTo(-r * .5, -r * .5); g.lineTo(-r * .2, -r * .25); g.lineTo(0, -r * .6); g.lineTo(r * .2, -r * .25); g.lineTo(r * .5, -r * .5); g.lineTo(r * .45, 0); g.closePath(); g.fill(); }
      else if (kind === 'leaf') { g.fillStyle = '#6BCB77'; g.beginPath(); g.ellipse(r * .1, -r * .25, r * .18, r * .38, .6, 0, TAU); g.fill(); g.strokeStyle = '#3E8E4A'; g.lineWidth = r * .05; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * .2, -r * .5); g.stroke(); }
      // earned hats (stars / daily stickers), all drawn here in code
      else if (kind === 'acorn') { g.fillStyle = '#A8743A'; g.beginPath(); g.arc(0, 0, r * .48, Math.PI, 0); g.fill(); g.strokeStyle = '#7A5226'; g.lineWidth = r * .05; for (var ai = -2; ai <= 2; ai++) { g.beginPath(); g.moveTo(ai * r * .17, -r * .02); g.lineTo(ai * r * .12, -r * .36); g.stroke(); } g.fillStyle = '#6B4320'; g.fillRect(-r * .04, -r * .66, r * .08, r * .2); }
      else if (kind === 'propel') { g.fillStyle = '#E8524F'; g.beginPath(); g.arc(0, 0, r * .46, Math.PI, 0); g.fill(); g.fillStyle = '#FFC94A'; g.beginPath(); g.arc(0, 0, r * .46, Math.PI, Math.PI * 1.33); g.lineTo(0, 0); g.fill(); g.fillStyle = '#555'; g.fillRect(-r * .03, -r * .62, r * .06, r * .18); g.fillStyle = '#4FB0C6'; g.beginPath(); g.ellipse(-r * .2, -r * .64, r * .22, r * .06, 0, 0, TAU); g.ellipse(r * .2, -r * .64, r * .22, r * .06, 0, 0, TAU); g.fill(); }
      else if (kind === 'wizard') { g.fillStyle = '#3B3F9E'; g.beginPath(); g.moveTo(-r * .55, 0); g.quadraticCurveTo(-r * .1, -r * .4, r * .15, -r * 1.0); g.quadraticCurveTo(r * .2, -r * .4, r * .55, 0); g.closePath(); g.fill(); g.fillStyle = '#FFD45A'; g.beginPath(); g.arc(-r * .02, -r * .38, r * .11, .6, TAU - .6); g.arc(r * .04, -r * .4, r * .09, TAU - .9, .9, true); g.fill(); }
      else if (kind === 'starry') { g.fillStyle = '#9B8CFF'; g.fillRect(-r * .46, -r * .16, r * .92, r * .18); g.fillStyle = '#FFC94A'; for (var si = -1; si <= 1; si++) { g.save(); g.translate(si * r * .3, -r * .32 - (si ? 0 : r * .1)); g.beginPath(); for (var sk = 0; sk < 10; sk++) { var sr = sk % 2 ? r * .08 : r * .18, sa = -Math.PI / 2 + sk * Math.PI / 5; g.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr); } g.closePath(); g.fill(); g.restore(); } }
      else if (kind === 'bow') { g.fillStyle = '#FF7BAC'; g.beginPath(); g.moveTo(0, -r * .2); g.lineTo(-r * .42, -r * .44); g.lineTo(-r * .42, r * .02); g.closePath(); g.moveTo(0, -r * .2); g.lineTo(r * .42, -r * .44); g.lineTo(r * .42, r * .02); g.closePath(); g.fill(); g.fillStyle = '#E04F86'; U.circle(g, 0, -r * .21, r * .11); g.fill(); }
      else if (kind === 'sunhat') { g.fillStyle = '#F2D27A'; g.beginPath(); g.ellipse(0, -r * .02, r * .78, r * .14, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(0, -r * .06, r * .38, Math.PI, 0); g.fill(); g.fillStyle = '#E8524F'; g.fillRect(-r * .38, -r * .16, r * .76, r * .09); }
      else if (kind === 'topper') { g.fillStyle = '#2C2440'; g.beginPath(); g.ellipse(0, -r * .02, r * .6, r * .12, 0, 0, TAU); g.fill(); g.fillRect(-r * .36, -r * .76, r * .72, r * .74); g.fillStyle = '#35C6C0'; g.fillRect(-r * .36, -r * .2, r * .72, r * .1); }
      else if (kind === 'beanie') { g.fillStyle = '#7C6CF0'; g.beginPath(); g.arc(0, 0, r * .5, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; U.circle(g, 0, -r * .52, r * .13); g.fill(); }
      g.restore();
    },
    /** Pebble / piece shapes (cosmetic): round | star | heart | flower | gem */
    piece: function (g, kind, x, y, r, color, opt) {
      opt = opt || {}; r = Math.max(0.5, r || 0);
      g.save(); g.translate(x, y); if (opt.rot) g.rotate(opt.rot);
      var dk = U.shade(color, -45);
      g.fillStyle = 'rgba(0,0,0,.18)'; U.path(g, kind, 0, r * .1, r); g.fill();
      var gr = g.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r * 1.1); gr.addColorStop(0, U.shade(color, 40)); gr.addColorStop(1, color);
      g.fillStyle = gr; U.path(g, kind, 0, 0, r); g.fill(); g.strokeStyle = dk; g.lineWidth = Math.max(1.5, r * .08); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-r * .3, -r * .38, r * .22, r * .12, -.6, 0, TAU); g.fill();
      if (U.cb && opt.mark !== false) U.mark(g, color, 0, 0, r);
      g.restore();
    },
    /** colour-blind option: a second cue besides colour. Player 1 = a filled dot, player 2 = a ring (only in the colour-blind palette) */
    mark: function (g, color, x, y, r) {
      var who = color === U.P1 ? 1 : color === U.P2 ? 2 : 0; if (!who || r < 7) return;
      g.save(); g.lineWidth = Math.max(2, r * .13); g.strokeStyle = 'rgba(25,14,50,.85)'; g.fillStyle = 'rgba(25,14,50,.85)'; g.beginPath(); g.arc(x, y, r * (who === 1 ? .2 : .36), 0, TAU); who === 1 ? g.fill() : g.stroke(); g.restore();
    },
    /** colour-blind option: a shape per colour index (dot, plus, ring, triangle, diamond) for games where the colour itself is the puzzle */
    pat: function (g, i, x, y, r) {
      if (!U.cb) return; g.save(); g.translate(x, y); g.fillStyle = g.strokeStyle = 'rgba(25,14,50,.82)'; g.lineWidth = Math.max(2, r * .16); g.lineCap = 'round'; g.beginPath();
      if (i === 0) { g.arc(0, 0, r * .3, 0, TAU); g.fill(); }
      else if (i === 1) { g.moveTo(-r * .42, 0); g.lineTo(r * .42, 0); g.moveTo(0, -r * .42); g.lineTo(0, r * .42); g.stroke(); }
      else if (i === 2) { g.arc(0, 0, r * .34, 0, TAU); g.stroke(); }
      else if (i === 3) { g.moveTo(0, -r * .42); g.lineTo(r * .4, r * .32); g.lineTo(-r * .4, r * .32); g.closePath(); g.fill(); }
      else { g.moveTo(0, -r * .44); g.lineTo(r * .36, 0); g.lineTo(0, r * .44); g.lineTo(-r * .36, 0); g.closePath(); g.fill(); }
      g.restore();
    },
    path: function (g, kind, x, y, r) {
      r = Math.max(0, r); g.beginPath();
      if (kind === 'star') { for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .5 : r * 1.05; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
      else if (kind === 'heart') { g.moveTo(x, y + r * .95); g.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .7, y - r * 1.25, x, y - r * .45); g.bezierCurveTo(x + r * .7, y - r * 1.25, x + r * 1.5, y - r * .1, x, y + r * .95); g.closePath(); }
      else if (kind === 'flower') { for (var k = 0; k <= 60; k++) { var t = k / 60 * TAU, q = r * (.78 + .22 * Math.cos(t * 5)); g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } g.closePath(); }
      else if (kind === 'gem') { g.moveTo(x, y - r); g.lineTo(x + r * .9, y - r * .25); g.lineTo(x + r * .55, y + r * .9); g.lineTo(x - r * .55, y + r * .9); g.lineTo(x - r * .9, y - r * .25); g.closePath(); }
      else g.arc(x, y, r, 0, TAU);
    },
    /** Particle bursts for juice + cosmetic win effects */
    Particles: function () {
      var list = [];
      return {
        burst: function (x, y, color, n, speed, kind) {
          for (var i = 0; i < (n || 14); i++) { var a = Math.random() * TAU, s = (speed || 180) * (.4 + Math.random() * .8);
            list.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .6 + Math.random() * .5, t: 0, c: Array.isArray(color) ? color[i % color.length] : color, r: 2 + Math.random() * 4, k: kind || 'dot', rot: Math.random() * TAU }); }
        },
        update: function (dt) { for (var i = list.length - 1; i >= 0; i--) { var p = list[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.vx *= .985; p.rot += dt * 4; if (p.t > p.life) list.splice(i, 1); } },
        draw: function (g) {
          list.forEach(function (p) { g.globalAlpha = Math.max(0, 1 - p.t / p.life); g.fillStyle = p.c;
            if (p.k === 'confetti') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore(); }
            else if (p.k === 'star') { U.path(g, 'star', p.x, p.y, p.r * 1.3); g.fill(); }
            else if (p.k === 'heart') { U.path(g, 'heart', p.x, p.y, p.r * 1.2); g.fill(); }
            else if (p.k === 'bubble') { g.strokeStyle = p.c; g.lineWidth = 1.5; U.circle(g, p.x, p.y, p.r * 1.4); g.stroke(); }
            else { U.circle(g, p.x, p.y, p.r); g.fill(); } });
          g.globalAlpha = 1;
        },
        clear: function () { list.length = 0; }, count: function () { return list.length; }
      };
    },
    /** Split-screen helpers: player 2 owns the top half, drawn rotated 180°. Local coords: (0..w, 0..h) with y=0 at the divider side. */
    half: {
      begin: function (g, p, W, H) { g.save(); if (p === 2) { g.translate(W, H / 2); g.rotate(Math.PI); } else { g.translate(0, H / 2); } },
      end: function (g) { g.restore(); },
      local: function (x, y, W, H) { return y < H / 2 ? { p: 2, x: W - x, y: H / 2 - y } : { p: 1, x: x, y: y - H / 2 }; }
    },
    /** shared "Computer thinking…" pill (animated dots), used by every vs-computer game during the CPU turn */
    thinking: function (g, x, y, color, label) {
      var dots = '.'.repeat(1 + Math.floor(Date.now() / 300) % 3), txt = (label || 'Computer thinking') + dots, out = root.MG_I18N ? root.MG_I18N.tr(txt) : txt;
      g.font = U.font(15, 900); var tw = g.measureText(out).width, padL = 52, padR = 18, W = (U.stage && U.stage.W) || 390, w = Math.min(W - 16, Math.max(214, padL + tw + padR)), left = Math.max(8, Math.min(x - w / 2, W - 8 - w));
      g.save(); g.fillStyle = 'rgba(14,8,36,.86)'; U.rr(g, left, y - 22, w, 44, 22); g.fill();
      g.fillStyle = color || '#35C6C0'; for (var i = 0; i < 3; i++) { g.globalAlpha = .35 + .65 * (Math.floor(Date.now() / 180) % 3 === i ? 1 : 0); U.circle(g, left + 22 + i * 9, y, 3.2); g.fill(); }
      g.globalAlpha = 1; U.text(g, txt, left + padL, y, 15, color || '#35C6C0', 'left', 900); g.restore();
    },
    /** dim a board area while it isn't your turn */
    dim: function (g, x, y, w, h, r) { g.fillStyle = 'rgba(8,4,24,.36)'; U.rr(g, x, y, w, h, r || 18); g.fill(); },
    divider: function (g, W, H, t) { g.fillStyle = t.dark ? 'rgba(30,40,70,.18)' : 'rgba(0,0,0,.28)'; g.fillRect(0, H / 2 - 2, W, 4); }
  };
  root.MG_U = U;
})(typeof self !== 'undefined' ? self : this);
