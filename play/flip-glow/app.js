/* FlipGlow — Jonidge. Self-contained, offline, no dependencies. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------------- persistence ---------------- */
  const STORE_KEY = 'jonidge.flipglow.v1';
  const DEFAULTS = {
    face: 'flip', theme: 'obsidian', customAccent: false, accent: '#ffb547',
    h24: true, seconds: false, date: true, week: 'mon', font: 'sans', weight: 'normal',
    dim: false, dimLevel: 45, shift: false, wake: false, autoHide: true,
    sound: 'off', volume: 60, flipSound: false, chimeType: 'bell',
    focus: 25, brk: 5, longBreak: 15, longEvery: 4, autoNext: false, chime: true,
    hourly: false, worldStrip: false,
    cities: ['Europe/London', 'America/New_York', 'Asia/Tokyo'],
    alarms: [], sessionLog: [], proPreview: false, mode: 'clock', widgetSurface: 'home',
  };
  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return { ...DEFAULTS };
      const data = JSON.parse(raw);
      return { ...DEFAULTS, ...(data && typeof data === 'object' ? data : {}) };
    } catch (e) { return { ...DEFAULTS }; }
  }
  const S = load();
  if (!Array.isArray(S.cities)) S.cities = [...DEFAULTS.cities];
  if (!Array.isArray(S.alarms)) S.alarms = [];
  if (!Array.isArray(S.sessionLog)) S.sessionLog = [];
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ }
    }, 80);
  }

  /* ---------------- catalog ---------------- */
  const THEMES = [
    { id: 'obsidian', name: 'Obsidian Amber', bg: '#0b0b0d', card: '#2c2c33', fg: '#ffb547', free: true },
    { id: 'paper', name: 'Warm Paper', bg: '#efe6d6', card: '#fbf6ec', fg: '#3b2f24', free: true },
    { id: 'ocean', name: 'Midnight Ocean', bg: '#04121f', card: '#0d2c4a', fg: '#6fe3ff' },
    { id: 'forest', name: 'Forest Moss', bg: '#0b140e', card: '#1b2e21', fg: '#b8e08a' },
    { id: 'rose', name: 'Rose Noir', bg: '#160a10', card: '#341a27', fg: '#ff9fbe' },
    { id: 'arctic', name: 'Arctic Frost', bg: '#0e1620', card: '#233244', fg: '#eaf4ff' },
    { id: 'copper', name: 'Copper Desk', bg: '#140e0a', card: '#33241a', fg: '#f0a868' },
    { id: 'violet', name: 'Violet Dusk', bg: '#100b1c', card: '#291d3d', fg: '#c9a8ff' },
    { id: 'terminal', name: 'Terminal Green', bg: '#040a05', card: '#0e1f12', fg: '#5dff8a' },
    { id: 'slate', name: 'Slate Mono', bg: '#15171a', card: '#2c3036', fg: '#e8eaed' },
    { id: 'sunset', name: 'Sunset Coral', bg: '#1a0c0c', card: '#3c1d1b', fg: '#ff8f6b' },
    { id: 'lavender', name: 'Lavender Mist', bg: '#ece8f5', card: '#faf8ff', fg: '#4b3b78' },
    { id: 'gold', name: 'Black Gold', bg: '#0a0a0a', card: '#1f1f1f', fg: '#e6c36a' },
    { id: 'mint', name: 'Mint Cream', bg: '#e6f3ee', card: '#fbfffd', fg: '#1f5d4a' },
  ];
  const FACES = ['flip', 'retro', 'digital', 'analog', 'neon', 'binary', 'matrix'];
  const FREE_FACES = ['flip', 'digital', 'analog', 'neon'];
  const FACE_IDS = { flip: 'faceFlip', retro: 'faceRetro', digital: 'faceDigital', analog: 'faceAnalog', neon: 'faceNeon', binary: 'faceBinary', matrix: 'faceMatrix' };
  const CITIES = [
    ['Europe/Zurich', 'Zurich'], ['Europe/London', 'London'], ['Europe/Paris', 'Paris'], ['Europe/Berlin', 'Berlin'],
    ['Europe/Madrid', 'Madrid'], ['Europe/Lisbon', 'Lisbon'], ['Europe/Rome', 'Rome'], ['Europe/Athens', 'Athens'],
    ['Europe/Istanbul', 'Istanbul'], ['Europe/Moscow', 'Moscow'], ['America/New_York', 'New York'], ['America/Chicago', 'Chicago'],
    ['America/Denver', 'Denver'], ['America/Los_Angeles', 'Los Angeles'], ['America/Toronto', 'Toronto'], ['America/Vancouver', 'Vancouver'],
    ['America/Mexico_City', 'Mexico City'], ['America/Sao_Paulo', 'São Paulo'], ['America/Buenos_Aires', 'Buenos Aires'],
    ['Africa/Cairo', 'Cairo'], ['Africa/Johannesburg', 'Johannesburg'], ['Africa/Lagos', 'Lagos'], ['Asia/Dubai', 'Dubai'],
    ['Asia/Kolkata', 'Mumbai'], ['Asia/Bangkok', 'Bangkok'], ['Asia/Singapore', 'Singapore'], ['Asia/Hong_Kong', 'Hong Kong'],
    ['Asia/Shanghai', 'Shanghai'], ['Asia/Seoul', 'Seoul'], ['Asia/Tokyo', 'Tokyo'], ['Australia/Sydney', 'Sydney'],
    ['Australia/Perth', 'Perth'], ['Pacific/Auckland', 'Auckland'], ['Pacific/Honolulu', 'Honolulu'], ['UTC', 'UTC'],
  ];
  const cityName = (tz) => (CITIES.find((c) => c[0] === tz) || [tz, tz.split('/').pop().replace(/_/g, ' ')])[1];
  const ACCENTS = ['#ffb547', '#ff5e7a', '#ff7a45', '#ffe066', '#7ee787', '#3dd6c6', '#4dabff', '#9b8cff', '#ff8fd1', '#f5f5f5'];

  const isPro = () => !!S.proPreview;

  /* ---------------- toast ---------------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  /* ---------------- audio ---------------- */
  const Audio = {
    ctx: null, master: null, ambient: null, ambientKind: 'off', noiseBuf: null, brownBuf: null, timers: [],
    ensure() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return true; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = S.volume / 100;
        this.master.connect(this.ctx.destination);
        return true;
      } catch (e) { return false; }
    },
    setVolume(v) { if (this.master) this.master.gain.setTargetAtTime(v / 100, this.ctx.currentTime, 0.05); },
    white() {
      if (this.noiseBuf) return this.noiseBuf;
      const len = this.ctx.sampleRate * 3;
      const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = b; return b;
    },
    brown() {
      if (this.brownBuf) return this.brownBuf;
      const len = this.ctx.sampleRate * 4;
      const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = b.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      this.brownBuf = b; return b;
    },
    loopSource(buf) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; },
    stopAmbient() {
      this.timers.forEach((t) => clearTimeout(t)); this.timers = [];
      if (this.ambient) {
        const a = this.ambient;
        try { a.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15); } catch (e) {}
        setTimeout(() => { a.nodes.forEach((n) => { try { n.stop ? n.stop() : n.disconnect(); } catch (e) {} }); try { a.gain.disconnect(); } catch (e) {} }, 600);
      }
      this.ambient = null; this.ambientKind = 'off';
    },
    startAmbient(kind) {
      if (!this.ensure()) return;
      if (this.ambientKind === kind) return;
      this.stopAmbient();
      if (kind === 'off') return;
      const ctx = this.ctx;
      const g = ctx.createGain(); g.gain.value = 0; g.connect(this.master);
      g.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
      const a = { gain: g, nodes: [] };
      this.ambient = a; this.ambientKind = kind;
      if (kind === 'tick') {
        // ticking is driven by the clock seconds (see tick())
        g.gain.setTargetAtTime(1, ctx.currentTime, 0.01);
      } else if (kind === 'rain') {
        const src = this.loopSource(this.white());
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 200;
        const rg = ctx.createGain(); rg.gain.value = 0.35;
        src.connect(hp).connect(lp).connect(rg).connect(g);
        a.nodes.push(src);
        const drop = () => {
          if (this.ambient !== a) return;
          this.drop(g, 1800 + Math.random() * 2500, 0.05 + Math.random() * 0.06);
          this.timers.push(setTimeout(drop, 60 + Math.random() * 220));
        };
        drop();
      } else if (kind === 'brown') {
        const src = this.loopSource(this.brown());
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
        const bg = ctx.createGain(); bg.gain.value = 0.9;
        src.connect(lp).connect(bg).connect(g);
        a.nodes.push(src);
      } else if (kind === 'fire') {
        const src = this.loopSource(this.brown());
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
        const bg = ctx.createGain(); bg.gain.value = 0.7;
        src.connect(lp).connect(bg).connect(g);
        a.nodes.push(src);
        const crackle = () => {
          if (this.ambient !== a) return;
          this.crackle(g);
          this.timers.push(setTimeout(crackle, 40 + Math.random() * 380));
        };
        crackle();
      } else if (kind === 'wind') {
        const src = this.loopSource(this.brown());
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 450; bp.Q.value = 0.8;
        const wg = ctx.createGain(); wg.gain.value = 0.8;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08;
        const lfoG = ctx.createGain(); lfoG.gain.value = 260;
        lfo.connect(lfoG).connect(bp.frequency); lfo.start();
        const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.13;
        const lfo2G = ctx.createGain(); lfo2G.gain.value = 0.35;
        lfo2.connect(lfo2G).connect(wg.gain); lfo2.start();
        src.connect(bp).connect(wg).connect(g);
        a.nodes.push(src, lfo, lfo2);
      }
    },
    drop(dest, freq, vol) {
      const ctx = this.ctx; const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + 0.06);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g).connect(dest); o.start(t); o.stop(t + 0.09);
    },
    crackle(dest) {
      const ctx = this.ctx; const t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = this.white();
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500 + Math.random() * 3500; bp.Q.value = 2;
      const g = ctx.createGain(); const v = 0.08 + Math.random() * 0.25; const d = 0.01 + Math.random() * 0.04;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(bp).connect(g).connect(dest); s.start(t, Math.random() * 2, d + 0.02);
    },
    clack(vol = 0.25) {
      if (!this.ctx) return;
      const ctx = this.ctx; const t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = this.white();
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 1.2;
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      s.connect(bp).connect(g).connect(this.master); s.start(t, Math.random(), 0.05);
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(180, t);
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(vol * 0.5, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g2).connect(this.master); o.start(t); o.stop(t + 0.06);
    },
    tone(freq, start, dur, vol, type = 'sine') {
      const ctx = this.ctx; const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(vol, start + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g).connect(this.master); o.start(start); o.stop(start + dur + 0.05);
    },
    chime(kind = S.chimeType, repeat = 1) {
      if (!this.ensure()) return;
      const t0 = this.ctx.currentTime + 0.02;
      for (let r = 0; r < repeat; r++) {
        const t = t0 + r * 1.6;
        if (kind === 'bell') {
          [880, 1318.5, 1760].forEach((f, i) => this.tone(f, t + i * 0.02, 1.8 - i * 0.3, 0.22 / (i + 1)));
          this.tone(440, t, 2.0, 0.12);
        } else if (kind === 'marimba') {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, t + i * 0.16, 0.6, 0.28, 'triangle'));
        } else {
          [0, 0.25, 0.5].forEach((d) => { this.tone(1200, t + d, 0.12, 0.2, 'square'); this.tone(1600, t + d + 0.12, 0.1, 0.15, 'square'); });
        }
      }
    },
  };

  /* ---------------- flip digits ---------------- */
  class FlipUnit {
    constructor(text, extraClass = '') {
      this.el = document.createElement('div');
      this.el.className = 'flip ' + extraClass;
      this.el.innerHTML = '<div class="half top"><span></span></div><div class="half bottom"><span></span></div>' +
        '<div class="leaf leaf-front"><span></span></div><div class="leaf leaf-back"><span></span></div>';
      this.top = $('.top span', this.el); this.bottom = $('.bottom span', this.el);
      this.front = $('.leaf-front span', this.el); this.back = $('.leaf-back span', this.el);
      this.value = null; this.timer = null;
      this.set(text, false);
    }
    paint(v) { this.top.textContent = v; this.bottom.textContent = v; }
    finish() {
      clearTimeout(this.timer); this.timer = null;
      this.el.classList.remove('flipping');
      this.paint(this.value);
    }
    set(v, animate = true) {
      v = String(v);
      if (this.value === v) return;
      if (this.timer) this.finish();
      const prev = this.value;
      this.value = v;
      if (prev === null || !animate) { this.paint(v); return; }
      this.top.textContent = v;        // next top is revealed under the falling leaf
      this.bottom.textContent = prev;  // current bottom stays until the new leaf lands
      this.front.textContent = prev;
      this.back.textContent = v;
      void this.el.offsetWidth;
      this.el.classList.add('flipping');
      if (S.flipSound) Audio.clack(0.18);
      this.timer = setTimeout(() => this.finish(), 640);
    }
  }

  function colon() {
    const c = document.createElement('div');
    c.className = 'flip-colon' + (S.seconds ? '' : ' blink');
    c.innerHTML = '<i></i><i></i>';
    return c;
  }
  function ampmTag() { const s = document.createElement('span'); s.className = 'ampm-tag'; return s; }

  const flipUnits = [];
  const retroUnits = [];
  let flipAmpm = null, retroAmpm = null;
  let builtKey = '';
  function buildFlipRows() {
    const key = (S.seconds ? 's' : '') + (S.h24 ? '24' : '12');
    if (key === builtKey) return;
    builtKey = key;
    [ ['flipRow', flipUnits, false], ['retroRow', retroUnits, true] ].forEach(([id, units, retro]) => {
      const row = $('#' + id);
      row.innerHTML = ''; units.length = 0;
      const groups = S.seconds ? 3 : 2;
      for (let g = 0; g < groups; g++) {
        if (g > 0) row.appendChild(colon());
        const grp = document.createElement('div'); grp.className = 'flip-group';
        if (retro) {
          const u = new FlipUnit('00'); grp.appendChild(u.el); units.push(u);
        } else {
          for (let d = 0; d < 2; d++) { const u = new FlipUnit('0'); grp.appendChild(u.el); units.push(u); }
        }
        row.appendChild(grp);
      }
      const tag = ampmTag(); row.appendChild(tag);
      if (retro) retroAmpm = tag; else flipAmpm = tag;
    });
  }

  /* ---------------- analog ---------------- */
  const analog = $('#analog');
  let analogBuilt = false;
  function buildAnalog() {
    if (analogBuilt) return;
    analogBuilt = true;
    let s = '<circle class="dial" cx="200" cy="200" r="190"/>';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2; const major = i % 5 === 0;
      const r1 = major ? 160 : 170, r2 = 180;
      s += '<line class="tick' + (major ? ' major' : '') + '" x1="' + (200 + Math.sin(a) * r1).toFixed(2) + '" y1="' + (200 - Math.cos(a) * r1).toFixed(2) +
        '" x2="' + (200 + Math.sin(a) * r2).toFixed(2) + '" y2="' + (200 - Math.cos(a) * r2).toFixed(2) + '" stroke-width="' + (major ? 4 : 2) + '"/>';
    }
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      s += '<text class="num" x="' + (200 + Math.sin(a) * 136).toFixed(2) + '" y="' + (200 - Math.cos(a) * 136).toFixed(2) + '">' + n + '</text>';
    }
    s += '<text class="brand-mark" x="200" y="262">FLIPGLOW</text>';
    s += '<line class="hand h-hour" id="handH" x1="200" y1="215" x2="200" y2="110"/>';
    s += '<line class="hand h-min" id="handM" x1="200" y1="222" x2="200" y2="62"/>';
    s += '<line class="hand h-sec" id="handS" x1="200" y1="232" x2="200" y2="48"/>';
    s += '<circle class="pin" cx="200" cy="200" r="9"/><circle class="pin2" cx="200" cy="200" r="4"/>';
    analog.innerHTML = s;
  }
  function rotateHand(id, deg) { const h = $('#' + id); if (h) h.setAttribute('transform', 'rotate(' + deg.toFixed(3) + ' 200 200)'); }

  /* ---------------- binary ---------------- */
  const binary = $('#binary');
  let binCols = [];
  let binKey = '';
  function buildBinary() {
    const key = S.seconds ? 's' : 'n';
    if (key === binKey) return;
    binKey = key;
    binary.innerHTML = ''; binCols = [];
    const labels = S.seconds ? ['H', 'H', 'M', 'M', 'S', 'S'] : ['H', 'H', 'M', 'M'];
    const bits = [2, 4, 3, 4, 3, 4];
    labels.forEach((lab, i) => {
      if (i === 2 || i === 4) { const gap = document.createElement('div'); gap.className = 'bin-group-gap'; binary.appendChild(gap); }
      const col = document.createElement('div'); col.className = 'bin-col';
      const dots = [];
      for (let b = 0; b < bits[i]; b++) { const d = document.createElement('div'); d.className = 'bin-dot'; col.appendChild(d); dots.push(d); }
      const l = document.createElement('div'); l.className = 'bin-label'; l.textContent = lab; col.appendChild(l);
      binary.appendChild(col); binCols.push(dots);
    });
  }
  function renderBinary(digits) {
    buildBinary();
    binCols.forEach((dots, i) => {
      const v = digits[i] || 0;
      dots.forEach((d, b) => d.classList.toggle('on', !!(v & (1 << b))));
    });
  }

  /* ---------------- dot matrix ---------------- */
  const FONT = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    ':': ['0', '0', '1', '0', '1', '0', '0'],
    ' ': ['00', '00', '00', '00', '00', '00', '00'],
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  };
  const matrix = $('#matrix');
  function renderMatrix(text) {
    const cols = [];
    for (const ch of text) {
      const g = FONT[ch] || FONT[' '];
      const w = g[0].length;
      for (let x = 0; x < w; x++) { const col = []; for (let y = 0; y < 7; y++) col.push(g[y][x] === '1'); cols.push(col); }
      cols.push([false, false, false, false, false, false, false]);
    }
    cols.pop();
    const W = cols.length, H = 7;
    const maxW = Math.min(window.innerWidth * 0.92, 1100);
    const maxH = window.innerHeight * 0.5;
    const cell = Math.floor(Math.min(maxW / (W + 2), maxH / (H + 2)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = (W + 2) * cell, chh = (H + 2) * cell;
    if (matrix.width !== cw * dpr || matrix.height !== chh * dpr) { matrix.width = cw * dpr; matrix.height = chh * dpr; }
    matrix.style.width = cw + 'px'; matrix.style.height = chh + 'px';
    const ctx = matrix.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, chh);
    const cs = getComputedStyle(document.body);
    const fg = cs.getPropertyValue('--fg').trim() || '#ffb547';
    const off = cs.getPropertyValue('--text').trim() || '#fff';
    const r = cell * 0.36;
    for (let x = 0; x < W + 2; x++) {
      for (let y = 0; y < H + 2; y++) {
        const on = x > 0 && x <= W && y > 0 && y <= H && cols[x - 1][y - 1];
        const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        if (on) { ctx.fillStyle = fg; ctx.shadowColor = fg; ctx.shadowBlur = cell * 0.6; }
        else { ctx.shadowBlur = 0; ctx.fillStyle = off; ctx.globalAlpha = 0.08; }
        ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    ctx.shadowBlur = 0;
  }

  /* ---------------- time helpers ---------------- */
  function hourParts(h) {
    if (S.h24) return { h: pad(h), ampm: '' };
    const ap = h >= 12 ? 'PM' : 'AM';
    let hh = h % 12; if (hh === 0) hh = 12;
    return { h: pad(hh), ampm: ap };
  }
  function fmtTimeIn(tz, date, withSec = false) {
    try {
      const opts = { hour: '2-digit', minute: '2-digit', hour12: !S.h24, timeZone: tz };
      if (withSec) opts.second = '2-digit';
      return new Intl.DateTimeFormat('en-GB', opts).format(date);
    } catch (e) { return '--:--'; }
  }
  function tzOffsetMinutes(tz, date) {
    try {
      const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const p = {}; dtf.formatToParts(date).forEach((x) => { p[x.type] = x.value; });
      const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
      return Math.round((asUTC - Math.floor(date.getTime() / 1000) * 1000) / 60000);
    } catch (e) { return 0; }
  }
  function tzHour(tz, date) {
    try { return +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(date); } catch (e) { return 12; }
  }
  function tzDay(tz, date) {
    try { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short' }).format(date); } catch (e) { return ''; }
  }
  function dateString(d) {
    return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  }

  /* ---------------- modes: focus & stopwatch ---------------- */
  const focus = { phase: 'focus', running: false, endAt: 0, remaining: S.focus * 60000, doneInCycle: 0 };
  const sw = { running: false, startedAt: 0, acc: 0, laps: [] };
  function phaseLen(p) { return (p === 'focus' ? S.focus : p === 'short' ? S.brk : S.longBreak) * 60000; }
  function focusRemaining(now = Date.now()) { return focus.running ? Math.max(0, focus.endAt - now) : focus.remaining; }
  function swElapsed(now = Date.now()) { return sw.acc + (sw.running ? now - sw.startedAt : 0); }
  function fmtMS(ms, showCs = false) {
    const total = Math.max(0, ms);
    const cs = Math.floor((total % 1000) / 10);
    const s = Math.floor(total / 1000) % 60;
    const m = Math.floor(total / 60000) % 60;
    const h = Math.floor(total / 3600000);
    let out = (h > 0 ? h + ':' + pad(m) : pad(m)) + ':' + pad(s);
    if (showCs) out += '.' + pad(cs);
    return out;
  }
  function logSession(type, minutes) {
    S.sessionLog.unshift({ t: Date.now(), type, minutes });
    S.sessionLog = S.sessionLog.slice(0, 60);
    save(); renderLog();
  }
  function advanceFocus() {
    const wasFocus = focus.phase === 'focus';
    if (wasFocus) {
      focus.doneInCycle++;
      logSession('focus', S.focus);
      focus.phase = (focus.doneInCycle % S.longEvery === 0) ? 'long' : 'short';
    } else {
      logSession(focus.phase === 'long' ? 'long break' : 'break', focus.phase === 'long' ? S.longBreak : S.brk);
      focus.phase = 'focus';
    }
    focus.remaining = phaseLen(focus.phase);
    if (S.autoNext) { focus.running = true; focus.endAt = Date.now() + focus.remaining; } else { focus.running = false; }
    if (S.chime) Audio.chime(S.chimeType, 2);
    toast(wasFocus ? 'Focus session complete — ' + (focus.phase === 'long' ? 'long break' : 'break') + ' time' : 'Break over — ready to focus');
    updateTimerButtons();
  }
  function updateTimerButtons() {
    const t = $('#btnTimerToggle');
    if (S.mode === 'focus') t.textContent = focus.running ? 'Pause' : (focusRemaining() < phaseLen(focus.phase) ? 'Resume' : 'Start');
    else if (S.mode === 'stopwatch') t.textContent = sw.running ? 'Pause' : (sw.acc > 0 ? 'Resume' : 'Start');
  }

  /* ---------------- rendering ---------------- */
  let lastSec = -1;
  let lastShown = '';
  function currentDisplay(now) {
    const d = new Date(now);
    if (S.mode === 'focus') {
      const rem = focusRemaining(now);
      const total = Math.ceil(rem / 1000);
      return { h: Math.floor(total / 60), m: total % 60, s: 0, timer: true, ampm: '', caption: focus.phase === 'focus' ? 'Focus · session ' + (focus.doneInCycle % S.longEvery + 1) + ' of ' + S.longEvery : (focus.phase === 'long' ? 'Long break' : 'Short break'), brk: focus.phase !== 'focus', ms: rem };
    }
    if (S.mode === 'stopwatch') {
      const e = swElapsed(now);
      const ts = Math.floor(e / 1000);
      const hh = Math.floor(ts / 3600);
      return { h: hh > 0 ? hh : Math.floor(ts / 60), m: hh > 0 ? Math.floor(ts / 60) % 60 : ts % 60, s: hh > 0 ? ts % 60 : Math.floor((e % 1000) / 10), timer: true, ampm: '', caption: hh > 0 ? 'Stopwatch · h : m : s' : 'Stopwatch · m : s : ¹⁄₁₀₀', brk: false, ms: e, showSec: true };
    }
    const hp = hourParts(d.getHours());
    return { h: +hp.h, m: d.getMinutes(), s: d.getSeconds(), timer: false, ampm: hp.ampm, caption: '', showSec: S.seconds };
  }

  function render(now) {
    const d = new Date(now);
    const disp = currentDisplay(now);
    const showSec = disp.timer ? (S.mode === 'stopwatch') : S.seconds;
    const hs = pad(disp.h), ms = pad(disp.m), ss = pad(disp.s);

    // captions
    $$('[data-caption]').forEach((c) => {
      c.hidden = !disp.timer;
      c.textContent = disp.caption;
      c.classList.toggle('break', !!disp.brk);
    });

    if (S.mode !== 'world') {
      const face = S.face;
      if (face === 'flip' || face === 'retro') {
        buildFlipRows();
        const units = face === 'flip' ? flipUnits : retroUnits;
        const animate = true;
        if (face === 'flip') {
          const str = hs + ms + (showSec ? ss : '');
          units.forEach((u, i) => u.set(str[i], animate));
        } else {
          const parts = [hs, ms, ss];
          units.forEach((u, i) => u.set(parts[i], animate));
        }
        const tag = face === 'flip' ? flipAmpm : retroAmpm;
        if (tag) { tag.textContent = disp.timer ? '' : disp.ampm; tag.hidden = !tag.textContent; }
        $$('.flip-colon').forEach((c) => c.classList.toggle('blink', !showSec && !disp.timer));
      } else if (face === 'digital' || face === 'neon') {
        const pre = face === 'digital' ? 'dig' : 'neon';
        const colonCh = (!showSec && !disp.timer && d.getSeconds() % 2 === 1) ? '<span class="colon-soft">:</span>' : ':';
        $('#' + pre + 'HM').innerHTML = hs + colonCh + ms;
        const secEl = $('#' + pre + 'Sec');
        secEl.textContent = ss; secEl.hidden = !showSec;
        const ap = $('#' + pre + 'Ampm'); ap.textContent = disp.timer ? '' : disp.ampm;
      } else if (face === 'analog') {
        buildAnalog();
        const ro = $('#analogReadout');
        if (disp.timer) {
          const frac = S.mode === 'focus' ? 1 - focusRemaining(now) / phaseLen(focus.phase) : ((disp.ms / 1000) % 60) / 60;
          rotateHand('handH', 0); $('#handH').style.opacity = '0';
          rotateHand('handM', S.mode === 'focus' ? frac * 360 : ((Math.floor(disp.ms / 60000)) % 60) * 6);
          rotateHand('handS', frac * 360);
          ro.hidden = false;
          ro.textContent = S.mode === 'focus' ? fmtMS(focusRemaining(now)) : fmtMS(disp.ms, true);
        } else {
          $('#handH').style.opacity = '1';
          const msec = d.getMilliseconds();
          const sec = d.getSeconds() + msec / 1000;
          const min = d.getMinutes() + sec / 60;
          const hr = (d.getHours() % 12) + min / 60;
          rotateHand('handS', sec * 6); rotateHand('handM', min * 6); rotateHand('handH', hr * 30);
          ro.hidden = true;
        }
      } else if (face === 'binary') {
        const digits = [+hs[0], +hs[1], +ms[0], +ms[1], +ss[0], +ss[1]];
        if (!showSec) { binKey = ''; }
        renderBinary(showSec ? digits : digits.slice(0, 4));
        $('#binaryReadout').textContent = hs + ':' + ms + (showSec ? ':' + ss : '') + (!disp.timer && disp.ampm ? ' ' + disp.ampm : '');
      } else if (face === 'matrix') {
        let txt = hs + ':' + ms + (showSec ? ':' + ss : '');
        if (!disp.timer && disp.ampm) txt += ' ' + disp.ampm;
        if (txt !== lastShown || matrix.width === 0) { renderMatrix(txt); lastShown = txt; }
      }
    }

    // date
    const dl = $('#dateLine');
    dl.hidden = !S.date && !disp.timer;
    dl.textContent = disp.timer ? dateString(d) : (S.date ? dateString(d) : '');
    if (S.mode === 'world') dl.hidden = true;

    // world
    if (S.mode === 'world') renderWorldView(d);
    renderWorldStrip(d);
    if (!$('#panel').hidden && $('.tab.active').dataset.tab === 'widgets') renderWidgets(d);
    if (!$('#panel').hidden && $('.tab.active').dataset.tab === 'world') updateCityListTimes(d);
  }

  function renderWorldStrip(d) {
    const el = $('#worldStrip');
    const show = S.worldStrip && S.mode === 'clock' && S.cities.length > 0;
    el.hidden = !show;
    if (!show) return;
    const key = S.cities.join(',') + '|' + d.getMinutes() + '|' + S.h24;
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    el.innerHTML = S.cities.slice(0, 6).map((tz) => {
      const lh = tzHour(tz, d);
      const local = tzDay(tz, d), here = tzDay(undefined, d);
      const dayDiff = local !== here ? (new Date(tzDay('UTC', d)).getTime() && lh !== undefined ? '' : '') : '';
      return '<div class="ws-item"><span class="ws-city">' + cityName(tz) + '</span><span class="ws-time">' + fmtTimeIn(tz, d) + '</span>' +
        (local !== here ? '<span class="ws-day">' + local.split(',')[0] + '</span>' : '') + '</div>';
    }).join('');
  }

  function offsetLabel(tz, d) {
    const here = -d.getTimezoneOffset();
    const there = tzOffsetMinutes(tz, d);
    const diff = (there - here) / 60;
    if (diff === 0) return 'Same time';
    const sign = diff > 0 ? '+' : '−';
    const abs = Math.abs(diff);
    return sign + (Number.isInteger(abs) ? abs : abs.toFixed(1)) + ' h';
  }
  function renderWorldView(d) {
    const local = $('#wvLocal');
    const hp = hourParts(d.getHours());
    local.innerHTML = '<div class="wl-time">' + hp.h + ':' + pad(d.getMinutes()) + (S.seconds ? ':' + pad(d.getSeconds()) : '') + (hp.ampm ? ' <small>' + hp.ampm + '</small>' : '') + '</div><div class="wl-date">Local · ' + dateString(d) + '</div>';
    const grid = $('#wvGrid');
    const key = S.cities.join(',') + '|' + d.getMinutes() + '|' + S.h24 + (S.seconds ? d.getSeconds() : '');
    if (grid.dataset.key === key) return;
    grid.dataset.key = key;
    if (!S.cities.length) { grid.innerHTML = '<div class="wv-empty">No cities yet. Add one to compare times around the world.</div>'; return; }
    const here = tzDay(undefined, d);
    grid.innerHTML = S.cities.map((tz) => {
      const h = tzHour(tz, d);
      const night = h < 7 || h >= 20;
      const day = tzDay(tz, d);
      return '<div class="wv-card' + (night ? ' night' : '') + '"><div class="wc-city">' + (night ? '☾ ' : '☀ ') + cityName(tz) + '</div><div class="wc-off">' + offsetLabel(tz, d) + '</div>' +
        '<div class="wc-time">' + fmtTimeIn(tz, d, S.seconds) + '</div><div class="wc-day">' + day + (day !== here ? '' : '') + '</div></div>';
    }).join('');
  }

  /* ---------------- widgets ---------------- */
  function widgetDigits(text, size, face) {
    if (face === 'analog') return '';
    const cls = face === 'digital' ? 'wmin' : face === 'neon' ? 'wneon' : '';
    if (face === 'digital' || face === 'neon' || face === 'matrix' || face === 'binary') {
      return '<span class="' + (cls || 'wneon') + '" style="font-size:' + size + 'px' + (face === 'matrix' ? ';font-family:ui-monospace,monospace;letter-spacing:.08em' : '') + '">' + text + '</span>';
    }
    const parts = text.split(':');
    return '<span class="wf">' + parts.map((p, i) => (i ? '<span class="wc"><b></b><b></b></span>' : '') +
      (face === 'retro' ? '<i class="wd" style="font-size:' + size + 'px;padding:' + size * 0.18 + 'px ' + size * 0.14 + 'px">' + p + '</i>'
        : p.split('').map((c) => '<i class="wd" style="font-size:' + size + 'px;padding:' + size * 0.18 + 'px ' + size * 0.12 + 'px">' + c + '</i>').join(''))).join('') + '</span>';
  }
  function analogMini(d, size) {
    const sec = d.getSeconds(), min = d.getMinutes() + sec / 60, hr = (d.getHours() % 12) + min / 60;
    const hand = (deg, len, w, color) => '<line x1="50" y1="50" x2="' + (50 + Math.sin(deg * Math.PI / 180) * len).toFixed(1) + '" y2="' + (50 - Math.cos(deg * Math.PI / 180) * len).toFixed(1) + '" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    const cs = getComputedStyle(document.body);
    const txt = cs.getPropertyValue('--text').trim(), acc = cs.getPropertyValue('--accent').trim();
    let ticks = '';
    for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180; ticks += '<line x1="' + (50 + Math.sin(a) * 40) + '" y1="' + (50 - Math.cos(a) * 40) + '" x2="' + (50 + Math.sin(a) * 45) + '" y2="' + (50 - Math.cos(a) * 45) + '" stroke="' + txt + '" stroke-width="2" opacity=".6"/>'; }
    return '<span class="wanalog"><svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '"><circle cx="50" cy="50" r="48" fill="none" stroke="' + txt + '" stroke-opacity=".15" stroke-width="2"/>' + ticks +
      hand(hr * 30, 24, 5, txt) + hand(min * 6, 34, 3.5, txt) + hand(sec * 6, 38, 1.5, acc) + '<circle cx="50" cy="50" r="3" fill="' + acc + '"/></svg></span>';
  }
  function renderWidgets(d) {
    const hp = hourParts(d.getHours());
    const txt = hp.h + ':' + pad(d.getMinutes());
    const face = S.face;
    const dateShort = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(d);
    const fill = (el, size, withDate, label) => {
      const body = face === 'analog' ? analogMini(d, size * 2.4) : widgetDigits(txt, size, face);
      el.innerHTML = (label ? '<span class="wlabel">' + label + '</span>' : '') + body + (withDate ? '<span class="wdate">' + dateShort + '</span>' : '');
    };
    const surf = S.widgetSurface;
    $('#wpSurface').className = 'wp-surface ' + surf;
    $('#wpLockClock').hidden = surf !== 'lock';
    $('#wpGrid').hidden = surf === 'desk';
    $('#wpDesk').hidden = surf !== 'desk';
    if (surf === 'lock') {
      $('#wpLockTime').textContent = txt;
      $('#wpLockDate').textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
    }
    if (surf === 'desk') { fill($('#wDesk'), 64, true, 'FlipGlow · Desk'); return; }
    fill($('#wSmall'), 30, false, '');
    fill($('#wMedium'), 44, true, '');
    fill($('#wLarge'), 58, true, 'FlipGlow');
    if (surf === 'lock') {
      const lw = document.createElement('div');
    }
  }

  /* ---------------- settings UI sync ---------------- */
  function applyAppearance() {
    const b = document.body;
    b.dataset.theme = THEMES.some((t) => t.id === S.theme) ? S.theme : 'obsidian';
    if (!FACES.includes(S.face)) S.face = 'flip';
    FACES.forEach((f) => b.classList.toggle('face-' + f, S.face === f));
    Object.values(FACE_IDS).forEach((id) => { $('#' + id).hidden = true; });
    $('#' + FACE_IDS[S.face]).hidden = S.mode === 'world';
    $('#worldView').hidden = S.mode !== 'world';
    b.classList.toggle('secs-on', !!S.seconds || S.mode === 'stopwatch');
    ['sans', 'serif', 'mono', 'rounded'].forEach((f) => b.classList.toggle('font-' + f, S.font === f));
    ['light', 'normal', 'bold'].forEach((w) => b.classList.toggle('weight-' + w, S.weight === w));
    b.classList.toggle('custom-accent', !!S.customAccent);
    if (S.customAccent) b.style.setProperty('--custom-accent', S.accent);
    b.classList.toggle('pro', isPro());
    $('#dim').style.opacity = S.dim ? String(S.dimLevel / 100) : '0';
    lastShown = '';
    $$('.face-card').forEach((c) => {
      const f = c.dataset.face;
      c.classList.toggle('active', f === S.face);
      const locked = !FREE_FACES.includes(f) && !isPro();
      let chip = $('.pro-chip', c);
      if (locked && !chip) { chip = document.createElement('span'); chip.className = 'pro-chip'; chip.textContent = 'PRO'; c.appendChild(chip); }
      if (!locked && chip) chip.remove();
    });
    $$('.theme-card').forEach((c) => {
      c.classList.toggle('active', c.dataset.theme === S.theme);
      const t = THEMES.find((x) => x.id === c.dataset.theme);
      const tag = $('.tag', c);
      if (tag) { const locked = !t.free && !isPro(); tag.className = 'tag ' + (t.free ? 'free' : 'pro'); tag.textContent = t.free ? 'FREE' : (locked ? 'PRO 🔒' : 'PRO'); }
    });
    $$('#segHour button').forEach((x) => x.classList.toggle('active', (x.dataset.h24 === 'true') === !!S.h24));
    $$('#segWeek button').forEach((x) => x.classList.toggle('active', x.dataset.week === S.week));
    $$('#segFont button').forEach((x) => x.classList.toggle('active', x.dataset.font === S.font));
    $$('#segWeight button').forEach((x) => x.classList.toggle('active', x.dataset.weight === S.weight));
    $$('#segChime button').forEach((x) => x.classList.toggle('active', x.dataset.chime === S.chimeType));
    $$('#soundGrid .sound-card').forEach((x) => x.classList.toggle('active', x.dataset.sound === S.sound));
    $$('#segWidgetSurface button').forEach((x) => x.classList.toggle('active', x.dataset.surface === S.widgetSurface));
    $$('#accentPresets button').forEach((x) => x.classList.toggle('active', S.customAccent && x.dataset.color.toLowerCase() === S.accent.toLowerCase()));
    $('#btnSound').classList.toggle('on', S.sound !== 'off');
    const ps = $('#proStatus'); if (ps) ps.textContent = isPro() ? 'Pro Preview active' : 'Free plan';
    ['#optProPreview', '#optProPreview2'].forEach((s) => { const e = $(s); if (e) e.checked = isPro(); });
  }

  function buildThemeGrid() {
    $('#themeGrid').innerHTML = THEMES.map((t) => '<button class="theme-card" data-theme="' + t.id + '"><span class="theme-swatch" style="background:' + t.bg + ';color:' + t.fg + '"><b style="background:' + t.card + '">1</b><b style="background:' + t.card + '">2</b></span>' +
      '<span class="theme-name"><span>' + t.name + '</span><span class="tag ' + (t.free ? 'free' : 'pro') + '">' + (t.free ? 'FREE' : 'PRO') + '</span></span></button>').join('');
    $('#accentPresets').innerHTML = ACCENTS.map((c) => '<button data-color="' + c + '" style="background:' + c + '" aria-label="Accent ' + c + '"></button>').join('');
  }

  function syncInputs() {
    const set = (id, v) => { const e = $(id); if (e) e.checked = !!v; };
    set('#optSeconds', S.seconds); set('#optDate', S.date); set('#optDim', S.dim); set('#optShift', S.shift);
    set('#optWake', S.wake); set('#optAutoHide', S.autoHide); set('#optFlipSound', S.flipSound); set('#optAutoNext', S.autoNext);
    set('#optChime', S.chime); set('#optHourly', S.hourly); set('#optWorldStrip', S.worldStrip); set('#optCustomAccent', S.customAccent);
    const val = (id, v, out, suffix) => { $(id).value = v; if (out) $(out).textContent = v + (suffix || ''); };
    val('#optDimLevel', S.dimLevel, '#outDim', '%');
    val('#optVolume', S.volume, '#outVolume', '%');
    val('#optFocus', S.focus, '#outFocus', ' min');
    val('#optBreak', S.brk, '#outBreak', ' min');
    val('#optLongBreak', S.longBreak, '#outLongBreak', ' min');
    val('#optLongEvery', S.longEvery, '#outLongEvery', '');
    $('#optAccent').value = S.accent;
  }

  /* ---------------- modes ---------------- */
  function setMode(mode) {
    if (!['clock', 'world', 'focus', 'stopwatch'].includes(mode)) mode = 'clock';
    S.mode = mode; save();
    $$('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    $('#modePill').textContent = { clock: 'Clock', world: 'World', focus: 'Focus', stopwatch: 'Stopwatch' }[mode];
    const timer = mode === 'focus' || mode === 'stopwatch';
    $('#timerControls').hidden = !timer;
    $('#btnLap').hidden = mode !== 'stopwatch';
    $('#btnSkip').hidden = mode !== 'focus';
    $('#laps').hidden = !(mode === 'stopwatch' && sw.laps.length);
    $('#shift').classList.toggle('timer-mode', timer);
    applyAppearance();
    updateTimerButtons();
    renderLaps();
    render(Date.now());
    showUI();
  }

  function renderLaps() {
    const ol = $('#laps');
    if (S.mode !== 'stopwatch' || !sw.laps.length) { ol.hidden = true; return; }
    ol.hidden = false;
    ol.innerHTML = sw.laps.map((l, i) => '<li><span>Lap ' + (sw.laps.length - i) + '</span><span>' + fmtMS(l.split, true) + '</span><span>' + fmtMS(l.total, true) + '</span></li>').join('');
  }

  /* ---------------- alarms ---------------- */
  let alarmRepeat = 'once';
  let ringing = null;
  let ringInterval = null;
  const snoozes = [];
  function repeatLabel(r) { return { once: 'Once', daily: 'Every day', weekdays: 'Weekdays', weekends: 'Weekends' }[r] || 'Once'; }
  function renderAlarms() {
    const ul = $('#alarmList');
    if (!S.alarms.length) { ul.innerHTML = '<li class="muted">No alarms yet.</li>'; return; }
    ul.innerHTML = S.alarms.map((a) => {
      const [h, m] = a.time.split(':').map(Number);
      const hp = hourParts(h);
      return '<li class="' + (a.on ? '' : 'off') + '" data-id="' + a.id + '"><span class="al-time">' + hp.h + ':' + pad(m) + (hp.ampm ? '<small> ' + hp.ampm + '</small>' : '') + '</span>' +
        '<span class="al-meta"><b>' + (a.label ? escapeHtml(a.label) : 'Alarm') + '</b>' + repeatLabel(a.repeat) + '</span>' +
        '<input type="checkbox" class="switch al-toggle" ' + (a.on ? 'checked' : '') + ' aria-label="Toggle alarm">' +
        '<button class="mini-btn al-del" aria-label="Delete alarm">✕</button></li>';
    }).join('');
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function dayMatches(rep, day) {
    if (rep === 'weekdays') return day >= 1 && day <= 5;
    if (rep === 'weekends') return day === 0 || day === 6;
    return true;
  }
  function ringAlarm(a) {
    ringing = a;
    $('#alarmRingLabel').textContent = a.label || 'Alarm';
    const d = new Date(); const hp = hourParts(d.getHours());
    $('#alarmRingTime').textContent = hp.h + ':' + pad(d.getMinutes()) + (hp.ampm ? ' ' + hp.ampm : '');
    $('#alarmModal').hidden = false;
    Audio.chime(S.chimeType, 1);
    clearInterval(ringInterval);
    ringInterval = setInterval(() => Audio.chime(S.chimeType, 1), 4000);
    showUI();
  }
  function stopRinging() { clearInterval(ringInterval); ringInterval = null; ringing = null; $('#alarmModal').hidden = true; }
  let lastAlarmMinute = '';
  function checkAlarms(d) {
    const key = d.toDateString() + ' ' + d.getHours() + ':' + d.getMinutes();
    // snoozes
    for (let i = snoozes.length - 1; i >= 0; i--) {
      if (Date.now() >= snoozes[i].at) { const s = snoozes.splice(i, 1)[0]; if (!ringing) ringAlarm(s.alarm); }
    }
    if (d.getSeconds() > 2 || key === lastAlarmMinute) return;
    lastAlarmMinute = key;
    if (S.hourly && d.getMinutes() === 0) Audio.chime(S.chimeType, 1);
    const hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    for (const a of S.alarms) {
      if (a.on && a.time === hm && dayMatches(a.repeat, d.getDay())) {
        if (a.repeat === 'once') { a.on = false; save(); renderAlarms(); }
        if (!ringing) ringAlarm(a);
        break;
      }
    }
  }

  /* ---------------- world cities ---------------- */
  function buildCitySelect() {
    $('#citySelect').innerHTML = CITIES.map((c) => '<option value="' + c[0] + '">' + c[1] + '</option>').join('');
  }
  function renderCityList() {
    const ul = $('#cityList');
    if (!S.cities.length) { ul.innerHTML = '<li class="muted">No cities added.</li>'; return; }
    ul.innerHTML = S.cities.map((tz, i) => '<li data-i="' + i + '"><span class="cl-name">' + cityName(tz) + '</span><span class="cl-time"></span>' +
      '<button class="mini-btn cl-up" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
      '<button class="mini-btn cl-del" aria-label="Remove city">✕</button></li>').join('');
    updateCityListTimes(new Date());
  }
  function updateCityListTimes(d) {
    $$('#cityList li[data-i]').forEach((li) => { const tz = S.cities[+li.dataset.i]; const t = $('.cl-time', li); if (tz && t) t.textContent = fmtTimeIn(tz, d); });
  }
  function addCity(tz) {
    if (!tz) return;
    if (S.cities.includes(tz)) { toast(cityName(tz) + ' is already added'); return; }
    if (!isPro() && S.cities.length >= 3) { openPaywall('The free plan includes 3 world clocks. Pro unlocks unlimited cities.'); return; }
    S.cities.push(tz); save(); renderCityList(); render(Date.now());
    toast(cityName(tz) + ' added');
  }

  /* ---------------- session log ---------------- */
  function renderLog() {
    const today = new Date().toDateString();
    const todays = S.sessionLog.filter((s) => new Date(s.t).toDateString() === today && s.type === 'focus');
    $('#sessionsToday').textContent = todays.length;
    $('#minutesToday').textContent = todays.reduce((a, s) => a + s.minutes, 0);
    const ol = $('#sessionLog');
    if (!S.sessionLog.length) { ol.innerHTML = '<li class="empty">No sessions yet.</li>'; return; }
    ol.innerHTML = S.sessionLog.slice(0, 20).map((s) => {
      const d = new Date(s.t);
      return '<li><span>' + new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: !S.h24 }).format(d) + '</span><b>' + s.minutes + ' min ' + s.type + '</b></li>';
    }).join('');
  }

  /* ---------------- wake lock / fullscreen ---------------- */
  let wakeLock = null;
  async function applyWake() {
    const supported = 'wakeLock' in navigator;
    $('#wakeNote').textContent = supported ? 'Keeps the screen on while FlipGlow is open' : 'Not supported by this browser';
    try {
      if (S.wake && supported && !wakeLock && document.visibilityState === 'visible') {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!S.wake && wakeLock) {
        await wakeLock.release(); wakeLock = null;
      }
    } catch (e) { wakeLock = null; }
    $('#btnWake').classList.toggle('on', !!S.wake);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { applyWake(); render(Date.now()); } });

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else toast('Fullscreen is not available in this browser');
    } catch (e) { toast('Fullscreen is not available here'); }
  }
  document.addEventListener('fullscreenchange', () => $('#btnFull').classList.toggle('on', !!document.fullscreenElement));

  /* ---------------- UI auto-hide ---------------- */
  let hideTimer = null, hintTimer = null;
  function showUI() {
    document.body.classList.add('ui-visible');
    document.body.classList.remove('show-hint');
    clearTimeout(hideTimer);
    if (S.autoHide) hideTimer = setTimeout(hideUI, 6000);
  }
  function hideUI() {
    if (!$('#panel').hidden || !$('#proModal').hidden || !$('#alarmModal').hidden) { hideTimer = setTimeout(hideUI, 3000); return; }
    document.body.classList.remove('ui-visible');
    document.body.classList.add('show-hint');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => document.body.classList.remove('show-hint'), 3000);
  }

  /* ---------------- panel ---------------- */
  function openPanel(tab) {
    $('#panel').hidden = false; $('#scrim').hidden = false;
    $('#btnSettings').setAttribute('aria-expanded', 'true');
    if (tab) selectTab(tab);
    showUI();
  }
  function closePanel() {
    $('#panel').hidden = true; $('#scrim').hidden = true;
    $('#btnSettings').setAttribute('aria-expanded', 'false');
    showUI();
  }
  function selectTab(tab) {
    $$('.tab').forEach((t) => { const on = t.dataset.tab === tab; t.classList.toggle('active', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    $$('.tabpane').forEach((p) => { p.hidden = p.dataset.pane !== tab; });
    if (tab === 'widgets') renderWidgets(new Date());
    if (tab === 'world') renderCityList();
    if (tab === 'alarms') renderAlarms();
    if (tab === 'timer') renderLog();
  }

  /* ---------------- monetization ---------------- */
  let paywallPlan = 'yearly';
  const listeners = [];
  function openPaywall(reason) {
    $('#proReason').textContent = reason || 'Unlock the full desk clock experience.';
    $('#proModal').hidden = false;
    showUI();
  }
  function closePaywall() { $('#proModal').hidden = true; }
  function setPro(on) {
    S.proPreview = !!on; save();
    applyAppearance();
    listeners.forEach((cb) => { try { cb(isPro()); } catch (e) {} });
    toast(isPro() ? 'Pro Preview on — everything unlocked' : 'Pro Preview off — Free plan');
  }
  window.JonidgeMonetization = {
    app: 'flip-glow',
    isPro,
    setProPreview: setPro,
    showPaywall: openPaywall,
    hidePaywall: closePaywall,
    getSelectedPlan: () => paywallPlan,
    purchase(plan) {
      // Hook for store billing. In the web demo this enables the Pro preview.
      paywallPlan = plan || paywallPlan;
      setPro(true);
      return Promise.resolve({ ok: true, demo: true, plan: paywallPlan });
    },
    restorePurchases() {
      // Hook for store billing restore. Demo: reports current preview state.
      toast(isPro() ? 'Restore complete: Pro Preview is active' : 'No previous purchases found in this web demo');
      return Promise.resolve({ restored: isPro(), demo: true });
    },
    ads: {
      isVisible: () => !isPro(),
      show() { if (!isPro()) $('#adSlot').hidden = false; },
      hide() { $('#adSlot').hidden = true; },
    },
    onChange(cb) { if (typeof cb === 'function') listeners.push(cb); },
  };

  /* ---------------- events ---------------- */
  function bind() {
    $('#btnSettings').addEventListener('click', () => ($('#panel').hidden ? openPanel() : closePanel()));
    $('#btnClosePanel').addEventListener('click', closePanel);
    $('#scrim').addEventListener('click', closePanel);
    $$('.tab').forEach((t) => t.addEventListener('click', () => selectTab(t.dataset.tab)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (!$('#proModal').hidden) closePaywall(); else if (!$('#panel').hidden) closePanel(); }
      if (e.key.toLowerCase() === 'f' && !/input|select|textarea/i.test(e.target.tagName)) toggleFullscreen();
      showUI();
    });

    // stage tap toggles UI
    $('#stage').addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (!document.body.classList.contains('ui-visible')) { showUI(); return; }
      if (S.autoHide) { clearTimeout(hideTimer); hideUI(); } 
    });
    ['pointermove', 'touchstart'].forEach((ev) => document.addEventListener(ev, () => { if (!document.body.classList.contains('ui-visible')) showUI(); }, { passive: true }));

    $('#btnFull').addEventListener('click', toggleFullscreen);
    $('#btnWake').addEventListener('click', () => { S.wake = !S.wake; $('#optWake').checked = S.wake; save(); applyWake(); toast(S.wake ? 'Keeping screen awake' : 'Screen turns off as usual'); });
    $('#btnSound').addEventListener('click', () => openPanel('sound'));

    $$('.mode-btn').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

    // faces
    $$('.face-card').forEach((c) => c.addEventListener('click', () => {
      const f = c.dataset.face;
      if (!FREE_FACES.includes(f) && !isPro()) { openPaywall('This clock face is part of FlipGlow Pro.'); return; }
      S.face = f; save(); applyAppearance(); render(Date.now());
    }));
    // themes
    $('#themeGrid').addEventListener('click', (e) => {
      const c = e.target.closest('.theme-card'); if (!c) return;
      const t = THEMES.find((x) => x.id === c.dataset.theme);
      S.theme = t.id; save(); applyAppearance(); render(Date.now());
      if (!t.free && !isPro()) openPaywall(t.name + ' is a Pro theme. Preview it live, and unlock it with Pro.');
    });
    $('#btnProThemes').addEventListener('click', () => openPaywall());
    $('#optCustomAccent').addEventListener('change', (e) => {
      if (e.target.checked && !isPro()) { e.target.checked = false; openPaywall('Custom accent colors are part of FlipGlow Pro.'); return; }
      S.customAccent = e.target.checked; save(); applyAppearance(); render(Date.now());
    });
    $('#optAccent').addEventListener('input', (e) => {
      if (!isPro()) { openPaywall('Custom accent colors are part of FlipGlow Pro.'); return; }
      S.accent = e.target.value; S.customAccent = true; $('#optCustomAccent').checked = true; save(); applyAppearance(); render(Date.now());
    });
    $('#accentPresets').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (!isPro()) { openPaywall('Custom accent colors are part of FlipGlow Pro.'); return; }
      S.accent = b.dataset.color; S.customAccent = true; $('#optAccent').value = S.accent; $('#optCustomAccent').checked = true; save(); applyAppearance(); render(Date.now());
    });

    // toggles
    const bindCheck = (id, key, after) => $(id).addEventListener('change', (e) => { S[key] = e.target.checked; save(); if (after) after(); applyAppearance(); render(Date.now()); });
    bindCheck('#optSeconds', 'seconds');
    bindCheck('#optDate', 'date');
    bindCheck('#optDim', 'dim');
    bindCheck('#optShift', 'shift', applyShift);
    bindCheck('#optWake', 'wake', applyWake);
    bindCheck('#optAutoHide', 'autoHide', showUI);
    bindCheck('#optFlipSound', 'flipSound', () => { if (S.flipSound) { Audio.ensure(); Audio.clack(); } });
    bindCheck('#optAutoNext', 'autoNext');
    bindCheck('#optChime', 'chime');
    bindCheck('#optHourly', 'hourly', () => { if (S.hourly) Audio.ensure(); });
    bindCheck('#optWorldStrip', 'worldStrip');
    $('#optDimLevel').addEventListener('input', (e) => { S.dimLevel = +e.target.value; $('#outDim').textContent = S.dimLevel + '%'; save(); applyAppearance(); });
    $('#optVolume').addEventListener('input', (e) => { S.volume = +e.target.value; $('#outVolume').textContent = S.volume + '%'; Audio.setVolume(S.volume); save(); });

    const seg = (id, attr, key, after) => $$(id + ' button').forEach((b) => b.addEventListener('click', () => {
      let v = b.dataset[attr]; if (v === 'true') v = true; else if (v === 'false') v = false;
      S[key] = v; save(); if (after) after(); applyAppearance(); render(Date.now());
    }));
    seg('#segHour', 'h24', 'h24', renderAlarms);
    seg('#segWeek', 'week', 'week');
    seg('#segFont', 'font', 'font');
    seg('#segWeight', 'weight', 'weight');
    seg('#segChime', 'chime', 'chimeType', () => Audio.chime(S.chimeType, 1));
    $$('#segWidgetSurface button').forEach((b) => b.addEventListener('click', () => { S.widgetSurface = b.dataset.surface; save(); applyAppearance(); renderWidgets(new Date()); }));

    // sound
    $$('#soundGrid .sound-card').forEach((b) => b.addEventListener('click', () => {
      S.sound = b.dataset.sound; save();
      if (S.sound !== 'off' || S.flipSound) Audio.ensure();
      Audio.startAmbient(S.sound);
      applyAppearance();
    }));
    $('#btnTestChime').addEventListener('click', () => Audio.chime(S.chimeType, 1));

    // timer settings
    const bindRange = (id, key, out, suffix, after) => $(id).addEventListener('input', (e) => { S[key] = +e.target.value; $(out).textContent = S[key] + suffix; save(); if (after) after(); });
    bindRange('#optFocus', 'focus', '#outFocus', ' min', resetFocusIfIdle);
    bindRange('#optBreak', 'brk', '#outBreak', ' min', resetFocusIfIdle);
    bindRange('#optLongBreak', 'longBreak', '#outLongBreak', ' min', resetFocusIfIdle);
    bindRange('#optLongEvery', 'longEvery', '#outLongEvery', '');
    $('#btnClearLog').addEventListener('click', () => { S.sessionLog = []; save(); renderLog(); });
    $('#btnOpenFocus').addEventListener('click', () => { closePanel(); setMode('focus'); });

    // timer controls
    $('#btnTimerToggle').addEventListener('click', () => {
      Audio.ensure();
      if (S.mode === 'focus') {
        if (focus.running) { focus.remaining = focusRemaining(); focus.running = false; }
        else { focus.running = true; focus.endAt = Date.now() + focus.remaining; }
      } else if (S.mode === 'stopwatch') {
        if (sw.running) { sw.acc = swElapsed(); sw.running = false; }
        else { sw.running = true; sw.startedAt = Date.now(); }
      }
      updateTimerButtons(); render(Date.now());
    });
    $('#btnTimerReset').addEventListener('click', () => {
      if (S.mode === 'focus') { focus.running = false; focus.phase = 'focus'; focus.remaining = phaseLen('focus'); }
      else { sw.running = false; sw.acc = 0; sw.laps = []; renderLaps(); }
      updateTimerButtons(); render(Date.now());
    });
    $('#btnSkip').addEventListener('click', () => {
      focus.running = false;
      if (focus.phase === 'focus') focus.phase = (focus.doneInCycle % S.longEvery === 0 && focus.doneInCycle > 0) ? 'long' : 'short';
      else focus.phase = 'focus';
      focus.remaining = phaseLen(focus.phase);
      updateTimerButtons(); render(Date.now());
    });
    $('#btnLap').addEventListener('click', () => {
      const total = swElapsed();
      const prev = sw.laps.length ? sw.laps[0].total : 0;
      sw.laps.unshift({ total, split: total - prev });
      renderLaps();
    });
    $('#btnBackToClock').addEventListener('click', () => setMode('clock'));

    // alarms
    $$('#segAlarmRepeat button').forEach((b) => b.addEventListener('click', () => { alarmRepeat = b.dataset.repeat; $$('#segAlarmRepeat button').forEach((x) => x.classList.toggle('active', x === b)); }));
    $('#btnAddAlarm').addEventListener('click', () => {
      const time = $('#alarmTime').value;
      if (!/^\d{2}:\d{2}$/.test(time)) { toast('Pick a time first'); return; }
      if (!isPro() && S.alarms.length >= 2) { openPaywall('The free plan includes 2 alarms. Pro unlocks unlimited alarms.'); return; }
      Audio.ensure();
      S.alarms.push({ id: Date.now().toString(36), time, label: $('#alarmLabel').value.trim(), repeat: alarmRepeat, on: true });
      S.alarms.sort((a, b) => a.time.localeCompare(b.time));
      $('#alarmLabel').value = '';
      save(); renderAlarms(); toast('Alarm set for ' + time);
    });
    $('#alarmList').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-id]'); if (!li) return;
      const a = S.alarms.find((x) => x.id === li.dataset.id); if (!a) return;
      if (e.target.classList.contains('al-del')) { S.alarms = S.alarms.filter((x) => x !== a); save(); renderAlarms(); }
    });
    $('#alarmList').addEventListener('change', (e) => {
      if (!e.target.classList.contains('al-toggle')) return;
      const li = e.target.closest('li[data-id]'); const a = S.alarms.find((x) => x.id === li.dataset.id);
      if (a) { a.on = e.target.checked; save(); renderAlarms(); if (a.on) Audio.ensure(); }
    });
    $('#btnDismissAlarm').addEventListener('click', stopRinging);
    $('#btnSnooze').addEventListener('click', () => { if (ringing) snoozes.push({ at: Date.now() + 5 * 60000, alarm: ringing }); stopRinging(); toast('Snoozed for 5 minutes'); });

    // world
    $('#btnAddCity').addEventListener('click', () => openPanel('world'));
    $('#btnAddCity2').addEventListener('click', () => addCity($('#citySelect').value));
    $('#btnOpenWorld').addEventListener('click', () => { closePanel(); setMode('world'); });
    $('#cityList').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-i]'); if (!li) return;
      const i = +li.dataset.i;
      if (e.target.classList.contains('cl-del')) S.cities.splice(i, 1);
      else if (e.target.classList.contains('cl-up') && i > 0) { const t = S.cities[i - 1]; S.cities[i - 1] = S.cities[i]; S.cities[i] = t; }
      else return;
      save(); renderCityList(); render(Date.now());
    });

    // monetization UI
    ['#btnOpenPaywall', '#btnAdPro'].forEach((s) => $(s).addEventListener('click', () => openPaywall()));
    $('#btnPaywallX').addEventListener('click', closePaywall);
    $('#proModal').addEventListener('click', (e) => { if (e.target === $('#proModal')) closePaywall(); });
    $$('#plans .plan').forEach((p) => p.addEventListener('click', () => { paywallPlan = p.dataset.plan; $$('#plans .plan').forEach((x) => x.setAttribute('aria-checked', x === p ? 'true' : 'false')); }));
    $('#btnBuy').addEventListener('click', () => { window.JonidgeMonetization.purchase(paywallPlan).then(() => closePaywall()); });
    ['#btnRestore', '#btnRestore2'].forEach((s) => $(s).addEventListener('click', () => window.JonidgeMonetization.restorePurchases()));
    ['#optProPreview', '#optProPreview2'].forEach((s) => $(s).addEventListener('change', (e) => setPro(e.target.checked)));

    window.addEventListener('resize', () => { lastShown = ''; render(Date.now()); });
  }

  function resetFocusIfIdle() {
    if (!focus.running) { focus.remaining = phaseLen(focus.phase); render(Date.now()); }
  }

  /* ---------------- pixel shift ---------------- */
  let shiftIdx = 0;
  const SHIFTS = [[0, 0], [3, 1], [2, -2], [-2, -3], [-3, 2], [1, 3], [-1, 0]];
  function applyShift() {
    const el = $('#shift');
    if (!S.shift) { el.style.transform = ''; return; }
    shiftIdx = (shiftIdx + 1) % SHIFTS.length;
    el.style.transform = 'translate(' + SHIFTS[shiftIdx][0] + 'px,' + SHIFTS[shiftIdx][1] + 'px)';
  }

  /* ---------------- main loop ---------------- */
  let lastMinuteShift = -1;
  function tick() {
    const now = Date.now();
    const d = new Date(now);
    if (S.mode === 'focus' && focus.running && focusRemaining(now) <= 0) advanceFocus();
    if (d.getSeconds() !== lastSec) {
      lastSec = d.getSeconds();
      if (S.sound === 'tick' && Audio.ctx) Audio.clack(0.22);
      checkAlarms(d);
      if (S.shift && d.getMinutes() !== lastMinuteShift) { if (lastMinuteShift !== -1) applyShift(); lastMinuteShift = d.getMinutes(); }
    }
    render(now);
    const smooth = S.face === 'analog' || S.mode === 'stopwatch';
    if (smooth && document.visibilityState === 'visible') requestAnimationFrame(tick);
    else setTimeout(tick, S.mode === 'stopwatch' ? 50 : 200);
  }

  /* ---------------- init ---------------- */
  function init() {
    buildThemeGrid();
    buildCitySelect();
    syncInputs();
    buildFlipRows();
    bind();
    renderAlarms();
    renderCityList();
    renderLog();
    applyAppearance();
    setMode(S.mode);
    applyWake();
    focus.remaining = phaseLen('focus');
    if (!('wakeLock' in navigator)) $('#wakeNote').textContent = 'Not supported by this browser';
    showUI();
    tick();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
    }
  }
  // resume audio on first gesture if a sound was saved
  const resumeAudio = () => { if (S.sound !== 'off') { Audio.ensure(); Audio.startAmbient(S.sound); } };
  document.addEventListener('pointerdown', resumeAudio, { once: true });
  document.addEventListener('keydown', resumeAudio, { once: true });

  init();
  window.__FG = { S, THEMES, FACES, FREE_FACES, FACE_IDS, save, isPro, applyAppearance, currentDisplay, toast, Audio, setMode: (m) => setMode(m) };
})();
