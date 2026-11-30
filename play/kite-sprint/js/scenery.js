/* Region scenery: backdrops (sea, dunes, snow, isles, skyline, ice), weather overlays and the extra hazards of each region.
 * Pure drawing helpers over a 2D context; the sim never sees any of this. */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, W = root.KCSim.W;
  function h01(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')'; }
  function mixTheme(a, b, t) {
    if (t <= 0) return a; if (t >= 1) return b;
    var o = { id: t < 0.5 ? a.id : b.id, ground: t < 0.5 ? a.ground : b.ground, deco: t < 0.5 ? a.deco : b.deco, name: t < 0.5 ? a.name : b.name, sky: [], hill: [] };
    for (var i = 0; i < 3; i++) { o.sky.push(mix(a.sky[i], b.sky[i], t)); o.hill.push(mix(a.hill[i], b.hill[i], t)); }
    o.sun = mix(a.sun, b.sun, t); return o;
  }
  function wave(g, y, amp, freq, ph, x0, x1, bottom) {
    g.beginPath(); g.moveTo(x0, bottom);
    for (var x = x0; x <= x1 + 16; x += 16) g.lineTo(x, y + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 2.3 + ph * 1.7) * amp * 0.4);
    g.lineTo(x1 + 16, bottom); g.closePath(); g.fill();
  }

  /* ---------- sky layer (after the sun and far clouds) ---------- */
  function sky(G, th, cx) {
    var g = G.g, VW = G.viewW, t = G.time, oy = G.oy, k, x, y;
    if (th.deco === 'night') {   // stars + far fireworks
      g.fillStyle = '#FFFFFF';
      for (k = 0; k < 70; k++) { g.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * 1.5 + k)); g.fillRect(h01(k) * VW, h01(k + 9) * (W.GROUND - 500) - oy, 3, 3); }
      for (k = 0; k < 3; k++) {
        var cyc = (t * 0.5 + k * 0.37) % 1, bx = ((k * 0.3 + 0.12) * VW + cx * 0.05) % VW, by = 300 + k * 130 - oy * 0.3;
        if (cyc < 0.45) { var rr = 20 + cyc * 240; g.globalAlpha = 1 - cyc / 0.45; g.strokeStyle = ['#FFD166', '#FF5D8F', '#7DE2FF'][k]; g.lineWidth = 3; for (var a = 0; a < 14; a++) { g.beginPath(); g.moveTo(bx + Math.cos(a * TAU / 14) * rr * 0.6, by + Math.sin(a * TAU / 14) * rr * 0.6); g.lineTo(bx + Math.cos(a * TAU / 14) * rr, by + Math.sin(a * TAU / 14) * rr); g.stroke(); } }
      }
      g.globalAlpha = 1;
    } else if (th.deco === 'aurora') {   // aurora ribbons
      for (k = 0; k < 3; k++) {
        var gr = g.createLinearGradient(0, 120 - oy, 0, 700 - oy); gr.addColorStop(0, 'rgba(120,255,200,0)'); gr.addColorStop(0.5, ['rgba(110,255,190,0.42)', 'rgba(150,120,255,0.38)', 'rgba(90,230,255,0.34)'][k]); gr.addColorStop(1, 'rgba(120,255,200,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 700 - oy);
        for (x = 0; x <= VW + 20; x += 24) g.lineTo(x, 330 + k * 60 - oy + Math.sin((x + cx * 0.08) * 0.004 + t * (0.5 + k * 0.2) + k * 2) * 90);
        for (x = VW + 20; x >= 0; x -= 24) g.lineTo(x, 130 + k * 50 - oy + Math.sin((x + cx * 0.08) * 0.005 + t * 0.4 + k) * 70);
        g.closePath(); g.fill();
      }
    }
    // distant mountains / skyline silhouettes (parallax)
    if (th.ground === 'snow' || th.ground === 'ice') {
      g.fillStyle = th.ground === 'snow' ? 'rgba(160,184,214,0.8)' : 'rgba(180,222,236,0.7)';
      var sp = 360, k0 = Math.floor(cx * 0.12 / sp) - 1;
      for (k = k0; k < k0 + VW / sp + 3; k++) { x = k * sp - cx * 0.12 + h01(k) * 120, y = W.GROUND - 330 - h01(k + 4) * 230; g.beginPath(); g.moveTo(x - 240, W.GROUND - 160); g.lineTo(x, y); g.lineTo(x + 240, W.GROUND - 160); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(x - 62, y + 62); g.lineTo(x, y); g.lineTo(x + 62, y + 62); g.lineTo(x + 20, y + 48); g.lineTo(x - 10, y + 70); g.closePath(); g.fill(); g.fillStyle = th.ground === 'snow' ? 'rgba(160,184,214,0.8)' : 'rgba(180,222,236,0.7)'; }
    } else if (th.ground === 'city') {
      for (var row = 0; row < 2; row++) {
        var par = 0.18 + row * 0.18, bw = 110 + row * 40, kk0 = Math.floor(cx * par / bw) - 1;
        g.fillStyle = row ? '#221F4D' : '#2E2A63';
        for (k = kk0; k < kk0 + VW / bw + 3; k++) {
          x = k * bw - cx * par, y = W.GROUND - 120 - (row ? 140 : 260) * (0.3 + h01(k * 3 + row));
          g.fillRect(x, y, bw - 14, W.H + oy - y);
          g.fillStyle = 'rgba(255,214,120,' + (row ? 0.55 : 0.4) + ')';
          for (var wy = y + 14; wy < W.GROUND - 40; wy += 26) for (var wx = x + 10; wx < x + bw - 30; wx += 22) if (h01(k * 91 + wy + wx + row) > 0.55) g.fillRect(wx, wy, 8, 12);
          g.fillStyle = row ? '#221F4D' : '#2E2A63';
        }
      }
    }
  }

  /* ---------- ground layer (replaces the meadow) ---------- */
  function ground(G, th, cx) {
    var g = G.g, VW = G.viewW, t = G.time, oy = G.oy, gy = W.GROUND + 18, bottom = W.H + oy + 20, k, x, y, row;
    if (th.ground === 'sea' || th.ground === 'isles') {
      var storm = th.ground === 'isles';
      g.fillStyle = storm ? '#27657A' : '#2F8FB5'; g.fillRect(0, gy - 30, VW, bottom - gy + 40);
      if (th.ground === 'sea') {   // cliff headlands with grass and a lighthouse
        var sp = 900, k0 = Math.floor(cx * 0.35 / sp) - 1;
        for (k = k0; k < k0 + VW / sp + 3; k++) {
          x = k * sp - cx * 0.35 + h01(k) * 300; var hh = 120 + h01(k + 3) * 150;
          g.fillStyle = '#B79F7B'; g.beginPath(); g.moveTo(x, gy + 10); g.lineTo(x + 20, gy - hh); g.lineTo(x + 250, gy - hh - 14); g.lineTo(x + 290, gy - hh * 0.6); g.lineTo(x + 330, gy + 10); g.closePath(); g.fill();
          g.fillStyle = '#7FCB86'; g.fillRect(x + 20, gy - hh - 16, 235, 16);
          if (h01(k + 8) > 0.55) { g.fillStyle = '#FFFFFF'; g.fillRect(x + 150, gy - hh - 90, 22, 76); g.fillStyle = '#FF5D73'; g.fillRect(x + 150, gy - hh - 70, 22, 14); g.fillRect(x + 150, gy - hh - 40, 22, 14); g.fillStyle = '#FFD166'; g.fillRect(x + 148, gy - hh - 104, 26, 16); }
        }
      } else {   // palm islands
        var sp2 = 700, k1 = Math.floor(cx * 0.4 / sp2) - 1;
        for (k = k1; k < k1 + VW / sp2 + 3; k++) {
          x = k * sp2 - cx * 0.4 + h01(k) * 260; g.fillStyle = '#2E7D5B'; g.beginPath(); g.ellipse(x + 80, gy - 6, 130, 36, 0, Math.PI, TAU); g.fill();
          g.strokeStyle = '#6B4A2B'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + 80, gy - 20); g.quadraticCurveTo(x + 96, gy - 90, x + 70, gy - 130); g.stroke();
          g.fillStyle = '#3BA06B'; for (var l = 0; l < 5; l++) { g.beginPath(); g.moveTo(x + 70, gy - 130); g.quadraticCurveTo(x + 70 + Math.cos(l * 1.3 + 0.3) * 50, gy - 160 + Math.sin(l) * 10, x + 70 + Math.cos(l * 1.3 + 0.3) * 80, gy - 120 + l * 6); g.quadraticCurveTo(x + 70 + Math.cos(l * 1.3 + 0.3) * 40, gy - 140, x + 70, gy - 130); g.fill(); }
        }
      }
      for (row = 0; row < 4; row++) { g.fillStyle = storm ? ['#2F7488', '#2A6A7E', '#235A6C', '#1C4B5B'][row] : ['#3BA0C9', '#3593BC', '#2C84AB', '#24759B'][row]; g.globalAlpha = 0.85; wave(g, gy + 4 + row * 34, 7 + row * 2, 0.012 - row * 0.002, t * (1.2 + row * 0.3) + cx * (0.004 + row * 0.001), 0, VW, bottom); }
      g.globalAlpha = 0.5; g.fillStyle = '#FFFFFF'; for (k = Math.floor(cx / 140); k < (cx + VW) / 140 + 1; k++) { x = k * 140 - cx + h01(k) * 60; g.fillRect(x, gy + 8 + Math.sin(t * 2 + k) * 3, 34, 4); }
      g.globalAlpha = 1; return;
    }
    if (th.ground === 'dunes') {
      g.fillStyle = th.hill[2]; g.fillRect(0, gy, VW, bottom - gy);
      for (row = 0; row < 4; row++) { g.fillStyle = ['#F2CE86', '#E9BE6F', '#DDAD5E', '#C99650'][row]; wave(g, gy + row * 44, 30 - row * 4, 0.0028 + row * 0.0006, 1 + row + cx * 0.0012 * (1 + row * 0.6) * 0, 0, VW, bottom); }
      var sc = 520, kc = Math.floor(cx * 0.6 / sc) - 1;
      for (k = kc; k < kc + VW / sc + 3; k++) { x = k * sc - cx * 0.6 + h01(k) * 300; var chh = 56 + h01(k + 2) * 40; g.fillStyle = '#4F9D69'; g.fillRect(x, gy - chh + 30, 16, chh); g.fillRect(x - 18, gy - chh * 0.65 + 30, 12, chh * 0.4); g.fillRect(x - 18, gy - chh * 0.3 + 30, 34, 10); g.fillRect(x + 16, gy - chh * 0.8 + 30, 12, chh * 0.35); g.fillRect(x + 16, gy - chh * 0.5 + 30, 20, 10); }
      return;
    }
    if (th.ground === 'snow') {
      g.fillStyle = '#F2F8FF'; g.fillRect(0, gy, VW, bottom - gy);
      for (row = 0; row < 3; row++) { g.fillStyle = ['#E8F1FB', '#DCE8F6', '#D0DFF1'][row]; wave(g, gy + 10 + row * 40, 14, 0.004 + row * 0.001, row * 2, 0, VW, bottom); }
      var sp3 = 150, kp = Math.floor(cx * 0.7 / sp3) - 1;
      for (k = kp; k < kp + VW / sp3 + 3; k++) { x = k * sp3 - cx * 0.7 + h01(k) * 90; var ph = 70 + h01(k + 6) * 70; g.fillStyle = '#6E4A32'; g.fillRect(x - 4, gy + 8, 8, 24); g.fillStyle = '#2F7A63'; for (var tr = 0; tr < 3; tr++) { g.beginPath(); g.moveTo(x - 30 + tr * 5, gy + 14 - tr * ph * 0.3); g.lineTo(x, gy - ph * 0.45 - tr * ph * 0.3); g.lineTo(x + 30 - tr * 5, gy + 14 - tr * ph * 0.3); g.closePath(); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(x - 12, gy - ph * 0.45 - 2 * ph * 0.3 + 18); g.lineTo(x, gy - ph * 0.45 - 2 * ph * 0.3); g.lineTo(x + 12, gy - ph * 0.45 - 2 * ph * 0.3 + 18); g.closePath(); g.fill(); }
      return;
    }
    if (th.ground === 'city') {
      g.fillStyle = '#14142F'; g.fillRect(0, gy, VW, bottom - gy);
      var sp4 = 190, kb = Math.floor(cx * 0.75 / sp4) - 1;
      for (k = kb; k < kb + VW / sp4 + 3; k++) {
        x = k * sp4 - cx * 0.75 + h01(k) * 30; var bh = 50 + h01(k + 3) * 70; g.fillStyle = '#1D1B45'; g.fillRect(x, gy - bh + 40, sp4 - 24, bh + 200);
        g.fillStyle = 'rgba(255,200,110,0.7)'; for (var wy = gy - bh + 52; wy < gy + 30; wy += 24) for (var wx = x + 10; wx < x + sp4 - 40; wx += 24) if (h01(k * 53 + wy + wx) > 0.45) g.fillRect(wx, wy, 9, 13);
        if (h01(k + 12) > 0.6) { g.strokeStyle = '#FF5D8F'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 40, gy - bh + 40); g.lineTo(x + 40, gy - bh + 70); g.stroke(); g.fillStyle = ['#FF5D8F', '#FFD166', '#7DE2FF'][k % 3]; g.beginPath(); g.ellipse(x + 40, gy - bh + 82, 10, 14, 0, 0, TAU); g.fill(); }
      }
      return;
    }
    if (th.ground === 'ice') {
      g.fillStyle = '#E6F6FB'; g.fillRect(0, gy, VW, bottom - gy);
      for (row = 0; row < 3; row++) { g.fillStyle = ['#D6EEF6', '#C4E5F1', '#AED8E8'][row]; wave(g, gy + 12 + row * 40, 10, 0.005 + row * 0.001, row * 3, 0, VW, bottom); }
      var sp5 = 260, ki = Math.floor(cx * 0.65 / sp5) - 1; g.fillStyle = 'rgba(255,255,255,0.75)';
      for (k = ki; k < ki + VW / sp5 + 3; k++) { x = k * sp5 - cx * 0.65 + h01(k) * 140; var ih = 30 + h01(k + 4) * 50; g.beginPath(); g.moveTo(x, gy + 30); g.lineTo(x + 20, gy + 30 - ih); g.lineTo(x + 46, gy + 30 - ih * 0.5); g.lineTo(x + 76, gy + 30 - ih * 1.2); g.lineTo(x + 110, gy + 30); g.closePath(); g.fill(); }
      return;
    }
  }

  /* ---------- weather overlays in front of everything (screen space, world scale) ---------- */
  function front(G, th) {
    var g = G.g, VW = G.viewW, t = G.time, oy = G.oy, k, n, x, y; if (G.reduced) return;
    var top = -oy, hgt = W.H + oy * 2;
    if (th.deco === 'rain') {
      g.strokeStyle = 'rgba(210,225,245,0.55)'; g.lineWidth = 3;
      for (k = 0; k < 90; k++) { x = (h01(k) * VW * 1.3 - t * 380 * h01(k + 5) * 0.2 + k * 11) % (VW * 1.2); y = (h01(k + 2) * hgt + t * 1100) % hgt + top; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 22, y + 46); g.stroke(); }
    } else if (th.deco === 'snow') {
      g.fillStyle = 'rgba(255,255,255,0.85)';
      for (k = 0; k < 70; k++) { x = (h01(k) * VW + Math.sin(t + k) * 24 - t * 80) % VW; if (x < 0) x += VW; y = (h01(k + 3) * hgt + t * (60 + h01(k + 8) * 90)) % hgt + top; g.beginPath(); g.arc(x, y, 2 + h01(k + 6) * 3, 0, TAU); g.fill(); }
    } else if (th.deco === 'haze') {   // heat shimmer + drifting sand
      g.fillStyle = 'rgba(255,230,170,0.16)'; for (k = 0; k < 6; k++) { y = W.GROUND - 160 - k * 90 + Math.sin(t * 2 + k) * 8; g.fillRect(0, y, VW, 30); }
      g.fillStyle = 'rgba(240,200,130,0.6)'; for (k = 0; k < 40; k++) { x = (h01(k) * VW - t * 220 * (0.6 + h01(k + 4))) % VW; if (x < 0) x += VW; y = W.GROUND - 40 - h01(k + 1) * 600 + Math.sin(t * 3 + k) * 6; g.fillRect(x, y, 4, 3); }
    } else if (th.deco === 'gulls') {   // distant gulls
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.lineCap = 'round';
      for (k = 0; k < 5; k++) { x = (h01(k) * VW - t * 40 * (0.5 + h01(k + 2)) + VW * 2) % VW; y = 260 + h01(k + 5) * 420 + Math.sin(t * 1.4 + k) * 10 - oy * 0.3; var fl = Math.sin(t * 6 + k) * 5; g.beginPath(); g.moveTo(x - 16, y + fl); g.quadraticCurveTo(x - 6, y - 8, x, y); g.quadraticCurveTo(x + 6, y - 8, x + 16, y + fl); g.stroke(); }
    }
  }

  /* ---------- region hazards and pick-ups ---------- */
  function chevrons(g, f, t, dirY, alpha, col) {
    g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.globalAlpha = alpha;
    var step = 130, w = f.x1 - f.x0;
    for (var cxk = f.x0 + 60; cxk < f.x1 - 40; cxk += 180) for (var j = 0; j < 12; j++) {
      var yy = f.y0 + ((((t * 260 * -dirY + j * step + cxk * 0.7) % (f.y1 - f.y0)) + (f.y1 - f.y0)) % (f.y1 - f.y0));
      if (yy < f.y0 + 20 || yy > f.y1 - 20) continue; g.beginPath(); g.moveTo(cxk - 20, yy + 12 * dirY * -1 * -1 + (dirY < 0 ? 12 : -12)); g.lineTo(cxk, yy); g.lineTo(cxk + 20, yy + (dirY < 0 ? 12 : -12)); g.stroke();
    }
    g.globalAlpha = 1;
  }
  function rockCol(th) { return th === 'alps' ? ['#8697B6', '#F4FAFF'] : th === 'arctic' ? ['#A8DCEB', '#FFFFFF'] : th === 'city' ? ['#2A2760', '#FFD166'] : ['#8A8F9E', '#FFFFFF']; }
  function perkIcon(g, kind, x, y, t) {
    var pulse = 1 + Math.sin(t * 5) * 0.07, col = { repair: '#2BD67B', x2: '#FFC933', shield: '#4C9BFF', magnet: '#FF5D73' }[kind] || '#fff';
    g.save(); g.translate(x, y + Math.sin(t * 2.5) * 6); g.scale(pulse, pulse);
    g.shadowColor = col; g.shadowBlur = 26; g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.fill(); g.shadowBlur = 0;
    g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'repair') { g.fillRect(-5, -17, 10, 34); g.fillRect(-17, -5, 34, 10); }
    else if (kind === 'x2') { g.font = '800 30px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('×2', 0, 10); }
    else if (kind === 'shield') { g.beginPath(); g.moveTo(0, -18); g.lineTo(16, -11); g.lineTo(13, 8); g.quadraticCurveTo(8, 17, 0, 21); g.quadraticCurveTo(-8, 17, -13, 8); g.lineTo(-16, -11); g.closePath(); g.fill(); }
    else { g.beginPath(); g.moveTo(-13, -14); g.lineTo(-13, 4); g.arc(0, 4, 13, Math.PI, 0, true); g.lineTo(13, -14); g.stroke(); g.fillStyle = '#fff'; g.fillRect(-18, -18, 10, 7); g.fillRect(8, -18, 10, 7); }
    g.restore();
  }
  /** Draws a region feature. Returns false for the classic types (the caller handles those). */
  function feature(G, f, th) {
    var g = G.g, t = G.s.t, i, a;
    if (f.type === 'vwind') {
      var osc = f.per ? Math.sin(t * TAU / f.per + f.ph) : 1, up = f.power * osc > 0, inten = Math.abs(osc), warm = f.power > 0 && !f.per;
      g.fillStyle = f.per ? 'rgba(160,230,255,' + (0.1 + 0.13 * inten) + ')' : warm ? 'rgba(255,200,110,0.2)' : 'rgba(110,140,190,0.2)'; g.beginPath(); g.roundRect ? g.roundRect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0, 60) : g.rect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0); g.fill();
      chevrons(g, f, t, up ? -1 : 1, f.per ? 0.35 + 0.55 * inten : 0.75, f.per ? '#CFF6FF' : warm ? '#FFF2C4' : '#BFD2F2');
      return true;
    }
    if (f.type === 'devil') {
      var base = W.GROUND, top = base - f.h;
      g.fillStyle = 'rgba(214,170,110,0.22)'; g.beginPath(); g.moveTo(f.x - f.r * 0.5, base); g.lineTo(f.x - f.r * 1.15, top); g.lineTo(f.x + f.r * 1.15, top); g.lineTo(f.x + f.r * 0.5, base); g.closePath(); g.fill();
      for (i = 0; i < 46; i++) { var u = (i / 46 + t * 0.35 * (0.6 + h01(i))) % 1, yy = base - u * f.h, rad = f.r * (0.35 + 0.8 * u), ang = t * 6 + i * 1.7; g.fillStyle = i % 3 ? 'rgba(232,196,138,0.9)' : 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(f.x + Math.cos(ang) * rad, yy + Math.sin(ang) * 10, 3 + (i % 4), 0, TAU); g.fill(); }
      return true;
    }
    if (f.type === 'block') {
      var pal = rockCol(th.id || (G.th && G.th.id)), w = f.x1 - f.x0, cxm = (f.x0 + f.x1) / 2, h = f.y1 - f.y0;
      if (f.shape === 'peak') {
        g.fillStyle = pal[0]; g.beginPath(); g.moveTo(f.x0 - 10, f.y1 + 30); g.lineTo(cxm, f.y0); g.lineTo(f.x1 + 10, f.y1 + 30); g.closePath(); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.moveTo(cxm, f.y0); g.lineTo(f.x1 + 10, f.y1 + 30); g.lineTo(cxm + 10, f.y1 + 30); g.closePath(); g.fill();
        g.fillStyle = pal[1]; g.beginPath(); g.moveTo(cxm - w * 0.17, f.y0 + h * 0.17); g.lineTo(cxm, f.y0); g.lineTo(cxm + w * 0.17, f.y0 + h * 0.17); g.lineTo(cxm + w * 0.07, f.y0 + h * 0.13); g.lineTo(cxm - w * 0.02, f.y0 + h * 0.2); g.lineTo(cxm - w * 0.09, f.y0 + h * 0.13); g.closePath(); g.fill();
      } else if (f.shape === 'ice') {
        g.fillStyle = pal[0]; g.beginPath(); g.moveTo(f.x0 - 8, f.y0 - 30); g.lineTo(f.x1 + 8, f.y0 - 30); g.lineTo(cxm + w * 0.1, f.y1 - 20); g.lineTo(cxm, f.y1); g.lineTo(cxm - w * 0.1, f.y1 - 20); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(f.x0 + w * 0.18, f.y0 - 20); g.lineTo(cxm - w * 0.12, f.y0 - 20); g.lineTo(cxm - w * 0.02, f.y1 - h * 0.35); g.closePath(); g.fill();
      } else {
        g.fillStyle = pal[0]; g.fillRect(f.x0, f.y0, w, f.y1 - f.y0 + 30); g.fillStyle = '#1B1840'; g.fillRect(f.x0 - 8, f.y0 - 10, w + 16, 18);
        g.strokeStyle = '#8A86C8'; g.lineWidth = 3; g.beginPath(); g.moveTo(cxm, f.y0 - 10); g.lineTo(cxm, f.y0 - 52); g.stroke(); g.fillStyle = Math.sin(t * 4 + f.id) > 0 ? '#FF5D73' : '#5A2A3A'; g.beginPath(); g.arc(cxm, f.y0 - 54, 5, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,214,120,0.85)'; for (var wy = f.y0 + 22; wy < f.y1 - 8; wy += 34) for (var wx = f.x0 + 14; wx < f.x1 - 22; wx += 30) if (h01(f.id * 31 + wy + wx) > 0.35) g.fillRect(wx, wy, 14, 18);
      }
      return true;
    }
    if (f.type === 'bolt') {
      var st = root.KCSim.stormStrike(f, t), ytop = W.CEIL;
      g.fillStyle = '#4A4E7A'; g.beginPath(); g.arc(f.x, ytop + 24, 44, 0, TAU); g.arc(f.x - 40, ytop + 36, 32, 0, TAU); g.arc(f.x + 40, ytop + 36, 34, 0, TAU); g.fill();
      if (st.warn) { g.fillStyle = 'rgba(255,245,157,' + (0.14 + 0.16 * Math.sin(t * 40)).toFixed(3) + ')'; g.fillRect(f.x - 34, ytop + 40, 68, W.GROUND - ytop); g.fillStyle = '#FFF59D'; g.font = '800 34px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('!', f.x, ytop + 110); }
      if (st.strike) { g.strokeStyle = '#FFF59D'; g.lineWidth = 9; g.shadowColor = '#FFFFFF'; g.shadowBlur = 24; g.beginPath(); g.moveTo(f.x, ytop + 50); var ly = ytop + 50, seg = 0; while (ly < W.GROUND + 10) { ly += 56; g.lineTo(f.x + (h01(seg++ + Math.floor(t * 20)) - 0.5) * 54, ly); } g.stroke(); g.shadowBlur = 0; g.lineWidth = 3; g.strokeStyle = '#FFFFFF'; g.stroke(); }
      return true;
    }
    if (f.type === 'blast') {
      var bc = (t + f.phase) % f.period, left = f.period - bc, cols = ['#FF5D8F', '#FFD166', '#7DE2FF', '#B388FF'];
      if (bc > f.period - 0.4) {
        var u2 = (bc - (f.period - 0.4)) / 0.4, rr = f.r * (0.5 + 0.5 * u2); g.globalAlpha = 1; g.lineWidth = 6; g.lineCap = 'round';
        for (i = 0; i < 18; i++) { a = i * TAU / 18; g.strokeStyle = cols[i % 4]; g.beginPath(); g.moveTo(f.x + Math.cos(a) * rr * 0.55, f.y + Math.sin(a) * rr * 0.55); g.lineTo(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr); g.stroke(); }
        g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(f.x, f.y, rr * 0.4, 0, TAU); g.fill();
      } else if (bc < 0.5) {   // fading embers right after the burst
        g.fillStyle = 'rgba(255,214,120,' + (0.7 - bc * 1.2).toFixed(2) + ')'; for (i = 0; i < 14; i++) { a = i * TAU / 14; g.beginPath(); g.arc(f.x + Math.cos(a) * f.r * (0.9 + bc * 0.4), f.y + Math.sin(a) * f.r * (0.9 + bc * 0.4) + bc * 60, 4, 0, TAU); g.fill(); }
      } else {
        var warn = left < 1.1 ? (1.1 - left) / 1.1 : 0;
        g.strokeStyle = 'rgba(255,255,255,' + (0.18 + 0.6 * warn).toFixed(2) + ')'; g.lineWidth = 3; g.setLineDash([10, 12]); g.beginPath(); g.arc(f.x, f.y, f.r * (0.5 + 0.5 * warn), 0, TAU); g.stroke(); g.setLineDash([]);
        g.fillStyle = cols[f.id % 4]; g.shadowColor = cols[f.id % 4]; g.shadowBlur = 14 + 20 * warn; g.beginPath(); g.arc(f.x, f.y, 10 + 8 * warn, 0, TAU); g.fill(); g.shadowBlur = 0;
      }
      return true;
    }
    if (f.type === 'perk') { if (!G.s.taken[f.id]) perkIcon(g, f.kind, f.x, f.y, t); return true; }
    return false;
  }
  /** Bird palette/size by kind. */
  var BIRDS = { bird: { body: '#3D4A6B', wing: '#52608A', beak: '#FFB347', s: 1 }, gull: { body: '#F4F7FC', wing: '#AEBBD0', beak: '#FFB347', s: 0.95 }, hawk: { body: '#8B5E3C', wing: '#5E3F29', beak: '#F2C94C', s: 1.3 }, petrel: { body: '#2E3B55', wing: '#E8EEF8', beak: '#CFD6E4', s: 1 } };

  root.KCScenery = { mix: mix, mixTheme: mixTheme, sky: sky, ground: ground, front: front, feature: feature, BIRDS: BIRDS, perkIcon: perkIcon };
})(this);
