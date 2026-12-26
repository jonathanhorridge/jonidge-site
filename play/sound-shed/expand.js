/* SoundShed expansion — Jonidge. 36 procedural layers, 48 presets, 3D spatial panning, evolving mixes, random events, scene visuals, share codes, Friend Pack. */
(() => {
  'use strict';
  const A = window.__SS; if (!A) return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const XKEY = 'jonidge.soundshed.studio.v1';
  const FP_KEY = 'jonidge.invite.friendPack.sound-shed';
  const fpOn = () => { try { return localStorage.getItem(FP_KEY) === '1'; } catch (e) { return false; } };
  const isPro = () => A.isPro();

  /* ---------- 24 new layers (12 original + 24 = 36) ---------- */
  // kind: noise bed recipe; events: random natural events
  const NEW = [
    ['chimes', 'Wind Chimes', '🎐', 'Wind & Weather', false, { bed: ['brown', 'lowpass', 300, 0.08], ev: 'chime', rate: [2, 6] }],
    ['vinyl', 'Vinyl Crackle', '◉', 'Urban & Cozy Spaces', true, { bed: ['brown', 'lowpass', 900, 0.25], ev: 'pop', rate: [0.05, 0.3] }],
    ['library', 'Library Murmur', '📚', 'Urban & Cozy Spaces', true, { bed: ['brown', 'lowpass', 600, 0.35], ev: 'page', rate: [3, 9] }],
    ['train', 'Train Rhythm', '🚆', 'Urban & Cozy Spaces', false, { bed: ['brown', 'lowpass', 350, 0.4], ev: 'clack', rate: [0.42, 0.42] }],
    ['keys', 'Keyboard Typing', '⌨', 'Urban & Cozy Spaces', true, { bed: null, ev: 'key', rate: [0.07, 0.25] }],
    ['cat', 'Purring Cat', '🐈', 'Urban & Cozy Spaces', false, { bed: ['brown', 'lowpass', 180, 0.5], purr: true }],
    ['owl', 'Owl at Night', '🦉', 'Nature & Forests', false, { bed: ['brown', 'lowpass', 260, 0.18], ev: 'owl', rate: [5, 12] }],
    ['waterfall', 'Waterfall', '🏞', 'Water & Ocean', true, { bed: ['white', 'bandpass', 1200, 0.5, 0.5] }],
    ['drips', 'Cave Drips', '🕳', 'Water & Ocean', true, { bed: ['brown', 'lowpass', 200, 0.2], ev: 'drip', rate: [0.4, 2.2] }],
    ['cityrain', 'City Rain', '☔', 'Rain & Storms', true, { bed: ['pink', 'bandpass', 1600, 0.45, 0.6], ev: 'car', rate: [4, 10] }],
    ['snowstorm', 'Snowstorm', '🌨', 'Wind & Weather', false, { bed: ['white', 'bandpass', 700, 0.35, 0.7], gust: true }],
    ['desertwind', 'Desert Wind', '🏜', 'Wind & Weather', false, { bed: ['brown', 'bandpass', 520, 0.9, 0.8], gust: true }],
    ['ship', 'Spaceship Hum', '🚀', 'Tones & Drones', false, { tones: [41.2, 41.9, 82.4], bed: ['brown', 'lowpass', 160, 0.3] }],
    ['clock', 'Clock Tick', '🕰', 'Urban & Cozy Spaces', true, { bed: null, ev: 'tick', rate: [1, 1] }],
    ['pages', 'Pages Turning', '📄', 'Urban & Cozy Spaces', false, { bed: null, ev: 'page', rate: [2.5, 7] }],
    ['bells', 'Temple Bells', '🔔', 'Tones & Drones', false, { bed: null, ev: 'bell', rate: [6, 14] }],
    ['underwater', 'Underwater', '🫧', 'Water & Ocean', false, { bed: ['brown', 'lowpass', 320, 0.8], ev: 'bubble', rate: [0.3, 1.2] }],
    ['jungle', 'Jungle Morning', '🦜', 'Nature & Forests', false, { bed: ['pink', 'bandpass', 3000, 0.12, 0.5], ev: 'bird', rate: [0.6, 2.5] }],
    ['harbour', 'Harbour Gulls', '⚓', 'Water & Ocean', false, { bed: ['brown', 'lowpass', 600, 0.45], ev: 'gull', rate: [2, 6] }],
    ['campfire', 'Campfire Night', '🏕', 'Nature & Forests', true, { bed: ['brown', 'lowpass', 380, 0.5], ev: 'crackle', rate: [0.05, 0.35] }],
    ['greenhouse', 'Greenhouse', '🌿', 'Nature & Forests', false, { bed: ['pink', 'highpass', 2500, 0.12], ev: 'drip', rate: [1.5, 4] }],
    ['attic', 'Attic Rain', '🏠', 'Rain & Storms', true, { bed: ['pink', 'bandpass', 900, 0.5, 0.8], ev: 'pop', rate: [0.2, 0.8] }],
    ['footsteps', 'Snow Footsteps', '🥾', 'Wind & Weather', false, { bed: ['white', 'bandpass', 500, 0.15, 0.8], ev: 'step', rate: [0.55, 0.7] }],
    ['festival', 'Distant Festival', '🎪', 'Urban & Cozy Spaces', false, { bed: ['brown', 'bandpass', 300, 0.35, 0.6], ev: 'beat', rate: [0.5, 0.5] }],
  ];
  const CATS = ['Rain & Storms', 'Nature & Forests', 'Water & Ocean', 'Urban & Cozy Spaces', 'Wind & Weather', 'Tones & Drones'];
  const ORIG_CAT = { rain: 'Rain & Storms', downpour: 'Rain & Storms', thunder: 'Rain & Storms', ocean: 'Water & Ocean', stream: 'Water & Ocean', fire: 'Urban & Cozy Spaces', cafe: 'Urban & Cozy Spaces', fan: 'Urban & Cozy Spaces', wind: 'Wind & Weather', crickets: 'Nature & Forests', pink: 'Tones & Drones', brown: 'Tones & Drones' };
  const state = A.state();
  NEW.forEach(([id, name, icon, cat, free, spec]) => {
    if (!A.LAYERS.some((l) => l.id === id)) A.LAYERS.push({ id, name, icon, pro: !free, cat });
    if (!state.mix[id]) state.mix[id] = { v: 50, on: false, mute: false };
    A.builders[id] = (out) => buildLayer(id, spec, out);
  });
  A.LAYERS.forEach((l) => { if (!l.cat) l.cat = ORIG_CAT[l.id] || 'Tones & Drones'; if (!state.mix[l.id]) state.mix[l.id] = { v: 50, on: false, mute: false }; });

  function buildLayer(id, spec, out) {
    const au = A.audio(), ctx = au.actx;
    const sources = [];
    const buf = (k) => (k === 'white' ? au.noiseWhite : k === 'pink' ? au.noisePink : au.noiseBrown);
    if (spec.bed) {
      const s = A.loopSrc(buf(spec.bed[0])); const f = A.filt(spec.bed[1], spec.bed[2], spec.bed[4]); const g = ctx.createGain(); g.gain.value = spec.bed[3];
      s.connect(f).connect(g).connect(out); sources.push(s);
      if (spec.gust) { const l = A.lfo(0.08, 0.3, g.gain); if (l) sources.push(l); }
      if (spec.purr) { const l = A.lfo(24, 0.35, g.gain); if (l) sources.push(l); const l2 = A.lfo(0.4, 0.2, g.gain); if (l2) sources.push(l2); }
    }
    if (spec.tones) spec.tones.forEach((f, i) => { const o = ctx.createOscillator(); o.frequency.value = f; o.type = i === 2 ? 'triangle' : 'sine'; const g = ctx.createGain(); g.gain.value = 0.12; o.connect(g).connect(out); o.start(); sources.push(o); });
    let next = 0.3, tick = 0;
    const tone = (f, v, d, type = 'sine', glide) => { const t = ctx.currentTime; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + d); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.02, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.05); };
    const noiseHit = (f, v, d, q = 1) => { try { A.burst({ dest: out, freq: f, q, gain: v, dur: d }); } catch (e) {} };
    return { sources, tick: () => {
      if (!spec.ev) return;
      next -= 0.1; if (next > 0) return;
      next = rnd(spec.rate[0], spec.rate[1]);
      const e = spec.ev;
      if (e === 'chime') { const sc = [1046, 1174, 1318, 1568, 1760, 2093]; const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) setTimeout(() => tone(sc[Math.floor(Math.random() * sc.length)], 0.08, rnd(1.5, 3)), i * rnd(60, 200)); }
      else if (e === 'pop') noiseHit(rnd(1500, 4500), rnd(0.03, 0.09), 0.015, 2);
      else if (e === 'page') noiseHit(rnd(2000, 5000), 0.08, rnd(0.08, 0.2), 0.7);
      else if (e === 'clack') { tone(tick++ % 4 < 2 ? 90 : 110, 0.35, 0.09, 'triangle'); }
      else if (e === 'key') noiseHit(rnd(1800, 3200), 0.07, 0.025, 3);
      else if (e === 'owl') { tone(420, 0.12, 0.35, 'sine', 360); setTimeout(() => tone(400, 0.12, 0.5, 'sine', 330), 450); }
      else if (e === 'drip') tone(rnd(1200, 2200), 0.12, 0.12, 'sine', rnd(500, 800));
      else if (e === 'car') noiseHit(rnd(200, 400), 0.12, rnd(0.8, 1.6), 0.5);
      else if (e === 'tick') tone(tick++ % 2 ? 2200 : 1800, 0.08, 0.025, 'square');
      else if (e === 'bell') { const f = [220, 261, 293, 330][Math.floor(Math.random() * 4)]; tone(f, 0.25, 4); tone(f * 2.76, 0.08, 2.5); }
      else if (e === 'bubble') tone(rnd(300, 700), 0.08, 0.15, 'sine', rnd(800, 1400));
      else if (e === 'bird') { const f = rnd(2200, 3800); tone(f, 0.07, 0.1, 'sine', f * rnd(1.2, 1.6)); }
      else if (e === 'gull') { tone(rnd(900, 1200), 0.08, 0.3, 'sawtooth', rnd(600, 800)); }
      else if (e === 'crackle') noiseHit(rnd(1200, 5000), rnd(0.06, 0.3), rnd(0.01, 0.05), 2);
      else if (e === 'step') noiseHit(rnd(1500, 3000), 0.18, 0.12, 0.8);
      else if (e === 'beat') { tone(70, 0.4, 0.18, 'sine', 40); }
    } };
  }

  /* ---------- presets: 12 original + 36 = 48, plus 3 Friend Pack ---------- */
  const P = (id, name, icon, pack, pro, mix, visual) => ({ id, name, icon, pack, pro, mix, visual });
  const NEWP = [
    P('windchimeporch', 'Wind Chime Porch', '🎐', 'Calm evening', false, { chimes: 70, wind: 30 }, 'meadow'),
    P('vinylnight', 'Vinyl Night', '◉', 'Calm evening', false, { vinyl: 65, rain: 30 }, 'room'),
    P('libraryquiet', 'Library Quiet', '📚', 'Focus', true, { library: 60, pages: 40, clock: 15 }, 'room'),
    P('typingdesk', 'Typing Desk', '⌨', 'Focus', true, { keys: 60, brown: 30 }, 'room'),
    P('nighttrain', 'Night Train', '🚆', 'Travel', false, { train: 70, rain: 25 }, 'train'),
    P('catcorner', 'Cat Corner', '🐈', 'Calm evening', false, { cat: 60, fire: 35 }, 'room'),
    P('owlnight', 'Owl Night', '🦉', 'Nature', false, { owl: 55, crickets: 40, wind: 20 }, 'forest'),
    P('waterfalltrail', 'Waterfall Trail', '🏞', 'Nature', true, { waterfall: 75, wind: 20 }, 'water'),
    P('cavemouth', 'Cave Mouth', '🕳', 'Nature', false, { drips: 65, wind: 15 }, 'cave'),
    P('citywindow', 'City Window', '☔', 'Travel', true, { cityrain: 70, cafe: 20 }, 'city'),
    P('snowstormcabin', 'Snowstorm Cabin', '🌨', 'Seasonal', false, { snowstorm: 65, fire: 40 }, 'snow'),
    P('desertnight', 'Desert Night', '🏜', 'Travel', false, { desertwind: 70, crickets: 15 }, 'desert'),
    P('starship', 'Starship Deck', '🚀', 'Sci-fi', false, { ship: 70, fan: 20 }, 'space'),
    P('clockroom', 'Clock Room', '🕰', 'Focus', true, { clock: 55, brown: 30 }, 'room'),
    P('readingpages', 'Turning Pages', '📄', 'Focus', false, { pages: 50, library: 35, rain: 20 }, 'room'),
    P('templegarden', 'Temple Garden', '🔔', 'Calm evening', false, { bells: 55, stream: 35, chimes: 20 }, 'meadow'),
    P('deepdive', 'Deep Dive', '🫧', 'Sci-fi', false, { underwater: 75, ship: 15 }, 'water'),
    P('jungledawn', 'Jungle Dawn', '🦜', 'Nature', false, { jungle: 70, stream: 25 }, 'forest'),
    P('harbourmorning', 'Harbour Morning', '⚓', 'Travel', false, { harbour: 60, ocean: 50 }, 'water'),
    P('campfirenight', 'Campfire Night', '🏕', 'Nature', true, { campfire: 70, crickets: 30, owl: 15 }, 'fire'),
    P('greenhouse', 'Greenhouse Rain', '🌿', 'Seasonal', false, { greenhouse: 55, rain: 45 }, 'forest'),
    P('atticstorm', 'Attic Rain', '🏠', 'Rain & Storms', true, { attic: 70, thunder: 20 }, 'room'),
    P('snowwalk', 'Snowy Walk', '🥾', 'Seasonal', false, { footsteps: 55, snowstorm: 40 }, 'snow'),
    P('festivalfar', 'Distant Festival', '🎪', 'Calm evening', false, { festival: 60, wind: 20 }, 'city'),
    P('thundercabin', 'Thunder Cabin', '⛈', 'Rain & Storms', false, { downpour: 60, thunder: 45, fire: 25 }, 'storm'),
    P('pinkfocus', 'Pink Focus', '🌸', 'Focus', true, { pink: 70, fan: 20 }, 'plain'),
    P('oceancliff', 'Ocean Cliff', '🌊', 'Nature', false, { ocean: 70, harbour: 25, wind: 25 }, 'water'),
    P('raincafe', 'Rainy Corner Café', '☕', 'Calm evening', false, { cafe: 55, cityrain: 45 }, 'city'),
    P('orbitlab', 'Orbit Lab', '🛰', 'Sci-fi', false, { ship: 55, keys: 25, fan: 25 }, 'space'),
    P('meadowchimes', 'Meadow Chimes', '🌼', 'Seasonal', true, { chimes: 50, jungle: 30, stream: 25 }, 'meadow'),
    P('winterlibrary', 'Winter Library', '❄', 'Seasonal', false, { snowstorm: 40, library: 45, fire: 30 }, 'snow'),
    P('nightmarket', 'Night Market', '🏮', 'Travel', false, { festival: 45, cafe: 40, vinyl: 15 }, 'city'),
    P('brookcamp', 'Brook Camp', '💧', 'Nature', false, { stream: 60, campfire: 40, owl: 10 }, 'fire'),
    P('deepbrown', 'Deep Brown Focus', '🟤', 'Focus', true, { brown: 75, clock: 10 }, 'plain'),
    P('stormharbour', 'Storm Harbour', '⚓', 'Rain & Storms', false, { ocean: 55, thunder: 35, cityrain: 30 }, 'storm'),
    P('quietattic', 'Quiet Attic', '🏠', 'Calm evening', true, { attic: 45, clock: 25, cat: 30 }, 'room'),
  ];
  NEWP.forEach((p) => { if (!A.PRESETS.some((x) => x.id === p.id)) A.PRESETS.push(p); });
  const FRIENDP = [
    P('fp_aurora', 'Friend Aurora Camp', '🌌', 'Friend Pack', false, { wind: 40, chimes: 45, ship: 20 }, 'aurora'),
    P('fp_reef', 'Friend Coral Reef', '🐠', 'Friend Pack', false, { underwater: 60, bubble: 0, ocean: 30 }, 'water'),
    P('fp_lantern', 'Friend Lantern Street', '🏮', 'Friend Pack', false, { festival: 50, cityrain: 35, bells: 20 }, 'city'),
  ];
  const VISUAL_OF = {};
  A.PRESETS.forEach((p, i) => { VISUAL_OF[p.id] = p.visual || ['plain', 'storm', 'fire', 'water', 'forest', 'room', 'city', 'snow', 'meadow'][i % 9]; });
  FRIENDP.forEach((p) => { VISUAL_OF[p.id] = p.visual; });

  /* ---------- studio state ---------- */
  const XD = { pan: {}, orbit: false, evolve: false, evolveMin: 10, events: true, eventFreq: 50, visual: true, imported: [] };
  function loadX() { try { const r = JSON.parse(localStorage.getItem(XKEY) || 'null'); return r && typeof r === 'object' ? { ...XD, ...r } : { ...XD }; } catch (e) { return { ...XD }; } }
  const X = loadX(); if (!X.pan || typeof X.pan !== 'object') X.pan = {}; if (!Array.isArray(X.imported)) X.imported = [];
  let sv = null; const saveX = () => { clearTimeout(sv); sv = setTimeout(() => { try { localStorage.setItem(XKEY, JSON.stringify(X)); } catch (e) {} }, 80); };

  /* ---------- spatial panners ---------- */
  const panners = {};
  function ensurePanners() {
    const au = A.audio(); if (!au.actx || !au.actx.createStereoPanner) return;
    Object.keys(A.nodes).forEach((id) => {
      if (panners[id] && panners[id].node === A.nodes[id]) return;
      const g = A.nodes[id].gain;
      try { g.disconnect(); } catch (e) {}
      const p = au.actx.createStereoPanner(); g.connect(p); p.connect(au.masterGain);
      panners[id] = { node: A.nodes[id], p };
    });
  }
  let orbitPhase = 0;
  function updatePans(dt) {
    ensurePanners();
    orbitPhase += dt * 0.15;
    const au = A.audio();
    Object.keys(panners).forEach((id, i) => { const base = (X.pan[id] || 0) / 100; const v = X.orbit ? clamp(base + Math.sin(orbitPhase + i * 0.9) * 0.6, -1, 1) : base; try { panners[id].p.pan.setTargetAtTime(v, au.actx.currentTime, 0.1); } catch (e) {} });
  }

  /* ---------- evolving mixes + random events ---------- */
  let evoT = 0, evtT = 5;
  function evolveTick(dt) {
    if (!X.evolve || !A.isPlaying()) return;
    evoT += dt;
    const period = Math.max(1, X.evolveMin) * 60;
    const on = A.LAYERS.filter((l) => state.mix[l.id] && state.mix[l.id].on);
    on.forEach((l, i) => { const n = A.nodes[l.id]; if (!n) return; const base = state.mix[l.id].v / 100; const k = 0.7 + 0.3 * Math.sin((evoT / period) * Math.PI * 2 + i * 1.7); try { n.gain.gain.setTargetAtTime(base * k, A.audio().actx.currentTime, 0.5); } catch (e) {} });
  }
  function eventsTick(dt) {
    if (!X.events || !A.isPlaying()) return;
    evtT -= dt * (X.eventFreq / 50); if (evtT > 0) return;
    evtT = rnd(6, 16);
    const au = A.audio(); if (!au.actx) return;
    const ctx = au.actx, t = ctx.currentTime;
    const kind = ['thunder', 'bird', 'gust', 'chime'][Math.floor(Math.random() * 4)];
    const out = au.masterGain;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) { pan.pan.value = rnd(-0.8, 0.8); pan.connect(out); }
    const dest = pan || out;
    if (kind === 'thunder') { const s = ctx.createBufferSource(); s.buffer = au.noiseBrown; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = rnd(80, 160); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 4); s.connect(f).connect(g).connect(dest); s.start(t); s.stop(t + 4.2); }
    else if (kind === 'gust') { const s = ctx.createBufferSource(); s.buffer = au.noiseBrown; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 4); s.connect(f).connect(g).connect(dest); s.start(t); s.stop(t + 4.2); }
    else { const notes = kind === 'bird' ? [2600, 3200, 2900] : [1318, 1568, 2093]; notes.forEach((f, i) => { const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); const st = t + i * 0.15; g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(kind === 'bird' ? 0.05 : 0.08, st + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, st + (kind === 'bird' ? 0.12 : 2)); o.connect(g).connect(dest); o.start(st); o.stop(st + 2.2); }); }
    flashEvent = kind;
  }
  let flashEvent = '';

  /* ---------- scene visuals ---------- */
  const bg = document.createElement('canvas'); bg.id = 'xpScene';
  bg.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;';
  document.body.prepend(bg);
  const bgg = bg.getContext('2d');
  let visual = 'plain';
  const parts = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), v: rnd(0.3, 1), p: Math.random() * 6.28 }));
  function sizeBg() { bg.width = innerWidth; bg.height = innerHeight; }
  window.addEventListener('resize', sizeBg); sizeBg();
  const VIS = {
    plain: ['#10141c', '#1a2233'], storm: ['#06080e', '#141a26'], fire: ['#140a06', '#2a140a'], water: ['#02101e', '#06243a'], forest: ['#06120a', '#0e2414'],
    room: ['#140e0a', '#261a12'], city: ['#060614', '#16162a'], snow: ['#0a1020', '#1c2840'], meadow: ['#0a1408', '#1a2a12'], space: ['#02020a', '#0a0820'],
    train: ['#0a0a10', '#1a1a26'], cave: ['#08080c', '#16161e'], desert: ['#1a0e0a', '#3a2214'], aurora: ['#020617', '#071a33'],
  };
  let vt = 0;
  function drawVisual(dt) {
    vt += dt;
    const W = bg.width, H = bg.height;
    if (!X.visual) { bgg.clearRect(0, 0, W, H); return; }
    const c = VIS[visual] || VIS.plain;
    const gr = bgg.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); bgg.fillStyle = gr; bgg.fillRect(0, 0, W, H);
    const playing = A.isPlaying();
    bgg.globalAlpha = playing ? 0.8 : 0.45;
    if (['storm', 'city'].includes(visual)) { bgg.strokeStyle = 'rgba(180,210,255,.35)'; parts.forEach((p) => { p.y += dt * 0.6 * p.v; if (p.y > 1) p.y = 0; bgg.beginPath(); bgg.moveTo(p.x * W, p.y * H); bgg.lineTo(p.x * W - 3, p.y * H + 12); bgg.stroke(); }); }
    else if (visual === 'snow') { bgg.fillStyle = 'rgba(255,255,255,.8)'; parts.forEach((p) => { p.y += dt * 0.08 * p.v; p.x += Math.sin(vt + p.p) * dt * 0.02; if (p.y > 1) p.y = 0; bgg.beginPath(); bgg.arc(p.x * W, p.y * H, 1.5 + p.v, 0, 6.28); bgg.fill(); }); }
    else if (['fire', 'room'].includes(visual)) { const g2 = bgg.createRadialGradient(W / 2, H, 0, W / 2, H, H * 0.8); g2.addColorStop(0, 'rgba(255,140,40,' + (0.25 + 0.1 * Math.sin(vt * 5)).toFixed(2) + ')'); g2.addColorStop(1, 'rgba(255,100,20,0)'); bgg.fillStyle = g2; bgg.fillRect(0, 0, W, H); bgg.fillStyle = 'rgba(255,190,90,.7)'; parts.slice(0, 30).forEach((p) => { p.y -= dt * 0.1 * p.v; if (p.y < 0) p.y = 1; bgg.fillRect(p.x * W, p.y * H, 2, 2); }); }
    else if (visual === 'water') { bgg.strokeStyle = 'rgba(120,220,255,.25)'; for (let k = 0; k < 5; k++) { bgg.beginPath(); for (let x = 0; x <= W; x += 10) bgg.lineTo(x, H * (0.4 + k * 0.12) + Math.sin(x * 0.01 + vt * (0.5 + k * 0.1)) * 12); bgg.stroke(); } }
    else if (['forest', 'meadow'].includes(visual)) { bgg.fillStyle = 'rgba(220,255,120,.8)'; parts.slice(0, 40).forEach((p) => { const a = 0.3 + 0.7 * Math.max(0, Math.sin(vt * p.v + p.p)); bgg.globalAlpha = a * 0.8; bgg.beginPath(); bgg.arc((p.x + Math.sin(vt * 0.2 + p.p) * 0.02) * W, p.y * H, 2, 0, 6.28); bgg.fill(); }); }
    else if (['space', 'aurora'].includes(visual)) { bgg.fillStyle = '#fff'; parts.forEach((p) => { bgg.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(vt + p.p)); bgg.fillRect(p.x * W, p.y * H, 1.5, 1.5); }); if (visual === 'aurora') { bgg.globalAlpha = 0.25; for (let k = 0; k < 3; k++) { bgg.fillStyle = ['#3dffb0', '#3aa0ff', '#9b6bff'][k]; bgg.beginPath(); for (let x = 0; x <= W; x += 12) bgg.lineTo(x, H * (0.2 + k * 0.08) + Math.sin(x * 0.006 + vt * 0.3 + k) * 30); bgg.lineTo(W, H * 0.6); bgg.lineTo(0, H * 0.6); bgg.fill(); } } }
    else if (['train', 'cave', 'desert'].includes(visual)) { bgg.fillStyle = 'rgba(255,220,160,.12)'; bgg.beginPath(); bgg.arc(W * 0.75, H * 0.25, Math.min(W, H) * 0.1, 0, 6.28); bgg.fill(); }
    bgg.globalAlpha = 1;
  }

  /* ---------- share codes ---------- */
  const B32 = '0123456789abcdefghjkmnpqrstvwxyz';
  function encodeMix() {
    const arr = [];
    A.LAYERS.forEach((l) => { const m = state.mix[l.id]; if (m && m.on && m.v > 0) arr.push(l.id + ':' + Math.round(m.v) + ':' + Math.round(X.pan[l.id] || 0)); });
    return 'SS1.' + arr.join(',');
  }
  function decodeMix(code) {
    if (typeof code !== 'string' || code.length > 3000) return null;
    code = code.trim();
    let entries = null;
    if (code.startsWith('SS1.')) entries = code.slice(4).split(',').filter(Boolean).map((s) => { const [id, v, p] = s.split(':'); return { id, v: +v, p: +p || 0 }; });
    else { try { const o = JSON.parse(code); const mm = o && (o.mix || (o.d && o.d.mix)); if (mm && typeof mm === 'object') entries = Object.keys(mm).map((id) => ({ id, v: typeof mm[id] === 'object' ? +mm[id].v : +mm[id], p: 0 })); else if (o && typeof o.code === 'string') return decodeMix(o.code); } catch (e) { return null; } }
    if (!entries) return null;
    const mix = {};
    entries.forEach((e) => { if (A.LAYERS.some((l) => l.id === e.id) && isFinite(e.v)) mix[e.id] = { v: clamp(e.v, 0, 100), p: clamp(e.p, -100, 100) }; });
    return Object.keys(mix).length || code === 'SS1.' ? mix : null;
  }
  function importCopy(mix) {
    A.LAYERS.forEach((l) => { const m = mix[l.id]; state.mix[l.id] = m ? { v: m.v, on: m.v > 0, mute: false } : { v: 50, on: false, mute: false }; if (m) X.pan[l.id] = m.p; });
    state.lastPreset = null; A.save(); saveX();
    X.imported.push({ name: 'Friend mix (copy ' + (X.imported.length + 1) + ')', code: 'SS1.' + Object.keys(mix).map((id) => id + ':' + mix[id].v + ':' + mix[id].p).join(',') });
    saveX();
    A.renderLayers(); A.renderPresets(); A.renderPlay(); A.applyLayerGains();
    renderStudio(); A.toast('Imported friend\'s mix as a copy');
    return true;
  }

  /* ---------- UI ---------- */
  const host = document.createElement('section');
  host.className = 'card xp-studio'; host.id = 'xpStudio';
  const side = document.querySelector('.side') || document.querySelector('main');
  side.appendChild(host);
  host.innerHTML = [
    '<div class="card-title-row"><h3>Soundscape studio</h3><span class="muted small" id="xpCounts"></span></div>',
    '<h4 class="xp-h">Layer categories</h4><div class="xp-seg" id="xpCats"></div>',
    '<h4 class="xp-h">Preset packs</h4><div class="xp-seg" id="xpPacks"></div><div class="xp-grid wide" id="xpPresetList"></div>',
    '<h4 class="xp-h">Friend Pack</h4><p class="xp-sub" id="xpFriendState"></p><div class="xp-grid wide" id="xpFriend"></div>',
    '<h4 class="xp-h">3D spatial panning</h4><p class="xp-sub">Place each active layer left or right around you.</p>',
    '<label class="xp-row"><span>Slow auto-orbit</span><input type="checkbox" class="xp-switch" id="xpOrbit"></label><div id="xpPans"></div>',
    '<h4 class="xp-h">Evolving mix</h4>',
    '<label class="xp-row"><span>Gentle evolving drift</span><input type="checkbox" class="xp-switch" id="xpEvolve"></label>',
    '<label class="xp-row"><span>Evolution cycle (minutes)</span><input type="range" id="xpEvoMin" min="1" max="60" step="1"></label>',
    '<h4 class="xp-h">Random natural events</h4>',
    '<label class="xp-row"><span>Distant thunder, birds, gusts, chimes</span><input type="checkbox" class="xp-switch" id="xpEvents"></label>',
    '<label class="xp-row"><span>Event frequency</span><input type="range" id="xpEventFreq" min="10" max="100" step="5"></label>',
    '<h4 class="xp-h">Scene visuals</h4><label class="xp-row"><span>Animated backdrop per mix</span><input type="checkbox" class="xp-switch" id="xpVisual"></label>',
    '<h4 class="xp-h">Mix share code</h4>',
    '<textarea class="xp-code" id="xpCode" readonly aria-label="Mix share code"></textarea>',
    '<div class="xp-actions"><button class="xp-btn" id="xpCopy" type="button">Copy mix code</button></div>',
    '<textarea class="xp-code" id="xpImport" placeholder="Paste a friend\'s mix code" aria-label="Import mix code"></textarea>',
    '<div class="xp-actions"><button class="xp-btn primary" id="xpImportBtn" type="button">Import as copy</button></div>',
    '<ul class="xp-list" id="xpImported"></ul>',
  ].join('');
  let catFilter = 'all', packFilter = 'all';
  function renderStudio() {
    const counts = A.LAYERS.length + ' layers · ' + A.PRESETS.length + ' presets';
    $('xpCounts').textContent = counts;
    $('xpCats').innerHTML = ['all'].concat(CATS).map((c) => '<button type="button" data-cat="' + esc(c) + '" class="' + (catFilter === c ? 'active' : '') + '">' + (c === 'all' ? 'All' : esc(c)) + '</button>').join('');
    document.querySelectorAll('#layers .layer').forEach((row) => { const l = A.LAYERS.find((x) => x.id === row.dataset.id); row.hidden = !(catFilter === 'all' || (l && l.cat === catFilter)); });
    const packs = ['all', 'Focus', 'Calm evening', 'Travel', 'Nature', 'Sci-fi', 'Seasonal', 'Rain & Storms'];
    $('xpPacks').innerHTML = packs.map((c) => '<button type="button" data-pack="' + esc(c) + '" class="' + (packFilter === c ? 'active' : '') + '">' + (c === 'all' ? 'All' : esc(c)) + '</button>').join('');
    $('xpPresetList').innerHTML = A.PRESETS.filter((p) => packFilter === 'all' || (p.pack || 'Focus') === packFilter).map((p) => '<button type="button" class="xp-card" data-xpreset="' + p.id + '"><span>' + p.icon + '</span><span class="xp-lbl">' + esc(p.name) + '</span>' + (p.pro && !isPro() ? '<span class="xp-tag pro">PRO</span>' : '') + '</button>').join('');
    $('xpFriendState').textContent = fpOn() ? 'Friend Pack unlocked: 3 bonus presets with visuals.' : 'Locked. Invite a friend or redeem a friend code to unlock 3 bonus presets.';
    $('xpFriend').innerHTML = FRIENDP.map((p) => '<button type="button" class="xp-card" data-xfriend="' + p.id + '"><span>' + p.icon + '</span><span class="xp-lbl">' + esc(p.name) + '</span>' + (fpOn() ? '' : '<span class="xp-tag friend">FRIEND</span>') + '</button>').join('');
    const active = A.LAYERS.filter((l) => state.mix[l.id] && state.mix[l.id].on);
    $('xpPans').innerHTML = active.map((l) => '<label class="xp-row"><span>' + l.icon + ' ' + esc(l.name) + '</span><input type="range" min="-100" max="100" step="5" value="' + (X.pan[l.id] || 0) + '" data-pan="' + l.id + '" aria-label="' + esc(l.name) + ' pan"></label>').join('') || '<p class="xp-sub">Turn on a layer to place it in space.</p>';
    const set = (id, v) => { const e = $(id); if (e && document.activeElement !== e) { if (e.type === 'checkbox') e.checked = !!v; else e.value = v; } };
    set('xpOrbit', X.orbit); set('xpEvolve', X.evolve); set('xpEvoMin', X.evolveMin); set('xpEvents', X.events); set('xpEventFreq', X.eventFreq); set('xpVisual', X.visual);
    $('xpCode').value = encodeMix();
    $('xpImported').innerHTML = X.imported.map((p, i) => '<li><b>' + esc(p.name) + '</b><button type="button" data-imp="' + i + '">▶</button></li>').join('');
  }
  function applyPreset(p) {
    if (p.pro && !isPro()) { A.openPaywall(p.name + ' mix'); return; }
    A.applyMix(p.mix); state.lastPreset = p.id; A.save(); visual = VISUAL_OF[p.id] || 'plain';
    A.renderLayers(); A.renderPresets(); A.play(); renderStudio();
  }
  host.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cat) { catFilter = b.dataset.cat; renderStudio(); }
    else if (b.dataset.pack) { packFilter = b.dataset.pack; renderStudio(); }
    else if (b.dataset.xpreset) { const p = A.PRESETS.find((x) => x.id === b.dataset.xpreset); if (p) applyPreset(p); }
    else if (b.dataset.xfriend) { if (!fpOn()) { A.toast('Friend Pack is locked. Invite a friend to unlock 3 bonus presets.'); return; } const p = FRIENDP.find((x) => x.id === b.dataset.xfriend); A.applyMix(p.mix); state.lastPreset = p.id; A.save(); visual = p.visual; A.renderLayers(); A.renderPresets(); A.play(); renderStudio(); }
    else if (b.id === 'xpCopy') { navigator.clipboard && navigator.clipboard.writeText($('xpCode').value).then(() => A.toast('Mix code copied'), () => A.toast('Select and copy the code')); }
    else if (b.id === 'xpImportBtn') { const m = decodeMix($('xpImport').value); if (!m) { A.toast('That mix code could not be read'); return; } importCopy(m); $('xpImport').value = ''; }
    else if (b.dataset.imp !== undefined) { const m = decodeMix(X.imported[+b.dataset.imp].code); if (m) importCopy(m); }
  });
  host.addEventListener('input', (e) => { const el = e.target; if (el.dataset.pan) { X.pan[el.dataset.pan] = +el.value; saveX(); } else if (el.id === 'xpEvoMin') { X.evolveMin = +el.value; saveX(); } else if (el.id === 'xpEventFreq') { X.eventFreq = +el.value; saveX(); } });
  host.addEventListener('change', (e) => { const el = e.target; const map = { xpOrbit: 'orbit', xpEvolve: 'evolve', xpEvents: 'events', xpVisual: 'visual' }; if (map[el.id]) { X[map[el.id]] = el.checked; saveX(); if (el.id === 'xpEvolve' && !el.checked) A.applyLayerGains(); } });
  document.addEventListener('click', (e) => {
    const pc = e.target.closest('#presetGrid .mix');
    if (pc) setTimeout(() => { visual = VISUAL_OF[state.lastPreset] || 'plain'; renderStudio(); }, 0);
    if (e.target.closest('#layers')) setTimeout(renderStudio, 0);
  });

  // re-render original lists with new layers/presets
  A.renderLayers(); A.renderPresets(); A.renderPlay();

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    try { updatePans(dt); evolveTick(dt); eventsTick(dt); drawVisual(dt); } catch (e) { if (!frame.err) { frame.err = 1; console.error(e); } }
    requestAnimationFrame(frame);
  }

  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: 'SoundShed mix', data: { t: 'preset', code: encodeMix() } }),
    applyChallenge: (payload) => {
      try {
        let p = payload;
        if (typeof p === 'string') { const m = decodeMix(p); return m ? importCopy(m) : false; }
        if (!p || typeof p !== 'object') return false;
        const d = p.data && typeof p.data === 'object' ? p.data : (p.d && typeof p.d === 'object' ? p.d : p);
        const m = decodeMix(d.code || p.code || JSON.stringify(d));
        return m ? importCopy(m) : false;
      } catch (e) { return false; }
    },
    friendPackItems: FRIENDP.map((p) => p.name),
    onFriendPackUnlocked: () => { renderStudio(); A.toast('Friend Pack unlocked: 3 bonus presets.'); },
  };
  window.SoundShedStudio = {
    counts: () => ({ layers: A.LAYERS.length, presets: A.PRESETS.length, friendPresets: FRIENDP.length, categories: CATS.length, visuals: Object.keys(VIS).length, panners: Object.keys(panners).length }),
    state: () => X, encodeMix, decodeMix,
  };
  renderStudio();
  requestAnimationFrame(frame);
})();
