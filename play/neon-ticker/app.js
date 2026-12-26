/* NeonTicker — Jonidge. LED marquee & desk banner display. Self-contained and offline. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------------- storage ---------------- */
  const KEY = 'jonidge.neonticker.v1';
  const DEFAULTS = {
    text: 'WELCOME TO NEONTICKER ★', theme: 'classic', custom: false, fg: '#ff3b30', bg: '#050506',
    shape: 'circle', rows: 16, font: 80, glow: 60, bright: 100, unlit: true, border: 'none',
    dir: 'left', speed: 8, effect: 'steady', mirror: false, rotate: false, wake: true, autoHide: true,
    saved: [], playlist: [], playlistOn: false, loop: true, proPreview: false,
  };
  function load() {
    try { const raw = localStorage.getItem(KEY); return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS }; }
    catch (e) { return { ...DEFAULTS }; }
  }
  const S = load();
  if (!Array.isArray(S.saved)) S.saved = [];
  if (!Array.isArray(S.playlist)) S.playlist = [];
  let saveT = null;
  function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 100); }
  const isPro = () => !!S.proPreview;

  /* ---------------- catalog ---------------- */
  const THEMES = [
    { id: 'classic', name: 'Classic Red', fg: '#ff3b30', bg: '#070506', free: true },
    { id: 'amber', name: 'Amber Glow', fg: '#ffb02e', bg: '#080604', free: true },
    { id: 'green', name: 'Matrix Green', fg: '#3dff6e', bg: '#030805', free: true },
    { id: 'ice', name: 'Ice Blue', fg: '#4dc3ff', bg: '#03060a', free: true },
    { id: 'pink', name: 'Hot Pink', fg: '#ff4fd8', bg: '#0a030a' },
    { id: 'white', name: 'Pure White', fg: '#f4f6ff', bg: '#050507' },
    { id: 'orange', name: 'Tangerine', fg: '#ff7a1a', bg: '#080503' },
    { id: 'violet', name: 'Ultraviolet', fg: '#a77bff', bg: '#06040c' },
    { id: 'lime', name: 'Lime Pop', fg: '#c6ff3d', bg: '#050803' },
    { id: 'paper', name: 'Paper Sign', fg: '#1d1d22', bg: '#efe9dc' },
    { id: 'sunset', name: 'Sunset Fade', grad: ['#ff3b30', '#ff9f1a', '#ffe14d'], bg: '#080404' },
    { id: 'ocean', name: 'Ocean Fade', grad: ['#2b6bff', '#19d3ff', '#6bffea'], bg: '#02060c' },
    { id: 'candy', name: 'Candy Fade', grad: ['#ff4fd8', '#a77bff', '#4dc3ff'], bg: '#06030a' },
    { id: 'forest', name: 'Forest Fade', grad: ['#c6ff3d', '#3dff6e', '#19d3a0'], bg: '#030805' },
    { id: 'fire', name: 'Fire Fade', grad: ['#ffe14d', '#ff7a1a', '#ff2e2e'], bg: '#080403' },
  ];
  const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];
  const EFFECTS = [
    { id: 'steady', name: 'Steady', free: true }, { id: 'pulse', name: 'Pulse', free: true }, { id: 'blink', name: 'Blink', free: true },
    { id: 'rainbow', name: 'Rainbow Wave' }, { id: 'scanline', name: 'Scanline' }, { id: 'sparkle', name: 'Sparkle' },
    { id: 'glitch', name: 'Glitch' }, { id: 'bounce', name: 'Bounce' }, { id: 'typewriter', name: 'Typewriter' },
  ];
  const FREE_SHAPES = ['circle', 'square'];
  const FREE_BORDERS = ['none', 'dashed'];
  const PRESETS = [
    { text: 'IN A MEETING', theme: 'classic' }, { text: 'FOCUS MODE', theme: 'ice' }, { text: 'BE RIGHT BACK', theme: 'amber' },
    { text: 'OPEN', theme: 'green', dir: 'static' }, { text: 'PARTY TIME ★', theme: 'candy', effect: 'rainbow' }, { text: 'PICK-UP HERE', theme: 'amber' },
    { text: 'WELCOME!', theme: 'sunset' }, { text: 'CLOSED', theme: 'classic', dir: 'static' }, { text: 'THANK YOU ♥', theme: 'pink' },
    { text: 'HAPPY BIRTHDAY ★', theme: 'candy', effect: 'sparkle' }, { text: 'RECORDING — QUIET PLEASE', theme: 'classic' },
    { text: 'ON AIR', theme: 'classic', dir: 'static', effect: 'pulse' }, { text: 'LUNCH BREAK', theme: 'lime' },
    { text: 'CONGRATULATIONS!', theme: 'fire', effect: 'sparkle' }, { text: 'SALE TODAY →', theme: 'orange', effect: 'blink' },
  ];
  const EMOJI = {
    Smileys: ['😀', '😁', '😂', '🤣', '😊', '😍', '😎', '🥳', '🤩', '😜', '🤔', '😴', '😇', '🙃', '😉', '😋'],
    Symbols: ['★', '☆', '♥', '❤', '✦', '✧', '●', '◆', '■', '▲', '☀', '☾', '☁', '☂', '❄', '⚡', '✿', '♪', '♫', '✓', '✗', '☮', '☯', '∞'],
    Arrows: ['←', '→', '↑', '↓', '↔', '➜', '➤', '⟶', '«', '»', '↩', '↪'],
    Party: ['🎉', '🎊', '🎈', '🎁', '🎂', '🍰', '🎆', '🎇', '✨', '🎀', '🏆', '🥇', '🍾', '🥂', '🎵', '🎶'],
    Objects: ['☕', '🍕', '🍔', '🍩', '🚗', '🚕', '🚀', '⏰', '📅', '💡', '🔔', '📢', '🛒', '💼', '🏠', '🚪', '⚽', '🎮', '📚', '💻'],
    Nature: ['🌸', '🌹', '🌻', '🌈', '🔥', '💧', '🌊', '🍀', '🌴', '🐱', '🐶', '🦋', '🐝', '🌙', '⭐', '🌍'],
  };

  /* ---------------- toast ---------------- */
  let toastT = null;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2400); }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  /* ---------------- color helpers ---------------- */
  function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgbStr(c, a = 1) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  }
  function gradAt(stops, t) {
    if (stops.length === 1) return hexRgb(stops[0]);
    const x = clamp(t, 0, 1) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(x));
    return mix(hexRgb(stops[i]), hexRgb(stops[i + 1]), x - i);
  }

  /* ---------------- current sign (respects playlist) ---------------- */
  const pl = { index: 0, started: 0 };
  function activeSign() {
    if (S.playlistOn && S.playlist.length) {
      const s = S.playlist[pl.index % S.playlist.length];
      return { text: s.text, theme: s.theme || S.theme, fg: s.fg, bg: s.bg, custom: !!s.custom, speed: s.speed || S.speed, effect: s.effect || S.effect, dir: s.dir || S.dir, slide: s };
    }
    return { text: S.text, theme: S.theme, fg: S.fg, bg: S.bg, custom: S.custom, speed: S.speed, effect: S.effect, dir: S.dir };
  }
  function colorsFor(sign) {
    if (sign.custom && sign.fg) return { fg: hexRgb(sign.fg), grad: null, bg: sign.bg || '#050506' };
    let th = themeById(sign.theme);
    if (!th.free && !isPro()) th = THEMES[0];
    return { fg: hexRgb(th.grad ? th.grad[0] : th.fg), grad: th.grad || null, bg: th.bg };
  }

  /* ---------------- LED renderer ---------------- */
  const canvas = $('#led');
  const ctx = canvas.getContext('2d');
  const off = document.createElement('canvas');
  const octx = off.getContext('2d', { willReadFrequently: true });
  let W = 0, H = 0, DPR = 1;
  let cols = 0, rows = 0, cell = 10, ox = 0, oy = 0;
  let mask = null, maskColors = null, maskW = 0;
  let maskKey = '';
  let scroll = 0;
  let paused = false;
  let time = 0;
  let bounceDir = 1;
  let glitchSeed = 0;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    layout();
    maskKey = '';
  }
  function layout() {
    rows = clamp(S.rows | 0, 8, 48);
    // leave a small margin
    // keep at least ~20 columns visible so letters stay readable on portrait phones
    cell = Math.min((H * 0.92) / rows, (W * 0.98) / 20);
    cols = Math.max(8, Math.floor((W * 0.98) / cell));
    ox = (W - cols * cell) / 2; oy = (H - rows * cell) / 2;
  }

  function buildMask(sign) {
    const key = sign.text + '|' + rows + '|' + S.font;
    if (key === maskKey && mask) return;
    maskKey = key;
    const text = sign.text && sign.text.length ? sign.text : ' ';
    const fontPx = Math.max(4, Math.round(rows * (S.font / 100) * 1.25));
    octx.font = '700 ' + fontPx + 'px "Segoe UI Emoji", "Noto Color Emoji", ui-sans-serif, system-ui, Arial, sans-serif';
    const m = octx.measureText(text);
    const tw = Math.ceil(m.width) + 4;
    off.width = Math.max(1, tw); off.height = rows;
    octx.clearRect(0, 0, off.width, off.height);
    octx.font = '700 ' + fontPx + 'px "Segoe UI Emoji", "Noto Color Emoji", ui-sans-serif, system-ui, Arial, sans-serif';
    octx.textBaseline = 'alphabetic';
    // fit the glyphs vertically inside the matrix rows
    const tm = octx.measureText(text);
    const asc = tm.actualBoundingBoxAscent || fontPx * 0.8, desc = tm.actualBoundingBoxDescent || fontPx * 0.25;
    const maxH = rows * 0.94;
    let scaleY = 1;
    if (asc + desc > maxH) scaleY = maxH / (asc + desc);
    octx.fillStyle = '#ffffff';
    const baseY = (rows + (asc - desc) * scaleY) / 2;
    octx.save();
    octx.translate(0, baseY);
    octx.scale(1, scaleY);
    octx.fillText(text, 2, 0);
    octx.restore();
    const data = octx.getImageData(0, 0, off.width, off.height).data;
    maskW = off.width;
    mask = new Float32Array(maskW * rows);
    maskColors = new Uint8Array(maskW * rows * 3);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < maskW; x++) {
        const i = (y * maskW + x) * 4;
        const a = data[i + 3] / 255;
        const idx = y * maskW + x;
        mask[idx] = a >= 0.42 ? 1 : a >= 0.25 ? 0.5 : 0;
        maskColors[idx * 3] = data[i]; maskColors[idx * 3 + 1] = data[i + 1]; maskColors[idx * 3 + 2] = data[i + 2];
      }
    }
    scroll = 0;
  }

  function shapePath(cx, cy, r, shape) {
    ctx.beginPath();
    if (shape === 'square') { const s = r * 1.75; ctx.rect(cx - s / 2, cy - s / 2, s, s); }
    else if (shape === 'diamond') { const s = r * 1.3; ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy); ctx.lineTo(cx, cy + s); ctx.lineTo(cx - s, cy); ctx.closePath(); }
    else if (shape === 'hexagon') { for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const x = cx + Math.cos(a) * r * 1.08, y = cy + Math.sin(a) * r * 1.08; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.closePath(); }
    else ctx.arc(cx, cy, r, 0, Math.PI * 2);
  }

  function draw(dt) {
    time += dt;
    const sign = activeSign();
    buildMask(sign);
    const col = colorsFor(sign);
    let effect = sign.effect;
    if (!EFFECTS.find((e) => e.id === effect) || (!isPro() && !EFFECTS.find((e) => e.id === effect).free)) effect = 'steady';
    let shape = S.shape; if (!FREE_SHAPES.includes(shape) && !isPro()) shape = 'circle';
    let border = S.border; if (!FREE_BORDERS.includes(border) && !isPro()) border = 'none';

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = col.bg;
    ctx.fillRect(0, 0, W, H);
    // subtle panel texture
    ctx.save();
    if (S.mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    if (S.rotate) { ctx.translate(W, H); ctx.rotate(Math.PI); }

    // scrolling logic
    const dir = sign.dir;
    const speed = sign.speed; // columns per second-ish
    const fits = maskW <= cols;
    const cps = speed * 2.2;
    let offset; // mask column at screen column 0
    const staticMode = dir === 'static' && effect !== 'bounce';
    if (effect === 'bounce') {
      const range = Math.max(0, maskW - cols);
      if (range === 0) offset = -Math.floor((cols - maskW) / 2);
      else {
        if (!paused) scroll += dt * cps * bounceDir;
        if (scroll > range) { scroll = range; bounceDir = -1; }
        if (scroll < 0) { scroll = 0; bounceDir = 1; }
        offset = scroll;
      }
    } else if (staticMode) {
      offset = fits ? -Math.floor((cols - maskW) / 2) : 0;
    } else if (!paused) {
      scroll += dt * cps;
    }
    if (effect !== 'bounce' && !staticMode) {
      const span = maskW + cols;
      const s = scroll % span;
      offset = dir === 'right' ? maskW - s : s - cols;
    }
    offset = Math.floor(offset);

    // global effect intensity
    let globalA = 1;
    if (effect === 'pulse') globalA = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 3));
    if (effect === 'blink') globalA = (time % 1) < 0.6 ? 1 : 0.05;
    let reveal = Infinity;
    if (effect === 'typewriter') { const total = maskW + 4; reveal = Math.floor((time * (speed + 2)) % (total + 12)); }

    const glitchOn = effect === 'glitch' && ((time * 3) % 1) < 0.18;
    if (glitchOn && Math.random() < 0.3) glitchSeed = Math.floor(Math.random() * 1000);

    const r = cell * 0.38;
    const bright = S.bright / 100;
    const glow = S.glow / 100;
    const bgc = hexRgb(col.bg);
    const lightBg = (bgc[0] + bgc[1] + bgc[2]) / 3 > 140;

    // unlit LEDs
    if (S.unlit) {
      ctx.fillStyle = lightBg ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.055)';
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { shapePath(ox + x * cell + cell / 2, oy + y * cell + cell / 2, r * 0.9, shape); ctx.fill(); }
    }

    for (let y = 0; y < rows; y++) {
      let rowShift = 0;
      if (glitchOn) { const h = Math.sin(y * 12.9898 + glitchSeed) * 43758.5453; if ((h - Math.floor(h)) > 0.7) rowShift = Math.round(((h - Math.floor(h)) - 0.85) * 20); }
      for (let x = 0; x < cols; x++) {
        const mx = x + offset + rowShift;
        if (mx < 0 || mx >= maskW) continue;
        const idx = y * maskW + mx;
        let v = mask[idx];
        if (v <= 0) continue;
        if (effect === 'typewriter' && mx > reveal) continue;
        let c;
        const ci = idx * 3;
        const sr = maskColors[ci], sg = maskColors[ci + 1], sb = maskColors[ci + 2];
        const colorful = Math.max(sr, sg, sb) - Math.min(sr, sg, sb) > 40;
        if (colorful) c = [sr, sg, sb];
        else if (effect === 'rainbow') c = hsl(x * 9 + y * 4 - time * 90, 95, 58);
        else if (col.grad) c = gradAt(col.grad, cols > 1 ? x / (cols - 1) : 0);
        else c = col.fg;
        let a = v * globalA * bright;
        if (effect === 'scanline') { const band = ((time * 0.6) % 1.3) * (rows + 6) - 3; a *= 0.45 + 0.55 * Math.max(0, 1 - Math.abs(y - band) / 3); }
        if (effect === 'sparkle') { const n = Math.sin(x * 91.7 + y * 47.3 + Math.floor(time * 12) * 13.1) * 43758.5453; const f = n - Math.floor(n); if (f > 0.86) { c = mix(c, [255, 255, 255], 0.8); a = Math.min(1, a * 1.3); } else a *= 0.8; }
        if (glitchOn && rowShift !== 0) c = [c[0], c[2], c[1]];
        const cx = ox + x * cell + cell / 2, cy = oy + y * cell + cell / 2;
        if (glow > 0 && !lightBg) {
          ctx.fillStyle = rgbStr(c, 0.16 * glow * a);
          shapePath(cx, cy, r * (1.4 + glow * 0.9), shape); ctx.fill();
        }
        ctx.fillStyle = rgbStr(c, Math.min(1, a));
        shapePath(cx, cy, r, shape); ctx.fill();
        // hot core
        if (!lightBg) { ctx.fillStyle = rgbStr(mix(c, [255, 255, 255], 0.55), 0.7 * a); shapePath(cx - r * 0.15, cy - r * 0.15, r * 0.38, shape); ctx.fill(); }
      }
    }

    // borders
    if (border !== 'none') drawBorder(border, col, time);
    ctx.restore();

    // vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, lightBg ? 'rgba(0,0,0,.12)' : 'rgba(0,0,0,.45)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    // playlist advance
    if (S.playlistOn && S.playlist.length > 0 && !paused) {
      const s = S.playlist[pl.index % S.playlist.length];
      const dur = Math.max(1, +s.duration || 8) * 1000;
      if (!pl.started) pl.started = performance.now();
      if (performance.now() - pl.started >= dur) {
        if (pl.index + 1 >= S.playlist.length && !S.loop) { /* stay on last */ }
        else { pl.index = (pl.index + 1) % S.playlist.length; scroll = 0; maskKey = ''; renderPlaylist(); }
        pl.started = performance.now();
      }
    }
  }

  function drawBorder(kind, col, t) {
    const c = col.grad ? hexRgb(col.grad[0]) : col.fg;
    const inset = cell * 0.5;
    const pts = [];
    const x0 = inset, y0 = inset, x1 = W - inset, y1 = H - inset;
    const step = Math.max(8, cell * 0.9);
    for (let x = x0; x <= x1; x += step) pts.push([x, y0]);
    for (let y = y0 + step; y <= y1; y += step) pts.push([x1, y]);
    for (let x = x1 - step; x >= x0; x -= step) pts.push([x, y1]);
    for (let y = y1 - step; y > y0; y -= step) pts.push([x0, y]);
    if (kind === 'dashed') {
      ctx.fillStyle = rgbStr(c, 0.9);
      pts.forEach((p, i) => { if (i % 2) return; ctx.beginPath(); ctx.arc(p[0], p[1], cell * 0.22, 0, Math.PI * 2); ctx.fill(); });
    } else if (kind === 'chase') {
      const head = Math.floor(t * 18) % pts.length;
      pts.forEach((p, i) => {
        const d = (i - head + pts.length) % pts.length;
        const a = d < 6 ? 1 - d / 6 : 0.12;
        ctx.fillStyle = rgbStr(c, a);
        ctx.beginPath(); ctx.arc(p[0], p[1], cell * 0.24, 0, Math.PI * 2); ctx.fill();
      });
    } else if (kind === 'double') {
      ctx.strokeStyle = rgbStr(c, 0.95); ctx.shadowColor = rgbStr(c, 1); ctx.shadowBlur = 16;
      ctx.lineWidth = Math.max(2, cell * 0.16);
      ctx.strokeRect(inset * 0.6, inset * 0.6, W - inset * 1.2, H - inset * 1.2);
      ctx.strokeRect(inset * 2, inset * 2, W - inset * 4, H - inset * 4);
      ctx.shadowBlur = 0;
    }
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    try { draw(dt); } catch (e) { if (!loop.failed) { loop.failed = true; console.error(e); } }
    requestAnimationFrame(loop);
  }

  /* ---------------- UI build ---------------- */
  function buildUI() {
    $('#themeGrid').innerHTML = THEMES.map((t) => {
      const fg = t.grad ? 'linear-gradient(90deg,' + t.grad.join(',') + ')' : t.fg;
      const style = t.grad ? 'background-image:' + fg + '; -webkit-background-clip:text; background-clip:text; color:transparent;' : 'color:' + t.fg + '; text-shadow: 0 0 8px ' + t.fg + ';';
      return '<button class="theme-card" data-theme="' + t.id + '"><span class="theme-prev" style="background-color:' + t.bg + '"><span style="' + style + '">LED</span></span><span>' + t.name + '</span></button>';
    }).join('');
    $('#effectGrid').innerHTML = EFFECTS.map((e) => '<button data-effect="' + e.id + '">' + e.name + '</button>').join('');
    const presetBtn = (p, i, cls) => '<button class="' + cls + '" data-preset="' + i + '">' + escapeHtml(p.text) + '</button>';
    $('#presetStrip').innerHTML = PRESETS.map((p, i) => presetBtn(p, i, 'preset-chip')).join('');
    $('#presetGrid').innerHTML = PRESETS.map((p, i) => presetBtn(p, i, 'preset-card')).join('');
    const cats = Object.keys(EMOJI);
    $('#emojiCats').innerHTML = cats.map((c, i) => '<button data-cat="' + c + '"' + (i === 0 ? ' class="active"' : '') + '>' + c + '</button>').join('');
    renderEmoji(cats[0]);
    $('#slideList');
  }
  function renderEmoji(cat) {
    $('#emojiGrid').innerHTML = EMOJI[cat].map((e) => '<button data-emoji="' + e + '" aria-label="Insert ' + e + '">' + e + '</button>').join('');
    $$('#emojiCats button').forEach((b) => b.classList.toggle('active', b.dataset.cat === cat));
  }

  function applyUI() {
    document.body.classList.toggle('pro', isPro());
    $$('.theme-card').forEach((c) => {
      const t = themeById(c.dataset.theme);
      c.classList.toggle('active', !S.custom && t.id === S.theme);
      const locked = !t.free && !isPro();
      let chip = $('.pro-chip', c); if (locked && !chip) { chip = document.createElement('span'); chip.className = 'pro-chip'; chip.textContent = 'PRO'; c.appendChild(chip); } if (!locked && chip) chip.remove();
    });
    $$('#effectGrid button').forEach((b) => {
      const e = EFFECTS.find((x) => x.id === b.dataset.effect);
      b.classList.toggle('active', e.id === S.effect);
      const locked = !e.free && !isPro();
      let chip = $('.pro-chip', b); if (locked && !chip) { chip = document.createElement('span'); chip.className = 'pro-chip'; chip.textContent = 'PRO'; b.appendChild(chip); } if (!locked && chip) chip.remove();
    });
    $$('#shapeGrid button').forEach((b) => {
      b.classList.toggle('active', b.dataset.shape === S.shape);
      const locked = !FREE_SHAPES.includes(b.dataset.shape) && !isPro();
      let chip = $('.pro-chip', b); if (locked && !chip) { chip = document.createElement('span'); chip.className = 'pro-chip'; chip.textContent = 'PRO'; b.appendChild(chip); } if (!locked && chip) chip.remove();
    });
    $$('#segBorder button').forEach((b) => {
      b.classList.toggle('active', b.dataset.border === S.border);
      b.textContent = b.textContent.replace(' 🔒', '');
      if (!FREE_BORDERS.includes(b.dataset.border) && !isPro()) b.textContent += ' 🔒';
    });
    $$('#segDir button').forEach((b) => b.classList.toggle('active', b.dataset.dir === S.dir));
    $$('[data-preset]').forEach((b) => b.classList.toggle('active', PRESETS[+b.dataset.preset].text === S.text));
    $('#btnMirror').classList.toggle('on', !!S.mirror);
    $('#btnRotate').classList.toggle('on', !!S.rotate);
    $('#btnWake').classList.toggle('on', !!S.wake);
    $('#playlistPill').hidden = !(S.playlistOn && S.playlist.length);
    $('#proStatus').textContent = isPro() ? 'Pro Preview active' : 'Free plan';
    ['#optProPreview', '#optProPreview2'].forEach((s) => { $(s).checked = isPro(); });
    maskKey = '';
  }
  function syncInputs() {
    const set = (id, v) => { $(id).checked = !!v; };
    set('#optCustom', S.custom); set('#optUnlit', S.unlit); set('#optMirror', S.mirror); set('#optRotate', S.rotate);
    set('#optWake', S.wake); set('#optAutoHide', S.autoHide); set('#optPlaylist', S.playlistOn); set('#optLoop', S.loop);
    $('#optFg').value = S.fg; $('#optBg').value = S.bg;
    const val = (id, v, out, suf) => { $(id).value = v; $(out).textContent = v + (suf || ''); };
    val('#optRows', S.rows, '#outRows', '');
    val('#optFont', S.font, '#outFont', '%');
    val('#optGlow', S.glow, '#outGlow', '%');
    val('#optBright', S.bright, '#outBright', '%');
    val('#optSpeed', S.speed, '#outSpeed', '');
    $('#msgText').value = S.text; $('#quickText').value = S.text;
  }

  function setText(t) {
    S.text = t; save();
    if ($('#msgText').value !== t) $('#msgText').value = t;
    if ($('#quickText').value !== t) $('#quickText').value = t;
    maskKey = ''; scroll = 0;
    if (S.playlistOn) { S.playlistOn = false; $('#optPlaylist').checked = false; }
    applyUI();
  }

  /* ---------------- saved signs ---------------- */
  function currentSignData() {
    return { text: S.text, theme: S.theme, custom: S.custom, fg: S.fg, bg: S.bg, speed: S.speed, effect: S.effect, dir: S.dir };
  }
  function renderSaved() {
    const ul = $('#savedList');
    if (!S.saved.length) { ul.innerHTML = '<li class="muted">No saved signs yet. Use “Save sign” in the Message tab.</li>'; return; }
    ul.innerHTML = S.saved.map((s, i) => {
      const th = themeById(s.theme); const c = s.custom ? s.fg : (th.grad ? th.grad[0] : th.fg);
      return '<li data-i="' + i + '"><span class="sv-dot" style="background:' + c + ';color:' + c + '"></span><button class="sv-load">' + escapeHtml(s.text) + '</button>' +
        '<button class="mini-btn sv-add" aria-label="Add to playlist" title="Add to playlist">＋</button><button class="mini-btn sv-del" aria-label="Delete saved sign">✕</button></li>';
    }).join('');
  }
  function saveSign() {
    if (!isPro() && S.saved.length >= 5) { openPaywall('The free plan saves 5 signs. Pro saves unlimited signs.'); return; }
    S.saved.unshift(currentSignData()); save(); renderSaved(); toast('Sign saved');
  }
  function loadSign(s) {
    Object.assign(S, { text: s.text, theme: s.theme || 'classic', custom: !!s.custom, fg: s.fg || S.fg, bg: s.bg || S.bg, speed: s.speed || S.speed, effect: s.effect || S.effect, dir: s.dir || S.dir });
    S.playlistOn = false; save(); syncInputs(); applyUI();
  }

  /* ---------------- playlist ---------------- */
  function renderPlaylist() {
    const ol = $('#slideList');
    $('#slideCount').textContent = S.playlist.length;
    if (!S.playlist.length) { ol.innerHTML = '<li class="muted">No slides yet. Add the current sign to start a playlist.</li>'; return; }
    const themeOpts = (sel) => THEMES.map((t) => '<option value="' + t.id + '"' + (t.id === sel ? ' selected' : '') + '>' + t.name + (t.free ? '' : ' (Pro)') + '</option>').join('');
    const effOpts = (sel) => EFFECTS.map((e) => '<option value="' + e.id + '"' + (e.id === sel ? ' selected' : '') + '>' + e.name + (e.free ? '' : ' (Pro)') + '</option>').join('');
    ol.innerHTML = S.playlist.map((s, i) => {
      const th = themeById(s.theme);
      const playing = S.playlistOn && (pl.index % S.playlist.length) === i;
      return '<li class="slide' + (playing ? ' playing' : '') + '" data-i="' + i + '"><div class="slide-top"><span class="sn">' + (i + 1) + '</span>' +
        '<input type="text" class="sl-text" maxlength="200" value="' + escapeHtml(s.text) + '" aria-label="Slide text">' +
        '<button class="mini-btn sl-up" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button class="mini-btn sl-down" aria-label="Move down"' + (i === S.playlist.length - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button class="mini-btn sl-del" aria-label="Delete slide">✕</button></div>' +
        '<div class="slide-opts"><label>Theme <select class="sl-theme">' + themeOpts(s.theme) + '</select></label>' +
        '<label>Color <input type="color" class="sl-fg" value="' + (s.custom && s.fg ? s.fg : (th.grad ? th.grad[0] : th.fg)) + '" aria-label="Slide color"></label>' +
        (s.custom ? '<button class="mini-btn sl-uncolor" title="Use theme color">↺</button>' : '') +
        '<label>Speed <input type="number" class="sl-speed" min="1" max="20" value="' + (s.speed || S.speed) + '"></label>' +
        '<label>Effect <select class="sl-effect">' + effOpts(s.effect || 'steady') + '</select></label>' +
        '<label>Seconds <input type="number" class="sl-dur" min="1" max="600" value="' + (s.duration || 8) + '"></label></div></li>';
    }).join('');
  }
  function addSlide(data) {
    if (!isPro() && S.playlist.length >= 3) { openPaywall('The free plan has 3 playlist slides. Pro unlocks unlimited slides.'); return false; }
    S.playlist.push({ ...data, duration: 8 });
    save(); renderPlaylist(); toast('Added to playlist');
    return true;
  }

  /* ---------------- panel / chrome ---------------- */
  let hideTimer = null, hintTimer = null;
  function showUI() {
    document.body.classList.add('ui-visible'); document.body.classList.remove('show-hint');
    clearTimeout(hideTimer);
    if (S.autoHide) hideTimer = setTimeout(hideUI, 7000);
  }
  function hideUI() {
    if (!$('#panel').hidden || !$('#proModal').hidden || /input|textarea/i.test(document.activeElement.tagName)) { hideTimer = setTimeout(hideUI, 3000); return; }
    document.body.classList.remove('ui-visible');
    document.body.classList.add('show-hint');
    clearTimeout(hintTimer); hintTimer = setTimeout(() => document.body.classList.remove('show-hint'), 3000);
  }
  function openPanel(tab) { $('#panel').hidden = false; $('#scrim').hidden = false; $('#btnPanel').setAttribute('aria-expanded', 'true'); if (tab) selectTab(tab); showUI(); }
  function closePanel() { $('#panel').hidden = true; $('#scrim').hidden = true; $('#btnPanel').setAttribute('aria-expanded', 'false'); showUI(); }
  function selectTab(tab) {
    $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tab));
    $$('.tabpane').forEach((p) => { p.hidden = p.dataset.pane !== tab; });
    if (tab === 'saved') renderSaved();
    if (tab === 'playlist') renderPlaylist();
  }

  /* ---------------- wake / fullscreen ---------------- */
  let wakeLock = null;
  async function applyWake() {
    const supported = 'wakeLock' in navigator;
    $('#wakeNote').textContent = supported ? 'Keeps the screen on while NeonTicker is open' : 'Not supported by this browser';
    try {
      if (S.wake && supported && !wakeLock && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
      else if (!S.wake && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { wakeLock = null; }
    $('#btnWake').classList.toggle('on', !!S.wake);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { applyWake(); last = performance.now(); } });
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else toast('Fullscreen is not available in this browser');
    } catch (e) { toast('Fullscreen is not available here'); }
  }
  document.addEventListener('fullscreenchange', () => $('#btnFull').classList.toggle('on', !!document.fullscreenElement));

  /* ---------------- monetization ---------------- */
  let paywallPlan = 'yearly';
  const listeners = [];
  function openPaywall(reason) { $('#proReason').textContent = reason || 'Unlock the full LED marquee studio.'; $('#proModal').hidden = false; showUI(); }
  function closePaywall() { $('#proModal').hidden = true; }
  function setPro(on) {
    S.proPreview = !!on; save();
    applyUI(); renderPlaylist();
    listeners.forEach((cb) => { try { cb(isPro()); } catch (e) {} });
    toast(isPro() ? 'Pro Preview on — everything unlocked' : 'Pro Preview off — Free plan');
  }
  window.JonidgeMonetization = {
    app: 'neon-ticker', isPro, setProPreview: setPro, showPaywall: openPaywall, hidePaywall: closePaywall,
    getSelectedPlan: () => paywallPlan,
    purchase(plan) { paywallPlan = plan || paywallPlan; setPro(true); return Promise.resolve({ ok: true, demo: true, plan: paywallPlan }); },
    restorePurchases() { toast(isPro() ? 'Restore complete: Pro Preview is active' : 'No previous purchases found in this web demo'); return Promise.resolve({ restored: isPro(), demo: true }); },
    ads: { isVisible: () => !isPro(), show() { if (!isPro()) $('#adSlot').hidden = false; }, hide() { $('#adSlot').hidden = true; } },
    onChange(cb) { if (typeof cb === 'function') listeners.push(cb); },
  };

  /* ---------------- events ---------------- */
  let lastFocus = null;
  function bind() {
    $('#btnPanel').addEventListener('click', () => ($('#panel').hidden ? openPanel() : closePanel()));
    $('#btnClosePanel').addEventListener('click', closePanel);
    $('#scrim').addEventListener('click', closePanel);
    $$('.tab').forEach((t) => t.addEventListener('click', () => selectTab(t.dataset.tab)));
    $('#stage').addEventListener('click', () => {
      if (!document.body.classList.contains('ui-visible')) { showUI(); return; }
      if (S.autoHide) { clearTimeout(hideTimer); hideUI(); }
    });

    $('#btnPlay').addEventListener('click', () => {
      paused = !paused;
      $('#playIcon').innerHTML = paused ? '<path d="M7 5l12 7-12 7z"/>' : '<path d="M8 5v14M16 5v14"/>';
      $('#btnPlay').setAttribute('aria-label', paused ? 'Resume scrolling' : 'Pause scrolling');
      $('#btnPlay').classList.toggle('on', paused);
    });
    const toggleMirror = () => { S.mirror = !S.mirror; $('#optMirror').checked = S.mirror; save(); applyUI(); toast(S.mirror ? 'Mirror mode on' : 'Mirror mode off'); };
    $('#btnMirror').addEventListener('click', toggleMirror);
    $('#btnRotate').addEventListener('click', () => { S.rotate = !S.rotate; $('#optRotate').checked = S.rotate; save(); applyUI(); });
    $('#btnFull').addEventListener('click', toggleFullscreen);
    $('#btnWake').addEventListener('click', () => { S.wake = !S.wake; $('#optWake').checked = S.wake; save(); applyWake(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (!$('#proModal').hidden) closePaywall(); else if (!$('#panel').hidden) closePanel(); }
      if (/input|textarea|select/i.test(e.target.tagName)) return;
      if (e.key.toLowerCase() === 'f') toggleFullscreen();
      if (e.key === ' ') { e.preventDefault(); $('#btnPlay').click(); }
      if (e.key.toLowerCase() === 'm') toggleMirror();
      showUI();
    });

    // text
    $('#quickText').addEventListener('input', (e) => setText(e.target.value));
    $('#msgText').addEventListener('input', (e) => setText(e.target.value));
    ['#quickText', '#msgText'].forEach((s) => $(s).addEventListener('focus', (e) => { lastFocus = e.target; showUI(); }));
    const toggleEmoji = () => { const d = $('#emojiDrawer'); d.hidden = !d.hidden; if (!d.hidden) { openPanel('message'); } };
    $('#btnEmoji').addEventListener('click', () => { const d = $('#emojiDrawer'); d.hidden = !d.hidden; });
    $('#btnEmojiQuick').addEventListener('click', toggleEmoji);
    $('#emojiCats').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) renderEmoji(b.dataset.cat); });
    $('#emojiGrid').addEventListener('mousedown', (e) => e.preventDefault());
    $('#emojiGrid').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-emoji]'); if (!b) return;
      const target = lastFocus && (lastFocus.id === 'quickText' || lastFocus.id === 'msgText') ? lastFocus : $('#msgText');
      const start = target.selectionStart ?? target.value.length, end = target.selectionEnd ?? target.value.length;
      const v = target.value.slice(0, start) + b.dataset.emoji + target.value.slice(end);
      setText(v.slice(0, 200));
      try { target.setSelectionRange(start + b.dataset.emoji.length, start + b.dataset.emoji.length); } catch (err) {}
    });
    $('#btnSaveSign').addEventListener('click', saveSign);

    // presets
    const presetClick = (e) => {
      const b = e.target.closest('[data-preset]'); if (!b) return;
      const p = PRESETS[+b.dataset.preset];
      S.theme = p.theme || S.theme; S.custom = false; S.dir = p.dir || 'left'; S.effect = p.effect || 'steady';
      setText(p.text); syncInputs(); applyUI();
      const th = themeById(S.theme); const ef = EFFECTS.find((x) => x.id === S.effect);
      if (!isPro() && (!th.free || !ef.free)) toast('Showing free styling — Pro unlocks this preset\'s theme and effect');
    };
    $('#presetStrip').addEventListener('click', presetClick);
    $('#presetGrid').addEventListener('click', presetClick);

    // style
    $('#themeGrid').addEventListener('click', (e) => {
      const c = e.target.closest('.theme-card'); if (!c) return;
      const t = themeById(c.dataset.theme);
      S.theme = t.id; S.custom = false; $('#optCustom').checked = false; save(); applyUI();
      if (!t.free && !isPro()) openPaywall(t.name + ' is a Pro theme. Preview it live, and unlock it with Pro.');
    });
    $('#optCustom').addEventListener('change', (e) => {
      if (e.target.checked && !isPro()) { e.target.checked = false; openPaywall('Custom LED and background colors are part of NeonTicker Pro.'); return; }
      S.custom = e.target.checked; save(); applyUI();
    });
    $('#optFg').addEventListener('input', (e) => {
      if (!isPro()) { openPaywall('Custom colors are part of NeonTicker Pro.'); return; }
      S.fg = e.target.value; S.custom = true; $('#optCustom').checked = true; save(); applyUI();
    });
    $('#optBg').addEventListener('input', (e) => {
      if (!isPro()) { openPaywall('Custom colors are part of NeonTicker Pro.'); return; }
      S.bg = e.target.value; S.custom = true; $('#optCustom').checked = true; save(); applyUI();
    });
    $('#shapeGrid').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      S.shape = b.dataset.shape; save(); applyUI();
      if (!FREE_SHAPES.includes(S.shape) && !isPro()) openPaywall('Diamond and hexagon pixels are part of NeonTicker Pro.');
    });
    $('#segBorder').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      S.border = b.dataset.border; save(); applyUI();
      if (!FREE_BORDERS.includes(S.border) && !isPro()) openPaywall('Chasing lights and neon double frames are part of NeonTicker Pro.');
    });
    const range = (id, key, out, suf, after) => $(id).addEventListener('input', (e) => { S[key] = +e.target.value; $(out).textContent = S[key] + (suf || ''); save(); if (after) after(); });
    range('#optRows', 'rows', '#outRows', '', () => { layout(); maskKey = ''; });
    range('#optFont', 'font', '#outFont', '%', () => { maskKey = ''; });
    range('#optGlow', 'glow', '#outGlow', '%');
    range('#optBright', 'bright', '#outBright', '%');
    range('#optSpeed', 'speed', '#outSpeed', '');

    // motion
    $('#segDir').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.dir = b.dataset.dir; scroll = 0; save(); applyUI(); });
    $('#effectGrid').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      S.effect = b.dataset.effect; scroll = 0; save(); applyUI();
      const ef = EFFECTS.find((x) => x.id === S.effect);
      if (!ef.free && !isPro()) openPaywall(ef.name + ' is a Pro effect. Preview is shown as Steady until Pro is on.');
    });
    const chk = (id, key, after) => $(id).addEventListener('change', (e) => { S[key] = e.target.checked; save(); if (after) after(); applyUI(); });
    chk('#optUnlit', 'unlit');
    chk('#optMirror', 'mirror');
    chk('#optRotate', 'rotate');
    chk('#optWake', 'wake', applyWake);
    chk('#optAutoHide', 'autoHide', showUI);
    chk('#optLoop', 'loop');
    $('#optPlaylist').addEventListener('change', (e) => {
      if (e.target.checked && !S.playlist.length) { e.target.checked = false; toast('Add slides to the playlist first'); return; }
      S.playlistOn = e.target.checked; pl.index = 0; pl.started = 0; scroll = 0; maskKey = ''; save(); applyUI(); renderPlaylist();
    });

    // playlist editing
    $('#btnAddSlide').addEventListener('click', () => addSlide(currentSignData()));
    $('#btnAddSaved').addEventListener('click', () => { selectTab('saved'); toast('Tap ＋ next to a saved sign'); });
    $('#slideList').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-i]'); if (!li) return;
      const i = +li.dataset.i;
      if (e.target.classList.contains('sl-del')) S.playlist.splice(i, 1);
      else if (e.target.classList.contains('sl-up') && i > 0) { [S.playlist[i - 1], S.playlist[i]] = [S.playlist[i], S.playlist[i - 1]]; }
      else if (e.target.classList.contains('sl-down') && i < S.playlist.length - 1) { [S.playlist[i + 1], S.playlist[i]] = [S.playlist[i], S.playlist[i + 1]]; }
      else if (e.target.classList.contains('sl-uncolor')) S.playlist[i].custom = false;
      else return;
      if (!S.playlist.length) S.playlistOn = false;
      pl.index = 0; save(); renderPlaylist(); applyUI(); syncInputs();
    });
    $('#slideList').addEventListener('input', (e) => {
      const li = e.target.closest('li[data-i]'); if (!li) return;
      const s = S.playlist[+li.dataset.i]; if (!s) return;
      const c = e.target.classList;
      if (c.contains('sl-text')) s.text = e.target.value;
      else if (c.contains('sl-fg')) {
        if (!isPro()) { openPaywall('Custom slide colors are part of NeonTicker Pro.'); return; }
        s.fg = e.target.value; s.custom = true;
      }
      else if (c.contains('sl-speed')) s.speed = clamp(+e.target.value || 8, 1, 20);
      else if (c.contains('sl-dur')) s.duration = clamp(+e.target.value || 8, 1, 600);
      maskKey = ''; save();
    });
    $('#slideList').addEventListener('change', (e) => {
      const li = e.target.closest('li[data-i]'); if (!li) return;
      const s = S.playlist[+li.dataset.i]; if (!s) return;
      if (e.target.classList.contains('sl-theme')) {
        const t = themeById(e.target.value);
        s.theme = t.id; s.custom = false;
        if (!t.free && !isPro()) openPaywall(t.name + ' is a Pro theme.');
      } else if (e.target.classList.contains('sl-effect')) {
        const ef = EFFECTS.find((x) => x.id === e.target.value);
        s.effect = ef.id;
        if (!ef.free && !isPro()) openPaywall(ef.name + ' is a Pro effect.');
      }
      maskKey = ''; save(); renderPlaylist();
    });

    // saved
    $('#savedList').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-i]'); if (!li) return;
      const i = +li.dataset.i; const s = S.saved[i];
      if (e.target.classList.contains('sv-del')) { S.saved.splice(i, 1); save(); renderSaved(); }
      else if (e.target.classList.contains('sv-add')) addSlide({ ...s });
      else if (e.target.closest('.sv-load')) { loadSign(s); closePanel(); toast('Loaded: ' + s.text); }
    });

    // monetization
    ['#btnOpenPaywall', '#btnAdPro'].forEach((s) => $(s).addEventListener('click', () => openPaywall()));
    $('#btnPaywallX').addEventListener('click', closePaywall);
    $('#proModal').addEventListener('click', (e) => { if (e.target === $('#proModal')) closePaywall(); });
    $$('#plans .plan').forEach((p) => p.addEventListener('click', () => { paywallPlan = p.dataset.plan; $$('#plans .plan').forEach((x) => x.setAttribute('aria-checked', x === p ? 'true' : 'false')); }));
    $('#btnBuy').addEventListener('click', () => { window.JonidgeMonetization.purchase(paywallPlan).then(() => closePaywall()); });
    ['#btnRestore', '#btnRestore2'].forEach((s) => $(s).addEventListener('click', () => window.JonidgeMonetization.restorePurchases()));
    ['#optProPreview', '#optProPreview2'].forEach((s) => $(s).addEventListener('change', (e) => setPro(e.target.checked)));

    window.addEventListener('resize', resize);
  }

  /* ---------------- init ---------------- */
  function init() {
    buildUI();
    bind();
    syncInputs();
    resize();
    applyUI();
    renderSaved();
    renderPlaylist();
    applyWake();
    showUI();
    requestAnimationFrame(loop);
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
  init();
  window.__NT = { S, THEMES, EFFECTS, PRESETS, isPro, save, toast, setText, activeSign, applyUI, get mask() { return mask; }, get maskW() { return maskW; }, get rows() { return rows; } };
})();
