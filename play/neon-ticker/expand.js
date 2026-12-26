/* NeonTicker expansion — Jonidge. 24 display styles, 24 effects, multi-line, live modes, pixel editor, 12 borders, 80 presets, Friend Pack. */
(() => {
  'use strict';
  const N = window.__NT; if (!N) return;
  const S = N.S, isPro = () => N.isPro();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const TAU = Math.PI * 2;
  const XKEY = 'jonidge.neonticker.studio.v1';
  const FP_KEY = 'jonidge.invite.friendPack.neon-ticker';
  const fpOn = () => { try { return localStorage.getItem(FP_KEY) === '1'; } catch (e) { return false; } };

  const STYLES = [
    ['led', 'LED Matrix', true], ['crt', 'CRT Scanline', true], ['flap', 'Split-Flap Board', true], ['marquee', 'Cinema Marquee', true],
    ['tube', 'Neon Glass Tube', true], ['holo', 'Hologram', false], ['vfd', 'VFD Phosphor', true], ['stadium', 'Stadium Scoreboard', false],
    ['airport', 'Airport Board', false], ['printer', 'Dot-Matrix Printer', true], ['lcd', 'LCD Panel', true], ['billboard', 'Billboard', false],
    ['chalk', 'Chalkboard', true], ['arcade', 'Arcade Cabinet', false], ['pixel', 'Pixel Banner', true], ['laser', 'Laser Show', false],
    ['block3d', '3D Block', false], ['outline', 'Outline Tube', false], ['chrome', 'Chrome Bevel', false], ['paper', 'Paper Scroll', true],
    ['flipdigits', 'Flip Digits', false], ['terminal', 'Retro Terminal', true], ['glowstick', 'Glow Stick', false], ['starfield', 'Starfield Text', false],
  ].map(([id, name, free]) => ({ id, name, free }));
  const FRIEND_STYLES = [['stained', 'Friend Stained Glass'], ['brass', 'Friend Brass Plaque'], ['mosaic', 'Friend Mosaic Tile']].map(([id, name]) => ({ id, name, friend: true }));
  const ALL_STYLES = STYLES.concat(FRIEND_STYLES);
  const styleById = (id) => ALL_STYLES.find((s) => s.id === id);

  const EFFECTS = [
    ['steady', 'Steady', true], ['pulse', 'Pulse', true], ['blink', 'Blink', true], ['rainbow', 'Rainbow Sweep', false], ['scanline', 'Scanline', false],
    ['sparkle', 'Sparkle', false], ['glitch', 'Glitch', false], ['bounce', 'Bounce', true], ['typewriter', 'Typewriter', true],
    ['scroll', 'Scroll', true], ['strobe', 'Strobe', false], ['chase', 'Chase', false], ['wave', 'Wave', true], ['fireworks', 'Fireworks', false],
    ['trail', 'Sparkle Trail', false], ['slices', 'Glitch Slices', false], ['cycle', 'Colour Cycle', false], ['wipe', 'Wipe', false], ['zoom', 'Zoom', false],
    ['shake', 'Shake', true], ['assemble', 'Explode / Assemble', false], ['raindrop', 'Rain Drop', false], ['matrixrain', 'Matrix Rain', false], ['heartbeat', 'Heartbeat', false],
  ].map(([id, name, free]) => ({ id, name, free }));
  const BORDERS = [
    ['none', 'None', true], ['dashed', 'Dashed', true], ['chase', 'Chasing Lights', false], ['double', 'Neon Double', false],
    ['bulbs', 'Marquee Bulbs', true], ['corners', 'Corner Ornaments', true], ['rope', 'Rope Light', false], ['dots', 'Dot Frame', true],
    ['thick', 'Bold Frame', false], ['arrows', 'Arrow Chase', false], ['stars', 'Star Frame', false], ['vines', 'Vine Corners', false],
  ].map(([id, name, free]) => ({ id, name, free }));
  const MODES = [['text', 'Message'], ['clock', 'Clock'], ['countdown', 'Countdown'], ['countup', 'Count-up'], ['score', 'Scoreboard'], ['bpm', 'BPM Flash'], ['stopwatch', 'Stopwatch']];

  const PACKS = {
    Events: ['WELCOME TO THE SHOW ★', 'DOORS OPEN AT 7 PM', 'TONIGHT: LIVE MUSIC', 'GRAND OPENING!', 'THANK YOU FOR COMING', 'SEE YOU NEXT YEAR', 'REGISTRATION THIS WAY →', 'PHOTO BOOTH ←', 'VIP ENTRANCE', 'ENCORE!', 'WEDDING DAY ♥', 'CONGRATS GRADUATES!', 'HAPPY ANNIVERSARY'],
    'Desk status': ['IN A MEETING', 'FOCUS TIME', 'BE RIGHT BACK', 'ON A CALL — QUIET PLEASE', 'DO NOT DISTURB', 'AVAILABLE — COME IN', 'LUNCH BREAK', 'DEEP WORK IN PROGRESS', 'BACK IN 10 MINUTES', 'RECORDING IN PROGRESS', 'OUT OF OFFICE', 'ASK ME ANYTHING', 'BRB — COFFEE RUN ☕'],
    Parties: ['PARTY TIME ★', 'HAPPY BIRTHDAY 🎂', 'LET\'S CELEBRATE!', 'DANCE FLOOR →', 'KARAOKE NIGHT ♪', 'CHEERS! 🥂', 'GOOD VIBES ONLY', 'SURPRISE!', 'GAME NIGHT 🎲', 'WELCOME, FRIENDS!', 'BEST NIGHT EVER', 'CAKE TIME 🍰', 'ONE MORE SONG!'],
    Cafes: ['OPEN', 'CLOSED', 'FRESH COFFEE ☕', 'SOUP OF THE DAY', 'TRY OUR PASTRIES', 'ORDER HERE →', 'PICK-UP HERE', 'FREE WI-FI', 'HAPPY HOUR 4–6 PM', 'TAKE AWAY AVAILABLE', 'NEW MENU!', 'THANK YOU, COME AGAIN ♥', 'SEASONAL SPECIAL'],
    Streams: ['ON AIR', 'STARTING SOON', 'STREAM ENDING — THANKS!', 'NEW FOLLOWER ★', 'CHAT RULES: BE KIND', 'LIVE NOW ●', 'INTERMISSION', 'SUBSCRIBE FOR MORE', 'Q&A TIME', 'TECHNICAL BREAK', 'WELCOME TO THE STREAM', 'COMMUNITY NIGHT', 'THANKS FOR WATCHING!'],
    Sports: ['HOME 0 : 0 AWAY', 'GO TEAM!', 'GOAL!', 'HALF TIME', 'MATCH DAY', 'FINAL SCORE', 'WARM-UP IN PROGRESS', 'CHAMPIONS!', 'NEXT MATCH: SATURDAY', 'TIMEOUT', 'LAP 1', 'FINISH LINE →', 'GREAT GAME, EVERYONE!'],
    Seasonal: ['HAPPY NEW YEAR ✦', 'WINTER WISHES ❄', 'SPRING IS HERE 🌸', 'SUMMER VIBES ☀', 'AUTUMN DAYS 🍂', 'HAPPY HOLIDAYS', 'SPOOKY SEASON', 'HARVEST FESTIVAL', 'BACK TO SCHOOL', 'COUNTDOWN TO MIDNIGHT', 'SEASON\'S GREETINGS', 'FESTIVAL WEEKEND', 'WELCOME, NEW SEASON'],
  };
  const PRESET_LIST = [];
  Object.keys(PACKS).forEach((k) => PACKS[k].forEach((t) => PRESET_LIST.push({ pack: k, text: t })));

  const XD = { style: 'led', effect: '', border: '', lines: 1, mode: 'text', target: '', bpm: 120, scoreA: 0, scoreB: 0, nameA: 'HOME', nameB: 'AWAY', stamps: [], stampSize: 16, queue: [], queueOn: false, imported: [], swStart: 0, swAcc: 0, swRun: false, countFrom: '' };
  function loadX() { try { const r = JSON.parse(localStorage.getItem(XKEY) || 'null'); return r && typeof r === 'object' ? { ...XD, ...r } : { ...XD }; } catch (e) { return { ...XD }; } }
  const X = loadX();
  ['stamps', 'queue', 'imported'].forEach((k) => { if (!Array.isArray(X[k])) X[k] = []; });
  let sv = null; const saveX = () => { clearTimeout(sv); sv = setTimeout(() => { try { localStorage.setItem(XKEY, JSON.stringify(X)); } catch (e) {} }, 80); };

  /* ---------- canvas ---------- */
  const led = $('#led');
  const cv = document.createElement('canvas'); cv.id = 'xpLed';
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;display:block;';
  led.after(cv);
  const g = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  function resize() { DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); g.setTransform(DPR, 0, 0, DPR, 0, 0); maskKey = ''; }
  window.addEventListener('resize', resize);

  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (h, a) => { const c = hex(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; };
  function hsl(h, s, l) { s /= 100; l /= 100; const k = (n) => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l); const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return 'rgb(' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255)).join(',') + ')'; }
  function themeColors() {
    const sign = N.activeSign();
    if (sign.custom && sign.fg) return { fg: sign.fg, bg: sign.bg || '#050506' };
    let th = N.THEMES.find((t) => t.id === sign.theme) || N.THEMES[0];
    if (!th.free && !isPro()) th = N.THEMES[0];
    return { fg: th.grad ? th.grad[0] : th.fg, bg: th.bg, grad: th.grad };
  }
  const pad = (n) => String(n).padStart(2, '0');
  function fmtDur(ms) { ms = Math.max(0, ms); const s = Math.floor(ms / 1000); const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, ss = s % 60; return (d ? d + 'd ' : '') + (d || h ? pad(h) + ':' : '') + pad(m) + ':' + pad(ss); }
  function modeText() {
    const now = new Date();
    if (X.mode === 'clock') return pad(S.h24 === false ? ((now.getHours() % 12) || 12) : now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds()) + '\n' + now.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
    if (X.mode === 'countdown') { const t = new Date(X.target).getTime(); return (isFinite(t) ? fmtDur(t - Date.now()) : 'SET A DATE') + '\nCOUNTDOWN'; }
    if (X.mode === 'countup') { const t = new Date(X.countFrom || X.target).getTime(); return (isFinite(t) ? fmtDur(Date.now() - t) : 'SET A DATE') + '\nCOUNT-UP'; }
    if (X.mode === 'score') return X.nameA + '  ' + X.scoreA + ' : ' + X.scoreB + '  ' + X.nameB;
    if (X.mode === 'stopwatch') { const e = X.swAcc + (X.swRun ? Date.now() - X.swStart : 0); return fmtDur(e) + '.' + Math.floor((e % 1000) / 100) + '\nSTOPWATCH'; }
    return N.activeSign().text || ' ';
  }

  /* ---------- mask ---------- */
  const off = document.createElement('canvas'); const og = off.getContext('2d', { willReadFrequently: true });
  let mask = null, mw = 0, mh = 0, maskKey = '', cell = 8, cols = 0, rows = 0;
  const FONT = '700 64px "Segoe UI Emoji", "Noto Color Emoji", ui-sans-serif, system-ui, Arial, sans-serif';
  function buildMask(text) {
    const lines = String(text).split('\n').slice(0, 4);
    // insert stamps as placeholders rendered separately: replace [stamp:N] tokens by drawing stamp pixels
    const key = lines.join('|') + '|' + X.stamps.length + '|' + JSON.stringify(X.stamps.map((s) => s.px.length));
    if (key === maskKey && mask) return;
    maskKey = key;
    og.font = FONT;
    const widths = lines.map((l) => og.measureText(l.replace(/\[stamp:\d+\]/g, '')).width + (l.match(/\[stamp:\d+\]/g) || []).length * 76);
    const tw = Math.ceil(Math.max(10, ...widths)) + 8, lh = 76;
    off.width = tw; off.height = lh * lines.length;
    og.clearRect(0, 0, off.width, off.height);
    og.font = FONT; og.fillStyle = '#fff'; og.textBaseline = 'middle';
    lines.forEach((l, i) => {
      const parts = l.split(/(\[stamp:\d+\])/g);
      const total = widths[i];
      let x = (tw - total) / 2;
      parts.forEach((p) => {
        const m = p.match(/^\[stamp:(\d+)\]$/);
        if (m) { const st = X.stamps[+m[1]]; if (st) { const s = 64 / st.size; for (let y = 0; y < st.size; y++) for (let xx = 0; xx < st.size; xx++) if (st.px[y * st.size + xx]) og.fillRect(x + xx * s, i * lh + 6 + y * s, Math.ceil(s), Math.ceil(s)); } x += 76; }
        else { og.fillText(p, x, i * lh + lh / 2); x += og.measureText(p).width; }
      });
    });
    const data = og.getImageData(0, 0, off.width, off.height).data;
    mw = off.width; mh = off.height;
    mask = new Uint8Array(mw * mh);
    for (let i = 0; i < mw * mh; i++) mask[i] = data[i * 4 + 3] > 100 ? 1 : 0;
  }

  /* ---------- renderer ---------- */
  let t0 = performance.now(), time = 0, scroll = 0, bounceDir = 1, last = performance.now();
  let stars = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + 0.4, p: Math.random() * TAU }));
  let parts = [];
  const queue = { i: 0, start: 0 };
  function queueSign() {
    if (!X.queueOn || !X.queue.length) return null;
    const now = performance.now();
    if (!queue.start) queue.start = now;
    const item = X.queue[queue.i % X.queue.length];
    if (now - queue.start > Math.max(2, +item.dur || 8) * 1000) { queue.i = (queue.i + 1) % X.queue.length; queue.start = now; scroll = 0; return X.queue[queue.i]; }
    return item;
  }
  function activeStyleEffect() {
    const q = queueSign();
    let style = (q && q.style) || X.style, effect = (q && q.effect) || X.effect;
    const st = styleById(style) || STYLES[0];
    if (st.friend && !fpOn()) style = 'led';
    return { style, effect, q };
  }
  function draw() {
    const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
    const { style, effect, q } = activeStyleEffect();
    const overlay = style !== 'led' || (effect && !N.EFFECTS.some((e) => e.id === effect)) || X.mode !== 'text' || X.lines > 1 || X.queueOn || (X.border && !['none', 'dashed', 'chase', 'double'].includes(X.border));
    cv.style.display = overlay ? 'block' : 'none';
    if (!overlay) return;
    const text = q ? q.text : modeText();
    buildMask(text);
    const col = themeColors();
    const fg = col.fg, bg = col.bg;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    // background per style
    const bgMap = { crt: '#020402', flap: '#111113', printer: '#f3efe4', lcd: '#a8b89a', chalk: '#1f2e28', paper: '#efe6d2', terminal: '#020a04', billboard: '#1a1a1e', airport: '#0a0a0c', stadium: '#050507', stained: '#0a0a12', brass: '#2a2010', mosaic: '#101018' };
    g.fillStyle = bgMap[style] || bg;
    g.fillRect(0, 0, W, H);
    if (style === 'starfield' || style === 'laser') { stars.forEach((s) => { s.x -= dt * 0.02 * s.s; if (s.x < 0) s.x = 1; g.fillStyle = 'rgba(255,255,255,' + (0.4 + 0.6 * Math.abs(Math.sin(time + s.p))).toFixed(2) + ')'; g.fillRect(s.x * W, s.y * H, s.s, s.s); }); }
    if (style === 'stained') { for (let y = 0; y < H; y += 40) for (let x = 0; x < W; x += 40) { g.fillStyle = hsl((x * 3 + y * 5) % 360, 60, 25); g.fillRect(x + 2, y + 2, 36, 36); } }
    if (style === 'mosaic') { for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) { g.fillStyle = ((x + y) / 16) % 2 ? '#16162a' : '#1e1e36'; g.fillRect(x, y, 15, 15); } }
    if (style === 'brass') { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#e6c77a'); gr.addColorStop(0.5, '#9c7a2e'); gr.addColorStop(1, '#d8b45c'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }

    // layout grid
    const lineCount = Math.max(1, String(text).split('\n').slice(0, 4).length);
    rows = mh;
    const dir = q ? (q.dir || S.dir) : S.dir;
    const fitAll = dir === 'static' || X.mode !== 'text' || lineCount > 1;
    cell = Math.min((H * 0.8) / rows, (W * 0.92) / (fitAll ? Math.max(8, mw) : Math.max(22, Math.min(mw, 60))));
    cols = Math.floor(W / cell);
    const speed = (q && q.speed) || S.speed || 8;
    const fits = mw <= cols;
    const cps = speed * 2.2;
    let eff = effect || 'steady';
    const effDef = EFFECTS.find((e) => e.id === eff);
    if (effDef && !effDef.free && !isPro()) eff = 'steady';
    let offset;
    const staticMode = (dir === 'static' && eff !== 'bounce' && eff !== 'scroll') || (fits && dir === 'static');
    if (eff === 'bounce') { const range = Math.max(0, mw - cols); if (!range) offset = -Math.floor((cols - mw) / 2); else { scroll += dt * cps * bounceDir; if (scroll > range) { scroll = range; bounceDir = -1; } if (scroll < 0) { scroll = 0; bounceDir = 1; } offset = scroll; } }
    else if (staticMode || (fits && eff !== 'scroll' && dir === 'static')) offset = -Math.floor((cols - mw) / 2);
    else if (fits && !['scroll'].includes(eff) && dir !== 'left' && dir !== 'right') offset = -Math.floor((cols - mw) / 2);
    else if (fits && dir === 'static') offset = -Math.floor((cols - mw) / 2);
    else { scroll += dt * cps; const span = mw + cols; const s = scroll % span; offset = dir === 'right' ? mw - s : s - cols; }
    if (fits && (dir === 'static' || X.mode !== 'text' || lineCount > 1) && eff !== 'scroll') offset = -Math.floor((cols - mw) / 2);
    offset = Math.floor(offset);
    const oyPix = (H - rows * cell) / 2;

    // global transforms for effects
    g.save();
    let alpha = 1, sx = 0, sy = 0, scale = 1;
    if (eff === 'pulse') alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 3));
    if (eff === 'blink') alpha = (time % 1) < 0.6 ? 1 : 0.08;
    if (eff === 'strobe') alpha = (time * 8) % 1 < 0.5 ? 1 : 0.1;
    if (eff === 'heartbeat') { const p = (time * 1.2) % 1; scale = 1 + (p < 0.12 ? p * 1.2 : p < 0.24 ? (0.24 - p) * 1.2 : p < 0.36 ? (p - 0.24) * 0.8 : p < 0.48 ? (0.48 - p) * 0.8 : 0); }
    if (X.mode === 'bpm') { const beat = (time * X.bpm / 60) % 1; alpha *= beat < 0.25 ? 1 : 0.25; scale *= beat < 0.12 ? 1.06 : 1; }
    if (eff === 'shake') { sx = Math.sin(time * 40) * cell * 0.3; sy = Math.cos(time * 33) * cell * 0.3; }
    if (eff === 'zoom') scale = 0.75 + 0.25 * (0.5 + 0.5 * Math.sin(time * 1.5));
    g.translate(W / 2 + sx, H / 2 + sy); g.scale(scale, scale); g.translate(-W / 2, -H / 2);
    g.globalAlpha = alpha;
    let reveal = Infinity;
    if (eff === 'typewriter') reveal = Math.floor((time * (speed + 2)) % (mw + 14));
    const wipe = eff === 'wipe' ? ((time * 0.35) % 1.3) * mw : Infinity;
    const assemble = eff === 'assemble' ? (time % 4) / 2 : 1;

    // background effects
    if (eff === 'matrixrain') { g.fillStyle = 'rgba(60,255,110,.25)'; g.font = Math.max(8, cell * 1.2) + 'px monospace'; for (let x = 0; x < W; x += cell * 2) { const yy = ((time * 120 + x * 7) % (H + 100)) - 50; for (let k = 0; k < 8; k++) g.fillText(String.fromCharCode(0x30a0 + ((x + k * 13) % 90)), x, yy - k * cell * 1.4); } }
    if (eff === 'raindrop') { g.fillStyle = rgba(fg, 0.35); for (let i = 0; i < 60; i++) { const x = (i * 97) % W, y = ((time * (80 + i * 3) + i * 53) % (H + 20)) - 10; g.fillRect(x, y, 1.5, cell); } }
    if (eff === 'fireworks' && Math.random() < 0.04) { const cx = Math.random() * W, cy = Math.random() * H * 0.6; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; parts.push({ x: cx, y: cy, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: 1, c: hsl(Math.random() * 360, 90, 60) }); } }
    parts = parts.filter((p) => p.life > 0);
    parts.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt * 0.8; g.globalAlpha = Math.max(0, p.life) * alpha; g.fillStyle = p.c; g.fillRect(p.x, p.y, 3, 3); });
    g.globalAlpha = alpha;

    const r = cell * 0.4;
    for (let y = 0; y < rows; y++) {
      let rowShift = 0;
      if ((eff === 'glitch' || eff === 'slices') && ((time * 3) % 1) < 0.25) { const h = Math.sin(y * 12.9898 + Math.floor(time * 10)) * 43758.5453; if (h - Math.floor(h) > 0.6) rowShift = Math.round(((h - Math.floor(h)) - 0.8) * (eff === 'slices' ? 30 : 14)); }
      for (let x = 0; x < cols; x++) {
        const mx = x + offset + rowShift;
        if (mx < 0 || mx >= mw) continue;
        if (!mask[y * mw + mx]) continue;
        if (eff === 'typewriter' && mx > reveal) continue;
        if (eff === 'wipe' && mx > wipe) continue;
        let cx = x * cell + cell / 2, cy = oyPix + y * cell + cell / 2;
        if (eff === 'wave') cy += Math.sin(time * 4 + x * 0.35) * cell * 1.2;
        if (eff === 'assemble' && assemble < 1) { const k = 1 - assemble; cx += Math.sin(mx * 12.9 + y * 78.2) * k * W * 0.4; cy += Math.cos(mx * 39.3 + y * 11.1) * k * H * 0.4; }
        let c = fg;
        if (eff === 'rainbow' || eff === 'cycle') c = hsl((eff === 'cycle' ? time * 80 : x * 9 + y * 4 - time * 90) % 360, 95, 58);
        if (eff === 'chase') c = ((Math.floor(time * 10) + x) % 6 < 3) ? fg : '#ffffff';
        if (eff === 'sparkle' || eff === 'trail') { const n = Math.sin(x * 91.7 + y * 47.3 + Math.floor(time * 12) * 13.1) * 43758.5453; if (n - Math.floor(n) > 0.85) c = '#ffffff'; }
        drawDot(style, cx, cy, r, c, x, y, fg);
      }
    }
    // unlit dots for LED-like styles
    g.restore();
    if (style === 'terminal') { g.fillStyle = rgba('#5dff8a', Math.floor(time * 2) % 2 ? 0.9 : 0.1); g.fillRect(W * 0.5 + cell * 2, H * 0.5 + rows * cell * 0.45, cell * 1.5, cell * 0.4); }
    drawBorder(X.border, fg);
    // style overlays
    if (style === 'crt' || style === 'terminal') { g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1.2); }
    if (style === 'holo') { g.fillStyle = 'rgba(120,220,255,.06)'; for (let y = (time * 30) % 6; y < H; y += 6) g.fillRect(0, y, W, 2); }
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (style === 'flap' || style === 'airport' || style === 'flipdigits') { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, H / 2 - 1, W, 2); }
  }
  function drawDot(style, cx, cy, r, c, x, y, fg) {
    g.shadowBlur = 0;
    switch (style) {
      case 'crt': g.shadowColor = c; g.shadowBlur = r * 2; g.fillStyle = c; g.fillRect(cx - r, cy - r * 0.8, r * 2, r * 1.6); break;
      case 'flap': case 'airport': g.fillStyle = style === 'airport' ? '#f2c200' : '#f4f1e8'; g.fillRect(cx - r, cy - r, r * 2, r * 2); break;
      case 'flipdigits': g.fillStyle = '#f7f3e8'; g.fillRect(cx - r, cy - r, r * 2, r * 2); break;
      case 'marquee': g.shadowColor = '#ffd27a'; g.shadowBlur = r * 3 * (0.7 + 0.3 * Math.sin(time * 6 + x)); g.fillStyle = '#fff1c4'; g.beginPath(); g.arc(cx, cy, r * 0.95, 0, TAU); g.fill(); g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(cx - r * 0.25, cy - r * 0.25, r * 0.35, 0, TAU); g.fill(); break;
      case 'tube': case 'outline': g.shadowColor = c; g.shadowBlur = r * 4; g.strokeStyle = c; g.lineWidth = Math.max(1.5, r * 0.7); g.beginPath(); g.arc(cx, cy, r * 0.8, 0, TAU); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = Math.max(0.6, r * 0.2); g.stroke(); break;
      case 'holo': g.shadowColor = '#6fe3ff'; g.shadowBlur = r * 3; g.fillStyle = 'rgba(140,235,255,.85)'; g.fillRect(cx - r, cy - r, r * 2, r * 2); break;
      case 'vfd': g.shadowColor = '#3fffd0'; g.shadowBlur = r * 2.5; g.fillStyle = '#8dffe4'; g.fillRect(cx - r * 0.8, cy - r, r * 1.6, r * 2); break;
      case 'stadium': g.fillStyle = '#ffb020'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); break;
      case 'printer': g.fillStyle = '#2a2622'; g.beginPath(); g.arc(cx, cy, r * 0.8, 0, TAU); g.fill(); break;
      case 'lcd': g.fillStyle = '#1d2a1a'; g.fillRect(cx - r, cy - r, r * 1.9, r * 1.9); break;
      case 'billboard': g.fillStyle = c; g.fillRect(cx - r * 1.05, cy - r * 1.05, r * 2.1, r * 2.1); break;
      case 'chalk': g.fillStyle = 'rgba(245,245,235,' + (0.65 + 0.3 * Math.abs(Math.sin(x * 3.1 + y * 1.7))).toFixed(2) + ')'; g.beginPath(); g.arc(cx + Math.sin(y * 7) * r * 0.2, cy, r * 0.9, 0, TAU); g.fill(); break;
      case 'arcade': g.shadowColor = c; g.shadowBlur = r; g.fillStyle = c; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(cx - r, cy - r, r * 2, r * 0.5); break;
      case 'pixel': g.fillStyle = c; g.fillRect(cx - r * 1.05, cy - r * 1.05, r * 2.1, r * 2.1); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(cx - r * 1.05, cy + r * 0.6, r * 2.1, r * 0.45); break;
      case 'laser': g.shadowColor = c; g.shadowBlur = r * 5; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, r * 0.6, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r * 1.1, 0, TAU); g.globalAlpha *= 0.5; g.fill(); g.globalAlpha /= 0.5; break;
      case 'block3d': g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(cx - r + r * 0.6, cy - r + r * 0.6, r * 2, r * 2); g.fillStyle = c; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(cx - r, cy - r, r * 2, r * 0.45); break;
      case 'chrome': { const gr = g.createLinearGradient(cx, cy - r, cx, cy + r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#b8c0cc'); gr.addColorStop(0.55, '#5a6270'); gr.addColorStop(1, '#e8ecf2'); g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2); break; }
      case 'paper': g.fillStyle = '#2b2620'; g.fillRect(cx - r, cy - r, r * 2, r * 2); break;
      case 'terminal': g.shadowColor = '#5dff8a'; g.shadowBlur = r * 2; g.fillStyle = '#6dff96'; g.fillRect(cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8); break;
      case 'glowstick': g.shadowColor = hsl((time * 40 + x * 4) % 360, 100, 60); g.shadowBlur = r * 5; g.fillStyle = hsl((time * 40 + x * 4) % 360, 100, 65); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); break;
      case 'starfield': g.shadowColor = '#ffffff'; g.shadowBlur = r * 3; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, r * 0.9, 0, TAU); g.fill(); break;
      case 'stained': g.fillStyle = hsl((x * 25 + y * 40) % 360, 80, 60); g.fillRect(cx - r, cy - r, r * 2, r * 2); g.strokeStyle = '#111'; g.lineWidth = 1; g.strokeRect(cx - r, cy - r, r * 2, r * 2); break;
      case 'brass': g.fillStyle = '#3a2a0c'; g.fillRect(cx - r + 1, cy - r + 1, r * 2, r * 2); g.fillStyle = '#4a3510'; g.fillRect(cx - r, cy - r, r * 2, r * 2); break;
      case 'mosaic': g.fillStyle = hsl((x * 15) % 360, 70, 55); g.fillRect(cx - r, cy - r, r * 1.9, r * 1.9); break;
      default: g.shadowColor = c; g.shadowBlur = r * 2; g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    }
    g.shadowBlur = 0;
  }
  function drawBorder(kind, fg) {
    if (!kind || kind === 'none' || ['dashed', 'chase', 'double'].includes(kind)) { if (['dashed', 'chase', 'double'].includes(kind)) kind = kind; else return; }
    const inset = Math.max(6, cell * 0.6), step = Math.max(10, cell * 1.1);
    const pts = [];
    for (let x = inset; x <= W - inset; x += step) pts.push([x, inset]);
    for (let y = inset + step; y <= H - inset; y += step) pts.push([W - inset, y]);
    for (let x = W - inset - step; x >= inset; x -= step) pts.push([x, H - inset]);
    for (let y = H - inset - step; y > inset; y -= step) pts.push([inset, y]);
    g.save();
    if (kind === 'dashed' || kind === 'dots') { g.fillStyle = rgba(fg, 0.85); pts.forEach((p, i) => { if (kind === 'dashed' && i % 2) return; g.beginPath(); g.arc(p[0], p[1], cell * (kind === 'dots' ? 0.16 : 0.22), 0, TAU); g.fill(); }); }
    else if (kind === 'chase' || kind === 'bulbs' || kind === 'rope' || kind === 'arrows') {
      const head = Math.floor(time * (kind === 'bulbs' ? 6 : 16)) % pts.length;
      pts.forEach((p, i) => { const d = (i - head + pts.length) % pts.length; const a = kind === 'bulbs' ? ((i + Math.floor(time * 3)) % 2 ? 1 : 0.35) : d < 6 ? 1 - d / 6 : 0.15; g.fillStyle = kind === 'bulbs' ? 'rgba(255,220,140,' + a + ')' : rgba(fg, a); g.shadowColor = fg; g.shadowBlur = kind === 'rope' ? 8 : 4; if (kind === 'arrows') { g.beginPath(); g.moveTo(p[0] - 4, p[1] - 4); g.lineTo(p[0] + 4, p[1]); g.lineTo(p[0] - 4, p[1] + 4); g.fill(); } else { g.beginPath(); g.arc(p[0], p[1], cell * (kind === 'bulbs' ? 0.32 : 0.22), 0, TAU); g.fill(); } });
    } else if (kind === 'double' || kind === 'thick') { g.strokeStyle = fg; g.shadowColor = fg; g.shadowBlur = 14; g.lineWidth = kind === 'thick' ? Math.max(4, cell * 0.4) : Math.max(2, cell * 0.16); g.strokeRect(inset * 0.6, inset * 0.6, W - inset * 1.2, H - inset * 1.2); if (kind === 'double') g.strokeRect(inset * 2, inset * 2, W - inset * 4, H - inset * 4); }
    else if (kind === 'corners' || kind === 'vines') { g.strokeStyle = fg; g.lineWidth = 3; g.shadowColor = fg; g.shadowBlur = 8; const L = Math.min(W, H) * 0.12; [[inset, inset, 1, 1], [W - inset, inset, -1, 1], [inset, H - inset, 1, -1], [W - inset, H - inset, -1, -1]].forEach(([x, y, dx, dy]) => { g.beginPath(); g.moveTo(x + dx * L, y); g.lineTo(x, y); g.lineTo(x, y + dy * L); g.stroke(); if (kind === 'vines') { for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(x + dx * L * k / 3, y + dy * 6, 4, 0, TAU); g.stroke(); } } else { g.beginPath(); g.arc(x + dx * 10, y + dy * 10, 5, 0, TAU); g.stroke(); } }); }
    else if (kind === 'stars') { g.fillStyle = fg; pts.forEach((p, i) => { if (i % 2) return; const tw = 0.6 + 0.4 * Math.sin(time * 3 + i); g.globalAlpha = tw; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? cell * 0.14 : cell * 0.34; g.lineTo(p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr); } g.closePath(); g.fill(); }); }
    g.restore();
  }
  function loop() { try { draw(); } catch (e) { if (!loop.err) { loop.err = 1; console.error(e); } } requestAnimationFrame(loop); }

  /* ---------- export ---------- */
  function exportPNG() { const src = cv.style.display === 'none' ? led : cv; const a = document.createElement('a'); a.href = src.toDataURL('image/png'); a.download = 'neonticker.png'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500); N.toast('PNG saved'); }
  function exportAnim() {
    const src = cv.style.display === 'none' ? led : cv;
    if (!src.captureStream || typeof MediaRecorder === 'undefined') { exportPNG(); return; }
    try {
      const stream = src.captureStream(30); const rec = new MediaRecorder(stream); const chunks = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => { const b = new Blob(chunks, { type: rec.mimeType || 'video/webm' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'neonticker-animation.webm'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); N.toast('Animation saved'); };
      rec.start(); N.toast('Recording 4 seconds…'); setTimeout(() => rec.stop(), 4000);
    } catch (e) { exportPNG(); }
  }

  /* ---------- share ---------- */
  const b64u = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); };
  const snap = () => ({ text: S.text, style: X.style, effect: X.effect, border: X.border, theme: S.theme, mode: X.mode, lines: X.lines });
  const encode = (o) => 'NT1.' + b64u(JSON.stringify({ v: 1, x: o.text, s: o.style, e: o.effect, b: o.border, t: o.theme, m: o.mode }));
  function decode(code) {
    try {
      if (typeof code !== 'string' || code.length > 4000) return null;
      code = code.trim();
      const o = code.startsWith('NT1.') ? JSON.parse(unb64u(code.slice(4))) : JSON.parse(code);
      if (!o || typeof o !== 'object') return null;
      const text = o.x ?? o.text; if (typeof text !== 'string' || !text.length || text.length > 400) return null;
      const style = String(o.s ?? o.style ?? 'led'); if (!styleById(style)) return null;
      const effect = String(o.e ?? o.effect ?? ''); if (effect && !EFFECTS.some((e) => e.id === effect)) return null;
      const border = String(o.b ?? o.border ?? ''); if (border && !BORDERS.some((b) => b.id === border)) return null;
      const mode = String(o.m ?? o.mode ?? 'text');
      return { text, style, effect, border, theme: typeof (o.t ?? o.theme) === 'string' ? (o.t ?? o.theme) : '', mode: MODES.some((m) => m[0] === mode) ? mode : 'text' };
    } catch (e) { return null; }
  }
  function applySign(o, silent) {
    X.style = o.style; X.effect = o.effect; X.border = o.border; X.mode = o.mode || 'text';
    if (o.text.includes('\n')) X.lines = Math.min(4, o.text.split('\n').length);
    saveX(); N.setText(o.text.slice(0, 200));
    if (o.theme) { const card = $('.theme-card[data-theme="' + o.theme + '"]'); if (card) card.click(); }
    renderStudio(); if (!silent) N.toast('Sign loaded');
  }
  function importCopy(o) { X.imported.push({ name: o.text.split('\n')[0].slice(0, 30) + ' (friend copy ' + (X.imported.length + 1) + ')', ...o }); saveX(); applySign(o, true); N.toast('Imported friend\'s sign as a copy'); return true; }

  /* ---------- UI ---------- */
  const tabsEl = $('.tabs'), panelBody = $('.panel-body');
  function addTab(id, label) {
    const b = document.createElement('button'); b.className = 'tab'; b.setAttribute('role', 'tab'); b.dataset.tab = id; b.dataset.xp = '1'; b.textContent = label; tabsEl.appendChild(b);
    const sec = document.createElement('section'); sec.className = 'tabpane'; sec.dataset.pane = id; sec.dataset.xp = '1'; sec.hidden = true; panelBody.appendChild(sec);
    b.addEventListener('click', () => { $$('.tab').forEach((t) => t.classList.toggle('active', t === b)); $$('.tabpane').forEach((p) => { p.hidden = p.dataset.pane !== id; }); panelBody.scrollTop = 0; });
    return sec;
  }
  $$('.tab:not([data-xp])').forEach((t) => t.addEventListener('click', () => { $$('.tab[data-xp]').forEach((x) => x.classList.remove('active')); $$('.tabpane[data-xp]').forEach((p) => { p.hidden = true; }); }));
  const pane = addTab('studio', 'Studio');
  pane.innerHTML = [
    '<h3 class="xp-h">Display styles <small id="xpStyleCount"></small></h3><div class="xp-grid" id="xpStyles"></div>',
    '<h3 class="xp-h">Friend Pack</h3><p class="xp-sub" id="xpFriendState"></p><div class="xp-grid" id="xpFriend"></div>',
    '<h3 class="xp-h">Effects <small id="xpEffCount"></small></h3><div class="xp-seg" id="xpEffects"></div>',
    '<h3 class="xp-h">Borders <small id="xpBorderCount"></small></h3><div class="xp-seg" id="xpBorders"></div>',
    '<h3 class="xp-h">Live modes</h3><div class="xp-seg" id="xpModes"></div>',
    '<label class="xp-row"><span>Countdown / count-up date</span><input type="datetime-local" id="xpTarget"></label>',
    '<label class="xp-row"><span>BPM</span><input type="range" id="xpBpm" min="40" max="220" step="1"></label>',
    '<div class="xp-row"><span>Scoreboard</span><input type="text" id="xpNameA" maxlength="10" style="max-width:80px" aria-label="Team A name"><button class="xp-btn" data-score="a-">−</button><b id="xpScoreA">0</b><button class="xp-btn" data-score="a+">+</button><input type="text" id="xpNameB" maxlength="10" style="max-width:80px" aria-label="Team B name"><button class="xp-btn" data-score="b-">−</button><b id="xpScoreB">0</b><button class="xp-btn" data-score="b+">+</button></div>',
    '<div class="xp-actions"><button class="xp-btn" id="xpSwToggle">Start stopwatch</button><button class="xp-btn" id="xpSwReset">Reset stopwatch</button></div>',
    '<h3 class="xp-h">Multi-line message (up to 4 lines)</h3>',
    '<textarea class="xp-code" id="xpLines" maxlength="400" placeholder="Line 1&#10;Line 2" aria-label="Multi-line message"></textarea>',
    '<div class="xp-actions"><button class="xp-btn primary" id="xpLinesApply">Show lines</button><button class="xp-btn" id="xpLinesClear">Back to single line</button></div>',
    '<h3 class="xp-h">Queued playlist</h3><p class="xp-sub">Each item can have its own style, effect and duration.</p>',
    '<label class="xp-row"><span>Play queued playlist</span><input type="checkbox" class="xp-switch" id="xpQueueOn"></label>',
    '<div class="xp-row"><span>Add current sign</span><select id="xpQStyle" aria-label="Queue item style"></select><input type="number" id="xpQDur" min="2" max="600" value="8" aria-label="Seconds"><button class="xp-btn" id="xpQAdd">Add</button></div>',
    '<ul class="xp-list" id="xpQueue"></ul>',
    '<h3 class="xp-h">Pixel-art stamp editor</h3>',
    '<div class="xp-seg"><button data-stamp-size="16" class="active">16×16</button><button data-stamp-size="32">32×32</button><button id="xpStampClear">Clear</button><button id="xpStampSave" class="active">Save stamp</button></div>',
    '<canvas id="xpStampCanvas" width="320" height="320" style="width:min(320px,100%);aspect-ratio:1;image-rendering:pixelated;background:#111;border-radius:10px;touch-action:none;display:block" aria-label="Pixel stamp editor"></canvas>',
    '<div class="xp-seg" id="xpStampList"></div>',
    '<h3 class="xp-h">Preset messages <small id="xpPresetCount"></small></h3><div id="xpPresets"></div>',
    '<h3 class="xp-h">Export & sharing</h3>',
    '<div class="xp-actions"><button class="xp-btn primary" id="xpPng">Save PNG still</button><button class="xp-btn" id="xpAnim">Record animation</button></div>',
    '<textarea class="xp-code" id="xpCode" readonly aria-label="Sign share code"></textarea>',
    '<div class="xp-actions"><button class="xp-btn" id="xpCopy">Copy sign code</button></div>',
    '<textarea class="xp-code" id="xpImport" placeholder="Paste a friend\'s sign code" aria-label="Import sign code"></textarea>',
    '<div class="xp-actions"><button class="xp-btn" id="xpImportBtn">Import as copy</button></div>',
    '<ul class="xp-list" id="xpImported"></ul>',
  ].join('');

  const locked = (s) => s.friend ? !fpOn() : !s.free && !isPro();
  function renderStudio() {
    $('#xpStyleCount').textContent = '(' + STYLES.length + ')';
    $('#xpStyles').innerHTML = STYLES.map((s) => '<button class="xp-card' + (X.style === s.id ? ' active' : '') + '" data-xpstyle="' + s.id + '"><span class="xp-lbl">' + esc(s.name) + '</span>' + (locked(s) ? '<span class="xp-tag pro">PRO</span>' : '') + '</button>').join('');
    $('#xpFriendState').textContent = fpOn() ? 'Friend Pack unlocked: 3 bonus display styles.' : 'Locked. Invite a friend or redeem a friend code to unlock 3 bonus display styles.';
    $('#xpFriend').innerHTML = FRIEND_STYLES.map((s) => '<button class="xp-card' + (X.style === s.id ? ' active' : '') + '" data-xpstyle="' + s.id + '"><span class="xp-lbl">' + esc(s.name) + '</span>' + (fpOn() ? '' : '<span class="xp-tag friend">FRIEND</span>') + '</button>').join('');
    $('#xpEffCount').textContent = '(' + EFFECTS.length + ')';
    const curEff = X.effect || S.effect;
    $('#xpEffects').innerHTML = EFFECTS.map((e) => '<button data-xpeff="' + e.id + '" class="' + (curEff === e.id ? 'active' : '') + '">' + esc(e.name) + (locked(e) ? ' 🔒' : '') + '</button>').join('');
    $('#xpBorderCount').textContent = '(' + BORDERS.length + ')';
    const curB = X.border || S.border;
    $('#xpBorders').innerHTML = BORDERS.map((b) => '<button data-xpb="' + b.id + '" class="' + (curB === b.id ? 'active' : '') + '">' + esc(b.name) + (locked(b) ? ' 🔒' : '') + '</button>').join('');
    $('#xpModes').innerHTML = MODES.map(([id, n]) => '<button data-xpmode="' + id + '" class="' + (X.mode === id ? 'active' : '') + '">' + n + '</button>').join('');
    const set = (id, v) => { const e = $(id); if (e && document.activeElement !== e) { if (e.type === 'checkbox') e.checked = !!v; else e.value = v; } };
    set('#xpTarget', X.target); set('#xpBpm', X.bpm); set('#xpNameA', X.nameA); set('#xpNameB', X.nameB); set('#xpQueueOn', X.queueOn);
    $('#xpScoreA').textContent = X.scoreA; $('#xpScoreB').textContent = X.scoreB;
    $('#xpSwToggle').textContent = X.swRun ? 'Pause stopwatch' : 'Start stopwatch';
    if (document.activeElement !== $('#xpLines') && X.lines > 1) $('#xpLines').value = S.text;
    $('#xpQStyle').innerHTML = ALL_STYLES.filter((s) => !s.friend || fpOn()).map((s) => '<option value="' + s.id + '">' + esc(s.name) + '</option>').join('');
    $('#xpQueue').innerHTML = X.queue.map((q, i) => '<li><b>' + (i + 1) + '. ' + esc(q.text.split('\n')[0]) + ' · ' + esc((styleById(q.style) || {}).name || '') + ' · ' + q.dur + 's</b><button data-qdel="' + i + '" aria-label="Remove">✕</button></li>').join('') || '<li><b>Queue is empty</b></li>';
    $('#xpStampList').innerHTML = X.stamps.map((s, i) => '<button data-stamp="' + i + '">Insert stamp ' + (i + 1) + ' (' + s.size + ')</button><button data-stampdel="' + i + '" aria-label="Delete stamp ' + (i + 1) + '">✕</button>').join('') || '<span class="xp-sub">No stamps saved yet.</span>';
    $('#xpPresetCount').textContent = '(' + PRESET_LIST.length + ')';
    $('#xpPresets').innerHTML = Object.keys(PACKS).map((k) => '<div class="xp-pack" style="font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;opacity:.7;margin:8px 0 4px">' + k + '</div><div class="xp-grid wide">' + PACKS[k].map((t) => '<button class="xp-card" data-xppreset="' + esc(t) + '"><span class="xp-lbl">' + esc(t) + '</span></button>').join('') + '</div>').join('');
    $('#xpCode').value = encode(snap());
    $('#xpImported').innerHTML = X.imported.map((p, i) => '<li><b>' + esc(p.name) + '</b><button data-imp="' + i + '">▶</button></li>').join('');
  }

  /* stamp editor */
  let stampSize = 16, stampPx = new Uint8Array(256), painting = false, paintVal = 1;
  const sc = $('#xpStampCanvas');
  function drawStamp() { const c = sc.getContext('2d'); const s = 320 / stampSize; c.fillStyle = '#111'; c.fillRect(0, 0, 320, 320); for (let y = 0; y < stampSize; y++) for (let x = 0; x < stampSize; x++) { c.fillStyle = stampPx[y * stampSize + x] ? '#ff4d4d' : '#1c1c22'; c.fillRect(x * s + 1, y * s + 1, s - 2, s - 2); } }
  function stampAt(e) { const r = sc.getBoundingClientRect(); const x = Math.floor((e.clientX - r.left) / r.width * stampSize), y = Math.floor((e.clientY - r.top) / r.height * stampSize); if (x < 0 || y < 0 || x >= stampSize || y >= stampSize) return; stampPx[y * stampSize + x] = paintVal; drawStamp(); }
  sc.addEventListener('pointerdown', (e) => { painting = true; const r = sc.getBoundingClientRect(); const x = Math.floor((e.clientX - r.left) / r.width * stampSize), y = Math.floor((e.clientY - r.top) / r.height * stampSize); paintVal = stampPx[y * stampSize + x] ? 0 : 1; stampAt(e); sc.setPointerCapture(e.pointerId); });
  sc.addEventListener('pointermove', (e) => { if (painting) stampAt(e); });
  window.addEventListener('pointerup', () => { painting = false; });
  drawStamp();

  pane.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.xpstyle) { const s = styleById(b.dataset.xpstyle); if (s.friend && !fpOn()) { N.toast('Friend Pack style: invite a friend to unlock it'); return; } if (locked(s)) window.JonidgeMonetization.showPaywall(s.name + ' is a Pro display style. Previewing it now.'); X.style = s.id; saveX(); renderStudio(); }
    else if (b.dataset.xpeff) { const s = EFFECTS.find((x) => x.id === b.dataset.xpeff); if (locked(s)) window.JonidgeMonetization.showPaywall(s.name + ' is a Pro effect. Previewing it now.'); X.effect = s.id; saveX(); renderStudio(); }
    else if (b.dataset.xpb) { const s = BORDERS.find((x) => x.id === b.dataset.xpb); if (locked(s)) window.JonidgeMonetization.showPaywall(s.name + ' is a Pro border. Previewing it now.'); X.border = s.id; saveX(); renderStudio(); }
    else if (b.dataset.xpmode) { X.mode = b.dataset.xpmode; if (X.mode === 'countup' && !X.countFrom) X.countFrom = X.target; saveX(); renderStudio(); }
    else if (b.dataset.score) { const k = b.dataset.score; const key = k[0] === 'a' ? 'scoreA' : 'scoreB'; X[key] = clamp(X[key] + (k[1] === '+' ? 1 : -1), 0, 999); X.mode = 'score'; saveX(); renderStudio(); }
    else if (b.id === 'xpSwToggle') { if (X.swRun) { X.swAcc += Date.now() - X.swStart; X.swRun = false; } else { X.swStart = Date.now(); X.swRun = true; X.mode = 'stopwatch'; } saveX(); renderStudio(); }
    else if (b.id === 'xpSwReset') { X.swRun = false; X.swAcc = 0; saveX(); renderStudio(); }
    else if (b.id === 'xpLinesApply') { const v = $('#xpLines').value.split('\n').slice(0, 4).join('\n'); X.lines = Math.max(1, v.split('\n').length); saveX(); N.setText(v.slice(0, 200)); }
    else if (b.id === 'xpLinesClear') { X.lines = 1; saveX(); N.setText(S.text.split('\n')[0]); $('#xpLines').value = ''; }
    else if (b.id === 'xpQAdd') { if (!isPro() && X.queue.length >= 5) { window.JonidgeMonetization.showPaywall('The free plan queues 5 items. Pro queues unlimited items.'); return; } X.queue.push({ text: S.text, style: $('#xpQStyle').value, effect: X.effect, dur: clamp(+$('#xpQDur').value || 8, 2, 600) }); saveX(); renderStudio(); }
    else if (b.dataset.qdel !== undefined) { X.queue.splice(+b.dataset.qdel, 1); saveX(); renderStudio(); }
    else if (b.dataset.stampSize) { stampSize = +b.dataset.stampSize; stampPx = new Uint8Array(stampSize * stampSize); $$('[data-stamp-size]').forEach((x) => x.classList.toggle('active', x === b)); drawStamp(); }
    else if (b.id === 'xpStampClear') { stampPx = new Uint8Array(stampSize * stampSize); drawStamp(); }
    else if (b.id === 'xpStampSave') { if (!stampPx.some((v) => v)) { N.toast('Draw something first'); return; } if (!isPro() && X.stamps.length >= 3) { window.JonidgeMonetization.showPaywall('The free plan saves 3 stamps. Pro saves unlimited stamps.'); return; } X.stamps.push({ size: stampSize, px: Array.from(stampPx) }); saveX(); renderStudio(); N.toast('Stamp saved'); }
    else if (b.dataset.stamp !== undefined) { N.setText((S.text + ' [stamp:' + b.dataset.stamp + ']').slice(0, 200)); maskKey = ''; }
    else if (b.dataset.stampdel !== undefined) { X.stamps.splice(+b.dataset.stampdel, 1); saveX(); maskKey = ''; renderStudio(); }
    else if (b.dataset.xppreset !== undefined) { X.lines = 1; X.mode = 'text'; saveX(); N.setText(b.dataset.xppreset); }
    else if (b.id === 'xpPng') exportPNG();
    else if (b.id === 'xpAnim') exportAnim();
    else if (b.id === 'xpCopy') { navigator.clipboard && navigator.clipboard.writeText($('#xpCode').value).then(() => N.toast('Sign code copied'), () => N.toast('Select and copy the code')); }
    else if (b.id === 'xpImportBtn') { const o = decode($('#xpImport').value); if (!o) { N.toast('That sign code could not be read'); return; } importCopy(o); $('#xpImport').value = ''; }
    else if (b.dataset.imp !== undefined) { applySign(X.imported[+b.dataset.imp]); }
  });
  pane.addEventListener('input', (e) => { const el = e.target; if (el.id === 'xpBpm') { X.bpm = +el.value; saveX(); } else if (el.id === 'xpTarget') { X.target = el.value; if (!X.countFrom) X.countFrom = el.value; saveX(); } else if (el.id === 'xpNameA') { X.nameA = el.value.toUpperCase() || 'HOME'; saveX(); } else if (el.id === 'xpNameB') { X.nameB = el.value.toUpperCase() || 'AWAY'; saveX(); } });
  pane.addEventListener('change', (e) => { if (e.target.id === 'xpQueueOn') { X.queueOn = e.target.checked; queue.start = 0; saveX(); } });
  // original effect/border controls clear overrides
  document.addEventListener('click', (e) => { if (e.target.closest('#effectGrid [data-effect]')) { X.effect = ''; saveX(); setTimeout(renderStudio, 0); } if (e.target.closest('[data-border]')) { X.border = ''; saveX(); setTimeout(renderStudio, 0); } if (e.target.closest('[data-preset]')) { X.lines = 1; } });
  if (window.JonidgeMonetization && window.JonidgeMonetization.onChange) window.JonidgeMonetization.onChange(() => renderStudio());

  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: 'NeonTicker sign: ' + (S.text.split('\n')[0] || 'Sign').slice(0, 40), data: { t: 'preset', code: encode(snap()) } }),
    applyChallenge: (payload) => {
      try {
        let p = payload;
        if (typeof p === 'string') { const o = decode(p); if (o) return importCopy(o); try { p = JSON.parse(p); } catch (e) { return false; } }
        if (!p || typeof p !== 'object') return false;
        const d = p.data && typeof p.data === 'object' ? p.data : (p.d && typeof p.d === 'object' ? p.d : p);
        const o = decode(d.code || p.code || JSON.stringify(d));
        return o ? importCopy(o) : false;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_STYLES.map((s) => s.name),
    onFriendPackUnlocked: () => { renderStudio(); N.toast('Friend Pack unlocked: 3 bonus display styles.'); },
  };
  window.NeonTickerStudio = {
    counts: () => ({ styles: STYLES.length, friendStyles: FRIEND_STYLES.length, effects: EFFECTS.length, borders: BORDERS.length, presets: PRESET_LIST.length, presetPacks: Object.keys(PACKS).length, modes: MODES.length }),
    styles: () => ALL_STYLES.map((s) => s.id), effects: () => EFFECTS.map((e) => e.id), state: () => X,
    setStyle: (id) => { X.style = id; saveX(); renderStudio(); }, setEffect: (id) => { X.effect = id; saveX(); },
  };
  resize();
  renderStudio();
  requestAnimationFrame(loop);
})();
