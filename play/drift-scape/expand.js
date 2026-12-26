/* DriftScape expansion — Jonidge. 30 scenes x 6 palettes, layer mixer, tilt, audio-reactive, 16 sounds, playlist scheduler, photo mode, Friend Pack. */
(() => {
  'use strict';
  const D = window.__DS; if (!D) return;
  const S = D.S, isPro = () => D.isPro();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;
  const XKEY = 'jonidge.driftscape.studio.v1';
  const FP_KEY = 'jonidge.invite.friendPack.drift-scape';
  const fpOn = () => { try { return localStorage.getItem(FP_KEY) === '1'; } catch (e) { return false; } };

  /* ---------- palettes: every scene gets 6 ---------- */
  const EXTRA = [
    ['Emerald Mist', ['#5dffb0', '#2ad6a0', '#c8ffe6'], ['#02120c', '#06281c']], ['Golden Hour', ['#ffd27a', '#ff9a3a', '#fff0c0'], ['#1a0e04', '#3a2208']],
    ['Rose Quartz', ['#ffb3d1', '#ff7aa8', '#ffe0ee'], ['#1a0812', '#331426']], ['Arctic Teal', ['#9ff5ff', '#3ad6d6', '#e0ffff'], ['#021014', '#06242c']],
    ['Royal Indigo', ['#8a9bff', '#5a6bff', '#d0d6ff'], ['#05061a', '#0e1240']], ['Peach Sorbet', ['#ffc2a0', '#ff8f70', '#ffe6d6'], ['#1a0c0a', '#331a14']],
  ];
  function pal(name, c, bg) { return { name, c, bg }; }
  const NEW = [
    ['fireflies', 'Fireflies Meadow', true, [['Summer Dusk', ['#e8ff7a', '#b8ff4a', '#fff6b0'], ['#06120a', '#0e2414']], ['Blue Night', ['#9fd8ff', '#6fb7ff', '#e0f0ff'], ['#030814', '#08142a']], ['Amber Grove', ['#ffc85a', '#ff9a3a', '#ffe6a0'], ['#120a04', '#26160a']], ['Violet Glade', ['#d0a0ff', '#a070ff', '#f0e0ff'], ['#0c0618', '#1c0e30']], ['Mint Hollow', ['#8affd0', '#4affb0', '#e0fff4'], ['#03120e', '#08261e']], ['Rose Lanterns', ['#ff9fc0', '#ff6f9a', '#ffe0ea'], ['#160810', '#2c101e']]]],
    ['jelly', 'Jellyfish Deep Sea', true, [['Abyss Blue', ['#6fd0ff', '#a080ff', '#d0f0ff'], ['#010614', '#03143a']], ['Pink Drift', ['#ff9fd6', '#ff70b0', '#ffe0f0'], ['#0c0414', '#220a2c']], ['Teal Glow', ['#5fffe0', '#30d0c0', '#d0fff6'], ['#01100f', '#032624']], ['Gold Bell', ['#ffd98a', '#ffb050', '#fff0c8'], ['#0a0804', '#201808']], ['Violet Depth', ['#b89fff', '#8060ff', '#e6dcff'], ['#06041a', '#120c36']], ['Coral Pulse', ['#ff9a80', '#ff6a6a', '#ffd8cc'], ['#0c0608', '#241014']]]],
    ['dunes', 'Desert Dunes', true, [['Sunset Sand', ['#ffb060', '#e0803a', '#ffd8a0'], ['#3a1a3a', '#ff9a5a']], ['Moon Dunes', ['#8a9ac0', '#5a6a90', '#c0cce6'], ['#040818', '#14203e']], ['Red Desert', ['#e0603a', '#b0402a', '#ff9a6a'], ['#2a0c14', '#6a2418']], ['Golden Noon', ['#f0d080', '#d8a850', '#fff0c0'], ['#4a8ad0', '#bfe0ff']], ['Rose Dusk', ['#f0a0b0', '#d07090', '#ffd6de'], ['#2a1430', '#7a3a5a']], ['Cool Dawn', ['#c0d0e0', '#90a8c8', '#f0f6ff'], ['#1a2a4a', '#8aa0c8']]]],
    ['storm', 'Thunderstorm Window', false, [['Storm Grey', ['#c0d0e0', '#ffffff', '#8aa0c0'], ['#06080e', '#141a26']], ['Electric Blue', ['#9fd0ff', '#ffffff', '#5a8aff'], ['#030814', '#0a1836']], ['Purple Storm', ['#d0b0ff', '#ffffff', '#9070e0'], ['#0a0614', '#1e1230']], ['Warm Storm', ['#ffd8a0', '#ffffff', '#e0a060'], ['#0c0a08', '#221c14']], ['Green Tempest', ['#b0ffd0', '#ffffff', '#60c090'], ['#040c08', '#0e2018']], ['Midnight Rain', ['#a0b0d0', '#e0e8ff', '#6070a0'], ['#020308', '#0a0c18']]]],
    ['sakura', 'Cherry Blossom Breeze', true, [['Pink Blossom', ['#ffc0d8', '#ff9fc0', '#ffe6f0'], ['#1a0e1a', '#3a1e36']], ['White Blossom', ['#ffffff', '#ffe8f0', '#f0f0ff'], ['#141a2a', '#2a3450']], ['Night Sakura', ['#ff9fd0', '#d070b0', '#ffd0e8'], ['#06040e', '#160c22']], ['Sunset Petals', ['#ffb090', '#ff8090', '#ffe0c8'], ['#2a1420', '#5a2a36']], ['Spring Sky', ['#ffd0e0', '#ffaac8', '#ffffff'], ['#5a9ae0', '#cfe8ff']], ['Lavender Bloom', ['#e0c0ff', '#c0a0f0', '#f6ecff'], ['#100c20', '#261e40']]]],
    ['caustic', 'Underwater Caustics', false, [['Tropical Pool', ['#7ff0ff', '#30c0e0', '#d0ffff'], ['#02304a', '#045a7a']], ['Deep Blue', ['#5aa0ff', '#3070d0', '#b0d8ff'], ['#010c24', '#02204a']], ['Emerald Water', ['#80ffd0', '#30c090', '#d0ffe8'], ['#02281e', '#044a36']], ['Sunlit Aqua', ['#c0ffff', '#60e0f0', '#ffffff'], ['#0a4a6a', '#1a7a9a']], ['Violet Reef', ['#c0a0ff', '#8060e0', '#e8dcff'], ['#140a3a', '#2a1860']], ['Twilight Teal', ['#60d0d0', '#3090a0', '#c0f0f0'], ['#021418', '#042a30']]]],
    ['galaxy', 'Galaxy Flight', false, [['Milky Way', ['#ffffff', '#bcd4ff', '#ffe6c4'], ['#01020a', '#0a0820']], ['Violet Nebula', ['#ffffff', '#d0a0ff', '#9070ff'], ['#06021a', '#1a0a3a']], ['Crimson Nebula', ['#ffffff', '#ff9a9a', '#ff6080'], ['#100208', '#2a0614']], ['Teal Nebula', ['#ffffff', '#80ffe0', '#40c0c0'], ['#010c10', '#04202a']], ['Golden Core', ['#fff6d0', '#ffd070', '#ff9a40'], ['#0a0602', '#241404']], ['Ice Comet', ['#ffffff', '#c0f0ff', '#80c0ff'], ['#020610', '#061428']]]],
    ['crystal', 'Crystal Cave', false, [['Amethyst', ['#c090ff', '#9060e0', '#eadcff'], ['#08041a', '#180c36']], ['Aquamarine', ['#80f0ff', '#40c0e0', '#d8ffff'], ['#02101a', '#062436']], ['Rose Quartz', ['#ffb0d0', '#e070a0', '#ffe0ee'], ['#140610', '#2c0e22']], ['Emerald', ['#80ffb0', '#40c080', '#d8ffe6'], ['#02120a', '#062818']], ['Citrine', ['#ffe080', '#e0b040', '#fff4cc'], ['#120c02', '#2a2006']], ['Moonstone', ['#d0e0ff', '#90a8e0', '#ffffff'], ['#06080e', '#121826']]]],
    ['paper', 'Paper Waves', true, [['Cream Layers', ['#f4ead8', '#e6d4b8', '#fff8ec'], ['#d8c4a4', '#b89c78']], ['Ocean Paper', ['#bfe0f0', '#8fc0e0', '#e6f4ff'], ['#3a6a9a', '#1e4068']], ['Sunset Paper', ['#ffd0a0', '#ff9a80', '#fff0dc'], ['#c05a5a', '#7a2a4a']], ['Forest Paper', ['#c8e0b0', '#9ac080', '#eaf6dc'], ['#3a6a4a', '#1e4028']], ['Mono Paper', ['#f0f0f0', '#d0d0d0', '#ffffff'], ['#606060', '#303030']], ['Lavender Paper', ['#e0d4f4', '#c0b0e6', '#f6f0ff'], ['#6a5a9a', '#3a2e60']]]],
    ['ink', 'Ink in Water', false, [['Blue Ink', ['#3060ff', '#6090ff', '#1a30a0'], ['#f0f4ff', '#d8e0f4']], ['Black Ink', ['#202028', '#404050', '#101014'], ['#f4f2ee', '#e0dcd4']], ['Crimson Ink', ['#d02040', '#ff5070', '#801028'], ['#fff0f2', '#f4d8de']], ['Emerald Ink', ['#10a060', '#40d090', '#086038'], ['#f0fff6', '#d8f0e2']], ['Violet Ink', ['#7030c0', '#a060f0', '#401880'], ['#f6f0ff', '#e4d8f4']], ['Night Ink', ['#60a0ff', '#a070ff', '#40e0d0'], ['#04060e', '#0c1020']]]],
    ['fog', 'Northern Forest Fog', false, [['Pine Mist', ['#8ab09a', '#5a8068', '#c8e0d0'], ['#0a1410', '#1a2a22']], ['Blue Fog', ['#90a8c0', '#607890', '#d0e0f0'], ['#080e18', '#16202e']], ['Dawn Fog', ['#e0c0a0', '#c09878', '#f6e6d0'], ['#1a1414', '#342828']], ['Moonlit Fog', ['#b0c0d0', '#8090a8', '#e8f0fa'], ['#040810', '#0e1622']], ['Autumn Fog', ['#d0a060', '#a07040', '#f0d8a8'], ['#140e08', '#2a2014']], ['Violet Fog', ['#b0a0d0', '#8070a8', '#e0d8f0'], ['#0c0814', '#1c1428']]]],
    ['city', 'City Skyline Rain', true, [['Night City', ['#ffd070', '#60c0ff', '#ff80a0'], ['#04060e', '#10162a']], ['Neon City', ['#ff40c0', '#40e0ff', '#ffe040'], ['#06021a', '#160a36']], ['Rainy Dusk', ['#ffb070', '#ffa0c0', '#ffe0b0'], ['#14101e', '#30243a']], ['Blue Hour City', ['#80b0ff', '#a0d0ff', '#e0f0ff'], ['#040a1a', '#0c1a36']], ['Warm Windows', ['#ffc060', '#ff9040', '#fff0c0'], ['#08060a', '#18121a']], ['Snow City', ['#ffffff', '#c0d8ff', '#ffe8c0'], ['#0a1020', '#1c2840']]]],
    ['lantern', 'Lantern Festival', false, [['Warm Lanterns', ['#ffb040', '#ff7030', '#ffe0a0'], ['#060414', '#160c28']], ['Red Lanterns', ['#ff5040', '#ff8060', '#ffd0a0'], ['#0a0408', '#220a14']], ['Blue Lanterns', ['#60c0ff', '#90e0ff', '#d0f0ff'], ['#020614', '#08142c']], ['Pink Lanterns', ['#ff90c0', '#ffb0d8', '#ffe0f0'], ['#0a0410', '#200c24']], ['Green Lanterns', ['#90ff90', '#c0ffb0', '#e8ffe0'], ['#020a08', '#081c16']], ['Golden Sky', ['#ffd060', '#ffaa30', '#fff0b0'], ['#100a04', '#2a1c08']]]],
    ['orrery', 'Clockwork Orrery', false, [['Brass', ['#e0b860', '#c09040', '#fff0c0'], ['#080604', '#18120a']], ['Silver', ['#d0d8e0', '#a0a8b8', '#ffffff'], ['#06080c', '#12161e']], ['Copper', ['#e09060', '#c06840', '#ffd0b0'], ['#0a0604', '#1e100a']], ['Blueprint', ['#a0d0ff', '#60a0e0', '#e0f0ff'], ['#06183a', '#0c2a5a']], ['Neon Orrery', ['#ff60d0', '#60e0ff', '#ffffff'], ['#06021a', '#140a30']], ['Verdigris', ['#70d0b0', '#409080', '#c8f0e0'], ['#040c0a', '#0c201a']]]],
    ['lavaflow', 'Lava Flows (top-down)', false, [['Molten', ['#ff5a1a', '#ffb030', '#ffe080'], ['#1a0604', '#0a0202']], ['Blue Magma', ['#2a80ff', '#60c0ff', '#c0f0ff'], ['#02061a', '#010208']], ['Toxic Flow', ['#80ff20', '#c0ff50', '#f0ffa0'], ['#061204', '#020602']], ['Violet Magma', ['#b040ff', '#e080ff', '#f0d0ff'], ['#0e0418', '#04020a']], ['White Hot', ['#ffd0a0', '#fff0d0', '#ffffff'], ['#200804', '#0a0202']], ['Obsidian Ember', ['#ff3020', '#ff7040', '#ffa060'], ['#0c0808', '#040202']]]],
    ['silk', 'Silk Ribbons', true, [['Aurora Silk', ['#60ffc0', '#60a0ff', '#c080ff'], ['#030614', '#0a1030']], ['Sunset Silk', ['#ff9060', '#ff6090', '#ffd080'], ['#140610', '#2c0e22']], ['Ocean Silk', ['#40d0ff', '#3080ff', '#a0f0ff'], ['#020a18', '#06203a']], ['Rose Silk', ['#ffb0d0', '#ff80b0', '#ffe0f0'], ['#100810', '#261426']], ['Gold Silk', ['#ffd070', '#ffaa40', '#fff0c0'], ['#0c0804', '#221808']], ['Mono Silk', ['#ffffff', '#c0c8d8', '#e8ecf4'], ['#06070a', '#12141c']]]],
    ['boids', 'Starling Murmuration', false, [['Dusk Murmur', ['#201828', '#3a2a40', '#100c18'], ['#3a2a5a', '#ff9a6a']], ['Dawn Murmur', ['#2a2030', '#4a3a50', '#181020'], ['#ffb080', '#ffe0c0']], ['Night Murmur', ['#0a0c18', '#1a2040', '#05060c'], ['#040818', '#14203e']], ['Storm Murmur', ['#20242c', '#3a404c', '#101216'], ['#3a4450', '#7a8694']], ['Rose Murmur', ['#301828', '#50304a', '#180c14'], ['#4a2040', '#ff90b0']], ['Sea Murmur', ['#10202a', '#20404a', '#081014'], ['#0a2a3a', '#60a0b0']]]],
    ['reactdiff', 'Reaction-Diffusion Coral', false, [['Coral', ['#ff8060', '#ffb090', '#ffd8c0'], ['#1a0808', '#301010']], ['Brain Blue', ['#4090ff', '#80c0ff', '#c0e0ff'], ['#02081a', '#061436']], ['Moss', ['#70c060', '#a0e090', '#d8f8c8'], ['#061004', '#10200a']], ['Zebra', ['#f0f0f0', '#c0c0c0', '#ffffff'], ['#101010', '#202020']], ['Orchid', ['#d060e0', '#f0a0f0', '#f8d8ff'], ['#100418', '#220a30']], ['Amber Spots', ['#ffb030', '#ffd070', '#fff0b0'], ['#140a02', '#2a1806']]]],
    ['fractal', 'Fractal Fern', false, [['Fern Green', ['#60d060', '#90f080', '#d0ffc0'], ['#020a04', '#06180a']], ['Golden Fern', ['#f0c050', '#ffe090', '#fff4c0'], ['#0a0802', '#1c1606']], ['Ice Fern', ['#a0e0ff', '#d0f4ff', '#ffffff'], ['#020814', '#061428']], ['Rose Fern', ['#ff90b0', '#ffc0d0', '#ffe8f0'], ['#0c0408', '#200a14']], ['Violet Fern', ['#b090ff', '#d0c0ff', '#f0e8ff'], ['#06041a', '#120c30']], ['Copper Fern', ['#e09060', '#ffc0a0', '#ffe0d0'], ['#0a0604', '#1e100a']]]],
    ['topo', 'Topographic Contours', true, [['Map Green', ['#80c080', '#b0e0a0', '#e0f8d0'], ['#06100a', '#0e2014']], ['Ocean Depths', ['#4090d0', '#70c0f0', '#c0e8ff'], ['#020a18', '#061830']], ['Desert Map', ['#e0b070', '#f0d0a0', '#fff0d0'], ['#140c06', '#2a1c0e']], ['Neon Topo', ['#ff50c0', '#50e0ff', '#ffffff'], ['#06021a', '#120a30']], ['Mono Topo', ['#d0d0d0', '#f0f0f0', '#ffffff'], ['#0a0a0a', '#181818']], ['Lava Topo', ['#ff6030', '#ffa050', '#ffd090'], ['#100404', '#240a06']]]],
  ];
  const FRIEND = [
    ['fp_prism', 'Friend Prism Drift', [['Prism', ['#ff6090', '#60ffb0', '#6090ff'], ['#06041a', '#140a30']], ['Candy', ['#ffb0e0', '#b0f0ff', '#fff0a0'], ['#100818', '#241430']], ['Spectrum', ['#ff4040', '#40ff40', '#4040ff'], ['#040404', '#101010']], ['Pastel', ['#ffd0e0', '#d0ffe0', '#d0e0ff'], ['#181420', '#282038']], ['Neon', ['#ff00c0', '#00ffc0', '#c0ff00'], ['#02020a', '#0a0414']], ['Dusk', ['#ff9070', '#c070ff', '#70d0ff'], ['#0c0614', '#20102a']]]],
    ['fp_koi2', 'Friend Lantern Tide', [['Tide', ['#60d0ff', '#ffd070', '#ffffff'], ['#02101e', '#06243a']], ['Ember Tide', ['#ff8050', '#ffd090', '#ffffff'], ['#140806', '#2a120c']], ['Violet Tide', ['#b090ff', '#ffd0ff', '#ffffff'], ['#08041a', '#160c30']], ['Mint Tide', ['#70ffd0', '#d0fff0', '#ffffff'], ['#021410', '#06281e']], ['Rose Tide', ['#ff90b0', '#ffe0ea', '#ffffff'], ['#120610', '#281020']], ['Gold Tide', ['#ffd060', '#fff0c0', '#ffffff'], ['#100a02', '#241806']]]],
    ['fp_snow', 'Friend Snow Globe', [['Globe', ['#ffffff', '#c0e0ff', '#ffe0f0'], ['#0a1430', '#203060']], ['Night Globe', ['#ffffff', '#a0b0e0', '#d0d8ff'], ['#02040c', '#0a1020']], ['Rose Globe', ['#fff0f4', '#ffc0d0', '#ffffff'], ['#200c1a', '#40203a']], ['Mint Globe', ['#f0fff8', '#b0f0d8', '#ffffff'], ['#061c18', '#103830']], ['Gold Globe', ['#fff8e0', '#ffe0a0', '#ffffff'], ['#1c1408', '#382814']], ['Violet Globe', ['#f8f0ff', '#d0c0ff', '#ffffff'], ['#100a24', '#241848']]]],
  ];

  // extend original palettes to 6
  D.SCENES.forEach((s, si) => { let k = si; while (s.palettes.length < 6) { const e = EXTRA[k % EXTRA.length]; if (!s.palettes.some((p) => p.name === e[0])) s.palettes.push(pal(e[0], e[1].slice(), e[2].slice())); k++; } });
  const NEW_FREE = new Set(['fireflies', 'jelly', 'dunes', 'sakura', 'paper', 'city', 'silk', 'topo']);
  NEW.forEach(([id, name, free, pals]) => { if (!D.SCENES.some((s) => s.id === id)) D.SCENES.push({ id, name, free: NEW_FREE.has(id), density: 'Density', palettes: pals.map((p) => pal(p[0], p[1], p[2])), xp: true }); });
  FRIEND.forEach(([id, name, pals]) => { if (!D.SCENES.some((s) => s.id === id)) D.SCENES.push({ id, name, free: true, friend: true, density: 'Density', palettes: pals.map((p) => pal(p[0], p[1], p[2])), xp: true }); });

  /* ---------- state ---------- */
  const XD = { layers: [], custom: {}, scale: 100, drift: 30, parallax: 50, glow: 30, grain: 0, tilt: false, reactive: false, mic: false, sounds: {}, playlist: [], playlistOn: false, shuffle: false, crossfade: 3, tod: false, imported: [] };
  function loadX() { try { const r = JSON.parse(localStorage.getItem(XKEY) || 'null'); return r && typeof r === 'object' ? { ...XD, ...r } : { ...XD }; } catch (e) { return { ...XD }; } }
  const X = loadX();
  ['layers', 'playlist', 'imported'].forEach((k) => { if (!Array.isArray(X[k])) X[k] = []; });
  if (!X.custom || typeof X.custom !== 'object') X.custom = {};
  if (!X.sounds || typeof X.sounds !== 'object') X.sounds = {};
  let st = null; const saveX = () => { clearTimeout(st); st = setTimeout(() => { try { localStorage.setItem(XKEY, JSON.stringify(X)); } catch (e) {} }, 80); };

  /* ---------- drawing helpers ---------- */
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (h, a) => { const c = hex(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; };
  function bgFill(g, W, H, pal, vertical = true) { const gr = vertical ? g.createLinearGradient(0, 0, 0, H) : g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, pal.bg[0]); gr.addColorStop(1, pal.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  function noise1(x, seed) { const s = Math.sin(x * 12.9898 + seed * 78.233) * 43758.5453; return s - Math.floor(s); }
  function smooth(x, seed) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return noise1(i, seed) * (1 - u) + noise1(i + 1, seed) * u; }
  function fbm(x, seed) { return smooth(x, seed) * 0.55 + smooth(x * 2.1, seed + 7) * 0.3 + smooth(x * 4.3, seed + 13) * 0.15; }

  /* ---------- new scene implementations (data-driven particle/field engine) ---------- */
  function mkScene(id) {
    const sc = {
      init() { this.t = 0; this.p = []; this.extra = {}; this.ready = false; this.sid = id; },
      resize() { this.ready = false; },
      tap(x, y) { this.burst = { x, y, t: 0 }; if (id === 'ink') this.p.push({ x, y, r: 4, a: 1, c: Math.floor(Math.random() * 3), vx: 0, vy: 0 }); },
      frame(dt, P, pal) {
        const { W, H, ctx: g } = D.dims();
        const sp = P.speed, den = P.density;
        this.t += dt * sp; const t = this.t;
        const px = (D.pointer.x - 0.5) * (X.parallax / 50), py = (D.pointer.y - 0.5) * (X.parallax / 50);
        const wind = D.pointer.active ? (D.pointer.x - 0.5) * 2 : 0;
        const react = window.__dsReact || 0;
        const U = Math.min(W, H) * (X.scale / 100);
        const N = (n) => Math.round(n * den);
        if (!this.ready) { this.ready = true; this.p = []; seed(this, id, W, H, N); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0;
        const c = pal.c, drift = Math.sin(t * 0.1) * X.drift * 0.3;
        if (id === 'fireflies') {
          bgFill(g, W, H, pal); hills(g, W, H, pal, t);
          g.globalCompositeOperation = 'lighter';
          this.p.forEach((f) => { f.x += (Math.sin(t * 0.7 + f.p) * 20 + wind * 30) * dt; f.y += Math.cos(t * 0.5 + f.p * 2) * 14 * dt; f.x = (f.x + W) % W; f.y = (f.y + H) % H; const a = 0.3 + 0.7 * Math.max(0, Math.sin(t * f.s + f.p)); g.fillStyle = rgba(c[f.c % c.length], a * 0.25); g.beginPath(); g.arc(f.x + px * 10, f.y, f.r * 5 * (1 + react), 0, TAU); g.fill(); g.fillStyle = rgba(c[f.c % c.length], a); g.beginPath(); g.arc(f.x + px * 10, f.y, f.r, 0, TAU); g.fill(); });
        } else if (id === 'jelly') {
          bgFill(g, W, H, pal);
          g.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 30; i++) { const x = (noise1(i, 3) * W + t * 6) % W, y = H - ((noise1(i, 5) * H + t * 18) % H); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x, y, 1 + noise1(i, 9) * 2, 0, TAU); g.fill(); }
          this.p.forEach((j) => {
            j.y -= j.v * dt * (0.6 + 0.4 * Math.sin(t * 2 + j.p)); j.x += Math.sin(t * 0.4 + j.p) * 10 * dt + wind * 8 * dt;
            if (j.y < -j.r * 4) { j.y = H + j.r * 3; j.x = Math.random() * W; }
            const pulse = 1 + 0.12 * Math.sin(t * 2.2 + j.p), r = j.r * pulse, col = c[j.c % c.length];
            const x = j.x + px * 20 * j.d, y = j.y;
            g.fillStyle = rgba(col, 0.18); g.beginPath(); g.arc(x, y, r * 1.8, 0, TAU); g.fill();
            g.fillStyle = rgba(col, 0.55); g.beginPath(); g.arc(x, y, r, Math.PI, TAU); g.quadraticCurveTo(x, y + r * 0.35, x - r, y); g.fill();
            g.strokeStyle = rgba(col, 0.45); g.lineWidth = Math.max(1, r * 0.06);
            for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * r * 0.35, y); for (let s = 1; s <= 8; s++) g.lineTo(x + k * r * 0.35 + Math.sin(t * 2 + s * 0.7 + j.p + k) * r * 0.2, y + s * r * 0.45); g.stroke(); }
          });
        } else if (id === 'dunes') {
          bgFill(g, W, H, pal);
          g.fillStyle = rgba(c[2], 0.9); g.beginPath(); g.arc(W * 0.72 + px * 10, H * 0.26 + py * 6, U * 0.09, 0, TAU); g.fill();
          for (let L = 0; L < 5; L++) {
            const base = H * (0.45 + L * 0.12), amp = H * (0.04 + L * 0.015);
            g.fillStyle = mixc(c[L % 2], pal.bg[0], L * 0.18);
            g.beginPath(); g.moveTo(0, H);
            for (let x = 0; x <= W; x += 8) { const k = x / W; g.lineTo(x, base + Math.sin(k * 5 + L * 1.7 + t * 0.02) * amp + Math.sin(k * 11 + L) * amp * 0.3 + drift * (L + 1) * 0.2 + px * (L + 1) * 4); }
            g.lineTo(W, H); g.closePath(); g.fill();
          }
          this.p.forEach((s) => { s.x += (40 + wind * 40) * dt * s.v; s.y += Math.sin(t + s.p) * 4 * dt; if (s.x > W) s.x = -4; g.fillStyle = rgba(c[2], 0.5); g.fillRect(s.x, s.y * H * 0.5 + H * 0.45, 2, 1); });
        } else if (id === 'storm') {
          bgFill(g, W, H, pal);
          this.flash = Math.max(0, (this.flash || 0) - dt * 3);
          this.nextBolt = (this.nextBolt ?? 3) - dt;
          if (this.nextBolt <= 0) { this.nextBolt = rnd(3, 9); this.flash = 1; this.bolt = Math.random(); }
          if (this.flash > 0) { g.fillStyle = 'rgba(220,230,255,' + (this.flash * 0.55).toFixed(3) + ')'; g.fillRect(0, 0, W, H); if (this.flash > 0.6) { g.strokeStyle = '#fff'; g.lineWidth = 2; let bx = this.bolt * W, by = 0; g.beginPath(); g.moveTo(bx, by); while (by < H * 0.7) { by += rnd(10, 30); bx += rnd(-20, 20); g.lineTo(bx, by); } g.stroke(); } }
          // window frame
          this.p.forEach((d) => { d.y += d.v * dt * 60 * sp; d.x += (wind * 20 - 10) * dt; if (d.y > H) { d.y = -10; d.x = Math.random() * W; } g.strokeStyle = rgba(c[0], 0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - 3, d.y + d.l); g.stroke(); });
          this.drops.forEach((d) => { d.y += d.v * dt * 30; if (d.y > H) { d.y = -5; d.x = Math.random() * W; } g.fillStyle = rgba(c[0], 0.55); g.beginPath(); g.ellipse(d.x, d.y, d.r, d.r * 1.4, 0, 0, TAU); g.fill(); });
          g.strokeStyle = 'rgba(10,10,14,.85)'; g.lineWidth = Math.max(8, U * 0.03);
          g.strokeRect(0, 0, W, H); g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H * 0.5); g.lineTo(W, H * 0.5); g.stroke();
        } else if (id === 'sakura') {
          bgFill(g, W, H, pal);
          this.p.forEach((p) => {
            p.y += p.v * dt * 30; p.x += (Math.sin(t * 0.8 + p.p) * 30 + 20 + wind * 60) * dt; p.r0 += p.vr * dt;
            if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; } if (p.x > W + 20) p.x = -20;
            g.save(); g.translate(p.x + px * 12 * p.d, p.y); g.rotate(p.r0); g.scale(1, 0.6 + 0.4 * Math.abs(Math.sin(p.r0 * 0.7)));
            g.fillStyle = rgba(c[p.c % c.length], 0.85); g.beginPath(); g.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, TAU); g.fill();
            g.fillStyle = rgba(pal.bg[0], 0.25); g.beginPath(); g.arc(p.s * 0.7, 0, p.s * 0.18, 0, TAU); g.fill(); g.restore();
          });
        } else if (id === 'caustic') {
          bgFill(g, W, H, pal);
          g.globalCompositeOperation = 'lighter';
          const step = Math.max(14, U / 22);
          for (let y = 0; y < H + step; y += step) for (let x = 0; x < W + step; x += step) {
            const v = Math.sin(x * 0.012 + t * 0.8) + Math.sin(y * 0.015 - t * 0.6) + Math.sin((x + y) * 0.009 + t * 0.4) + Math.sin(Math.hypot(x - W / 2, y - H / 2) * 0.02 - t);
            const a = Math.pow(Math.max(0, (v + 1.2) / 5.2), 3);
            g.fillStyle = rgba(c[a > 0.25 ? 2 : 0], a * 0.9); g.beginPath(); g.arc(x + px * 8, y + py * 8, step * (0.25 + a * 0.6) * (1 + react * 0.5), 0, TAU); g.fill();
          }
        } else if (id === 'galaxy') {
          bgFill(g, W, H, pal);
          const cx = W / 2 + px * 20, cy = H / 2 + py * 20;
          const neb = g.createRadialGradient(cx, cy, 0, cx, cy, U * 0.6); neb.addColorStop(0, rgba(c[1], 0.35)); neb.addColorStop(1, rgba(c[2], 0)); g.fillStyle = neb; g.fillRect(0, 0, W, H);
          g.globalCompositeOperation = 'lighter';
          this.p.forEach((s) => {
            s.z -= dt * 0.25 * sp; if (s.z <= 0.02) { s.z = 1; s.x = rnd(-1, 1); s.y = rnd(-1, 1); }
            const k = 1 / s.z, x = cx + s.x * k * W * 0.5, y = cy + s.y * k * H * 0.5;
            const pz = Math.min(1, s.z + 0.04), kx = 1 / pz, x0 = cx + s.x * kx * W * 0.5, y0 = cy + s.y * kx * H * 0.5;
            g.strokeStyle = rgba(c[s.c % c.length], (1 - s.z) * 0.9); g.lineWidth = (1 - s.z) * 2.5 * (1 + react); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
          });
        } else if (id === 'crystal') {
          bgFill(g, W, H, pal);
          g.globalCompositeOperation = 'lighter';
          this.p.forEach((k, i) => {
            const sway = Math.sin(t * 0.3 + k.p) * 0.04, x = k.x * W + px * 20 * k.d, base = k.top ? -10 : H + 10, dir = k.top ? 1 : -1;
            const len = k.l * U * (1 + react * 0.15), w = k.w * U;
            g.save(); g.translate(x, base); g.rotate(sway + k.a); g.globalAlpha = 0.55 + 0.35 * Math.sin(t * 0.8 + k.p) ** 2;
            const gr = g.createLinearGradient(0, 0, 0, dir * len); gr.addColorStop(0, rgba(c[i % c.length], 0.15)); gr.addColorStop(1, rgba(c[(i + 1) % c.length], 0.85));
            g.fillStyle = gr; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w * 0.35, dir * len * 0.8); g.lineTo(0, dir * len); g.lineTo(w * 0.35, dir * len * 0.8); g.lineTo(w / 2, 0); g.closePath(); g.fill();
            g.strokeStyle = rgba(c[2], 0.5); g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, dir * len); g.stroke(); g.restore();
          });
          this.sp.forEach((s) => { const a = 0.5 + 0.5 * Math.sin(t * 2 + s.p); g.fillStyle = 'rgba(255,255,255,' + (a * 0.7).toFixed(3) + ')'; g.fillRect(s.x * W, s.y * H, 2, 2); });
        } else if (id === 'paper') {
          g.fillStyle = pal.bg[1]; g.fillRect(0, 0, W, H);
          for (let L = 0; L < 7; L++) {
            const base = H * (0.2 + L * 0.12);
            g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; g.shadowOffsetY = -6;
            g.fillStyle = mixc(c[L % c.length], pal.bg[0], (L % 3) * 0.2);
            g.beginPath(); g.moveTo(0, H);
            for (let x = 0; x <= W + 10; x += 10) { const k = x / W; g.lineTo(x, base + Math.sin(k * 4 + L * 0.9 + t * 0.25) * H * 0.05 + Math.sin(k * 9 - t * 0.15 + L) * H * 0.02 + px * L * 3); }
            g.lineTo(W, H); g.closePath(); g.fill(); g.restore();
          }
        } else if (id === 'ink') {
          const light = lum(pal.bg[0]) > 0.5;
          g.fillStyle = rgba(pal.bg[0], 0.08); g.fillRect(0, 0, W, H);
          if (!this.painted) { g.fillStyle = pal.bg[0]; g.fillRect(0, 0, W, H); this.painted = true; }
          this.nextDrop = (this.nextDrop ?? 0) - dt;
          if (this.nextDrop <= 0 && this.p.length < N(26)) { this.nextDrop = rnd(0.4, 1.4); this.p.push({ x: rnd(0.1, 0.9) * W, y: rnd(0.1, 0.9) * H, r: 3, a: 0.9, c: Math.floor(Math.random() * 3), vx: rnd(-6, 6), vy: rnd(-6, 6) }); }
          this.p.forEach((b) => { b.r += dt * 45 * sp * (1 + react); b.a -= dt * 0.05; b.x += (b.vx + Math.sin(t + b.y * 0.01) * 4) * dt; b.y += b.vy * dt; const gr = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r); gr.addColorStop(0, rgba(c[b.c % c.length], Math.max(0, b.a) * 0.5)); gr.addColorStop(0.7, rgba(c[b.c % c.length], Math.max(0, b.a) * 0.25)); gr.addColorStop(1, rgba(c[b.c % c.length], 0)); g.fillStyle = gr; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); });
          this.p = this.p.filter((b) => b.a > 0.05);
          if (this.p.length === 0 && Math.random() < 0.01) { g.fillStyle = rgba(pal.bg[1], 0.02); }
          void light;
        } else if (id === 'fog') {
          bgFill(g, W, H, pal);
          for (let L = 0; L < 4; L++) { trees(g, W, H, mixc(pal.bg[1], '#000000', 0.2 + L * 0.2), 0.55 + L * 0.12, L, t * (L + 1) * 0.02 + px * (L + 1) * 0.02); fogBand(g, W, H, c[L % c.length], 0.5 + L * 0.13, t * (0.05 + L * 0.03), 0.12); }
        } else if (id === 'city') {
          bgFill(g, W, H, pal);
          for (let L = 0; L < 3; L++) {
            const base = H * (0.55 + L * 0.15), shade = mixc(pal.bg[1], '#000000', 0.2 + L * 0.3);
            let x = -20 + px * (L + 1) * 6;
            let i = 0;
            while (x < W + 20) {
              const bw = 30 + noise1(i, L + 1) * 60, bh = (0.12 + noise1(i, L + 5) * 0.3) * H * (0.6 + L * 0.2);
              g.fillStyle = shade; g.fillRect(x, base - bh, bw, H - base + bh);
              if (L > 0) for (let wy = base - bh + 8; wy < H - 10; wy += 14) for (let wx = x + 6; wx < x + bw - 8; wx += 12) if (noise1(wx * 0.1 + wy, i) > 0.55) { g.fillStyle = rgba(c[(i + Math.floor(wy / 14)) % c.length], 0.55 + 0.3 * Math.sin(t * 0.5 + wx)); g.fillRect(wx, wy, 5, 7); }
              x += bw + 4; i++;
            }
          }
          this.p.forEach((d) => { d.y += d.v * dt * 500; d.x -= 40 * dt; if (d.y > H) { d.y = -10; d.x = Math.random() * W; } g.strokeStyle = 'rgba(200,220,255,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - 2, d.y + 14); g.stroke(); });
        } else if (id === 'lantern') {
          bgFill(g, W, H, pal);
          g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 60; i++) g.fillRect(noise1(i, 2) * W, noise1(i, 4) * H * 0.7, 1.5, 1.5);
          this.p.forEach((l) => {
            l.y -= l.v * dt * 18; l.x += Math.sin(t * 0.5 + l.p) * 8 * dt + wind * 10 * dt; if (l.y < -60) { l.y = H + 60; l.x = Math.random() * W; }
            const x = l.x + px * 16 * l.d, y = l.y, w = l.s, h = l.s * 1.3, col = c[l.c % c.length];
            g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(x, y, 0, x, y, w * 2.2); gl.addColorStop(0, rgba(col, 0.35 + react * 0.2)); gl.addColorStop(1, rgba(col, 0)); g.fillStyle = gl; g.fillRect(x - w * 2.2, y - w * 2.2, w * 4.4, w * 4.4); g.restore();
            g.fillStyle = rgba(col, 0.92); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, w * 0.35); g.fill();
            g.fillStyle = 'rgba(60,30,10,.7)'; g.fillRect(x - w * 0.25, y - h / 2 - 3, w * 0.5, 3); g.fillRect(x - w * 0.25, y + h / 2, w * 0.5, 3);
            g.strokeStyle = 'rgba(255,240,200,.35)'; g.beginPath(); g.moveTo(x, y + h / 2 + 3); g.lineTo(x, y + h / 2 + w * 0.5); g.stroke();
          });
        } else if (id === 'orrery') {
          bgFill(g, W, H, pal);
          const cx = W / 2 + px * 10, cy = H / 2 + py * 10, R = U * 0.46;
          g.save(); g.translate(cx, cy); g.rotate(Math.sin(t * 0.05) * 0.1);
          g.globalCompositeOperation = 'lighter'; const sg = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.3); sg.addColorStop(0, rgba(c[2], 0.9)); sg.addColorStop(0.3, rgba(c[0], 0.5)); sg.addColorStop(1, rgba(c[0], 0)); g.fillStyle = sg; g.beginPath(); g.arc(0, 0, R * 0.3, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
          for (let i = 0; i < 6; i++) {
            const rr = R * (0.22 + i * 0.14), sq = 0.38;
            g.strokeStyle = rgba(c[i % c.length], 0.45); g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, 0, rr, rr * sq, 0, 0, TAU); g.stroke();
            const a = t * (0.6 / (i + 1)) * 1.2 + i * 1.3, x = Math.cos(a) * rr, y = Math.sin(a) * rr * sq, pr = U * (0.012 + i * 0.004);
            g.fillStyle = c[(i + 1) % c.length]; g.beginPath(); g.arc(x, y, pr * (1 + react * 0.4), 0, TAU); g.fill();
            if (i === 2) { g.strokeStyle = rgba(c[1], 0.6); g.beginPath(); g.ellipse(x, y, pr * 2.2, pr * 0.7, -0.3, 0, TAU); g.stroke(); }
          }
          g.strokeStyle = rgba(c[0], 0.25); g.beginPath(); g.arc(0, 0, R * 1.02, 0, TAU); g.stroke();
          for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * R * 1.02, Math.sin(a) * R * 1.02); g.lineTo(Math.cos(a) * R * (i % 6 ? 1.05 : 1.09), Math.sin(a) * R * (i % 6 ? 1.05 : 1.09)); g.stroke(); }
          g.restore();
        } else if (id === 'lavaflow') {
          g.fillStyle = pal.bg[1]; g.fillRect(0, 0, W, H);
          const step = Math.max(10, U / 40);
          for (let y = 0; y < H + step; y += step) for (let x = 0; x < W + step; x += step) {
            const v = fbm(x * 0.006 + Math.sin(y * 0.004 + t * 0.1) * 1.5, 3) + fbm(y * 0.006 - t * 0.05, 9);
            const heat = clamp((v - 0.75) * 2.2 + 0.1 + react * 0.2, 0, 1);
            if (heat <= 0.02) { g.fillStyle = rgba(pal.bg[0], 0.9); g.fillRect(x, y, step + 1, step + 1); continue; }
            g.fillStyle = mixc(pal.bg[0], c[heat > 0.66 ? 2 : heat > 0.33 ? 1 : 0], Math.min(1, heat * 1.4)); g.fillRect(x, y, step + 1, step + 1);
          }
          g.globalCompositeOperation = 'lighter';
          this.p.forEach((e) => { e.y -= e.v * dt * 20; e.x += Math.sin(t + e.p) * 6 * dt; if (e.y < -5) { e.y = H + 5; e.x = Math.random() * W; } g.fillStyle = rgba(c[2], 0.6); g.fillRect(e.x, e.y, 2, 2); });
        } else if (id === 'silk') {
          bgFill(g, W, H, pal);
          g.globalCompositeOperation = 'lighter';
          const ribbons = Math.max(3, N(6));
          for (let r = 0; r < ribbons; r++) {
            const col = c[r % c.length], yb = H * (0.3 + 0.4 * r / ribbons);
            g.beginPath();
            for (let x = -10; x <= W + 10; x += 8) { const k = x / W; g.lineTo(x + px * 10, yb + Math.sin(k * 5 + t * 0.6 + r) * H * 0.12 + Math.sin(k * 11 - t * 0.4 + r * 2) * H * 0.04 + wind * 20 * k); }
            for (let x = W + 10; x >= -10; x -= 8) { const k = x / W; g.lineTo(x + px * 10, yb + H * (0.05 + 0.03 * Math.sin(k * 7 + t + r)) + Math.sin(k * 5 + t * 0.6 + r + 0.6) * H * 0.12 + Math.sin(k * 11 - t * 0.4 + r * 2) * H * 0.04); }
            g.closePath(); const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, rgba(col, 0.05)); gr.addColorStop(0.5, rgba(col, 0.45 + react * 0.2)); gr.addColorStop(1, rgba(col, 0.05)); g.fillStyle = gr; g.fill();
          }
        } else if (id === 'boids') {
          bgFill(g, W, H, pal);
          const B = this.p;
          const tx = D.pointer.active ? D.pointer.x * W : W * (0.5 + 0.35 * Math.sin(t * 0.2)), ty = D.pointer.active ? D.pointer.y * H : H * (0.45 + 0.25 * Math.cos(t * 0.17));
          for (let i = 0; i < B.length; i++) {
            const b = B[i]; let ax = 0, ay = 0, sx = 0, sy = 0, cx2 = 0, cy2 = 0, n = 0;
            for (let j = 0; j < B.length; j += 1) { if (i === j) continue; const o = B[j], dx = o.x - b.x, dy = o.y - b.y, d2 = dx * dx + dy * dy; if (d2 < 2500) { ax += o.vx; ay += o.vy; cx2 += o.x; cy2 += o.y; n++; if (d2 < 300) { sx -= dx; sy -= dy; } } }
            if (n) { ax = ax / n - b.vx; ay = ay / n - b.vy; cx2 = cx2 / n - b.x; cy2 = cy2 / n - b.y; }
            b.vx += (ax * 0.6 + sx * 0.05 + cx2 * 0.01 + (tx - b.x) * 0.004) * dt * 10 * sp; b.vy += (ay * 0.6 + sy * 0.05 + cy2 * 0.01 + (ty - b.y) * 0.004) * dt * 10 * sp;
            const v = Math.hypot(b.vx, b.vy), mx = 90 * sp + 10; if (v > mx) { b.vx *= mx / v; b.vy *= mx / v; }
            b.x += b.vx * dt; b.y += b.vy * dt;
            if (b.x < -20) b.x = W + 20; if (b.x > W + 20) b.x = -20; if (b.y < -20) b.y = H + 20; if (b.y > H + 20) b.y = -20;
            const a = Math.atan2(b.vy, b.vx);
            g.save(); g.translate(b.x, b.y); g.rotate(a); g.fillStyle = c[b.c % 2]; const s = b.s, flap = Math.sin(t * 14 + b.p) * s * 0.6;
            g.beginPath(); g.moveTo(s * 1.6, 0); g.lineTo(-s, -s * 0.6 - flap); g.lineTo(-s * 0.4, 0); g.lineTo(-s, s * 0.6 + flap); g.closePath(); g.fill(); g.restore();
          }
        } else if (id === 'reactdiff') {
          if (!this.rd || this.rdW !== W) initRD(this, W, H);
          for (let k = 0; k < 16; k++) stepRD(this);
          paintRD(this, g, W, H, pal);
        } else if (id === 'fractal') {
          bgFill(g, W, H, pal);
          const sway = Math.sin(t * 0.4) * 0.08 + wind * 0.05;
          const depth = 9;
          const fern = (x, y, ang, len, d) => {
            if (d > depth || len < 2) return;
            const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
            g.strokeStyle = rgba(c[Math.min(c.length - 1, Math.floor(d / 3))], 0.85 - d * 0.04); g.lineWidth = Math.max(0.6, (depth - d) * 0.7);
            g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
            fern(x2, y2, ang + sway * 0.3, len * 0.8, d + 1);
            if (d > 0) { fern(x2, y2, ang - 0.7 + sway, len * 0.42, d + 2); fern(x2, y2, ang + 0.7 + sway, len * 0.42, d + 2); }
          };
          fern(W / 2 + px * 10, H + 5, -Math.PI / 2 + sway * 0.5, U * 0.2, 0);
        } else if (id === 'topo') {
          bgFill(g, W, H, pal);
          const step = Math.max(12, U / 30);
          const field = (x, y) => fbm(x * 0.004 + t * 0.03, 1) + fbm(y * 0.004 - t * 0.02, 5) + 0.3 * Math.sin((x + y) * 0.003 + t * 0.05);
          const cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1;
          const vals = [];
          for (let j = 0; j < rows; j++) { vals.push([]); for (let i = 0; i < cols; i++) vals[j].push(field(i * step + px * 10, j * step + py * 10)); }
          const levels = 14;
          for (let L = 0; L < levels; L++) {
            const lv = 0.4 + L * 0.09;
            g.strokeStyle = rgba(c[L % c.length], 0.75); g.lineWidth = L % 4 === 0 ? 2 : 1; g.beginPath();
            for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
              const a = vals[j][i], b = vals[j][i + 1], cc = vals[j + 1][i + 1], d = vals[j + 1][i];
              const pts = [];
              const edge = (v1, v2, x1, y1, x2, y2) => { if ((v1 < lv) !== (v2 < lv)) { const k = (lv - v1) / (v2 - v1); pts.push([x1 + (x2 - x1) * k, y1 + (y2 - y1) * k]); } };
              const x0 = i * step, y0 = j * step;
              edge(a, b, x0, y0, x0 + step, y0); edge(b, cc, x0 + step, y0, x0 + step, y0 + step); edge(d, cc, x0, y0 + step, x0 + step, y0 + step); edge(a, d, x0, y0, x0, y0 + step);
              if (pts.length >= 2) { g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); }
              if (pts.length === 4) { g.moveTo(pts[2][0], pts[2][1]); g.lineTo(pts[3][0], pts[3][1]); }
            }
            g.stroke();
          }
        } else if (id === 'fp_prism') {
          bgFill(g, W, H, pal);
          g.globalCompositeOperation = 'lighter';
          this.p.forEach((p, i) => {
            const x = (p.x * W + Math.sin(t * 0.3 + p.p) * 60 + px * 20) , y = (p.y * H + Math.cos(t * 0.25 + p.p) * 50);
            g.save(); g.translate(x, y); g.rotate(t * 0.2 + p.p);
            g.strokeStyle = rgba(c[i % c.length], 0.7); g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; const xx = Math.cos(a) * p.s * U * 0.12, yy = Math.sin(a) * p.s * U * 0.12; if (k) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.closePath(); g.stroke();
            g.restore();
          });
          for (let i = 0; i < 5; i++) { g.strokeStyle = rgba(c[i % 3], 0.25); g.lineWidth = 30; g.beginPath(); g.moveTo(0, H * (0.2 + i * 0.15) + Math.sin(t * 0.3 + i) * 40); g.lineTo(W, H * (0.1 + i * 0.15) + Math.cos(t * 0.3 + i) * 40); g.stroke(); }
        } else if (id === 'fp_koi2') {
          bgFill(g, W, H, pal);
          this.p.forEach((k) => { k.x += Math.cos(k.a) * k.v * dt * 40; k.y += Math.sin(k.a) * k.v * dt * 40; k.a += Math.sin(t * 0.7 + k.p) * dt * 0.8; if (k.x < -40) k.x = W + 40; if (k.x > W + 40) k.x = -40; if (k.y < -40) k.y = H + 40; if (k.y > H + 40) k.y = -40;
            g.save(); g.translate(k.x, k.y); g.rotate(k.a); g.fillStyle = rgba(c[k.c % c.length], 0.9); g.beginPath(); g.ellipse(0, 0, k.s * 2, k.s * 0.7, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-k.s * 1.8, 0); g.lineTo(-k.s * 3.2, -k.s * 0.8 + Math.sin(t * 6 + k.p) * k.s * 0.5); g.lineTo(-k.s * 3.2, k.s * 0.8 + Math.sin(t * 6 + k.p) * k.s * 0.5); g.fill(); g.restore(); });
          D.ripples.forEach(() => {});
        } else if (id === 'fp_snow') {
          bgFill(g, W, H, pal);
          const R = U * 0.46, cx = W / 2, cy = H / 2;
          g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
          g.fillStyle = rgba(pal.bg[1], 0.6); g.fillRect(cx - R, cy - R, R * 2, R * 2);
          g.fillStyle = rgba(c[0], 0.9); g.beginPath(); g.moveTo(cx - R, cy + R * 0.55); for (let x = -R; x <= R; x += 10) g.lineTo(cx + x, cy + R * 0.5 + Math.sin(x * 0.01 + t * 0.2) * R * 0.06); g.lineTo(cx + R, cy + R); g.lineTo(cx - R, cy + R); g.fill();
          g.fillStyle = rgba(c[2], 0.9); g.fillRect(cx - R * 0.12, cy + R * 0.1, R * 0.24, R * 0.42); g.beginPath(); g.moveTo(cx - R * 0.22, cy + R * 0.12); g.lineTo(cx, cy - R * 0.12); g.lineTo(cx + R * 0.22, cy + R * 0.12); g.fill();
          this.p.forEach((s) => { s.y += s.v * dt * 0.08; s.x += Math.sin(t + s.p) * dt * 0.02 + wind * dt * 0.02; if (s.y > 1) s.y = 0; g.fillStyle = rgba(c[0], 0.9); g.beginPath(); g.arc(cx - R + s.x * R * 2 + px * 10, cy - R + s.y * R * 2, s.r, 0, TAU); g.fill(); });
          g.restore();
          g.strokeStyle = rgba(c[1], 0.7); g.lineWidth = Math.max(4, U * 0.015); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
          g.fillStyle = rgba(c[1], 0.5); g.fillRect(cx - R * 0.7, cy + R * 0.92, R * 1.4, R * 0.12);
        }
        // tap burst ripple
        if (this.burst) { this.burst.t += dt; const b = this.burst; if (b.t < 1.2) { g.strokeStyle = rgba(c[0], 0.6 * (1 - b.t / 1.2)); g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, b.t * U * 0.3, 0, TAU); g.stroke(); } else this.burst = null; }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      },
    };
    return sc;
  }
  function lum(h) { const c = hex(h); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }
  function mixc(a, b, t) { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
  function hills(g, W, H, pal, t) { g.fillStyle = mixc(pal.bg[1], '#000000', 0.35); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 10) g.lineTo(x, H * 0.78 + Math.sin(x * 0.006 + t * 0.05) * H * 0.04); g.lineTo(W, H); g.fill(); }
  function trees(g, W, H, col, base, L, off) {
    g.fillStyle = col; g.fillRect(0, H * base + H * 0.08, W, H); let x = -30;
    let i = 0;
    while (x < W + 30) {
      const w = 26 + noise1(i, L) * 30, h = H * (0.2 + noise1(i, L + 3) * 0.3), bx = x + off * W * 0.1 % 40;
      const top = H * base - h;
      g.beginPath(); g.moveTo(bx, H * base + H * 0.1); g.lineTo(bx + w / 2, top); g.lineTo(bx + w, H * base + H * 0.1); g.fill();
      
      x += w * 0.7; i++;
    }
  }
  function fogBand(g, W, H, col, y, t, a) { const gr = g.createLinearGradient(0, H * y - H * 0.12, 0, H * y + H * 0.12); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.5, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.save(); g.translate(Math.sin(t) * 30, 0); g.fillRect(-40, H * y - H * 0.12, W + 80, H * 0.24); g.restore(); }
  function seed(self, id, W, H, N) {
    const P = [];
    const mk = (n, f) => { for (let i = 0; i < n; i++) P.push(f(i)); };
    if (id === 'fireflies') mk(N(70), (i) => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(1.2, 2.8), p: rnd(0, TAU), s: rnd(0.6, 2), c: i % 3 }));
    else if (id === 'jelly') mk(N(9), (i) => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(0.04, 0.1) * Math.min(W, H), v: rnd(10, 26), p: rnd(0, TAU), c: i % 3, d: rnd(0.4, 1.2) }));
    else if (id === 'dunes') mk(N(60), () => ({ x: Math.random() * W, y: Math.random(), v: rnd(0.5, 1.5), p: rnd(0, TAU) }));
    else if (id === 'storm') { mk(N(160), () => ({ x: Math.random() * W, y: Math.random() * H, v: rnd(6, 12), l: rnd(10, 22) })); self.drops = Array.from({ length: N(50) }, () => ({ x: Math.random() * W, y: Math.random() * H, v: rnd(0.3, 1.2), r: rnd(1.5, 3.5) })); }
    else if (id === 'sakura') mk(N(70), (i) => ({ x: Math.random() * W, y: Math.random() * H, v: rnd(0.6, 1.6), p: rnd(0, TAU), r0: rnd(0, TAU), vr: rnd(-1.5, 1.5), s: rnd(4, 10), c: i % 3, d: rnd(0.4, 1.2) }));
    else if (id === 'crystal') { mk(N(16), (i) => ({ x: (i + 0.5) / N(16) + rnd(-0.02, 0.02), l: rnd(0.25, 0.6), w: rnd(0.05, 0.12), a: rnd(-0.2, 0.2), p: rnd(0, TAU), top: i % 3 === 0, d: rnd(0.5, 1.2) })); self.sp = Array.from({ length: 50 }, () => ({ x: Math.random(), y: Math.random(), p: rnd(0, TAU) })); }
    else if (id === 'city') mk(N(180), () => ({ x: Math.random() * W, y: Math.random() * H, v: rnd(0.8, 1.6) }));
    else if (id === 'lantern') mk(N(26), (i) => ({ x: Math.random() * W, y: Math.random() * H, v: rnd(0.5, 1.3), p: rnd(0, TAU), s: rnd(0.025, 0.06) * Math.min(W, H), c: i % 3, d: rnd(0.4, 1.2) }));
    else if (id === 'lavaflow') mk(N(40), () => ({ x: Math.random() * W, y: Math.random() * H, v: rnd(0.5, 1.5), p: rnd(0, TAU) }));
    else if (id === 'boids') mk(Math.min(220, N(120)), (i) => ({ x: Math.random() * W, y: Math.random() * H, vx: rnd(-40, 40), vy: rnd(-40, 40), s: rnd(3, 5), p: rnd(0, TAU), c: i % 2 }));
    else if (id === 'fp_prism') mk(N(18), (i) => ({ x: Math.random(), y: Math.random(), p: rnd(0, TAU), s: rnd(0.5, 1.6) }));
    else if (id === 'fp_koi2') mk(N(10), (i) => ({ x: Math.random() * W, y: Math.random() * H, a: rnd(0, TAU), v: rnd(0.6, 1.4), s: rnd(8, 16), p: rnd(0, TAU), c: i % 3 }));
    else if (id === 'fp_snow') mk(N(160), () => ({ x: Math.random(), y: Math.random(), v: rnd(0.4, 1.2), p: rnd(0, TAU), r: rnd(1, 3) }));
    self.p = P;
  }
  /* reaction diffusion (small grid, scaled up) */
  function initRD(self, W, H) {
    const gw = 180, gh = Math.max(60, Math.round(180 * H / W));
    self.gw = gw; self.gh = gh; self.rdW = W;
    const n = gw * gh; self.A = new Float32Array(n).fill(1); self.B = new Float32Array(n); self.A2 = new Float32Array(n); self.B2 = new Float32Array(n);
    for (let k = 0; k < 48; k++) { const cx = Math.floor(Math.random() * gw), cy = Math.floor(Math.random() * gh); for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const xx = (cx + x + gw) % gw, yy = (cy + y + gh) % gh; self.B[yy * gw + xx] = 1; } }
    self.rdc = document.createElement('canvas'); self.rdc.width = gw; self.rdc.height = gh; for (let k = 0; k < 900; k++) stepRD(self);
  }
  function stepRD(self) {
    const { gw, gh, A, B, A2, B2 } = self; const dA = 1, dB = 0.5, f = 0.0545, k = 0.062;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = y * gw + x, xl = y * gw + (x - 1 + gw) % gw, xr = y * gw + (x + 1) % gw, yu = ((y - 1 + gh) % gh) * gw + x, yd = ((y + 1) % gh) * gw + x;
      const la = A[xl] * 0.2 + A[xr] * 0.2 + A[yu] * 0.2 + A[yd] * 0.2 + A[(((y - 1 + gh) % gh) * gw) + (x - 1 + gw) % gw] * 0.05 + A[(((y - 1 + gh) % gh) * gw) + (x + 1) % gw] * 0.05 + A[(((y + 1) % gh) * gw) + (x - 1 + gw) % gw] * 0.05 + A[(((y + 1) % gh) * gw) + (x + 1) % gw] * 0.05 - A[i];
      const lb = B[xl] * 0.2 + B[xr] * 0.2 + B[yu] * 0.2 + B[yd] * 0.2 + B[(((y - 1 + gh) % gh) * gw) + (x - 1 + gw) % gw] * 0.05 + B[(((y - 1 + gh) % gh) * gw) + (x + 1) % gw] * 0.05 + B[(((y + 1) % gh) * gw) + (x - 1 + gw) % gw] * 0.05 + B[(((y + 1) % gh) * gw) + (x + 1) % gw] * 0.05 - B[i];
      const a = A[i], b = B[i], abb = a * b * b;
      A2[i] = clamp(a + (dA * la - abb + f * (1 - a)), 0, 1); B2[i] = clamp(b + (dB * lb + abb - (k + f) * b), 0, 1);
    }
    self.A.set(A2); self.B.set(B2);
  }
  function paintRD(self, g, W, H, pal) {
    const { gw, gh } = self; const cx = self.rdc.getContext('2d'); const img = cx.createImageData(gw, gh);
    const bg = hex(pal.bg[0]), c0 = hex(pal.c[0]), c1 = hex(pal.c[1]), c2 = hex(pal.c[2]);
    for (let i = 0; i < gw * gh; i++) { const v = clamp((self.B[i] - 0.12) * 3.2, 0, 1); const col = v < 0.5 ? bg.map((b, j) => b + (c0[j] - b) * v * 2) : v < 0.8 ? c0.map((b, j) => b + (c1[j] - b) * (v - 0.5) / 0.3) : c1.map((b, j) => b + (c2[j] - b) * (v - 0.8) / 0.2); img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255; }
    cx.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(self.rdc, 0, 0, W, H);
  }
  NEW.concat(FRIEND.map((f) => [f[0]])).forEach(([id]) => { D.impl[id] = mkScene(id); });

  /* ---------- palette selection incl. custom ---------- */
  function palFor(id) {
    const def = D.sceneById(id);
    const t = S.tune[id] || { palette: 0 };
    if (t.palette === 99 && X.custom[id]) return X.custom[id];
    let idx = t.palette | 0; if (!isPro() && idx > 0) idx = 0;
    return def.palettes[idx] || def.palettes[0];
  }

  /* ---------- overlay canvas: mixer layers, glow, grain ---------- */
  const base = $('#scene');
  const ov = document.createElement('canvas'); ov.id = 'xpCanvas'; base.after(ov);
  const og = ov.getContext('2d');
  const layerCanvases = [document.createElement('canvas'), document.createElement('canvas')];
  const layerInst = [null, null], layerIds = ['', ''];
  let grainTile = null;
  function sizeOv() { const dpr = Math.min(devicePixelRatio || 1, 2); ov.width = Math.round(innerWidth * dpr); ov.height = Math.round(innerHeight * dpr); og.setTransform(dpr, 0, 0, dpr, 0, 0); layerCanvases.forEach((c) => { c.width = ov.width; c.height = ov.height; }); layerInst[0] = layerInst[1] = null; D.SCENES.forEach((s) => { if (s.xp && D.impl[s.id]) D.impl[s.id].ready = false; }); }
  window.addEventListener('resize', sizeOv); sizeOv();
  const BLENDS = ['screen', 'lighter', 'overlay', 'multiply', 'soft-light', 'difference', 'source-over'];
  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    try {
      const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
      og.clearRect(0, 0, W, H);
      // reactive level
      window.__dsReact = X.reactive ? audioLevel() : 0;
      const layers = X.layers.filter((l) => l && l.scene && D.impl[l.scene]).slice(0, isPro() ? 2 : 1);
      layers.forEach((L, i) => {
        const lc = layerCanvases[i], lg = lc.getContext('2d');
        if (layerIds[i] !== L.scene || !layerInst[i]) { layerIds[i] = L.scene; layerInst[i] = Object.create(D.impl[L.scene]); layerInst[i].init(); layerInst[i].resize(); if (layerInst[i].painted !== undefined) layerInst[i].painted = false; }
        lg.setTransform(dpr, 0, 0, dpr, 0, 0); lg.clearRect(0, 0, W, H);
        const tune = S.tune[L.scene] || { speed: 100, density: 100 };
        let pi = L.palette | 0; const def = D.sceneById(L.scene); if (!isPro() && pi > 0) pi = 0;
        D.useCtx(lg, W, H);
        try { layerInst[i].frame(dt, { speed: (tune.speed || 100) / 100, density: (tune.density || 100) / 100 }, def.palettes[pi] || def.palettes[0]); } catch (e) { if (!frame.err) { frame.err = 1; console.error(e); } }
        D.useCtx(null);
        og.save(); og.globalAlpha = clamp((L.opacity ?? 50) / 100, 0, 1); og.globalCompositeOperation = BLENDS.includes(L.blend) ? L.blend : 'screen'; og.drawImage(lc, 0, 0, W, H); og.restore();
      });
      // audio reactive pulse glow
      if (X.reactive && window.__dsReact > 0.02) { og.fillStyle = 'rgba(255,255,255,' + (window.__dsReact * 0.12).toFixed(3) + ')'; og.fillRect(0, 0, W, H); }
      if (X.glow > 30) { og.save(); og.globalAlpha = (X.glow - 30) / 100 * 0.5; og.globalCompositeOperation = 'lighter'; og.filter = 'blur(12px)'; og.drawImage(base, 0, 0, W, H); og.restore(); og.filter = 'none'; }
      if (X.grain > 0) {
        if (!grainTile) { grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 128; const gg = grainTile.getContext('2d'); const im = gg.createImageData(128, 128); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } gg.putImageData(im, 0, 0); }
        og.globalAlpha = X.grain / 100 * 0.3; og.fillStyle = og.createPattern(grainTile, 'repeat'); og.fillRect(0, 0, W, H); og.globalAlpha = 1;
      }
      // camera drift / scale on base canvas via CSS transform
      const sc = X.scale / 100, dx = Math.sin(now / 9000) * X.drift * 0.25 + tilt.x * 18, dy = Math.cos(now / 11000) * X.drift * 0.2 + tilt.y * 18;
      const tf = (X.drift || X.scale !== 100 || X.tilt) ? 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + (Math.max(sc, 1) + (X.drift ? 0.04 : 0) + (X.tilt ? 0.04 : 0)).toFixed(3) + ')' : '';
      if (base.style.transform !== tf) { base.style.transform = tf; ov.style.transform = tf; }
      playlistTick();
    } catch (e) { if (!frame.err) { frame.err = 1; console.error(e); } }
    requestAnimationFrame(frame);
  }

  /* ---------- tilt ---------- */
  const tilt = { x: 0, y: 0 };
  function onOrient(e) { if (!X.tilt) return; tilt.x += (((e.gamma || 0) / 45) - tilt.x) * 0.1; tilt.y += (((e.beta || 0) - 45) / 45 - tilt.y) * 0.1; }
  async function enableTilt() {
    try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') { D.toast('Tilt permission was not granted'); return false; } } } catch (e) { D.toast('Tilt is not available here'); return false; }
    window.addEventListener('deviceorientation', onOrient); return true;
  }
  if (X.tilt) window.addEventListener('deviceorientation', onOrient);

  /* ---------- extra sounds (10) + mic ---------- */
  const SOUND_DEFS = [
    ['stream', 'Forest Stream', '💧', true], ['ocean2', 'Deep Ocean', '🌊', true], ['night', 'Crickets at Dusk', '🦗', true], ['cafe', 'Café Murmur', '☕', true],
    ['vinyl', 'Vinyl Crackle', '◉', false], ['train', 'Train Rhythm', '🚆', false], ['thunder', 'Distant Thunder', '⛈', false], ['birds', 'Morning Birds', '🐦', true],
    ['space', 'Spaceship Hum', '🚀', false], ['piano', 'Soft Piano Notes', '🎹', false],
  ];
  const PAIR = { aurora: 'wind', starfield: 'drone', rain: 'rain', fireplace: 'fire', koi: 'stream', lava: 'drone', ocean: 'waves', grid: 'drone', snow: 'wind', mandala: 'chimes', fireflies: 'night', jelly: 'ocean2', dunes: 'wind', storm: 'thunder', sakura: 'birds', caustic: 'ocean2', galaxy: 'space', crystal: 'chimes', paper: 'vinyl', ink: 'piano', fog: 'birds', city: 'rain', lantern: 'chimes', orrery: 'piano', lavaflow: 'fire', silk: 'drone', boids: 'wind', reactdiff: 'space', fractal: 'piano', topo: 'stream', fp_prism: 'chimes', fp_koi2: 'stream', fp_snow: 'wind' };
  const XA = {
    ctx: null, master: null, analyser: null, active: {}, bufs: {},
    ensure() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return true; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = (S.master ?? 80) / 100; this.analyser = this.ctx.createAnalyser(); this.analyser.fftSize = 256;
      this.master.connect(this.analyser); this.analyser.connect(this.ctx.destination);
      const sr = this.ctx.sampleRate;
      const mk = (kind) => { const b = this.ctx.createBuffer(1, sr * 3, sr), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; } return b; };
      this.bufs.white = mk('white'); this.bufs.brown = mk('brown');
      return true;
    },
    start(id, level) {
      if (!this.ensure()) return;
      this.stop(id);
      const c = this.ctx, out = this.master, A = { nodes: [], timers: [], gain: c.createGain() };
      A.gain.gain.value = level / 100; A.gain.connect(out); this.active[id] = A;
      const src = (k) => { const s = c.createBufferSource(); s.buffer = this.bufs[k]; s.loop = true; s.start(); A.nodes.push(s); return s; };
      const filt = (ty, f, q) => { const x = c.createBiquadFilter(); x.type = ty; x.frequency.value = f; if (q) x.Q.value = q; return x; };
      const gn = (v) => { const x = c.createGain(); x.gain.value = v; return x; };
      const noise = (k, ty, f, v, q) => { const s = src(k), fl = filt(ty, f, q), gg = gn(v); s.connect(fl).connect(gg).connect(A.gain); return gg; };
      const blip = (f, v, d, type = 'sine', dest = A.gain) => { const t = c.currentTime; const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); const gg = c.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(v, t + 0.008); gg.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(gg).connect(dest); o.start(t); o.stop(t + d + 0.05); };
      const loop = (fn, ms) => { const tick = () => { if (this.active[id] !== A) return; fn(); A.timers.push(setTimeout(tick, typeof ms === 'function' ? ms() : ms)); }; A.timers.push(setTimeout(tick, 300)); };
      if (id === 'stream') { noise('white', 'bandpass', 1800, 0.25, 0.6); noise('brown', 'lowpass', 500, 0.5); loop(() => blip(rnd(600, 1500), 0.05, 0.08), () => rnd(80, 300)); }
      else if (id === 'ocean2') { const gg = noise('brown', 'lowpass', 500, 0.9); const l = c.createOscillator(); l.frequency.value = 0.06; const lg = gn(0.45); l.connect(lg).connect(gg.gain); l.start(); A.nodes.push(l); }
      else if (id === 'night') { noise('brown', 'lowpass', 300, 0.2); loop(() => { for (let i = 0; i < 3; i++) setTimeout(() => { if (this.active[id] === A) blip(rnd(4200, 4700), 0.03, 0.03, 'triangle'); }, i * 60); }, () => rnd(250, 700)); }
      else if (id === 'cafe') { noise('brown', 'lowpass', 700, 0.45); loop(() => { if (Math.random() < 0.5) blip(rnd(2400, 3900), 0.04, 0.25); }, () => rnd(1500, 4000)); }
      else if (id === 'vinyl') { noise('brown', 'lowpass', 900, 0.25); loop(() => { if (Math.random() < 0.6) blip(rnd(1500, 4500), rnd(0.02, 0.07), 0.015, 'square'); }, () => rnd(40, 260)); }
      else if (id === 'train') { noise('brown', 'lowpass', 350, 0.4); let beat = 0; loop(() => { blip(beat++ % 4 < 2 ? 90 : 110, 0.35, 0.09, 'triangle'); }, 420); }
      else if (id === 'thunder') { noise('brown', 'lowpass', 140, 0.25); loop(() => { const t = c.currentTime; const s = c.createBufferSource(); s.buffer = this.bufs.brown; const f = filt('lowpass', rnd(80, 160)); const gg = c.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(1.4, t + 0.5); gg.gain.exponentialRampToValueAtTime(0.0001, t + 4); s.connect(f).connect(gg).connect(A.gain); s.start(t); s.stop(t + 4.2); }, () => rnd(7000, 16000)); }
      else if (id === 'birds') { noise('brown', 'lowpass', 400, 0.12); loop(() => { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) setTimeout(() => { if (this.active[id] !== A) return; const t = c.currentTime; const o = c.createOscillator(); o.frequency.setValueAtTime(rnd(2500, 3500), t); o.frequency.exponentialRampToValueAtTime(rnd(3500, 5000), t + 0.08); const gg = c.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(0.06, t + 0.02); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(gg).connect(A.gain); o.start(t); o.stop(t + 0.15); }, i * 140); }, () => rnd(1200, 4000)); }
      else if (id === 'space') { [41.2, 41.8, 82.4].forEach((f) => { const o = c.createOscillator(); o.frequency.value = f; const gg = gn(0.1); o.connect(gg).connect(A.gain); o.start(); A.nodes.push(o); }); noise('brown', 'lowpass', 160, 0.3); }
      else if (id === 'piano') { const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3]; loop(() => { const f = scale[Math.floor(Math.random() * scale.length)]; [1, 2, 3].forEach((m, i) => blip(f * m, 0.12 / (i + 1), 2.5 / m, i ? 'sine' : 'triangle')); }, () => rnd(1500, 4500)); }
    },
    stop(id) { const A = this.active[id]; if (!A) return; delete this.active[id]; A.timers.forEach(clearTimeout); A.nodes.forEach((n) => { try { n.stop(); } catch (e) {} }); try { A.gain.disconnect(); } catch (e) {} },
    level(id, v) { const A = this.active[id]; if (A) A.gain.gain.setTargetAtTime(v / 100, this.ctx.currentTime, 0.1); },
  };
  let micAnalyser = null, micTried = false;
  async function startMic() {
    if (micTried) return !!micAnalyser; micTried = true;
    try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); if (!XA.ensure()) return false; const src = XA.ctx.createMediaStreamSource(st); micAnalyser = XA.ctx.createAnalyser(); micAnalyser.fftSize = 256; src.connect(micAnalyser); return true; }
    catch (e) { D.toast('Microphone unavailable — reacting to the ambient sound instead'); return false; }
  }
  const lvlBuf = new Uint8Array(128);
  function levelOf(an) { if (!an) return 0; an.getByteFrequencyData(lvlBuf); let s = 0; for (let i = 0; i < lvlBuf.length; i++) s += lvlBuf[i]; return clamp(s / lvlBuf.length / 140, 0, 1); }
  function audioLevel() {
    if (X.mic && micAnalyser) return levelOf(micAnalyser);
    let l = levelOf(XA.analyser);
    try { const a = D.Mix && D.Mix.analyser; if (a) l = Math.max(l, levelOf(a)); } catch (e) {}
    if (!XA.analyser) { // fall back to a gentle synthetic pulse when nothing plays
      const anyOrig = Object.values(S.mix || {}).some((v) => v > 0);
      if (!anyOrig && !Object.keys(XA.active).length) l = 0.25 + 0.25 * Math.sin(performance.now() / 700);
    }
    return l;
  }
  function syncSounds() { SOUND_DEFS.forEach(([id, , , free]) => { const v = X.sounds[id] || 0; const ok = free || isPro(); if (v > 0 && ok) { if (XA.active[id]) XA.level(id, v); else XA.start(id, v); } else XA.stop(id); }); }
  document.addEventListener('pointerdown', () => { syncSounds(); if (X.mic && X.reactive) startMic(); }, { once: true });

  /* ---------- playlist scheduler ---------- */
  let plIdx = 0, plNext = 0;
  function partOfDay() { const h = new Date().getHours(); return h >= 5 && h < 8 ? 'dawn' : h < 17 ? 'day' : h < 20 ? 'dusk' : 'night'; }
  function playlistTick() {
    if (!X.playlistOn || !X.playlist.length) { plNext = 0; return; }
    if (!plNext) plNext = Date.now() + Math.max(5, +X.playlist[plIdx % X.playlist.length].dur || 60) * 1000;
    if (Date.now() < plNext) return;
    const pool = X.playlist.map((p, i) => i).filter((i) => { const p = X.playlist[i]; if (X.tod && p.tod && p.tod !== 'any' && p.tod !== partOfDay()) return false; const d = D.sceneById(p.scene); return d && (!d.friend || fpOn()); });
    if (!pool.length) { plNext = Date.now() + 30000; return; }
    let next;
    if (X.shuffle) next = pool[Math.floor(Math.random() * pool.length)];
    else { next = pool.find((i) => i > plIdx); if (next === undefined) next = pool[0]; }
    plIdx = next;
    const p = X.playlist[plIdx];
    fadeTo(() => { D.setScene(p.scene); if (p.palette !== undefined) { const t = S.tune[p.scene] || (S.tune[p.scene] = { speed: 100, density: 100, bright: 100, palette: 0 }); t.palette = p.palette; D.save(); } });
    plNext = Date.now() + Math.max(5, +p.dur || 60) * 1000;
  }
  const flash = document.createElement('div'); flash.id = 'xpFlash'; flash.style.background = '#000'; document.body.appendChild(flash);
  function fadeTo(fn) { const f = Math.max(0, X.crossfade) * 1000 / 2; if (!f) { fn(); return; } flash.style.transition = 'opacity ' + f + 'ms'; flash.style.opacity = '1'; setTimeout(() => { fn(); flash.style.opacity = '0'; }, f); }

  /* ---------- photo mode ---------- */
  function capture() {
    const c = document.createElement('canvas'); c.width = base.width; c.height = base.height; const g = c.getContext('2d');
    g.drawImage(base, 0, 0); g.drawImage(ov, 0, 0);
    c.toBlob((b) => { if (!b) { D.toast('Could not capture'); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'driftscape-' + D.currentId + '.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); D.toast('Photo saved'); }, 'image/png');
  }

  /* ---------- share codes ---------- */
  const b64u = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); };
  function snapshot() { const id = D.currentId; const t = S.tune[id] || {}; return { scene: id, palette: t.palette | 0, speed: t.speed, density: t.density, layers: X.layers, sounds: X.sounds, mix: S.mix }; }
  const encodeSetup = (o) => 'DS1.' + b64u(JSON.stringify({ v: 1, s: o.scene, p: o.palette, l: o.layers, a: o.sounds }));
  function decodeSetup(code) {
    try {
      if (typeof code !== 'string' || code.length > 4000) return null;
      code = code.trim();
      const o = code.startsWith('DS1.') ? JSON.parse(unb64u(code.slice(4))) : JSON.parse(code);
      if (!o || typeof o !== 'object') return null;
      const scene = String(o.s ?? o.scene ?? '');
      if (!D.SCENES.some((s) => s.id === scene)) return null;
      const layers = Array.isArray(o.l ?? o.layers) ? (o.l ?? o.layers).filter((l) => l && D.SCENES.some((s) => s.id === l.scene)).slice(0, 2).map((l) => ({ scene: l.scene, opacity: clamp(+l.opacity || 50, 0, 100), blend: BLENDS.includes(l.blend) ? l.blend : 'screen', palette: clamp(+l.palette || 0, 0, 5) })) : [];
      return { scene, palette: clamp(+((o.p ?? o.palette) || 0), 0, 99), layers };
    } catch (e) { return null; }
  }
  function importCopy(setup) {
    const def = D.sceneById(setup.scene);
    if (def.friend && !fpOn()) { D.toast('This scene is part of the Friend Pack'); }
    X.imported.push({ name: def.name + ' (friend copy ' + (X.imported.length + 1) + ')', ...setup });
    X.layers = setup.layers; saveX();
    D.setScene(setup.scene);
    const t = S.tune[setup.scene] || (S.tune[setup.scene] = { speed: 100, density: 100, bright: 100, palette: 0 });
    t.palette = setup.palette; D.save();
    renderStudio(); D.toast('Imported "' + def.name + '" as a copy');
    return true;
  }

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
    '<h3 class="xp-h">All scenes <small id="xpSceneCount"></small></h3><div class="xp-grid" id="xpScenes"></div>',
    '<h3 class="xp-h">Friend Pack</h3><p class="xp-sub" id="xpFriendState"></p><div class="xp-grid" id="xpFriend"></div>',
    '<h3 class="xp-h">Palettes for this scene <small id="xpPalCount"></small></h3><div class="xp-pals" id="xpPals"></div>',
    '<div class="xp-row"><span>Custom palette</span><input type="color" id="xpC1" aria-label="Custom colour 1"><input type="color" id="xpC2" aria-label="Custom colour 2"><input type="color" id="xpC3" aria-label="Custom background"><button class="xp-btn" id="xpCApply">Use custom</button></div>',
    '<h3 class="xp-h">Scene controls</h3>',
    '<label class="xp-row"><span>Scale</span><input type="range" id="xpScale" min="50" max="160" step="5"></label>',
    '<label class="xp-row"><span>Camera drift</span><input type="range" id="xpDrift" min="0" max="100" step="5"></label>',
    '<label class="xp-row"><span>Parallax depth</span><input type="range" id="xpParallax" min="0" max="100" step="5"></label>',
    '<label class="xp-row"><span>Blur / glow</span><input type="range" id="xpGlow" min="0" max="100" step="5"></label>',
    '<label class="xp-row"><span>Grain</span><input type="range" id="xpGrain" min="0" max="100" step="5"></label>',
    '<label class="xp-row"><span>Device tilt parallax</span><input type="checkbox" class="xp-switch" id="xpTilt"></label>',
    '<label class="xp-row"><span>Audio-reactive visuals</span><input type="checkbox" class="xp-switch" id="xpReactive"></label>',
    '<label class="xp-row"><span>React to microphone (optional)</span><input type="checkbox" class="xp-switch" id="xpMic"></label>',
    '<h3 class="xp-h">Scene mixer</h3><p class="xp-sub">Layer extra scenes over the current one. Free plan: 1 extra layer · Pro: 2 extra layers.</p><div id="xpLayers"></div>',
    '<div class="xp-actions"><button class="xp-btn" id="xpAddLayer">Add layer</button></div>',
    '<h3 class="xp-h">Ambient sounds <small id="xpSoundCount"></small></h3><p class="xp-sub" id="xpPair"></p><div id="xpSounds"></div>',
    '<h3 class="xp-h">Playlist scheduler</h3>',
    '<label class="xp-row"><span>Run playlist</span><input type="checkbox" class="xp-switch" id="xpPlOn"></label>',
    '<label class="xp-row"><span>Shuffle</span><input type="checkbox" class="xp-switch" id="xpShuffle"></label>',
    '<label class="xp-row"><span>Time-of-day rules</span><input type="checkbox" class="xp-switch" id="xpTod"></label>',
    '<label class="xp-row"><span>Crossfade (seconds)</span><input type="range" id="xpCross" min="0" max="10" step="1"></label>',
    '<div class="xp-row"><span>Add scene</span><select id="xpPlScene" aria-label="Scene to add"></select><input type="number" id="xpPlDur" min="5" max="3600" value="60" aria-label="Seconds"><button class="xp-btn" id="xpPlAdd">Add</button></div>',
    '<ul class="xp-list" id="xpPlList"></ul>',
    '<h3 class="xp-h">Photo & sharing</h3>',
    '<div class="xp-actions"><button class="xp-btn primary" id="xpPhoto">Save PNG photo</button></div>',
    '<textarea class="xp-code" id="xpCode" readonly aria-label="Scene share code"></textarea>',
    '<div class="xp-actions"><button class="xp-btn" id="xpCopy">Copy scene code</button></div>',
    '<textarea class="xp-code" id="xpImport" placeholder="Paste a friend\'s scene code" aria-label="Import scene code"></textarea>',
    '<div class="xp-actions"><button class="xp-btn" id="xpImportBtn">Import as copy</button></div>',
    '<ul class="xp-list" id="xpImported"></ul>',
  ].join('');

  const sceneLocked = (s) => s.friend ? !fpOn() : !s.free && !isPro();
  function thumb(s) { const p = s.palettes[0]; return 'radial-gradient(circle at 30% 40%,' + p.c[0] + ' 0%, transparent 55%), radial-gradient(circle at 70% 65%,' + (p.c[1] || p.c[0]) + ' 0%, transparent 55%), linear-gradient(' + p.bg[0] + ',' + p.bg[1] + ')'; }
  function renderStudio() {
    const cur = D.currentId;
    const regular = D.SCENES.filter((s) => !s.friend);
    $('#xpSceneCount').textContent = '(' + regular.length + ')';
    $('#xpScenes').innerHTML = regular.map((s) => '<button class="xp-card' + (s.id === cur ? ' active' : '') + '" data-xpscene="' + s.id + '"><span class="xp-swatch" style="background:' + thumb(s) + '"></span><span class="xp-lbl">' + esc(s.name) + '</span>' + (sceneLocked(s) ? '<span class="xp-tag pro">PRO</span>' : '') + '</button>').join('');
    const fr = D.SCENES.filter((s) => s.friend);
    $('#xpFriendState').textContent = fpOn() ? 'Friend Pack unlocked: 3 bonus scenes.' : 'Locked. Invite a friend or redeem a friend code to unlock 3 bonus scenes.';
    $('#xpFriend').innerHTML = fr.map((s) => '<button class="xp-card' + (s.id === cur ? ' active' : '') + '" data-xpscene="' + s.id + '"><span class="xp-swatch" style="background:' + thumb(s) + '"></span><span class="xp-lbl">' + esc(s.name) + '</span>' + (fpOn() ? '' : '<span class="xp-tag friend">FRIEND</span>') + '</button>').join('');
    const def = D.sceneById(cur), t = S.tune[cur] || { palette: 0 };
    $('#xpPalCount').textContent = '(' + def.palettes.length + ')';
    $('#xpPals').innerHTML = def.palettes.map((p, i) => '<button data-xppal="' + i + '" class="' + ((t.palette | 0) === i ? 'active' : '') + '"><i>' + p.bg.concat(p.c.slice(0, 3)).map((c) => '<b style="background:' + c + '"></b>').join('') + '</i>' + esc(p.name) + (i > 0 && !isPro() ? ' 🔒' : '') + '</button>').join('') + (X.custom[cur] ? '<button data-xppal="99" class="' + (t.palette === 99 ? 'active' : '') + '">Custom</button>' : '');
    const set = (id, v) => { const e = $(id); if (e && document.activeElement !== e) { if (e.type === 'checkbox') e.checked = !!v; else e.value = v; } };
    ['Scale:scale', 'Drift:drift', 'Parallax:parallax', 'Glow:glow', 'Grain:grain', 'Cross:crossfade'].forEach((s) => { const [a, k] = s.split(':'); set('#xp' + a, X[k]); });
    set('#xpTilt', X.tilt); set('#xpReactive', X.reactive); set('#xpMic', X.mic); set('#xpPlOn', X.playlistOn); set('#xpShuffle', X.shuffle); set('#xpTod', X.tod);
    const maxL = isPro() ? 2 : 1;
    $('#xpLayers').innerHTML = X.layers.map((L, i) => '<div class="xp-layer' + (i >= maxL ? ' locked' : '') + '"><div class="xp-row"><span>Layer ' + (i + 2) + (i >= maxL ? ' (Pro)' : '') + '</span><select data-lscene="' + i + '" aria-label="Layer scene">' + D.SCENES.filter((s) => !s.friend || fpOn()).map((s) => '<option value="' + s.id + '"' + (s.id === L.scene ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select><button class="xp-btn" data-ldel="' + i + '">Remove</button></div>' +
      '<label class="xp-row"><span>Opacity</span><input type="range" min="0" max="100" value="' + (L.opacity ?? 50) + '" data-lop="' + i + '"></label>' +
      '<label class="xp-row"><span>Blend</span><select data-lblend="' + i + '">' + BLENDS.map((b) => '<option' + ((L.blend || 'screen') === b ? ' selected' : '') + '>' + b + '</option>').join('') + '</select></label></div>').join('') || '<p class="xp-sub">No extra layers.</p>';
    $('#xpSoundCount').textContent = '(' + (D.SOUND_LAYERS.length + SOUND_DEFS.length) + ')';
    const pair = PAIR[cur]; const pd = SOUND_DEFS.find((s) => s[0] === pair) || D.SOUND_LAYERS.find((s) => s.id === pair);
    $('#xpPair').innerHTML = pd ? 'Suggested for ' + esc(def.name) + ': <button class="xp-btn" id="xpPairBtn" data-pair="' + pair + '">' + esc(pd.name) + '</button>' : '';
    $('#xpSounds').innerHTML = SOUND_DEFS.map(([id, name, ico, free]) => '<label class="xp-row"><span>' + ico + ' ' + esc(name) + (free || isPro() ? '' : ' 🔒') + '</span><input type="range" min="0" max="100" value="' + (X.sounds[id] || 0) + '" data-xsound="' + id + '" aria-label="' + esc(name) + ' level"></label>').join('');
    $('#xpPlScene').innerHTML = D.SCENES.filter((s) => !s.friend || fpOn()).map((s) => '<option value="' + s.id + '">' + esc(s.name) + '</option>').join('');
    $('#xpPlList').innerHTML = X.playlist.map((p, i) => '<li><b>' + (i + 1) + '. ' + esc(D.sceneById(p.scene).name) + ' · ' + p.dur + 's</b><select data-pltod="' + i + '" aria-label="Time of day">' + ['any', 'dawn', 'day', 'dusk', 'night'].map((k) => '<option' + ((p.tod || 'any') === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select><button data-pldel="' + i + '" aria-label="Remove">✕</button></li>').join('') || '<li><b>Playlist is empty</b></li>';
    $('#xpCode').value = encodeSetup(snapshot());
    $('#xpImported').innerHTML = X.imported.map((p, i) => '<li><b>' + esc(p.name) + '</b><button data-imp="' + i + '">▶</button></li>').join('');
  }
  function choose(id) {
    const s = D.sceneById(id);
    if (s.friend && !fpOn()) { D.toast('Friend Pack scene: invite a friend to unlock it'); return; }
    D.chooseScene(id); renderStudio();
  }
  pane.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.xpscene) choose(b.dataset.xpscene);
    else if (b.dataset.xppal !== undefined) { const i = +b.dataset.xppal; const t = S.tune[D.currentId] || (S.tune[D.currentId] = { speed: 100, density: 100, bright: 100, palette: 0 }); t.palette = i; D.save(); if (i > 0 && i !== 99 && !isPro()) window.JonidgeMonetization.showPaywall('Extra color palettes are part of DriftScape Pro.'); renderStudio(); }
    else if (b.id === 'xpCApply') { if (!isPro()) window.JonidgeMonetization.showPaywall('The custom palette editor is part of DriftScape Pro.'); const id = D.currentId; X.custom[id] = { name: 'Custom', c: [$('#xpC1').value, $('#xpC2').value, $('#xpC2').value], bg: [$('#xpC3').value, $('#xpC3').value] }; const t = S.tune[id] || (S.tune[id] = { speed: 100, density: 100, bright: 100, palette: 0 }); t.palette = 99; saveX(); D.save(); renderStudio(); }
    else if (b.id === 'xpAddLayer') { const maxL = isPro() ? 2 : 1; if (X.layers.length >= maxL) { if (!isPro()) window.JonidgeMonetization.showPaywall('A third scene layer is part of DriftScape Pro.'); else D.toast('Up to 3 layers'); return; } X.layers.push({ scene: D.SCENES.find((s) => s.id !== D.currentId).id, opacity: 50, blend: 'screen', palette: 0 }); saveX(); renderStudio(); }
    else if (b.dataset.ldel !== undefined) { X.layers.splice(+b.dataset.ldel, 1); saveX(); renderStudio(); }
    else if (b.dataset.pair) { const id = b.dataset.pair; if (SOUND_DEFS.some((s) => s[0] === id)) { X.sounds[id] = 60; saveX(); syncSounds(); } else { S.mix[id] = 60; D.save(); const inp = $('.mix-row[data-layer="' + id + '"] input'); if (inp) { inp.value = 60; inp.dispatchEvent(new Event('input', { bubbles: true })); } } renderStudio(); }
    else if (b.id === 'xpPlAdd') { X.playlist.push({ scene: $('#xpPlScene').value, dur: clamp(+$('#xpPlDur').value || 60, 5, 3600), tod: 'any' }); saveX(); renderStudio(); }
    else if (b.dataset.pldel !== undefined) { X.playlist.splice(+b.dataset.pldel, 1); saveX(); renderStudio(); }
    else if (b.id === 'xpPhoto') capture();
    else if (b.id === 'xpCopy') { navigator.clipboard && navigator.clipboard.writeText($('#xpCode').value).then(() => D.toast('Scene code copied'), () => D.toast('Select and copy the code')); }
    else if (b.id === 'xpImportBtn') { const s = decodeSetup($('#xpImport').value); if (!s) { D.toast('That scene code could not be read'); return; } importCopy(s); $('#xpImport').value = ''; }
    else if (b.dataset.imp !== undefined) { const p = X.imported[+b.dataset.imp]; D.setScene(p.scene); }
  });
  pane.addEventListener('input', (e) => {
    const el = e.target;
    const map = { xpScale: 'scale', xpDrift: 'drift', xpParallax: 'parallax', xpGlow: 'glow', xpGrain: 'grain', xpCross: 'crossfade' };
    if (map[el.id]) { X[map[el.id]] = +el.value; saveX(); }
    else if (el.dataset.lop !== undefined) { X.layers[+el.dataset.lop].opacity = +el.value; saveX(); }
    else if (el.dataset.xsound) { const id = el.dataset.xsound; const def = SOUND_DEFS.find((s) => s[0] === id); if (!def[3] && !isPro() && +el.value > 0) window.JonidgeMonetization.showPaywall(def[1] + ' is part of DriftScape Pro.'); X.sounds[id] = +el.value; saveX(); syncSounds(); }
  });
  pane.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.dataset.lscene !== undefined) { X.layers[+el.dataset.lscene].scene = el.value; saveX(); }
    else if (el.dataset.lblend !== undefined) { X.layers[+el.dataset.lblend].blend = el.value; saveX(); }
    else if (el.dataset.pltod !== undefined) { X.playlist[+el.dataset.pltod].tod = el.value; saveX(); }
    else if (el.id === 'xpTilt') { if (el.checked) { X.tilt = await enableTilt(); el.checked = X.tilt; } else { X.tilt = false; tilt.x = tilt.y = 0; } saveX(); }
    else if (el.id === 'xpReactive') { X.reactive = el.checked; saveX(); }
    else if (el.id === 'xpMic') { X.mic = el.checked; saveX(); if (X.mic) { micTried = false; startMic(); } }
    else if (el.id === 'xpPlOn') { X.playlistOn = el.checked; plNext = 0; saveX(); }
    else if (el.id === 'xpShuffle') { X.shuffle = el.checked; saveX(); }
    else if (el.id === 'xpTod') { X.tod = el.checked; saveX(); }
  });
  // refresh studio when original scene UI changes
  document.addEventListener('click', (e) => { if (e.target.closest('[data-scene], .preset-card, .palette-card')) setTimeout(renderStudio, 30); });
  if (window.JonidgeMonetization && window.JonidgeMonetization.onChange) window.JonidgeMonetization.onChange(() => setTimeout(() => { D.buildSceneUI(); D.renderSceneUI(); renderStudio(); }, 0));

  // custom palette injection into original renderer: override palettes lookup by swapping palette array entry
  const origTune = null; void origTune;
  // Make palette index 99 resolve: add custom palette as extra entry dynamically
  setInterval(() => { const id = D.currentId; const t = S.tune[id]; if (t && t.palette === 99 && X.custom[id]) { const def = D.sceneById(id); if (!def.palettes.includes(X.custom[id])) def.palettes.push(X.custom[id]); t.palette = def.palettes.indexOf(X.custom[id]); } }, 200);
  // restore saved new scene on load if needed
  if (S.scene && D.currentId !== S.scene && D.SCENES.some((s) => s.id === S.scene)) D.setScene(S.scene, true);
  D.buildSceneUI(); D.renderSceneUI();

  /* ---------- share adapter ---------- */
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: 'DriftScape scene: ' + D.sceneById(D.currentId).name, data: { t: 'preset', code: encodeSetup(snapshot()) } }),
    applyChallenge: (payload) => {
      try {
        let p = payload;
        if (typeof p === 'string') { const s = decodeSetup(p); if (s) return importCopy(s); try { p = JSON.parse(p); } catch (e) { return false; } }
        if (!p || typeof p !== 'object') return false;
        const d = p.data && typeof p.data === 'object' ? p.data : (p.d && typeof p.d === 'object' ? p.d : p);
        const s = decodeSetup(d.code || p.code || JSON.stringify(d.scene ? d : { s: d.s }));
        return s ? importCopy(s) : false;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND.map((f) => f[1]),
    onFriendPackUnlocked: () => { D.buildSceneUI(); D.renderSceneUI(); renderStudio(); D.toast('Friend Pack unlocked: 3 bonus scenes.'); },
  };
  window.DriftScapeStudio = {
    counts: () => ({ scenes: D.SCENES.filter((s) => !s.friend).length, friendScenes: D.SCENES.filter((s) => s.friend).length, palettesPerScene: Math.min(...D.SCENES.map((s) => s.palettes.length)), totalPalettes: D.SCENES.filter((s) => !s.friend).reduce((a, s) => a + s.palettes.length, 0), sounds: D.SOUND_LAYERS.length + SOUND_DEFS.length, blends: BLENDS.length }),
    scenes: () => D.SCENES.map((s) => s.id), state: () => X, choose,
  };
  renderStudio();
  requestAnimationFrame(frame);
})();
