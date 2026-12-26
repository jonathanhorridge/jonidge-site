/* FlipGlow expansion — Jonidge. Clock studio: 20 faces, 32 themes, materials, overlays, playlists, presets, Friend Pack. */
(() => {
  'use strict';
  const C = window.__FG;
  if (!C) return;
  const S = C.S;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TAU = Math.PI * 2;
  const XKEY = 'jonidge.flipglow.studio.v1';
  const FP_KEY = 'jonidge.invite.friendPack.flip-glow';

  /* ---------------- catalogs ---------------- */
  const FACES = [
    { id: 'flip', name: 'Classic Split-Flap', free: true },
    { id: 'retro', name: 'Retro Segment Digital', free: false },
    { id: 'digital', name: 'Minimal Swiss', free: true },
    { id: 'analog', name: 'Analog Sweep', free: true },
    { id: 'neon', name: 'Neon Outline', free: true },
    { id: 'binary', name: 'Binary', free: false },
    { id: 'matrix', name: 'LED Dot-Matrix', free: false },
    { id: 'nixie', name: 'Nixie Tube', free: true, xp: true },
    { id: 'vfd', name: 'VFD Phosphor', free: true, xp: true },
    { id: 'lcd', name: 'LCD Panel', free: true, xp: true },
    { id: 'word', name: 'Word Clock', free: true, xp: true },
    { id: 'sundial', name: 'Sundial Arc', free: false, xp: true },
    { id: 'orbital', name: 'Orbital Rings', free: true, xp: true },
    { id: 'pendulum', name: 'Pendulum', free: false, xp: true },
    { id: 'bauhaus', name: 'Bauhaus Geometric', free: false, xp: true },
    { id: 'pixel', name: 'Pixel Art', free: true, xp: true },
    { id: 'terminal', name: 'Terminal', free: false, xp: true },
    { id: 'reel', name: 'Slide Reel', free: false, xp: true },
    { id: 'morse', name: 'Morse Code', free: false, xp: true },
    { id: 'moon', name: 'Moon Phase', free: false, xp: true },
    { id: 'leaf', name: 'Calendar Leaf', free: true, xp: true },
    { id: 'typo', name: 'Typographic Bold', free: false, xp: true },
    { id: 'tower', name: 'Vertical Tower', free: false, xp: true },
    { id: 'brass', name: 'Brushed Brass', free: false, xp: true },
  ];
  const faceById = (id) => FACES.find((f) => f.id === id);

  const THEMES = [
    { id: 'emberglow', name: 'Ember Glow', pack: 'Retro', bg: '#1a0d08', bg2: '#2c140b', card: '#3a1e12', fg: '#ff9a4a' },
    { id: 'diner', name: 'Diner Teal', pack: 'Retro', bg: '#0c1f22', bg2: '#123033', card: '#1b4146', fg: '#f4d58d', free: true },
    { id: 'cassette', name: 'Cassette Beige', pack: 'Retro', bg: '#d9cbb0', bg2: '#cbbd9f', card: '#efe5d0', fg: '#4a3a2a' },
    { id: 'synthwave', name: 'Synthwave Grid', pack: 'Retro', bg: '#16062b', bg2: '#2b0a4a', card: '#3a1160', fg: '#ff5fd1', anim: true },
    { id: 'sakura', name: 'Sakura Blossom', pack: 'Nature', bg: '#2a1620', bg2: '#3d2030', card: '#4d2a3c', fg: '#ffc2d6', free: true },
    { id: 'deepsea', name: 'Deep Sea', pack: 'Nature', bg: '#02141c', bg2: '#042430', card: '#073444', fg: '#5fe0d0' },
    { id: 'desert', name: 'Desert Sand', pack: 'Nature', bg: '#e8d3ad', bg2: '#dcc294', card: '#f4e6c8', fg: '#7a4a22' },
    { id: 'aurora', name: 'Aurora Night', pack: 'Nature', bg: '#03121a', bg2: '#06202a', card: '#0a2e38', fg: '#6dffc0', anim: true },
    { id: 'neonpink', name: 'Neon Pink', pack: 'Neon', bg: '#0a0210', bg2: '#18041f', card: '#260a30', fg: '#ff3fd0' },
    { id: 'neonlime', name: 'Neon Lime', pack: 'Neon', bg: '#050a02', bg2: '#0c1604', card: '#142408', fg: '#b6ff3f' },
    { id: 'neoncyan', name: 'Neon Cyan', pack: 'Neon', bg: '#020a10', bg2: '#04141f', card: '#082030', fg: '#3fe8ff', free: true },
    { id: 'blueprint', name: 'Blueprint', pack: 'Paper', bg: '#0e2a52', bg2: '#123566', card: '#17406f', fg: '#e6f0ff' },
    { id: 'kraft', name: 'Kraft Paper', pack: 'Paper', bg: '#c8a77a', bg2: '#bd9a6b', card: '#dcc096', fg: '#3d2a18' },
    { id: 'newsprint', name: 'Newsprint', pack: 'Paper', bg: '#e9e6df', bg2: '#dedad1', card: '#f6f4ef', fg: '#222222', free: true },
    { id: 'spring', name: 'Spring Meadow', pack: 'Seasonal', bg: '#10240f', bg2: '#183318', card: '#224422', fg: '#c8f08a' },
    { id: 'summer', name: 'Summer Citrus', pack: 'Seasonal', bg: '#fff3c4', bg2: '#ffe9a0', card: '#fffbe6', fg: '#c25a00' },
    { id: 'autumn', name: 'Autumn Maple', pack: 'Seasonal', bg: '#22100a', bg2: '#331810', card: '#462216', fg: '#ffb060' },
    { id: 'winter', name: 'Winter Frost', pack: 'Seasonal', bg: '#0d1a2a', bg2: '#142840', card: '#1d3654', fg: '#d8ecff' },
    { id: 'friendcomet', name: 'Friend Comet', pack: 'Friend Pack', bg: '#070a24', bg2: '#10164a', card: '#1a2270', fg: '#9fd0ff', friend: true },
  ];
  const themeById = (id) => THEMES.find((t) => t.id === id);

  const FONTS = [
    { id: 'sans', name: 'Sans', free: true }, { id: 'serif', name: 'Serif', free: true }, { id: 'mono', name: 'Mono', free: true }, { id: 'rounded', name: 'Rounded', free: true },
    { id: 'mono2', name: 'Typewriter', free: true }, { id: 'condensed', name: 'Condensed', free: true }, { id: 'slab', name: 'Slab', free: false },
    { id: 'script', name: 'Script', free: false }, { id: 'pixel', name: 'Pixel', free: true }, { id: 'segment', name: '7-Segment', free: true },
    { id: 'display', name: 'Display', free: false }, { id: 'humanist', name: 'Humanist', free: false },
  ];
  const FONT_STACK = {
    sans: 'ui-sans-serif, system-ui, "Segoe UI", Roboto, Arial, sans-serif', serif: 'Georgia, "Times New Roman", serif', mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    rounded: 'ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif', mono2: '"Courier New", Courier, monospace',
    condensed: '"Arial Narrow", "Roboto Condensed", "Liberation Sans Narrow", sans-serif', slab: '"Roboto Slab", Rockwell, "Courier New", serif',
    script: '"Segoe Script", "Brush Script MT", "Comic Sans MS", cursive', pixel: '"Lucida Console", Monaco, monospace', segment: '"Courier New", monospace',
    display: 'Impact, Haettenschweiler, "Arial Black", sans-serif', humanist: 'Optima, Candara, "Gill Sans", "Trebuchet MS", sans-serif',
  };
  const MATERIALS = [
    { id: 'matte', name: 'Matte', free: true }, { id: 'metal', name: 'Brushed Metal', free: true }, { id: 'glass', name: 'Glass', free: false },
    { id: 'wood', name: 'Wood', free: true }, { id: 'paper', name: 'Paper', free: true }, { id: 'brass', name: 'Brass', free: false },
  ];
  const SOUNDS = [
    { id: 'ocean', name: 'Ocean Waves', ico: '🌊', free: true }, { id: 'stream', name: 'Forest Stream', ico: '💧', free: true },
    { id: 'cafe', name: 'Café Murmur', ico: '☕', free: true }, { id: 'night', name: 'Summer Night', ico: '🦗', free: false },
    { id: 'vinyl', name: 'Vinyl Crackle', ico: '◉', free: true }, { id: 'train', name: 'Train Rhythm', ico: '🚆', free: false },
    { id: 'keys', name: 'Keyboard Typing', ico: '⌨', free: false }, { id: 'fan', name: 'Desk Fan', ico: '🌀', free: true },
    { id: 'space', name: 'Spaceship Hum', ico: '🚀', free: false },
  ];
  const CHIMES = [
    { id: 'wood', name: 'Wood Block' }, { id: 'glass', name: 'Glass' }, { id: 'chime3', name: 'Tubular' }, { id: 'harp', name: 'Harp' }, { id: 'gong', name: 'Soft Gong' },
  ];
  const TICKS = [
    { id: 'auto', name: 'Match face' }, { id: 'click', name: 'Click' }, { id: 'tock', name: 'Tock' }, { id: 'beep', name: 'Soft beep' }, { id: 'none', name: 'Silent' },
  ];
  const QUOTES = [
    'Well done is better than well said.', 'The secret of getting ahead is getting started.', 'It always seems impossible until it is done.',
    'Great things are done by a series of small things brought together.', 'Energy and persistence conquer all things.', 'Little by little, one travels far.',
    'What we do today is what matters most.', 'Make each day your masterpiece.', 'Simplicity is the ultimate sophistication.', 'Order and simplification are the first steps toward mastery.',
    'The best way out is always through.', 'Do what you can, with what you have, where you are.', 'Start where you are. Use what you have. Do what you can.',
    'Quality is not an act, it is a habit.', 'Lost time is never found again.', 'Time is the most valuable thing a man can spend.',
    'Either write something worth reading or do something worth writing.', 'No great thing is created suddenly.', 'Genius is one percent inspiration and ninety-nine percent perspiration.',
    'The journey of a thousand miles begins with one step.', 'Fortune favors the bold.', 'He who has a why to live can bear almost any how.',
    'Knowing yourself is the beginning of all wisdom.', 'Wonder is the beginning of wisdom.', 'An investment in knowledge pays the best interest.',
    'The roots of education are bitter, but the fruit is sweet.', 'Nothing is particularly hard if you divide it into small jobs.', 'Action is the foundational key to all success.',
    'Be yourself; everyone else is already taken.', 'To be yourself in a world that is constantly trying to make you something else is the greatest accomplishment.',
    'Not all those who wander are lost.', 'All we have to decide is what to do with the time that is given us.',
  ];

  /* ---------------- state ---------------- */
  const XD = {
    face: '', theme: '', font: '', material: 'matte', glow: 0, glowColor: '#ffb547', grain: 0, scan: 0, vignette: 0, reflection: 0, radius: 8, spacing: 0,
    looks: [], quote: false, week: false, moon: false, battery: false, event: false, eventName: '', eventAt: '', pomo: false, pomoFocus: 25, pomoBreak: 5,
    autoTheme: false, autoMap: { dawn: 'sakura', day: 'newsprint', dusk: 'autumn', night: 'obsidian' },
    sound: '', tick: 'auto', chime: '', playlist: [], playlistOn: false, playlistMin: 5, orbit: false, shiftSec: 60,
    photoDim: 35,
  };
  function loadX() {
    try { const r = JSON.parse(localStorage.getItem(XKEY) || 'null'); return r && typeof r === 'object' ? { ...XD, ...r, autoMap: { ...XD.autoMap, ...(r.autoMap || {}) } } : { ...XD }; }
    catch (e) { return { ...XD }; }
  }
  const X = loadX();
  if (!Array.isArray(X.looks)) X.looks = [];
  if (!Array.isArray(X.playlist)) X.playlist = [];
  let xSaveT = null;
  function saveX() { clearTimeout(xSaveT); xSaveT = setTimeout(() => { try { localStorage.setItem(XKEY, JSON.stringify(X)); } catch (e) {} }, 80); }
  const isPro = () => C.isPro();
  const fpOn = () => { try { return localStorage.getItem(FP_KEY) === '1'; } catch (e) { return false; } };
  const faceLocked = (f) => f && !f.free && !isPro();
  const themeLocked = (t) => t && (t.friend ? !fpOn() : !t.free && !isPro());

  /* ---------------- DOM ---------------- */
  const stage = $('#stage');
  const shift = $('#shift');
  const faceCanvas = document.createElement('canvas');
  faceCanvas.id = 'xpFace'; faceCanvas.hidden = true; faceCanvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(faceCanvas);
  const fx = faceCanvas.getContext('2d');
  const bgFx = document.createElement('canvas'); bgFx.id = 'xpBgFx'; bgFx.hidden = true; document.body.prepend(bgFx);
  const photo = document.createElement('div'); photo.id = 'xpPhoto'; photo.hidden = true;
  const photoShade = document.createElement('div'); photoShade.id = 'xpPhotoShade'; photoShade.hidden = true;
  document.body.prepend(photoShade); document.body.prepend(photo);
  const fxCanvas = document.createElement('canvas'); fxCanvas.id = 'xpFx'; document.body.appendChild(fxCanvas);
  const ovTop = document.createElement('div'); ovTop.id = 'xpOverlayTop';
  const ovBottom = document.createElement('div'); ovBottom.id = 'xpOverlayBottom';
  document.body.appendChild(ovTop); document.body.appendChild(ovBottom);

  /* ---------------- tabs ---------------- */
  const tabsEl = $('.tabs');
  const panelBody = $('.panel-body');
  function addTab(id, label) {
    const b = document.createElement('button');
    b.className = 'tab'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.dataset.tab = id; b.textContent = label;
    tabsEl.appendChild(b);
    const sec = document.createElement('section');
    sec.className = 'tabpane'; sec.dataset.pane = id; sec.hidden = true;
    panelBody.appendChild(sec);
    b.addEventListener('click', () => {
      $$('.tab').forEach((t) => { const on = t === b; t.classList.toggle('active', on); t.setAttribute('aria-selected', String(on)); });
      $$('.tabpane').forEach((p) => { p.hidden = p.dataset.pane !== id; });
      panelBody.scrollTop = 0;
    });
    return sec;
  }
  $$('.tab').forEach((t) => t.addEventListener('click', () => {
    if (t.dataset.xp) return;
    $$('.tab[data-xp]').forEach((x) => { x.classList.remove('active'); x.setAttribute('aria-selected', 'false'); });
    $$('.tabpane[data-xp]').forEach((p) => { p.hidden = true; });
  }));
  const studioPane = addTab('studio', 'Studio'); studioPane.dataset.xp = '1'; $('.tab[data-tab="studio"]').dataset.xp = '1';
  const looksPane = addTab('looks', 'Looks'); looksPane.dataset.xp = '1'; $('.tab[data-tab="looks"]').dataset.xp = '1';

  /* ---------------- studio UI ---------------- */
  studioPane.innerHTML = [
    '<h3 class="xp-h">Clock faces <small id="xpFaceCount"></small></h3>',
    '<div class="xp-grid" id="xpFaces"></div>',
    '<h3 class="xp-h">Themes <small id="xpThemeCount"></small></h3>',
    '<div id="xpThemes"></div>',
    '<h3 class="xp-h">Material studio</h3>',
    '<p class="xp-sub">Flap material, glow, grain, scanlines and more. Applies to every face.</p>',
    '<div class="xp-seg" id="xpMaterials"></div>',
    '<label class="xp-row"><span>Glow strength</span><input type="range" id="xpGlow" min="0" max="100" step="1"></label>',
    '<label class="xp-row"><span>Glow colour</span><input type="color" id="xpGlowColor"></label>',
    '<label class="xp-row"><span>Grain</span><input type="range" id="xpGrain" min="0" max="100" step="1"></label>',
    '<label class="xp-row"><span>Scanlines</span><input type="range" id="xpScan" min="0" max="100" step="1"></label>',
    '<label class="xp-row"><span>Vignette</span><input type="range" id="xpVignette" min="0" max="100" step="1"></label>',
    '<label class="xp-row"><span>Reflection</span><input type="range" id="xpReflect" min="0" max="100" step="1"></label>',
    '<label class="xp-row"><span>Corner radius</span><input type="range" id="xpRadius" min="0" max="40" step="1"></label>',
    '<label class="xp-row"><span>Digit spacing</span><input type="range" id="xpSpacing" min="0" max="40" step="1"></label>',
    '<h3 class="xp-h">Fonts <small id="xpFontCount"></small></h3>',
    '<div class="xp-seg" id="xpFonts"></div>',
    '<div class="xp-actions"><button class="xp-btn" id="xpSaveLook">Save current look</button><span class="xp-sub" id="xpLookCount"></span></div>',
    '<ul class="xp-list" id="xpLooks"></ul>',
    '<h3 class="xp-h">Overlays</h3>',
    '<label class="xp-row"><span>Quote of the day</span><input type="checkbox" class="xp-switch" id="xpQuote"></label>',
    '<label class="xp-row"><span>Week number</span><input type="checkbox" class="xp-switch" id="xpWeek"></label>',
    '<label class="xp-row"><span>Moon phase</span><input type="checkbox" class="xp-switch" id="xpMoon"></label>',
    '<label class="xp-row"><span>Battery</span><input type="checkbox" class="xp-switch" id="xpBattery"></label>',
    '<label class="xp-row"><span>Countdown to event</span><input type="checkbox" class="xp-switch" id="xpEvent"></label>',
    '<label class="xp-row"><span>Event name</span><input type="text" id="xpEventName" maxlength="40" placeholder="Launch day"></label>',
    '<label class="xp-row"><span>Event date</span><input type="datetime-local" id="xpEventAt"></label>',
    '<label class="xp-row"><span>Focus timer overlay (Pomodoro)</span><input type="checkbox" class="xp-switch" id="xpPomo"></label>',
    '<label class="xp-row"><span>Focus minutes</span><input type="number" id="xpPomoFocus" min="1" max="120"></label>',
    '<label class="xp-row"><span>Break minutes</span><input type="number" id="xpPomoBreak" min="1" max="60"></label>',
    '<div class="xp-actions"><button class="xp-btn primary" id="xpPomoToggle">Start focus</button><button class="xp-btn" id="xpPomoReset">Reset</button></div>',
    '<label class="xp-row"><span>Photo backdrop (stays on this device)</span><input type="file" id="xpPhotoFile" accept="image/*"></label>',
    '<label class="xp-row"><span>Backdrop dim</span><input type="range" id="xpPhotoDim" min="0" max="90" step="1"></label>',
    '<div class="xp-actions"><button class="xp-btn" id="xpPhotoClear">Remove photo</button></div>',
    '<h3 class="xp-h">Auto-theme by time of day</h3>',
    '<label class="xp-row"><span>Change theme automatically</span><input type="checkbox" class="xp-switch" id="xpAutoTheme"></label>',
    '<div id="xpAutoMap"></div>',
    '<h3 class="xp-h">Burn-in protection</h3>',
    '<label class="xp-row"><span>Pixel orbit mode</span><input type="checkbox" class="xp-switch" id="xpOrbit"></label>',
    '<label class="xp-row"><span>Shift interval (seconds)</span><input type="range" id="xpShiftSec" min="10" max="300" step="5"></label>',
  ].join('');

  looksPane.innerHTML = [
    '<h3 class="xp-h">Preset looks <small id="xpPresetCount"></small></h3>',
    '<p class="xp-sub">Ready-made combinations of face, theme and material.</p>',
    '<div class="xp-grid wide" id="xpPresets"></div>',
    '<h3 class="xp-h">Friend Pack</h3>',
    '<p class="xp-sub" id="xpFriendState"></p>',
    '<div class="xp-grid wide" id="xpFriend"></div>',
    '<h3 class="xp-h">Look playlist</h3>',
    '<p class="xp-sub">Rotate through looks automatically.</p>',
    '<label class="xp-row"><span>Play look playlist</span><input type="checkbox" class="xp-switch" id="xpPlaylistOn"></label>',
    '<label class="xp-row"><span>Minutes per look</span><input type="range" id="xpPlaylistMin" min="1" max="60" step="1"></label>',
    '<div class="xp-actions"><button class="xp-btn" id="xpPlaylistAdd">Add current look</button><button class="xp-btn" id="xpPlaylistPresets">Add 5 presets</button></div>',
    '<ul class="xp-list" id="xpPlaylist"></ul>',
    '<h3 class="xp-h">Share this look</h3>',
    '<p class="xp-sub">Copy a look code and send it to a friend. Imported looks are saved as a copy.</p>',
    '<textarea class="xp-code" id="xpShareCode" readonly aria-label="Look share code"></textarea>',
    '<div class="xp-actions"><button class="xp-btn" id="xpCopyCode">Copy look code</button></div>',
    '<textarea class="xp-code" id="xpImportCode" placeholder="Paste a friend\'s look code" aria-label="Import look code"></textarea>',
    '<div class="xp-actions"><button class="xp-btn primary" id="xpImportBtn">Import as copy</button></div>',
    '<ul class="xp-list" id="xpImported"></ul>',
  ].join('');

  // sound tab additions
  const soundPane = $('.tabpane[data-pane="sound"]');
  const soundExtra = document.createElement('div');
  soundExtra.innerHTML = '<h3 class="xp-h">More ambient beds <small id="xpSoundCount"></small></h3><div class="xp-grid" id="xpSounds"></div>' +
    '<h3 class="xp-h">Extra chimes</h3><div class="xp-seg" id="xpChimes"></div>' +
    '<h3 class="xp-h">Tick style</h3><div class="xp-seg" id="xpTicks"></div>';
  soundPane.appendChild(soundExtra);

  /* ---------------- helpers for current look ---------------- */
  function currentFace() { return X.face || S.face; }
  function currentTheme() { return X.theme || S.theme; }
  function snapshotLook(name) {
    return { name: name || 'Look', face: currentFace(), theme: currentTheme(), font: X.font || S.font, material: X.material, glow: X.glow, glowColor: X.glowColor, grain: X.grain, scan: X.scan, vignette: X.vignette, reflection: X.reflection, radius: X.radius, spacing: X.spacing };
  }
  function applyLook(L, opts = {}) {
    const f = faceById(L.face);
    if (f && !opts.force) {
      if (f.friend && !fpOn()) { C.toast('This look is part of the Friend Pack'); return false; }
      if (faceLocked(f)) window.JonidgeMonetization.showPaywall(f.name + ' is a Pro face. Previewing it now.');
    }
    const t = themeById(L.theme);
    if (L.face) setFace(L.face, true);
    if (L.theme) setTheme(L.theme, true);
    ['font', 'material', 'glow', 'glowColor', 'grain', 'scan', 'vignette', 'reflection', 'radius', 'spacing'].forEach((k) => { if (L[k] !== undefined) X[k] = L[k]; });
    saveX(); applyStudio(); renderStudio();
    return true;
  }

  /* ---------------- faces ---------------- */
  function setFace(id, silent) {
    const f = faceById(id); if (!f) return;
    if (f.xp) {
      X.face = id;
    } else {
      X.face = '';
      const card = $('.face-card[data-face="' + id + '"]');
      if (card) card.click();
      S.face = id;
    }
    saveX(); applyStudio(); renderStudio();
    if (!silent && faceLocked(f)) window.JonidgeMonetization.showPaywall(f.name + ' is a Pro face. Previewing it now.');
  }
  // original face cards clear expansion face
  $('#faceGrid').addEventListener('click', (e) => { if (e.target.closest('.face-card')) { X.face = ''; saveX(); setTimeout(() => { applyStudio(); renderStudio(); }, 0); } }, true);

  function setTheme(id, silent) {
    const t = themeById(id);
    if (t) { X.theme = id; }
    else {
      X.theme = '';
      const card = $('.theme-card[data-theme="' + id + '"]');
      if (card) card.click(); else { S.theme = id; C.applyAppearance(); }
    }
    saveX(); applyStudio(); renderStudio();
    if (!silent && t && themeLocked(t)) C.toast(t.friend ? 'Friend Pack look: unlock it by inviting a friend' : t.name + ' is a Pro theme. Previewing it now.');
  }
  $('#themeGrid').addEventListener('click', (e) => { if (e.target.closest('.theme-card')) { X.theme = ''; saveX(); setTimeout(() => { applyStudio(); renderStudio(); }, 0); } }, true);

  /* ---------------- auto theme ---------------- */
  function dayPart(d = new Date()) { const h = d.getHours(); if (h >= 5 && h < 8) return 'dawn'; if (h >= 8 && h < 17) return 'day'; if (h >= 17 && h < 20) return 'dusk'; return 'night'; }
  let lastPart = '';
  function autoThemeTick() {
    if (!X.autoTheme) return;
    const p = dayPart();
    if (p === lastPart) return;
    lastPart = p;
    const id = X.autoMap[p];
    if (themeById(id)) X.theme = id; else { X.theme = ''; S.theme = id; C.save(); C.applyAppearance(); }
    applyStudio(); renderStudio();
  }

  /* ---------------- apply studio visuals ---------------- */
  const ORIG_THEME_IDS = C.THEMES.map((t) => t.id);
  function hexLum(hex) { const n = parseInt(hex.slice(1), 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; }
  function shade(hex, amt) { const n = parseInt(hex.slice(1), 16); const f = (v) => clamp(Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)), 0, 255); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join(''); }
  const THEME_VARS = ['--bg', '--bg2', '--card-top', '--card-bot', '--card-edge', '--fg', '--fg-dim', '--accent'];
  function applyStudio() {
    const b = document.body;
    // theme
    let tid = X.theme;
    const t = themeById(tid);
    if (t) {
      b.dataset.theme = tid;
      const light = hexLum(t.bg) > 0.6;
      b.style.setProperty('--bg', t.bg); b.style.setProperty('--bg2', t.bg2);
      b.style.setProperty('--card-top', t.card); b.style.setProperty('--card-bot', shade(t.card, -0.08)); b.style.setProperty('--card-edge', shade(t.card, -0.5));
      b.style.setProperty('--fg', t.fg); b.style.setProperty('--fg-dim', shade(t.fg, light ? -0.2 : -0.3));
      if (!S.customAccent) b.style.setProperty('--accent', t.fg);
      b.classList.toggle('xp-light', light);
      b.classList.toggle('xp-anim-bg', !!t.anim);
      b.style.setProperty('--xp-bg', t.bg); b.style.setProperty('--xp-bg2', t.bg2);
    } else {
      if (b.dataset.theme && !ORIG_THEME_IDS.includes(b.dataset.theme)) C.applyAppearance();
      THEME_VARS.forEach((v) => { if (!S.customAccent || v !== '--accent') b.style.removeProperty(v); });
      b.classList.remove('xp-anim-bg');
      const base = C.THEMES.find((x) => x.id === S.theme);
      b.classList.toggle('xp-light', !!base && hexLum(base.bg) > 0.6);
    }
    // face
    const f = faceById(X.face);
    const newFace = !!(f && f.xp) && S.mode !== 'world';
    b.classList.toggle('xp-newface', newFace);
    faceCanvas.hidden = !newFace;
    if (newFace) { $('#dateLine') && ($('#dateLine').style.visibility = ''); }
    // material
    MATERIALS.forEach((m) => b.classList.toggle('xp-mat-' + m.id, X.material === m.id && m.id !== 'matte'));
    b.style.setProperty('--xp-radius', X.radius + '%');
    b.classList.toggle('xp-glow', X.glow > 0);
    b.style.setProperty('--xp-glow', String(X.glow / 100));
    b.style.setProperty('--xp-glow-color', X.glowColor);
    b.classList.toggle('xp-reflect', X.reflection > 0);
    b.style.setProperty('--xp-reflect', String(X.reflection / 100));
    b.classList.toggle('xp-spacing', X.spacing > 0);
    b.style.setProperty('--xp-spacing', X.spacing + 'px');
    // font
    FONTS.forEach((fo) => b.classList.toggle('xp-font-' + fo.id, X.font === fo.id));
    if (X.font) {
      if (['sans', 'serif', 'mono', 'rounded'].includes(X.font)) { ['sans', 'serif', 'mono', 'rounded'].forEach((k) => b.classList.toggle('font-' + k, k === X.font)); }
    }
    drawFxOverlay();
  }

  /* ---------------- grain / scanlines / vignette overlay ---------------- */
  let grainTile = null;
  function drawFxOverlay() {
    const c = fxCanvas, g = c.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, innerWidth, innerHeight);
    if (X.grain > 0) {
      if (!grainTile) {
        grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 128;
        const gg = grainTile.getContext('2d'); const img = gg.createImageData(128, 128);
        for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
        gg.putImageData(img, 0, 0);
      }
      g.globalAlpha = X.grain / 100 * 0.35; g.fillStyle = g.createPattern(grainTile, 'repeat'); g.fillRect(0, 0, innerWidth, innerHeight); g.globalAlpha = 1;
    }
    if (X.scan > 0) {
      g.fillStyle = 'rgba(0,0,0,' + (X.scan / 100 * 0.45).toFixed(3) + ')';
      for (let y = 0; y < innerHeight; y += 4) g.fillRect(0, y, innerWidth, 1.5);
    }
    if (X.vignette > 0) {
      const r = Math.max(innerWidth, innerHeight) * 0.75;
      const vg = g.createRadialGradient(innerWidth / 2, innerHeight / 2, r * 0.35, innerWidth / 2, innerHeight / 2, r);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (X.vignette / 100 * 0.85).toFixed(3) + ')');
      g.fillStyle = vg; g.fillRect(0, 0, innerWidth, innerHeight);
    }
  }
  window.addEventListener('resize', () => { drawFxOverlay(); sizeFace(); });

  /* ---------------- pixel font ---------------- */
  const PIX = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    ':': ['0', '0', '1', '0', '1', '0', '0'], ' ': ['0', '0', '0', '0', '0', '0', '0'],
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], 'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'], 'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  };
  function pixWidth(text, s, gap) { let w = 0; for (const ch of text) { const g = PIX[ch] || PIX[' ']; w += g[0].length * s + gap; } return w - gap; }
  function drawPix(g, text, x, y, s, color, gap) {
    g.fillStyle = color;
    for (const ch of text) {
      const gl = PIX[ch] || PIX[' '];
      gl.forEach((row, ry) => { for (let rx = 0; rx < row.length; rx++) if (row[rx] === '1') g.fillRect(Math.round(x + rx * s), Math.round(y + ry * s), Math.ceil(s * 0.86), Math.ceil(s * 0.86)); });
      x += gl[0].length * s + gap;
    }
  }
  const SEG = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg' };
  function drawSeg(g, ch, x, y, w, h, on, off) {
    const t = Math.max(2, w * 0.16);
    const segs = {
      a: [x + t, y, w - 2 * t, t], d: [x + t, y + h - t, w - 2 * t, t], g: [x + t, y + h / 2 - t / 2, w - 2 * t, t],
      f: [x, y + t, t, h / 2 - 1.5 * t], b: [x + w - t, y + t, t, h / 2 - 1.5 * t],
      e: [x, y + h / 2 + t / 2, t, h / 2 - 1.5 * t], c: [x + w - t, y + h / 2 + t / 2, t, h / 2 - 1.5 * t],
    };
    const lit = SEG[ch] || '';
    Object.keys(segs).forEach((k) => { const r = segs[k]; g.fillStyle = lit.includes(k) ? on : off; g.fillRect(r[0], r[1], r[2], r[3]); });
  }

  /* ---------------- face renderer ---------------- */
  let fw = 0, fh = 0;
  function sizeFace() {
    const r = stage.getBoundingClientRect();
    fw = Math.max(1, Math.round(r.width)); fh = Math.max(1, Math.round(r.height));
    const dpr = Math.min(devicePixelRatio || 1, 2);
    faceCanvas.width = Math.round(fw * dpr); faceCanvas.height = Math.round(fh * dpr);
    fx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function colors() {
    const cs = getComputedStyle(document.body);
    return { fg: cs.getPropertyValue('--fg').trim() || '#ffb547', dim: cs.getPropertyValue('--fg-dim').trim() || '#aa7a30', bg: cs.getPropertyValue('--bg').trim() || '#0b0b0d', card: cs.getPropertyValue('--card-top').trim() || '#2c2c33', text: cs.getPropertyValue('--text').trim() || '#fff' };
  }
  function displayNow() {
    const d = C.currentDisplay(Date.now());
    return d;
  }
  function glowOn(g) { if (X.glow > 0) { g.shadowColor = X.glowColor; g.shadowBlur = X.glow / 100 * 40; } }
  function glowOff(g) { g.shadowBlur = 0; }

  function renderFace() {
    const f = faceById(X.face);
    if (!f || !f.xp || S.mode === 'world') return;
    const r = stage.getBoundingClientRect();
    if (Math.round(r.width) !== fw || Math.round(r.height) !== fh || !faceCanvas.width) sizeFace();
    const g = fx;
    g.clearRect(0, 0, fw, fh);
    const disp = displayNow();
    const now = new Date();
    const hs = pad(disp.h), ms = pad(disp.m), ss = pad(disp.s);
    const showSec = disp.timer ? S.mode === 'stopwatch' : S.seconds;
    const ampm = disp.timer ? '' : disp.ampm;
    const col = colors();
    const timeStr = hs + ':' + ms + (showSec ? ':' + ss : '');
    const W = fw, H = fh;
    const land = W > H;
    const unit = Math.min(W, H);
    const fontFam = FONT_STACK[X.font || S.font] || FONT_STACK.sans;
    const cx = W / 2, cy = H / 2 - (disp.timer ? unit * 0.04 : 0);
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fit = (text, px, weight = '700', fam = fontFam) => {
      let size = px;
      g.font = weight + ' ' + size + 'px ' + fam;
      const w = g.measureText(text).width;
      if (w > W * 0.92) { size *= (W * 0.92) / w; g.font = weight + ' ' + size + 'px ' + fam; }
      return size;
    };

    if (f.id === 'nixie') {
      const digits = (hs + ms + (showSec ? ss : '')).split('');
      const n = digits.length;
      const tw = Math.min(W * 0.9 / (n + n / 2 * 0.18), H * 0.42);
      const th = tw * 1.55;
      const gap = tw * 0.18;
      const total = n * tw + (n - 1) * gap + Math.floor((n - 1) / 2) * gap;
      let x = cx - total / 2;
      digits.forEach((d, i) => {
        const y = cy - th / 2;
        const grd = g.createLinearGradient(x, y, x + tw, y + th);
        grd.addColorStop(0, 'rgba(60,50,45,.9)'); grd.addColorStop(0.5, 'rgba(25,20,20,.95)'); grd.addColorStop(1, 'rgba(50,40,36,.9)');
        g.fillStyle = grd;
        g.beginPath(); g.roundRect(x, y, tw, th, [tw * 0.45, tw * 0.45, tw * 0.12, tw * 0.12]); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; g.stroke();
        // mesh
        g.strokeStyle = 'rgba(200,200,200,.10)'; g.lineWidth = 1;
        for (let yy = y + th * 0.15; yy < y + th * 0.9; yy += 6) { g.beginPath(); g.moveTo(x + 4, yy); g.lineTo(x + tw - 4, yy); g.stroke(); }
        g.save(); g.shadowColor = '#ff7a1a'; g.shadowBlur = tw * (0.35 + X.glow / 100);
        g.fillStyle = '#ffb060'; g.font = '500 ' + tw * 0.95 + 'px ' + FONT_STACK.mono;
        g.fillText(d, x + tw / 2, cy + th * 0.02);
        g.fillStyle = '#ffe0b0'; g.shadowBlur = tw * 0.12; g.fillText(d, x + tw / 2, cy + th * 0.02);
        g.restore();
        x += tw + gap + (i % 2 === 1 && i < n - 1 ? gap : 0);
      });
      if (ampm) { g.fillStyle = col.dim; g.font = '600 ' + unit * 0.05 + 'px ' + fontFam; g.fillText(ampm, cx, cy + th / 2 + unit * 0.06); }
    } else if (f.id === 'vfd' || f.id === 'lcd') {
      const vfd = f.id === 'vfd';
      const digits = hs + ms + (showSec ? ss : '');
      const groups = showSec ? [hs, ms, ss] : [hs, ms];
      const nD = digits.length, nC = groups.length - 1;
      const dw = Math.min(W * 0.86 / (nD + nC * 0.4), H * 0.34);
      const dh = dw * 1.8;
      const pw = (nD + nC * 0.4) * dw + dw * 0.8, ph = dh * 1.45;
      g.fillStyle = vfd ? '#03100e' : '#9fb58a';
      g.beginPath(); g.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, dw * 0.2); g.fill();
      g.strokeStyle = vfd ? 'rgba(120,255,220,.25)' : 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.stroke();
      let x = cx - (nD + nC * 0.4) * dw / 2;
      const on = vfd ? '#7dffe0' : '#1d2a1a', off = vfd ? 'rgba(125,255,224,.07)' : 'rgba(29,42,26,.10)';
      g.save(); if (vfd) { g.shadowColor = '#3fffd0'; g.shadowBlur = dw * (0.25 + X.glow / 60); }
      groups.forEach((grp, gi) => {
        for (const ch of grp) { drawSeg(g, ch, x, cy - dh / 2, dw * 0.82, dh, on, off); x += dw; }
        if (gi < groups.length - 1) { g.fillStyle = on; const s = dw * 0.14; g.fillRect(x + dw * 0.1, cy - dh * 0.2, s, s); g.fillRect(x + dw * 0.1, cy + dh * 0.2, s, s); x += dw * 0.4; }
      });
      g.restore();
      if (ampm) { g.fillStyle = on; g.font = '700 ' + dw * 0.3 + 'px ' + FONT_STACK.mono; g.textAlign = 'right'; g.fillText(ampm, cx + pw / 2 - dw * 0.3, cy - ph / 2 + dw * 0.3); }
    } else if (f.id === 'word') {
      const words = wordTime(+hs, +ms, disp.timer);
      const size = fit(words.reduce((a, b) => (b.length > a.length ? b : a), ''), unit * 0.13, '800');
      const lh = size * 1.15;
      words.forEach((w, i) => {
        g.fillStyle = i === 0 ? col.dim : col.fg;
        glowOn(g);
        g.fillText(w, cx, cy + (i - (words.length - 1) / 2) * lh);
        glowOff(g);
      });
    } else if (f.id === 'sundial') {
      const R = unit * 0.36;
      g.strokeStyle = col.dim; g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy + R * 0.35, R, Math.PI, TAU); g.stroke();
      const h24 = (+hs % 24) + (+ms) / 60;
      for (let h = 6; h <= 18; h++) {
        const a = Math.PI + ((h - 6) / 12) * Math.PI;
        const x1 = cx + Math.cos(a) * R, y1 = cy + R * 0.35 + Math.sin(a) * R;
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(cx + Math.cos(a) * R * 0.9, cy + R * 0.35 + Math.sin(a) * R * 0.9); g.stroke();
      }
      const frac = clamp((h24 - 6) / 12, 0, 1);
      const a = Math.PI + frac * Math.PI;
      g.save(); glowOn(g); g.strokeStyle = col.fg; g.lineWidth = Math.max(3, unit * 0.012);
      g.beginPath(); g.moveTo(cx, cy + R * 0.35); g.lineTo(cx + Math.cos(a) * R * 1.02, cy + R * 0.35 + Math.sin(a) * R * 1.02); g.stroke(); g.restore();
      // gnomon
      g.fillStyle = col.card; g.beginPath(); g.moveTo(cx, cy + R * 0.35); g.lineTo(cx - R * 0.08, cy + R * 0.35); g.lineTo(cx, cy - R * 0.25); g.closePath(); g.fill();
      g.fillStyle = col.fg; fit(timeStr, unit * 0.12, '600'); g.fillText(timeStr + (ampm ? ' ' + ampm : ''), cx, cy + R * 0.35 + unit * 0.12);
    } else if (f.id === 'orbital') {
      const R = unit * 0.4;
      const vals = [[(+hs % 12 + +ms / 60) / 12, 1], [(+ms + +ss / 60) / 60, 0.78], [(+ss + now.getMilliseconds() / 1000) / 60, 0.56]];
      vals.forEach(([v, k], i) => {
        g.strokeStyle = col.card; g.lineWidth = unit * 0.035;
        g.beginPath(); g.arc(cx, cy, R * k, 0, TAU); g.stroke();
        g.save(); glowOn(g); g.strokeStyle = col.fg; g.globalAlpha = 1 - i * 0.2; g.lineCap = 'round';
        g.beginPath(); g.arc(cx, cy, R * k, -Math.PI / 2, -Math.PI / 2 + v * TAU); g.stroke();
        const a = -Math.PI / 2 + v * TAU;
        g.fillStyle = col.fg; g.beginPath(); g.arc(cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k, unit * 0.022, 0, TAU); g.fill();
        g.restore();
      });
      g.fillStyle = col.fg; fit(timeStr, unit * 0.1, '600'); g.fillText(timeStr, cx, cy);
      if (ampm) { g.fillStyle = col.dim; g.font = '600 ' + unit * 0.04 + 'px ' + fontFam; g.fillText(ampm, cx, cy + unit * 0.08); }
    } else if (f.id === 'pendulum') {
      const R = unit * 0.3;
      const py = cy - H * 0.36;
      const sw = Math.sin(now.getTime() / 1000 * Math.PI) * 0.42;
      const L = H * 0.5;
      g.strokeStyle = col.dim; g.lineWidth = 2; g.beginPath(); g.arc(cx, py, unit * 0.02, 0, TAU); g.stroke();
      const bx = cx + Math.sin(sw) * L, by = py + Math.cos(sw) * L;
      g.strokeStyle = col.fg; g.lineWidth = Math.max(2, unit * 0.008); g.beginPath(); g.moveTo(cx, py); g.lineTo(bx, by); g.stroke();
      g.save(); glowOn(g); g.fillStyle = col.fg; g.beginPath(); g.arc(bx, by, unit * 0.05, 0, TAU); g.fill(); g.restore();
      g.fillStyle = col.card; g.beginPath(); g.roundRect(cx - R * 1.3, cy - R * 0.55, R * 2.6, R * 1.1, R * 0.15); g.fill();
      g.fillStyle = col.fg; fit(timeStr, R * 0.6, '600'); g.fillText(timeStr + (ampm ? ' ' + ampm : ''), cx, cy);
    } else if (f.id === 'bauhaus') {
      const R = unit * 0.38;
      const hv = ((+hs % 12) + +ms / 60) / 12, mv = (+ms) / 60, sv = (+ss) / 60;
      g.fillStyle = col.card; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
      g.save(); glowOn(g);
      g.fillStyle = col.fg; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + hv * TAU); g.closePath(); g.fill();
      g.globalAlpha = 0.75; g.fillStyle = col.dim; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * 0.7, -Math.PI / 2, -Math.PI / 2 + mv * TAU); g.closePath(); g.fill();
      g.globalAlpha = 1; g.fillStyle = col.text; g.fillRect(cx - R, cy + R * 1.02, R * 2 * sv, unit * 0.025);
      g.restore();
      g.fillStyle = col.bg; g.beginPath(); g.arc(cx, cy, R * 0.36, 0, TAU); g.fill();
      g.fillStyle = col.fg; fit(timeStr, R * 0.26, '800'); g.fillText(hs + ':' + ms, cx, cy);
    } else if (f.id === 'reel') {
      const groups = [hs, ms].concat(showSec ? [ss] : []);
      const cw = Math.min(W * 0.84 / (groups.length * 2.3), H * 0.3), ch = cw * 1.5;
      let x = cx - (groups.length * 2 * cw + (groups.length - 1) * cw * 0.5) / 2;
      groups.forEach((grp, gi) => {
        for (const d of grp) {
          g.fillStyle = col.card; g.beginPath(); g.roundRect(x, cy - ch / 2, cw * 0.92, ch, cw * 0.12); g.fill();
          g.save(); g.beginPath(); g.rect(x, cy - ch / 2, cw * 0.92, ch); g.clip();
          const frac = gi === groups.length - 1 && showSec ? (now.getMilliseconds() / 1000) : 0;
          const slide = gi === groups.length - 1 ? Math.max(0, (frac - 0.85) / 0.15) : 0;
          g.fillStyle = col.fg; g.font = '700 ' + ch * 0.7 + 'px ' + fontFam;
          g.fillText(d, x + cw * 0.46, cy - slide * ch);
          if (slide > 0) g.fillText(String((+d + 1) % 10), x + cw * 0.46, cy + (1 - slide) * ch);
          g.restore();
          g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, cy - 1, cw * 0.92, 2);
          x += cw;
        }
        if (gi < groups.length - 1) { g.fillStyle = col.dim; g.beginPath(); g.arc(x + cw * 0.2, cy - ch * 0.18, cw * 0.07, 0, TAU); g.arc(x + cw * 0.2, cy + ch * 0.18, cw * 0.07, 0, TAU); g.fill(); x += cw * 0.5; }
      });
    } else if (f.id === 'moon') {
      const R = unit * 0.26;
      const syn = 29.530588853; const age = ((((now.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % syn) + syn) % syn; const ph = age / syn;
      const my = cy - H * 0.14;
      g.fillStyle = '#1b1e2a'; g.beginPath(); g.arc(cx, my, R, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.arc(cx, my, R, 0, TAU); g.clip();
      g.fillStyle = '#e8e4d8';
      g.beginPath(); g.arc(cx, my, R, -Math.PI / 2, Math.PI / 2, ph > 0.5); g.arc(cx, my, Math.abs(Math.cos(ph * TAU)) * R, Math.PI / 2, -Math.PI / 2, ph < 0.25 || ph > 0.75 ? ph > 0.5 : ph < 0.5); g.fill();
      g.restore();
      g.fillStyle = col.fg; fit(timeStr, unit * 0.14, '300'); g.fillText(timeStr + (ampm ? ' ' + ampm : ''), cx, my + R + unit * 0.12);
      g.fillStyle = col.dim; g.font = '500 ' + unit * 0.045 + 'px ' + fontFam; g.fillText(moonPhase(now).replace(/^\S+\s/, ''), cx, my + R + unit * 0.2);
    } else if (f.id === 'terminal') {
      const lines = ['jonidge@desk:~$ time', '> ' + timeStr + (ampm ? ' ' + ampm : ''), '> ' + now.toDateString().toUpperCase() + '_'];
      const size = fit(lines[2], unit * 0.075, '600', FONT_STACK.mono);
      const bw = Math.min(W * 0.94, size * 26), bh = size * 6.2;
      g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 12); g.fill();
      g.strokeStyle = col.fg; g.lineWidth = 1.5; g.stroke();
      g.textAlign = 'left';
      lines.forEach((l, i) => { g.fillStyle = i === 1 ? col.fg : col.dim; g.save(); glowOn(g); g.font = (i === 1 ? '700 ' : '500 ') + (i === 1 ? size * 1.6 : size) + 'px ' + FONT_STACK.mono; g.fillText(l, cx - bw / 2 + size, cy - bh / 2 + size * (1.6 + i * 1.7)); g.restore(); });
      if (Math.floor(now.getTime() / 500) % 2 && false) {}
    } else if (f.id === 'morse') {
      const MORSE = { '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.' };
      const digits = (hs + ms).split('');
      const rowH = Math.min(H * 0.16, unit * 0.12);
      const u = rowH * 0.32;
      digits.forEach((d, i) => {
        const code = MORSE[d];
        const y = cy + (i - 1.5) * rowH * 1.15;
        let wsum = 0; for (const s of code) wsum += (s === '-' ? 3 : 1) * u + u;
        let x = cx - wsum / 2 + unit * 0.06;
        g.save(); glowOn(g); g.fillStyle = col.fg;
        for (const s of code) { const w = (s === '-' ? 3 : 1) * u; g.beginPath(); g.roundRect(x, y - u / 2, w, u, u / 2); g.fill(); x += w + u; }
        g.restore();
        g.fillStyle = col.dim; g.font = '600 ' + rowH * 0.6 + 'px ' + FONT_STACK.mono; g.textAlign = 'right'; g.fillText(d, cx - wsum / 2 - unit * 0.0, y);
        g.textAlign = 'center';
      });
    } else if (f.id === 'leaf') {
      const w = Math.min(W * 0.8, H * 0.62), h = w * 1.15;
      g.fillStyle = col.card; g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, w * 0.05); g.fill();
      g.fillStyle = shadeSafe(col.card, 0.08); g.fillRect(cx - w / 2, cy - h / 2, w, h * 0.18);
      g.fillStyle = col.dim; g.font = '700 ' + w * 0.08 + 'px ' + fontFam;
      g.fillText(now.toLocaleDateString(undefined, { weekday: 'long' }).toUpperCase(), cx, cy - h / 2 + h * 0.09);
      g.fillStyle = col.fg; g.font = '800 ' + w * 0.5 + 'px ' + fontFam; g.fillText(String(now.getDate()), cx, cy + h * 0.02);
      g.fillStyle = col.text; g.font = '600 ' + w * 0.09 + 'px ' + fontFam;
      g.fillText(now.toLocaleDateString(undefined, { month: 'long' }) + '  ·  ' + timeStr, cx, cy + h / 2 - h * 0.1);
    } else if (f.id === 'pixel') {
      const txt = timeStr + (ampm ? ' ' + ampm : '');
      const s = Math.max(2, Math.floor(Math.min(W * 0.9 / pixWidth(txt, 1, 1), H * 0.5 / 7)));
      const w = pixWidth(txt, s, s);
      g.save(); glowOn(g);
      drawPix(g, txt, cx - w / 2 + s * 0.12, cy - 3.5 * s + s * 0.12, s, 'rgba(0,0,0,.35)', s);
      drawPix(g, txt, cx - w / 2, cy - 3.5 * s, s, col.fg, s);
      g.restore();
    } else if (f.id === 'typo') {
      const big = hs;
      g.fillStyle = col.fg; g.save(); glowOn(g);
      const s1 = fit(big, H * 0.62, '900', FONT_STACK.display);
      g.fillText(big, cx, cy - H * 0.14);
      g.globalAlpha = 0.92; g.fillStyle = col.dim;
      fit(ms, H * 0.5, '900', FONT_STACK.display);
      g.fillText(ms, cx, cy + H * 0.24);
      g.restore();
      if (showSec || ampm) { g.fillStyle = col.text; g.font = '600 ' + unit * 0.05 + 'px ' + fontFam; g.textAlign = 'right'; g.fillText((showSec ? ss : '') + (ampm ? ' ' + ampm : ''), W * 0.95, H * 0.08); }
    } else if (f.id === 'tower') {
      const parts = [hs, ms].concat(showSec ? [ss] : []);
      const rh = Math.min(H * 0.86 / parts.length, W * 0.5);
      parts.forEach((p, i) => {
        const y = cy + (i - (parts.length - 1) / 2) * rh;
        g.fillStyle = i === 0 ? col.fg : i === 1 ? col.dim : col.text;
        g.save(); glowOn(g); fit(p, rh * 0.92, '800'); g.fillText(p, cx, y); g.restore();
      });
    } else if (f.id === 'brass') {
      const txt = timeStr;
      const size = fit(txt, unit * 0.3, '700', FONT_STACK.serif);
      const w = Math.min(W * 0.94, g.measureText(txt).width + size * 0.8), h = size * 1.6;
      const grd = g.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
      grd.addColorStop(0, '#e6c77a'); grd.addColorStop(0.3, '#b8923f'); grd.addColorStop(0.5, '#f3dfa0'); grd.addColorStop(0.7, '#9c7a2e'); grd.addColorStop(1, '#d8b45c');
      g.fillStyle = grd; g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, size * 0.12); g.fill();
      g.strokeStyle = 'rgba(60,40,10,.5)'; g.lineWidth = 2; g.stroke();
      g.save(); g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, size * 0.12); g.clip();
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1;
      for (let yy = cy - h / 2; yy < cy + h / 2; yy += 3) { g.beginPath(); g.moveTo(cx - w / 2, yy); g.lineTo(cx + w / 2, yy + 1); g.stroke(); }
      g.restore();
      g.fillStyle = '#3a2a0c'; g.font = '700 ' + size + 'px ' + FONT_STACK.serif; g.fillText(txt, cx + 1, cy + 2);
      g.fillStyle = '#4a3510'; g.fillText(txt, cx, cy);
      // screws
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { g.fillStyle = '#6e531c'; g.beginPath(); g.arc(cx + sx * (w / 2 - size * 0.18), cy + sy * (h / 2 - size * 0.18), size * 0.05, 0, TAU); g.fill(); });
      if (ampm) { g.fillStyle = '#3a2a0c'; g.font = '700 ' + size * 0.2 + 'px ' + fontFam; g.textAlign = 'right'; g.fillText(ampm, cx + w / 2 - size * 0.3, cy - h / 2 + size * 0.22); }
    }
    if (disp.timer && disp.caption) {
      g.fillStyle = col.dim; g.font = '600 ' + unit * 0.045 + 'px ' + fontFam; g.textAlign = 'center';
      g.fillText(disp.caption, cx, H - unit * 0.05);
    }
    g.restore();
  }
  function shadeSafe(c, amt) { return /^#[0-9a-f]{6}$/i.test(c) ? shade(c, amt) : c; }

  function wordTime(h, m, timer) {
    const N = ['TWELVE', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN'];
    const M = { 5: 'FIVE', 10: 'TEN', 15: 'QUARTER', 20: 'TWENTY', 25: 'TWENTY FIVE', 30: 'HALF' };
    if (timer) return ['TIMER', pad(h) + ' : ' + pad(m)];
    const r = Math.round(m / 5) * 5;
    const hh = h % 12;
    if (r === 0 || r === 60) return ['IT IS', N[(hh + (r === 60 ? 1 : 0)) % 12], "O'CLOCK"];
    if (r <= 30) return ['IT IS', M[r], r === 15 || r === 30 ? 'PAST' : 'PAST', N[hh]].filter((w, i, a) => !(w === 'PAST' && a[i - 1] === 'PAST'));
    return ['IT IS', M[60 - r], 'TO', N[(hh + 1) % 12]];
  }

  /* ---------------- overlays ---------------- */
  let battery = null;
  if (navigator.getBattery) navigator.getBattery().then((b) => { battery = b; }).catch(() => {});
  function weekNumber(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 86400000 + 1) / 7); }
  function moonPhase(d) {
    const syn = 29.530588853;
    const ref = Date.UTC(2000, 0, 6, 18, 14);
    const age = (((d.getTime() - ref) / 86400000) % syn + syn) % syn;
    const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
    const icons = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
    const i = Math.floor(((age / syn) * 8 + 0.5) % 8);
    return icons[i] + ' ' + names[i];
  }
  const pomo = { running: false, endAt: 0, remaining: 0, phase: 'focus' };
  function pomoLen(p) { return (p === 'focus' ? X.pomoFocus : X.pomoBreak) * 60000; }
  function pomoLeft() { return pomo.running ? Math.max(0, pomo.endAt - Date.now()) : (pomo.remaining || pomoLen(pomo.phase)); }
  function pomoTick() {
    if (pomo.running && Date.now() >= pomo.endAt) {
      pomo.phase = pomo.phase === 'focus' ? 'break' : 'focus';
      pomo.endAt = Date.now() + pomoLen(pomo.phase); pomo.remaining = pomoLen(pomo.phase);
      playChime();
      C.toast(pomo.phase === 'focus' ? 'Focus block started' : 'Break started');
    }
  }
  let lastOvKey = '';
  function renderOverlays() {
    const now = new Date();
    const top = [], bot = [];
    if (X.week) top.push('Week ' + weekNumber(now));
    if (X.moon) top.push(moonPhase(now));
    if (X.battery && battery) top.push((battery.charging ? '⚡ ' : '🔋 ') + Math.round(battery.level * 100) + '%');
    if (X.event && X.eventAt) {
      const t = new Date(X.eventAt).getTime();
      if (isFinite(t)) { const diff = t - Date.now(); const days = Math.floor(Math.abs(diff) / 86400000), hrs = Math.floor(Math.abs(diff) / 3600000) % 24; top.push((X.eventName || 'Event') + ': ' + (diff >= 0 ? days + 'd ' + hrs + 'h to go' : 'started ' + days + 'd ago')); }
    }
    if (X.pomo) {
      pomoTick();
      const l = Math.ceil(pomoLeft() / 1000);
      bot.push({ cls: 'pomo', text: (pomo.phase === 'focus' ? 'Focus ' : 'Break ') + Math.floor(l / 60) + ':' + pad(l % 60) + (pomo.running ? '' : ' · paused') });
    }
    if (X.quote) { const start = new Date(now.getFullYear(), 0, 0); const doy = Math.floor((now - start) / 86400000); bot.push({ cls: 'quote', text: '“' + QUOTES[doy % QUOTES.length] + '”' }); }
    const key = top.join('|') + '#' + bot.map((b) => b.text).join('|');
    if (key === lastOvKey) return;
    lastOvKey = key;
    ovTop.innerHTML = top.length ? '<div class="xp-ov">' + top.map(esc).join(' · ') + '</div>' : '';
    ovBottom.innerHTML = bot.map((b) => '<div class="xp-ov ' + b.cls + '">' + esc(b.text) + '</div>').join('');
  }

  /* ---------------- photo backdrop ---------------- */
  const DB = {
    open() { return new Promise((res, rej) => { const r = indexedDB.open('flipglow-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
    async get(k) { try { const db = await this.open(); return await new Promise((res) => { const t = db.transaction('kv').objectStore('kv').get(k); t.onsuccess = () => res(t.result); t.onerror = () => res(null); }); } catch (e) { return null; } },
    async set(k, v) { try { const db = await this.open(); db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) {} },
    async del(k) { try { const db = await this.open(); db.transaction('kv', 'readwrite').objectStore('kv').delete(k); } catch (e) {} },
  };
  function showPhoto(url) {
    if (url) { photo.style.backgroundImage = 'url("' + url + '")'; photo.hidden = false; photoShade.hidden = false; photoShade.style.background = 'rgba(0,0,0,' + (X.photoDim / 100) + ')'; document.body.classList.add('xp-photo'); }
    else { photo.hidden = true; photoShade.hidden = true; photo.style.backgroundImage = ''; document.body.classList.remove('xp-photo'); }
  }
  DB.get('photo').then((u) => { if (u) showPhoto(u); });

  /* ---------------- pixel orbit ---------------- */
  let orbitT = 0, orbitA = 0;
  setInterval(() => {
    if (!X.orbit) return;
    orbitA += Math.PI / 4;
    shift.style.transform = 'translate(' + (Math.cos(orbitA) * 6).toFixed(1) + 'px,' + (Math.sin(orbitA) * 6).toFixed(1) + 'px)';
  }, 1000);
  // adjustable interval for classic shift: re-trigger by toggling nothing; original uses fixed timer, so emulate extra orbit only.

  /* ---------------- playlist ---------------- */
  let plIdx = 0, plNext = 0;
  function playlistTick() {
    if (!X.playlistOn || !X.playlist.length) { plNext = 0; return; }
    if (!plNext) plNext = Date.now() + X.playlistMin * 60000;
    if (Date.now() >= plNext) { plNext = Date.now() + X.playlistMin * 60000; plIdx = (plIdx + 1) % X.playlist.length; applyLook(X.playlist[plIdx], { force: true }); }
  }

  /* ---------------- audio: extra beds, chimes, ticks ---------------- */
  const XA = {
    ctx: null, master: null, nodes: [], timers: [], kind: '',
    ensure() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return true; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = (S.volume || 60) / 100; this.master.connect(this.ctx.destination);
      const sr = this.ctx.sampleRate;
      this.white = this.ctx.createBuffer(1, sr * 3, sr); const w = this.white.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
      this.brown = this.ctx.createBuffer(1, sr * 4, sr); const b = this.brown.getChannelData(0); let last = 0; for (let i = 0; i < b.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
      return true;
    },
    src(buf) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); this.nodes.push(s); return s; },
    filt(type, f, q) { const x = this.ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; return x; },
    gain(v) { const x = this.ctx.createGain(); x.gain.value = v; return x; },
    later(fn, ms) { this.timers.push(setTimeout(fn, ms)); },
    stop() { this.timers.forEach(clearTimeout); this.timers = []; this.nodes.forEach((n) => { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); this.nodes = []; this.kind = ''; },
    start(kind) {
      this.stop();
      if (!kind || !this.ensure()) return;
      this.kind = kind;
      const c = this.ctx, out = this.master, self = this;
      const noise = (buf, type, f, v, q) => { const s = this.src(buf); const fl = this.filt(type, f, q); const gg = this.gain(v); s.connect(fl).connect(gg).connect(out); return gg; };
      const tone = (f, v, type = 'sine') => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; const gg = this.gain(v); o.connect(gg).connect(out); o.start(); this.nodes.push(o); return gg; };
      const blip = (f, v, d, type = 'sine') => { const t = c.currentTime; const o = c.createOscillator(); o.type = type; o.frequency.value = f; const gg = c.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(v, t + 0.005); gg.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(gg).connect(out); o.start(t); o.stop(t + d + 0.02); };
      if (kind === 'ocean') { const gg = noise(this.brown, 'lowpass', 600, 0.5); const l = c.createOscillator(); l.frequency.value = 0.08; const lg = this.gain(0.4); l.connect(lg).connect(gg.gain); l.start(); this.nodes.push(l); }
      else if (kind === 'stream') { noise(this.white, 'bandpass', 1800, 0.25, 0.6); noise(this.brown, 'lowpass', 500, 0.5); const bub = () => { if (self.kind !== kind) return; blip(600 + Math.random() * 900, 0.05, 0.08); self.later(bub, 80 + Math.random() * 300); }; bub(); }
      else if (kind === 'cafe') { noise(this.brown, 'lowpass', 700, 0.45); const mur = noise(this.white, 'bandpass', 500, 0.08, 1.2); const l = c.createOscillator(); l.frequency.value = 0.3; const lg = this.gain(0.05); l.connect(lg).connect(mur.gain); l.start(); this.nodes.push(l); const clink = () => { if (self.kind !== kind) return; if (Math.random() < 0.5) blip(2400 + Math.random() * 1500, 0.04, 0.25); self.later(clink, 1500 + Math.random() * 4000); }; clink(); }
      else if (kind === 'night') { noise(this.brown, 'lowpass', 300, 0.25); const cr = () => { if (self.kind !== kind) return; for (let i = 0; i < 3; i++) self.later(() => blip(4200 + Math.random() * 400, 0.03, 0.03, 'triangle'), i * 60); self.later(cr, 250 + Math.random() * 500); }; cr(); }
      else if (kind === 'vinyl') { noise(this.brown, 'lowpass', 900, 0.25); const pop = () => { if (self.kind !== kind) return; if (Math.random() < 0.6) blip(1500 + Math.random() * 3000, 0.02 + Math.random() * 0.05, 0.015, 'square'); self.later(pop, 40 + Math.random() * 260); }; pop(); }
      else if (kind === 'train') { noise(this.brown, 'lowpass', 350, 0.4); let beat = 0; const cl = () => { if (self.kind !== kind) return; blip(beat % 4 < 2 ? 90 : 110, 0.35, 0.09, 'triangle'); beat++; self.later(cl, 420); }; cl(); }
      else if (kind === 'keys') { const k = () => { if (self.kind !== kind) return; if (Math.random() < 0.85) blip(1800 + Math.random() * 1200, 0.06, 0.025, 'square'); self.later(k, 70 + Math.random() * 220); }; k(); }
      else if (kind === 'fan') { noise(this.brown, 'lowpass', 500, 0.6); const s = noise(this.white, 'bandpass', 300, 0.08, 2); const l = c.createOscillator(); l.frequency.value = 22; const lg = this.gain(0.05); l.connect(lg).connect(s.gain); l.start(); this.nodes.push(l); }
      else if (kind === 'space') { [41.2, 41.7, 82.4, 123.5].forEach((f, i) => tone(f, i > 1 ? 0.05 : 0.12, i === 3 ? 'triangle' : 'sine')); noise(this.brown, 'lowpass', 160, 0.3); }
    },
    setVolume(v) { if (this.master) this.master.gain.setTargetAtTime(v / 100, this.ctx.currentTime, 0.05); },
  };
  function playChime(kind = X.chime) {
    if (!kind) { try { C.Audio.chime(); } catch (e) {} return; }
    if (!XA.ensure()) return;
    const c = XA.ctx, t0 = c.currentTime;
    const note = (f, t, d, v, type = 'sine', mult = []) => {
      [[1, 1]].concat(mult).forEach(([m, mv]) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f * m; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * mv, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d / Math.sqrt(m)); o.connect(g).connect(XA.master); o.start(t); o.stop(t + d + 0.1); });
    };
    if (kind === 'wood') { note(820, t0, 0.12, 0.4, 'triangle'); note(700, t0 + 0.16, 0.12, 0.4, 'triangle'); }
    else if (kind === 'glass') { note(1568, t0, 1.8, 0.25, 'sine', [[2.7, 0.2]]); }
    else if (kind === 'chime3') { [523, 659, 784].forEach((f, i) => note(f, t0 + i * 0.3, 2.4, 0.22, 'sine', [[2.76, 0.15]])); }
    else if (kind === 'harp') { [523, 587, 659, 784, 880].forEach((f, i) => note(f, t0 + i * 0.12, 1.6, 0.18, 'triangle')); }
    else if (kind === 'gong') { note(110, t0, 4, 0.35, 'sine', [[2.4, 0.3], [3.9, 0.15]]); }
  }
  function playTick() {
    const style = X.tick === 'auto' ? (['flip', 'retro', 'leaf'].includes(currentFace()) ? 'click' : 'tock') : X.tick;
    if (style === 'none' || !XA.ensure()) return;
    const c = XA.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    if (style === 'click') { o.type = 'square'; o.frequency.value = 1800; } else if (style === 'beep') { o.type = 'sine'; o.frequency.value = 1200; } else { o.type = 'triangle'; o.frequency.value = 600; }
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (style === 'beep' ? 0.08 : 0.03));
    o.connect(g).connect(XA.master); o.start(t); o.stop(t + 0.1);
  }
  let lastTickSec = -1, lastHour = -1;
  function audioTick() {
    const d = new Date();
    if (X.sound && d.getSeconds() !== lastTickSec && ['tick'].includes(X.sound)) {}
    if (X.tick !== 'auto' && X.tick !== 'none' && d.getSeconds() !== lastTickSec) playTick();
    lastTickSec = d.getSeconds();
    if (S.hourly && d.getMinutes() === 0 && d.getHours() !== lastHour && d.getSeconds() < 2) { lastHour = d.getHours(); if (X.chime) playChime(); }
  }
  // selecting an original sound stops expansion sound
  $('#soundGrid').addEventListener('click', (e) => { if (e.target.closest('.sound-card')) { X.sound = ''; XA.stop(); saveX(); setTimeout(renderStudio, 0); } }, true);
  const volInput = $('#optVolume'); if (volInput) volInput.addEventListener('input', () => XA.setVolume(+volInput.value));
  const resume = () => { if (X.sound) XA.start(X.sound); };
  document.addEventListener('pointerdown', resume, { once: true });

  /* ---------------- presets (40) ---------------- */
  const PRESETS = [];
  {
    const combos = [
      ['flip', 'obsidian', 'matte'], ['flip', 'copper', 'wood'], ['flip', 'paper', 'paper'], ['flip', 'gold', 'brass'], ['flip', 'diner', 'metal'],
      ['nixie', 'emberglow', 'metal'], ['nixie', 'obsidian', 'matte'], ['nixie', 'cassette', 'wood'],
      ['vfd', 'terminal', 'glass'], ['vfd', 'deepsea', 'glass'], ['lcd', 'newsprint', 'paper'], ['lcd', 'mint', 'paper'],
      ['word', 'lavender', 'matte'], ['word', 'sakura', 'paper'], ['word', 'blueprint', 'matte'],
      ['analog', 'arctic', 'metal'], ['analog', 'kraft', 'paper'], ['digital', 'slate', 'matte'], ['digital', 'neoncyan', 'glass'],
      ['neon', 'neonpink', 'glass'], ['neon', 'synthwave', 'glass'], ['neon', 'violet', 'matte'],
      ['binary', 'terminal', 'matte'], ['matrix', 'neonlime', 'matte'], ['matrix', 'ocean', 'glass'],
      ['sundial', 'desert', 'brass'], ['sundial', 'summer', 'paper'], ['orbital', 'aurora', 'glass'], ['orbital', 'deepsea', 'metal'],
      ['pixel', 'synthwave', 'matte'], ['pixel', 'spring', 'matte'], ['terminal', 'terminal', 'matte'],
      ['morse', 'slate', 'metal'], ['leaf', 'autumn', 'paper'], ['leaf', 'winter', 'paper'],
      ['typo', 'rose', 'matte'], ['typo', 'gold', 'matte'], ['tower', 'forest', 'wood'], ['brass', 'copper', 'brass'], ['retro', 'diner', 'metal'],
    ];
    combos.forEach((c, i) => PRESETS.push({ id: 'p' + i, name: (faceById(c[0]) || {}).name + ' · ' + ((themeById(c[1]) || C.THEMES.find((t) => t.id === c[1]) || {}).name || c[1]), face: c[0], theme: c[1], material: c[2] }));
  }
  const FRIEND = [
    { id: 'fp1', name: 'Friend Comet Orbit', face: 'orbital', theme: 'friendcomet', material: 'glass', friend: true },
    { id: 'fp2', name: 'Friend Brass Sundial', face: 'sundial', theme: 'friendcomet', material: 'brass', friend: true },
    { id: 'fp3', name: 'Friend Pixel Tower', face: 'tower', theme: 'friendcomet', material: 'metal', friend: true },
  ];

  /* ---------------- render studio ---------------- */
  function tag(locked, kind) { return locked ? '<span class="xp-tag ' + kind + '">' + (kind === 'friend' ? 'FRIEND' : 'PRO') + '</span>' : ''; }
  function renderStudio() {
    const cf = currentFace(), ct = currentTheme();
    $('#xpFaceCount').textContent = '(' + FACES.length + ')';
    $('#xpFaces').innerHTML = FACES.map((f) => '<button class="xp-card' + (f.id === cf ? ' active' : '') + '" data-xpface="' + f.id + '"><span class="xp-prev">10:08</span><span class="xp-lbl">' + esc(f.name) + '</span>' + tag(faceLocked(f), 'pro') + '</button>').join('');
    const packs = ['Retro', 'Nature', 'Neon', 'Paper', 'Seasonal'];
    $('#xpThemeCount').textContent = '(' + (C.THEMES.length + THEMES.filter((t) => !t.friend).length) + ')';
    let html = '<div class="xp-pack">Classic</div><div class="xp-grid">' + C.THEMES.map((t) => '<button class="xp-card' + (!X.theme && S.theme === t.id ? ' active' : '') + '" data-xptheme="' + t.id + '"><span class="xp-swatch" style="background:linear-gradient(135deg,' + t.bg + ',' + t.card + ');border-bottom:3px solid ' + t.fg + '"></span><span class="xp-lbl">' + esc(t.name) + '</span>' + tag(!t.free && !isPro(), 'pro') + '</button>').join('') + '</div>';
    packs.forEach((p) => { html += '<div class="xp-pack">' + p + '</div><div class="xp-grid">' + THEMES.filter((t) => t.pack === p).map((t) => '<button class="xp-card' + (ct === t.id ? ' active' : '') + '" data-xptheme="' + t.id + '"><span class="xp-swatch" style="background:linear-gradient(135deg,' + t.bg + ',' + t.bg2 + ');border-bottom:3px solid ' + t.fg + '"></span><span class="xp-lbl">' + esc(t.name) + '</span>' + tag(themeLocked(t), 'pro') + '</button>').join('') + '</div>'; });
    $('#xpThemes').innerHTML = html;
    $('#xpMaterials').innerHTML = MATERIALS.map((m) => '<button data-xpmat="' + m.id + '" class="' + (X.material === m.id ? 'active' : '') + '">' + m.name + (m.free || isPro() ? '' : ' 🔒') + '</button>').join('');
    $('#xpFontCount').textContent = '(' + FONTS.length + ')';
    $('#xpFonts').innerHTML = FONTS.map((f) => '<button data-xpfont="' + f.id + '" class="' + ((X.font || S.font) === f.id ? 'active' : '') + '" style="font-family:' + FONT_STACK[f.id].replace(/"/g, "'") + '">' + f.name + (f.free || isPro() ? '' : ' 🔒') + '</button>').join('');
    const set = (id, v) => { const e = $(id); if (e && document.activeElement !== e) { if (e.type === 'checkbox') e.checked = !!v; else e.value = v; } };
    set('#xpGlow', X.glow); set('#xpGlowColor', X.glowColor); set('#xpGrain', X.grain); set('#xpScan', X.scan); set('#xpVignette', X.vignette); set('#xpReflect', X.reflection); set('#xpRadius', X.radius); set('#xpSpacing', X.spacing);
    set('#xpQuote', X.quote); set('#xpWeek', X.week); set('#xpMoon', X.moon); set('#xpBattery', X.battery); set('#xpEvent', X.event); set('#xpEventName', X.eventName); set('#xpEventAt', X.eventAt);
    set('#xpPomo', X.pomo); set('#xpPomoFocus', X.pomoFocus); set('#xpPomoBreak', X.pomoBreak); set('#xpPhotoDim', X.photoDim);
    set('#xpAutoTheme', X.autoTheme); set('#xpOrbit', X.orbit); set('#xpShiftSec', X.shiftSec);
    $('#xpPomoToggle').textContent = pomo.running ? 'Pause focus' : 'Start focus';
    $('#xpLookCount').textContent = X.looks.length + ' / 20 saved';
    $('#xpLooks').innerHTML = X.looks.map((l, i) => '<li><b>' + esc(l.name) + '</b><button data-loadlook="' + i + '" aria-label="Apply ' + esc(l.name) + '">▶</button><button data-dellook="' + i + '" aria-label="Delete ' + esc(l.name) + '">✕</button></li>').join('');
    const allThemes = C.THEMES.map((t) => ({ id: t.id, name: t.name })).concat(THEMES.filter((t) => !t.friend).map((t) => ({ id: t.id, name: t.name })));
    $('#xpAutoMap').innerHTML = ['dawn', 'day', 'dusk', 'night'].map((p) => '<label class="xp-row"><span>' + p[0].toUpperCase() + p.slice(1) + '</span><select data-automap="' + p + '">' + allThemes.map((t) => '<option value="' + t.id + '"' + (X.autoMap[p] === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select></label>').join('');
    // looks pane
    $('#xpPresetCount').textContent = '(' + PRESETS.length + ')';
    $('#xpPresets').innerHTML = PRESETS.map((p, i) => { const t = themeById(p.theme) || C.THEMES.find((x) => x.id === p.theme) || {}; return '<button class="xp-card" data-preset="' + i + '"><span class="xp-swatch" style="background:linear-gradient(135deg,' + (t.bg || '#111') + ',' + (t.card || '#333') + ');color:' + (t.fg || '#fff') + ';display:grid;place-items:center;font-weight:700">10:08</span><span class="xp-lbl">' + esc(p.name) + '</span></button>'; }).join('');
    $('#xpFriendState').textContent = fpOn() ? 'Friend Pack unlocked: 3 bonus looks.' : 'Locked. Invite a friend or redeem a friend code to unlock 3 bonus looks.';
    $('#xpFriend').innerHTML = FRIEND.map((p, i) => '<button class="xp-card" data-friend="' + i + '"><span class="xp-swatch" style="background:linear-gradient(135deg,#070a24,#1a2270);border-bottom:3px solid #9fd0ff"></span><span class="xp-lbl">' + esc(p.name) + '</span>' + (fpOn() ? '' : '<span class="xp-tag friend">FRIEND</span>') + '</button>').join('');
    set('#xpPlaylistOn', X.playlistOn); set('#xpPlaylistMin', X.playlistMin);
    $('#xpPlaylist').innerHTML = X.playlist.map((l, i) => '<li><b>' + (i + 1) + '. ' + esc(l.name) + '</b><button data-pldel="' + i + '" aria-label="Remove from playlist">✕</button></li>').join('') || '<li><b>Playlist is empty</b></li>';
    $('#xpShareCode').value = encodeLook(snapshotLook('Shared look'));
    const imported = X.looks.filter((l) => l.imported);
    $('#xpImported').innerHTML = imported.length ? '<li><b>' + imported.length + ' imported look' + (imported.length > 1 ? 's' : '') + ' saved as copies</b></li>' : '';
    // sounds
    const baseSounds = 5;
    $('#xpSoundCount').textContent = '(' + (baseSounds + SOUNDS.length) + ' beds)';
    $('#xpSounds').innerHTML = SOUNDS.map((s) => '<button class="xp-card' + (X.sound === s.id ? ' active' : '') + '" data-xpsound="' + s.id + '"><span class="xp-prev">' + s.ico + '</span><span class="xp-lbl">' + esc(s.name) + '</span>' + tag(!s.free && !isPro(), 'pro') + '</button>').join('');
    $('#xpChimes').innerHTML = CHIMES.map((c) => '<button data-xpchime="' + c.id + '" class="' + (X.chime === c.id ? 'active' : '') + '">' + c.name + '</button>').join('') + '<button data-xpchime="" class="' + (!X.chime ? 'active' : '') + '">Default</button>';
    $('#xpTicks').innerHTML = TICKS.map((c) => '<button data-xptick="' + c.id + '" class="' + (X.tick === c.id ? 'active' : '') + '">' + c.name + '</button>').join('');
  }

  /* ---------------- share codes ---------------- */
  function b64u(str) { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  function encodeLook(L) { const o = { v: 1, f: L.face, t: L.theme, o: L.font, m: L.material, g: L.glow, c: L.glowColor, r: L.grain, s: L.scan, n: L.vignette, e: L.reflection, d: L.radius, p: L.spacing }; return 'FG1.' + b64u(JSON.stringify(o)); }
  function decodeLook(code) {
    if (typeof code !== 'string') return null;
    code = code.trim();
    if (code.length > 1500) return null;
    let obj = null;
    try {
      if (code.startsWith('FG1.')) obj = JSON.parse(unb64u(code.slice(4)));
      else obj = JSON.parse(code);
    } catch (e) { return null; }
    if (!obj || typeof obj !== 'object') return null;
    if (obj.f !== undefined || obj.face !== undefined) {
      const L = { face: String(obj.f ?? obj.face ?? ''), theme: String(obj.t ?? obj.theme ?? ''), font: String(obj.o ?? obj.font ?? ''), material: String(obj.m ?? obj.material ?? 'matte') };
      if (!faceById(L.face)) return null;
      if (L.theme && !themeById(L.theme) && !C.THEMES.some((t) => t.id === L.theme)) return null;
      if (!MATERIALS.some((m) => m.id === L.material)) L.material = 'matte';
      if (L.font && !FONTS.some((f) => f.id === L.font)) L.font = '';
      const num = (v, d, a, b) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d);
      L.glow = num(obj.g ?? obj.glow, 0, 0, 100); L.grain = num(obj.r ?? obj.grain, 0, 0, 100); L.scan = num(obj.s ?? obj.scan, 0, 0, 100);
      L.vignette = num(obj.n ?? obj.vignette, 0, 0, 100); L.reflection = num(obj.e ?? obj.reflection, 0, 0, 100); L.radius = num(obj.d ?? obj.radius, 8, 0, 40); L.spacing = num(obj.p ?? obj.spacing, 0, 0, 40);
      const gc = obj.c ?? obj.glowColor; L.glowColor = typeof gc === 'string' && /^#[0-9a-f]{6}$/i.test(gc) ? gc : '#ffb547';
      return L;
    }
    return null;
  }
  function importLookCopy(L, label) {
    if (X.looks.length >= 20) X.looks.shift();
    const copy = { ...L, name: (label || 'Friend look') + ' (copy ' + (X.looks.filter((l) => l.imported).length + 1) + ')', imported: true };
    X.looks.push(copy);
    saveX();
    applyLook(L, { force: true });
    renderStudio();
    return true;
  }

  /* ---------------- events ---------------- */
  studioPane.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.xpface) setFace(b.dataset.xpface);
    else if (b.dataset.xptheme) setTheme(b.dataset.xptheme);
    else if (b.dataset.xpmat) { const m = MATERIALS.find((x) => x.id === b.dataset.xpmat); if (!m.free && !isPro()) window.JonidgeMonetization.showPaywall(m.name + ' is a Pro material. Previewing it now.'); X.material = m.id; saveX(); applyStudio(); renderStudio(); }
    else if (b.dataset.xpfont) { const f = FONTS.find((x) => x.id === b.dataset.xpfont); if (!f.free && !isPro()) window.JonidgeMonetization.showPaywall(f.name + ' is a Pro font. Previewing it now.'); X.font = f.id; saveX(); applyStudio(); renderStudio(); }
    else if (b.dataset.loadlook !== undefined) { applyLook(X.looks[+b.dataset.loadlook]); C.toast('Look applied'); }
    else if (b.dataset.dellook !== undefined) { X.looks.splice(+b.dataset.dellook, 1); saveX(); renderStudio(); }
  });
  looksPane.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.preset !== undefined) { const p = PRESETS[+b.dataset.preset]; applyLook(p); C.toast('Look: ' + p.name); }
    else if (b.dataset.friend !== undefined) { if (!fpOn()) { C.toast('Friend Pack is locked. Invite a friend to unlock 3 bonus looks.'); return; } applyLook(FRIEND[+b.dataset.friend], { force: true }); }
    else if (b.dataset.pldel !== undefined) { X.playlist.splice(+b.dataset.pldel, 1); saveX(); renderStudio(); }
  });
  const bindRange = (id, key, after) => { $(id).addEventListener('input', (e) => { X[key] = e.target.type === 'checkbox' ? e.target.checked : (e.target.type === 'range' || e.target.type === 'number' ? +e.target.value : e.target.value); saveX(); if (after) after(); }); };
  ['Glow:glow', 'Grain:grain', 'Scan:scan', 'Vignette:vignette', 'Reflect:reflection', 'Radius:radius', 'Spacing:spacing'].forEach((s) => { const [id, k] = s.split(':'); bindRange('#xp' + id, k, applyStudio); });
  bindRange('#xpGlowColor', 'glowColor', applyStudio);
  ['Quote:quote', 'Week:week', 'Moon:moon', 'Battery:battery', 'Event:event', 'Pomo:pomo', 'Orbit:orbit'].forEach((s) => { const [id, k] = s.split(':'); bindRange('#xp' + id, k, () => { lastOvKey = ''; renderOverlays(); if (k === 'orbit' && !X.orbit) shift.style.transform = ''; }); });
  bindRange('#xpEventName', 'eventName', () => { lastOvKey = ''; });
  bindRange('#xpEventAt', 'eventAt', () => { lastOvKey = ''; });
  bindRange('#xpPomoFocus', 'pomoFocus'); bindRange('#xpPomoBreak', 'pomoBreak');
  bindRange('#xpShiftSec', 'shiftSec');
  bindRange('#xpAutoTheme', 'autoTheme', () => { lastPart = ''; autoThemeTick(); });
  bindRange('#xpPlaylistOn', 'playlistOn', () => { plNext = 0; });
  bindRange('#xpPlaylistMin', 'playlistMin', () => { plNext = 0; });
  $('#xpAutoMap').addEventListener('change', (e) => { const s = e.target.closest('select'); if (!s) return; X.autoMap[s.dataset.automap] = s.value; saveX(); lastPart = ''; autoThemeTick(); });
  $('#xpPhotoDim').addEventListener('input', (e) => { X.photoDim = +e.target.value; saveX(); photoShade.style.background = 'rgba(0,0,0,' + (X.photoDim / 100) + ')'; });
  $('#xpPhotoFile').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 1600, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL('image/jpeg', 0.82);
      URL.revokeObjectURL(url);
      DB.set('photo', data); showPhoto(data); C.toast('Photo backdrop set');
    };
    img.onerror = () => { URL.revokeObjectURL(url); C.toast('Could not read that image'); };
    img.src = url;
  });
  $('#xpPhotoClear').addEventListener('click', () => { DB.del('photo'); showPhoto(null); $('#xpPhotoFile').value = ''; C.toast('Photo backdrop removed'); });
  $('#xpPomoToggle').addEventListener('click', () => {
    if (pomo.running) { pomo.remaining = pomoLeft(); pomo.running = false; }
    else { pomo.endAt = Date.now() + (pomo.remaining || pomoLen(pomo.phase)); pomo.running = true; X.pomo = true; saveX(); }
    renderStudio(); lastOvKey = ''; renderOverlays();
  });
  $('#xpPomoReset').addEventListener('click', () => { pomo.running = false; pomo.phase = 'focus'; pomo.remaining = pomoLen('focus'); renderStudio(); lastOvKey = ''; renderOverlays(); });
  $('#xpSaveLook').addEventListener('click', () => {
    if (X.looks.length >= 20) { C.toast('You can save up to 20 custom looks'); return; }
    const L = snapshotLook('My look ' + (X.looks.length + 1));
    X.looks.push(L); saveX(); renderStudio(); C.toast('Look saved');
  });
  $('#xpPlaylistAdd').addEventListener('click', () => { X.playlist.push(snapshotLook((faceById(currentFace()) || {}).name || 'Look')); saveX(); renderStudio(); });
  $('#xpPlaylistPresets').addEventListener('click', () => { PRESETS.slice(0, 5).forEach((p) => X.playlist.push({ ...p })); saveX(); renderStudio(); });
  $('#xpCopyCode').addEventListener('click', async () => { const v = $('#xpShareCode').value; try { await navigator.clipboard.writeText(v); C.toast('Look code copied'); } catch (e) { $('#xpShareCode').select(); C.toast('Select and copy the code'); } });
  $('#xpImportBtn').addEventListener('click', () => { const L = decodeLook($('#xpImportCode').value); if (!L) { C.toast('That look code could not be read'); return; } importLookCopy(L, 'Imported look'); C.toast('Imported as a copy'); $('#xpImportCode').value = ''; });
  soundExtra.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.xpsound) {
      const s = SOUNDS.find((x) => x.id === b.dataset.xpsound);
      if (X.sound === s.id) { X.sound = ''; XA.stop(); }
      else { X.sound = s.id; if (S.sound !== 'off') { const off = $('.sound-card[data-sound="off"]'); if (off) off.click(); } XA.start(s.id); if (!s.free && !isPro()) window.JonidgeMonetization.showPaywall(s.name + ' is a Pro sound. Previewing it now.'); }
      saveX(); renderStudio();
    } else if (b.dataset.xpchime !== undefined) { X.chime = b.dataset.xpchime; saveX(); if (X.chime) playChime(); renderStudio(); }
    else if (b.dataset.xptick) { X.tick = b.dataset.xptick; saveX(); renderStudio(); }
  });
  $$('#segChime button').forEach((b) => b.addEventListener('click', () => { X.chime = ''; saveX(); setTimeout(renderStudio, 0); }));
  $$('#segFont button').forEach((b) => b.addEventListener('click', () => { X.font = ''; saveX(); setTimeout(() => { applyStudio(); renderStudio(); }, 0); }));

  if (window.JonidgeMonetization && window.JonidgeMonetization.onChange) window.JonidgeMonetization.onChange(() => { applyStudio(); renderStudio(); });

  /* ---------------- loop ---------------- */
  function frame() {
    try {
      if (X.theme && document.body.dataset.theme !== X.theme) applyStudio();
      autoThemeTick();
      playlistTick();
      renderFace();
      renderOverlays();
      audioTick();
      if (S.mode === 'world' && !faceCanvas.hidden) { faceCanvas.hidden = true; document.body.classList.remove('xp-newface'); }
      else if (S.mode !== 'world' && faceById(X.face) && faceById(X.face).xp && faceCanvas.hidden) { faceCanvas.hidden = false; document.body.classList.add('xp-newface'); }
    } catch (e) { if (!frame.failed) { frame.failed = true; console.error(e); } }
    requestAnimationFrame(frame);
  }

  /* ---------------- share adapter ---------------- */
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: 'FlipGlow look: ' + ((faceById(currentFace()) || {}).name || 'Clock'), data: { t: 'preset', code: encodeLook(snapshotLook('Shared look')) } }),
    applyChallenge: (payload) => {
      try {
        let p = payload;
        if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { const L = decodeLook(p); return L ? importLookCopy(L, 'Friend look') : false; } }
        if (!p || typeof p !== 'object') return false;
        const d = p.data && typeof p.data === 'object' ? p.data : (p.d && typeof p.d === 'object' ? p.d : p);
        const code = d.code || p.code;
        const L = code ? decodeLook(code) : decodeLook(JSON.stringify(d));
        if (!L) return false;
        return importLookCopy(L, 'Friend look');
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND.map((f) => f.name),
    onFriendPackUnlocked: () => { renderStudio(); C.toast('Friend Pack unlocked: 3 bonus looks.'); },
  };
  window.FlipGlowStudio = {
    counts: () => ({ faces: FACES.length, themes: C.THEMES.length + THEMES.filter((t) => !t.friend).length, friendThemes: THEMES.filter((t) => t.friend).length, fonts: FONTS.length, materials: MATERIALS.length, sounds: 5 + SOUNDS.length, chimes: 3 + CHIMES.length, presets: PRESETS.length, quotes: QUOTES.length, friendPack: FRIEND.length }),
    faces: () => FACES.map((f) => f.id), setFace, setTheme, state: () => X,
  };

  applyStudio();
  renderStudio();
  requestAnimationFrame(frame);
})();
