/* Pinchshore app v2: screens, battle input, village, storms, dailies, shop. */
(function () {
  'use strict';
  var D = window.CCData, E = window.CCEngine, M = window.CCMeta, R = window.Render, Sfx = window.Sfx;
  var $ = function (q) { return document.querySelector(q); }, $$ = function (q) { return Array.prototype.slice.call(document.querySelectorAll(q)); };
  var save = M.load(), s = null, screen = 'title', prevScreen = 'title';
  var busy = false, drag = null, FAST = false, extraUsed = false, idleT = 0;
  // speedMul < 1 = fast-forward (tap during a turn). paused = the pause menu is open: turn steps wait for Resume.
  // battleId changes whenever a battle starts or is left, so a turn still running from the old battle just stops.
  var speedMul = 1, paused = false, pauseWaiters = [], battleId = 0;
  var tutStep = 0, replay = null, pendingOpp = null, worldTab = 0;
  var vSel = null, vTool = null, vMoveFrom = null;
  var SCREENS = ['title', 'map', 'village', 'raid', 'shop', 'pass', 'cards', 'quests'];

  var bootEvents = M.tickDailies(save);
  M.save(save);

  // ---- cloud save (iCloud KV / Play Games Saved Games); inert unless CCBrand.flags.cloudSave is true ----
  var CS = window.CCCloudSave;
  function cloudOn() { return !!CS && CS.active(); }
  if (CS) {
    var csTest = null; try { csTest = window.__csAdapter || null; } catch (e) {}
    CS.init({
      enabled: !!(window.CCBrand && CCBrand.flags && CCBrand.flags.cloudSave) || !!csTest, adapter: csTest || undefined,
      getSave: function () { return save; },
      setSave: function (next) { save = M.migrate(next); },
      persistLocal: function () { M.save(save); },
      toast: function (m) { toast(m, 2600); }
    });
  }
  function cloudSync(why) {
    if (!cloudOn()) return Promise.resolve(null);
    return CS.sync(why).then(function (r) { if (r && r.merged) afterCloudMerge(); return r; });
  }
  function afterCloudMerge() {
    Sfx.set('sound', save.sound); Sfx.set('music', save.music); soundLabels(); updateWallet();
    if (screen !== 'game' && SCREENS.indexOf(screen) >= 0) show(screen); // the battle keeps going; menus refresh
  }
  function cloudNotify(reason) { if (cloudOn()) CS.notify(reason); }

  // ---- invite a friend (optional; inert unless CCBrand.flags.referrals is 'local' or 'on') ----
  var Ref = window.CCReferrals;
  (function initReferrals() {
    if (!Ref) return;
    var B = window.CCBrand || {}, rc = B.referrals || {}, mode = (B.flags && B.flags.referrals) || 'off';
    try { if (mode === 'off' && localStorage.getItem('pinchshore-referrals-mode') === 'local') mode = 'local'; } catch (e) {} // preview only: can never switch the network on
    Ref.init({
      mode: mode, name: B.NAME, gameId: rc.gameId || B.SLUG, slug: B.SLUG, packageName: B.APP_ID, iosAppStoreId: rc.iosAppStoreId,
      currencyName: rc.currencyName, rewardA: rc.rewardA, rewardB: rc.rewardB, cap: rc.cap, playUnitName: rc.playUnitName,
      qualifyUnits: rc.qualifyUnits, bonusUnits: rc.bonusUnits, qualifyDays: rc.qualifyDays, bonusDays: rc.bonusDays,
      linkBase: rc.linkBase, firebase: rc.firebase
    });
  })();
  function refOn() { return !!Ref && Ref.enabled(); }

  function persist() { M.save(save); if (M.RaidAPI && M.RaidAPI.syncVillage) M.RaidAPI.syncVillage(save); cloudNotify('change'); }
  function wait(ms) {
    var id = battleId;
    return new Promise(function (r) {
      setTimeout(function () {
        if (id !== battleId) return; // battle was left/restarted: drop the rest of the old turn
        if (paused) pauseWaiters.push(function () { if (id === battleId) r(); }); else r();
      }, FAST ? 0 : ms * speedMul);
    });
  }
  function setPaused(p) {
    paused = !!p;
    if (!paused) { var w = pauseWaiters; pauseWaiters = []; w.forEach(function (f) { f(); }); }
  }
  function setSpeed(m) { speedMul = m; R.speed = m; }
  function toast(msg, ms) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove('on'); }, ms || 2200); }
  function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function fmt(n) { n = Math.round(n * 10) / 10; return String(n); }
  function whole(n) { return String(Math.max(1, Math.round(n))); } // damage numbers on screen are whole (0.7 shows as 1)
  function dmgSum(key, v, prefix) { return { key: key, value: v, fmt: function (t) { return (prefix || '-') + whole(t); } }; }
  function walletHTML() {
    return '<span class="chip sand"><i class="ico-sand"></i><b class="w-sand">0</b></span>' +
      '<span class="chip pearls"><i class="ico-pearl"></i><b class="w-pearls">0</b></span>' +
      '<span class="chip gems"><i class="ico-gem"></i><b class="w-gems">0</b></span>';
  }
  $$('[data-wallet]').forEach(function (el) { el.innerHTML = walletHTML(); });
  function updateWallet() {
    $$('.w-sand').forEach(function (e) { e.textContent = save.sand; });
    $$('.w-pearls').forEach(function (e) { e.textContent = save.pearls; });
    $$('.w-gems').forEach(function (e) { e.textContent = save.gems || 0; });
    var need = M.xpFor(save.level), prev = save.level > 1 ? M.xpFor(save.level - 1) : 0;
    var pct = Math.max(0, Math.min(100, (save.xp - prev) / Math.max(1, need - prev) * 100));
    var chip = $('#t-player');
    if (chip) {
      var lg = M.league(save.trophies);
      var nm = save.name || 'Captain';
      chip.innerHTML = '<span class="lv">Lv ' + save.level + '</span><span class="who">' + nm + '</span><span class="xp"><i style="width:' + pct + '%"></i></span><span class="cups-mini">\uD83C\uDF0A ' + (save.trophies || 0) + '</span>';
      chip.title = lg.name;
      chip.onclick = function () { openNamePicker(true); };
    }
  }

  function openNamePicker(force) {
    if (!force && save.name) return;
    var cur = save.name || '';
    var sugs = (M.NAME_SUGGESTIONS || []).map(function (n) {
      return '<button type="button" class="name-sug" data-nm="' + n + '">' + n + '</button>';
    }).join('');
    modal('<h2>Your captain name</h2><p class="info">Other captains will see this when they visit your beach.</p>' +
      '<input id="nm-in" maxlength="18" placeholder="e.g. Captain Shuck" value="' + cur.replace(/"/g, '&quot;') + '">' +
      '<div class="name-sugs">' + sugs + '</div>' +
      '<p class="err" id="nm-err" hidden></p>' +
      '<div class="btns"><button class="btn big orange" id="nm-ok">That\u2019s me</button>' +
      (save.name ? '<button class="btn small ghost" id="m-close">Cancel</button>' : '') + '</div>');
    var inp = $('#nm-in');
    if (inp) setTimeout(function () { inp.focus(); }, 50);
    $$('.name-sug').forEach(function (b) {
      b.onclick = function () { if (inp) inp.value = b.getAttribute('data-nm'); };
    });
    $('#nm-ok').onclick = function () {
      var err = M.setName(save, inp ? inp.value : '');
      if (err) { var e = $('#nm-err'); if (e) { e.hidden = false; e.textContent = err; } return; }
      persist(); closeModal(); updateWallet();
      if (M.RaidAPI && M.RaidAPI.syncVillage) M.RaidAPI.syncVillage(save, true);
      toast('Welcome, ' + save.name + '!');
    };
    if ($('#m-close')) $('#m-close').onclick = closeModal;
  }

  // ---------- invite a friend ----------
  function refGrant(g) { M.grant(save, { pearls: g.amount }, 'invite'); persist(); updateWallet(); }
  function refSync() {
    if (!refOn()) return;
    Ref.sync(refGrant).then(function () {
      Ref.takeNotices().forEach(function (n, i) {
        setTimeout(function () { Sfx.play('coin'); toast(Ref.noticeText(n.kind, n.amount), 4500); }, i * 4800);
      });
    }).catch(function () {});
  }
  var REF_ERR = {
    invalid: 'That code doesn\u2019t look right. Please check it and try again.',
    self: 'That\u2019s your own code. Share it with a friend instead!',
    already: 'You\u2019ve already entered a friend\u2019s code.',
    rate_limited: 'Too many tries today. Please try again tomorrow.'
  };
  function openCodePrompt(done) {
    if (!refOn()) { if (done) done(); return; }
    var pre = Ref.status().pendingCode;
    Ref.markPrompted();
    modal('<h2>Have a friend\u2019s code?</h2><p class="info">If a friend invited you, enter their code. It\u2019s completely optional, and you can skip it.</p>' +
      '<input id="inv-in" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="AB3K9Q" value="' + pre + '">' +
      '<p class="err" id="inv-err" hidden></p>' +
      '<div class="btns"><button class="btn big orange" id="inv-ok">' + (pre ? 'Confirm' : 'Use code') + '</button>' +
      '<div class="row"><button class="btn small blue" id="inv-paste">Paste</button><button class="btn small ghost" id="inv-skip">Not now</button></div></div>');
    var inp = $('#inv-in');
    $('#inv-ok').onclick = function () {
      var r = Ref.applyCode(inp.value);
      if (!r.ok) { var e = $('#inv-err'); e.hidden = false; e.textContent = REF_ERR[r.reason] || 'That code can\u2019t be used right now.'; return; }
      closeModal(); toast('Code saved. Happy storming!'); if (done) done();
    };
    $('#inv-paste').onclick = function () {
      if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (x) { inp.value = String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); }, function () { toast('Paste it into the box instead.'); });
      else toast('Paste it into the box instead.');
    };
    $('#inv-skip').onclick = function () { Ref.dismissPending(); closeModal(); if (done) done(); };
  }
  function openInvite() {
    if (!refOn()) return;
    var stt = Ref.status(), rc = Ref.config(), inv = stt.invitedBy;
    modal('<h2>Invite a friend</h2><p class="info">Share your code with someone you choose. Totally optional.</p>' +
      '<div class="invite-code" id="inv-code">' + stt.code + '</div>' +
      '<div class="btns"><button class="btn big orange" id="inv-share">Share</button>' +
      '<div class="row"><button class="btn small blue" id="inv-copy">Copy code</button>' +
      (inv ? '' : '<button class="btn small ghost" id="inv-have">Have a friend\u2019s code?</button>') + '</div></div>' +
      '<p class="invite-prog" id="inv-prog">' + stt.successfulInvites + ' of ' + stt.cap + ' invites used</p>' +
      '<ol class="invite-how"><li>Your friend opens ' + rc.name + ' and enters your code (or uses your link).</li>' +
      '<li>When they have played a few storms, you earn ' + rc.rewardA + ' ' + rc.currencyName + '.</li>' +
      '<li>If they keep playing, you earn ' + rc.rewardB + ' more. Up to ' + rc.cap + ' friends.</li></ol>' +
      '<p class="invite-note">' + (stt.waiting ? 'We\u2019ll add your invite reward when you\u2019re back online.' : 'You never need to invite anyone, or enter a code, to play.') + '</p>' +
      (inv ? '<p class="invite-note">You entered a friend\u2019s code: <b>' + inv.code + '</b></p>' : '') +
      '<div class="btns"><button class="btn small ghost" id="m-close">Close</button></div>');
    $('#m-close').onclick = closeModal;
    $('#inv-copy').onclick = function () { Ref.copyCode().then(function (r) { toast(r.ok ? 'Code copied!' : 'Could not copy. Long-press the code instead.'); }); };
    $('#inv-share').onclick = function () {
      Ref.share().then(function (r) {
        if (r.ok && r.method === 'copy') toast('Invite message copied. Paste it to a friend!');
        else if (!r.ok && r.reason !== 'cancelled') toast('Could not open the share sheet. Try Copy code.');
      });
    };
    if ($('#inv-have')) $('#inv-have').onclick = function () { openCodePrompt(null); };
    refSync();
  }
  if (refOn()) {
    $('#t-invite-row').hidden = false; $('#btn-invite').hidden = false;
    $('#t-invite').onclick = function () { Sfx.play('click'); openInvite(); };
    $('#btn-invite').onclick = function () { Sfx.play('click'); openInvite(); };
  }

  function show(name) {
    if (name === 'back') name = prevScreen === 'game' ? 'title' : prevScreen;
    if (name !== screen) prevScreen = screen;
    screen = name;
    SCREENS.forEach(function (n) { var el = $('#scr-' + n); if (el) el.hidden = n !== name; });
    $('#hud').hidden = name !== 'game';
    if (name !== 'game') { $('#coach').hidden = true; R.spotlight = null; }
    if (name === 'map') buildMap();
    if (name === 'village') buildVillage();
    if (name === 'raid') { buildRaid(); if (!save.name && M.RaidAPI && M.RaidAPI.mode === 'online') setTimeout(function () { openNamePicker(); }, 350); }
    if (name === 'shop') buildShop();
    if (name === 'pass') buildPass();
    if (name === 'cards') buildCards();
    if (name === 'quests') buildQuests();
    updateWallet();
  }
  document.addEventListener('click', function (e) {
    var go = e.target.closest('[data-go]'); if (!go) return;
    Sfx.play('click'); show(go.getAttribute('data-go'));
  });
  document.addEventListener('pointerdown', function () { Sfx.unlock(); }, { capture: true });
  function soundLabels() { $('#t-sound').textContent = 'Sound: ' + (save.sound ? 'on' : 'off'); $('#t-music').textContent = 'Music: ' + (save.music ? 'on' : 'off'); }
  $('#t-sound').onclick = function () { save.sound = !save.sound; Sfx.set('sound', save.sound); persist(); soundLabels(); };
  $('#t-music').onclick = function () { save.music = !save.music; Sfx.set('music', save.music); persist(); soundLabels(); };

  function modal(html, cls) { $('#modal').className = 'modal ' + (cls || ''); $('#modal').innerHTML = html; $('#modal-root').hidden = false; }
  function closeModal() { $('#modal-root').hidden = true; $('#modal').innerHTML = ''; }
  function starsHtml(n) { var h = ''; for (var i = 0; i < 3; i++) h += '<span class="' + (i < n ? '' : 'off') + '">\u2605</span>'; return h; }

  // ---------- campaign map ----------
  function buildMap() {
    var tabs = $('#world-tabs');
    tabs.innerHTML = D.WORLDS.map(function (w, i) {
      var open = save.unlocked >= w.from;
      return '<button class="' + (i === worldTab ? 'on' : '') + '" data-w="' + i + '"' + (open ? '' : ' disabled') + '>' + w.name + (open ? '' : ' \uD83D\uDD12') + '</button>';
    }).join('');
    $$('#world-tabs button').forEach(function (b) { b.onclick = function () { worldTab = +b.getAttribute('data-w'); buildMap(); }; });
    var Wd = D.WORLDS[worldTab] || D.WORLDS[0];
    var from = Wd.from, to = Wd.to, n = to - from + 1;
    var inner = $('#map-inner'), gap = 112, H = n * gap + 140;
    inner.style.height = H + 'px';
    var pts = [], html = '';
    for (var i = from; i <= to; i++) {
      var L = D.LEVELS[i], k = i - from;
      var y = H - 90 - k * gap, x = 50 + Math.sin(k * 1.15) * 28;
      pts.push([x, y]);
      var locked = i > save.unlocked, st = save.stars[i] || 0, cur = i === save.unlocked;
      html += '<button class="node' + (cur ? ' cur' : '') + (i === to ? ' boss' : '') + '" data-level="' + i + '" style="left:' + x + '%;top:' + y + 'px"' + (locked ? ' disabled' : '') + ' aria-label="Siege ' + (i + 1) + '">' +
        (locked ? '<svg viewBox="0 0 24 24" width="28" height="28"><rect x="5" y="11" width="14" height="10" rx="2" fill="#888"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="#888" stroke-width="2.5" fill="none"/></svg>' : (i + 1)) +
        ((cur || i === to || !locked) ? '<span class="nm">' + L.name + '</span>' : '') +
        (!locked ? '<span class="st">' + starsHtml(st) + '</span>' : '') + '</button>';
    }
    var W = Math.min(window.innerWidth, 480);
    inner.innerHTML = mapBeach(W, H, pts, worldTab) + html;
    $$('.node').forEach(function (b) { b.onclick = function () { Sfx.play('click'); intro(+b.getAttribute('data-level')); }; });
    var cur = $('.node.cur') || $('.node:not([disabled])');
    var sc = $('#map-scroll');
    requestAnimationFrame(function () { if (cur) sc.scrollTop = Math.max(0, parseFloat(cur.style.top) - sc.clientHeight / 2); });
  }
  // Painted-in-code beach for the campaign map: sea edge with foam on the left, wet sand, a sandy
  // footpath between the sieges, and shells, starfish, palms and pebbles scattered around.
  function mapBeach(W, H, pts, seed) {
    var rnd = (function (a) { return function () { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })(977 + seed * 131);
    var sea = 'M0 0 L' + (W * 0.1) + ' 0', foam = '', wet = '';
    for (var y = 0; y <= H; y += 40) {
      var xx = W * 0.085 + Math.sin(y / 70) * W * 0.025 + Math.sin(y / 23) * 4;
      sea += ' L' + xx.toFixed(1) + ' ' + y; foam += (y ? ' L' : 'M') + (xx + 3).toFixed(1) + ' ' + y; wet += (y ? ' L' : 'M') + (xx + 16).toFixed(1) + ' ' + y;
    }
    sea += ' L0 ' + H + ' Z';
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + (p[0] / 100 * W).toFixed(1) + ' ' + p[1]; }).join(' ');
    var deco = '';
    for (var i = 0; i < Math.round(H / 55); i++) {
      var x = W * (0.16 + rnd() * 0.8), yy = rnd() * H, r = rnd();
      var near = pts.some(function (p) { return Math.abs(p[0] / 100 * W - x) < 52 && Math.abs(p[1] - yy) < 52; });
      if (near) continue;
      if (r < 0.3) deco += '<g transform="translate(' + x.toFixed(0) + ' ' + yy.toFixed(0) + ') rotate(' + Math.round(rnd() * 360) + ')"><path d="M0 -9 L2.6 -3 9 -2.8 4 1.6 5.6 8 0 4.6 -5.6 8 -4 1.6 -9 -2.8 -2.6 -3Z" fill="#FF8A5B" stroke="#C8552B" stroke-width="1.2"/></g>';
      else if (r < 0.55) deco += '<g transform="translate(' + x.toFixed(0) + ' ' + yy.toFixed(0) + ') rotate(' + Math.round(rnd() * 60 - 30) + ')"><path d="M0 8 C-9 6 -10 -4 0 -8 C10 -4 9 6 0 8Z" fill="#FFF1DE" stroke="#D9A97A" stroke-width="1.2"/><path d="M0 7 L0 -6 M-3 6 L-5 -4 M3 6 L5 -4" stroke="#D9A97A" stroke-width="1"/></g>';
      else if (r < 0.7) deco += '<g transform="translate(' + x.toFixed(0) + ' ' + yy.toFixed(0) + ')"><path d="M0 0 Q4 -26 2 -46" stroke="#8D6E63" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#3FA34D"><path d="M2 -46 Q-18 -54 -28 -38 Q-14 -46 2 -44Z"/><path d="M2 -46 Q22 -56 30 -38 Q16 -46 2 -44Z"/><path d="M2 -46 Q-6 -66 -20 -64 Q-6 -58 2 -45Z"/><path d="M2 -46 Q12 -66 26 -62 Q12 -56 2 -45Z"/></g><ellipse cx="2" cy="2" rx="16" ry="4" fill="rgba(120,80,20,.18)"/></g>';
      else deco += '<g transform="translate(' + x.toFixed(0) + ' ' + yy.toFixed(0) + ')"><ellipse cx="0" cy="0" rx="5" ry="3.5" fill="#C9B79C"/><ellipse cx="9" cy="3" rx="3.5" ry="2.5" fill="#B5A386"/></g>';
    }
    return '<svg class="beach-bg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
      '<path d="' + wet + '" stroke="rgba(150,110,60,.18)" stroke-width="22" fill="none"/>' +
      '<path d="' + sea + '" fill="#4FC8E8"/>' +
      '<path d="' + foam + '" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".85"/>' + deco + '</svg>' +
      '<svg class="path" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
      '<path d="' + line + '" stroke="#D2A15E" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
      '<path d="' + line + '" stroke="#F8E6BC" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
      '<path d="' + line + '" stroke="rgba(160,110,50,.45)" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round" fill="none"/></svg>';
  }
  var NEWS = { pearl: ['Puffer', 'Pearls send Puffers that pop for a big blast.'], bomb: ['Pearl Bomb', 'Match in an L or T shape: a bomb hits three lanes.'], riptide: ['Riptide', 'Match 5 in a row: hits every lane and washes sand away.'] };
  function legendHtml(L) {
    var codes = {}; (L.lanes || []).forEach(function (l) { (l || '').split(/\s+/).forEach(function (t) { if (t) codes[t[0]] = 1; }); });
    return Object.keys(codes).sort(function (a, b) { return 'FWCKGT'.indexOf(a) - 'FWCKGT'.indexOf(b); }).map(function (c) {
      return '<div class="it' + (L.isNew === c ? ' new' : '') + '"><canvas width="108" height="108" data-b="' + D.BUILD[c].k + '"></canvas>' + D.BUILD[c].name + '</div>';
    }).join('');
  }
  function drawLegend() { $$('[data-b]').forEach(function (c) { var x = c.getContext('2d'); R.drawBuilding(x, c.getAttribute('data-b'), 54, c.getAttribute('data-b') === 'flag' ? 66 : 56, 84, 76, 0.5); }); }
  function intro(i) {
    var L = D.LEVELS[i], mv = L.moves + (save.up.harbour || 0), nw = NEWS[L.isNew];
    modal('<h2>Siege ' + (i + 1) + '</h2><p><b>' + L.name + '</b> &middot; ' + mv + ' moves</p>' +
      '<div class="legend">' + legendHtml(L) + '</div>' +
      (nw ? '<p class="tip"><b>New: ' + nw[0] + '!</b> ' + nw[1] + '</p>' : '') +
      '<p class="tip">' + L.tip + '</p>' +
      '<div class="btns"><button class="btn big orange" id="m-go">Storm!</button><button class="btn small ghost" id="m-close">Not now</button></div>');
    drawLegend();
    $('#m-go').onclick = function () { Sfx.play('click'); closeModal(); start(i); };
    $('#m-close').onclick = closeModal;
  }

  // ---------- village ----------
  var vCv = $('#village-canvas');
  function vResize() {
    var d = Math.min(2, window.devicePixelRatio || 1), w = vCv.clientWidth, h = vCv.clientHeight;
    if (!w || !h) return;
    if (vCv.width !== Math.round(w * d)) { vCv.width = Math.round(w * d); vCv.height = Math.round(h * d); }
    return { w: w, h: h, d: d };
  }
  function buildVillage() {
    vTool = vTool; vSel = vSel;
    var html = '';
    D.VBUILD.forEach(function (b) {
      if (b.unique) return;
      var locked = save.unlocked < b.unlock;
      html += '<button class="v-item' + (vTool === b.code ? ' on' : '') + '" data-tool="' + b.code + '"' + (locked ? ' disabled' : '') + '><canvas width="72" height="72" data-vb="' + b.code + '"></canvas>' + b.name + '<br>' + b.cost + ' Sand</button>';
    });
    D.DECOS.forEach(function (d) {
      html += '<button class="v-item' + (vTool === d.id ? ' on' : '') + '" data-tool="' + d.id + '"><canvas width="72" height="72" data-deco="' + d.id + '"></canvas>' + d.name + '<br>' + d.cost + ' ' + d.cur + '</button>';
    });
    $('#v-tray').innerHTML = html; vCv._artTray = 0;
    $$('#v-tray [data-vb]').forEach(function (c) {
      var x = c.getContext('2d'), k = D.BUILD[c.getAttribute('data-vb')].k;
      x.clearRect(0, 0, 72, 72);
      if (!R.drawArt(x, k, 36, 66, 48, 0.4, {})) R.drawBuilding(x, k, 36, 44, 56, 48, 0.4);
    });
    $$('#v-tray [data-deco]').forEach(function (c) {
      var x = c.getContext('2d'), id = c.getAttribute('data-deco');
      x.clearRect(0, 0, 72, 72);
      if (!R.drawArt(x, id, 36, 66, 50, 0.4, {})) R.drawDeco(x, id, 36, 40, 64);
    });
    $$('#v-tray [data-tool]').forEach(function (b) {
      b.onclick = function () { vTool = vTool === b.getAttribute('data-tool') ? null : b.getAttribute('data-tool'); vMoveFrom = null; buildVillage(); };
    });
    $('#v-hint').textContent = vMoveFrom ? 'Tap an empty plot to move it.' : vTool ? 'Tap an empty plot to place it.' : 'Tap a plot to build, or tap a building to upgrade, move or sell.';
    updateWallet();
  }
  var vCam = { x: 0, y: 0, z: 1 }, vDrag = null, vPtrs = {}, vPinch = null;
  function vClampCam() {
    var lim = 140;
    vCam.z = Math.max(0.85, Math.min(1.85, vCam.z));
    vCam.x = Math.max(-lim, Math.min(lim, vCam.x));
    vCam.y = Math.max(-lim, Math.min(lim, vCam.y));
  }
  vCv.addEventListener('pointerdown', function (e) {
    if (screen !== 'village') return;
    try { vCv.setPointerCapture(e.pointerId); } catch (err) {}
    vPtrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(vPtrs);
    if (ids.length >= 2) {
      var a = vPtrs[ids[0]], b = vPtrs[ids[1]];
      var dx = a.x - b.x, dy = a.y - b.y;
      vPinch = { d: Math.sqrt(dx * dx + dy * dy) || 1, z: vCam.z };
      vDrag = null;
      return;
    }
    vDrag = { x: e.clientX, y: e.clientY, cx: vCam.x, cy: vCam.y, moved: false };
  });
  vCv.addEventListener('pointermove', function (e) {
    if (screen !== 'village') return;
    if (vPtrs[e.pointerId]) vPtrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(vPtrs);
    if (vPinch && ids.length >= 2) {
      var a = vPtrs[ids[0]], b = vPtrs[ids[1]];
      var d = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) || 1;
      vCam.z = vPinch.z * (d / vPinch.d); vClampCam();
      return;
    }
    if (vDrag) {
      var dx = e.clientX - vDrag.x, dy = e.clientY - vDrag.y;
      if (Math.abs(dx) + Math.abs(dy) > 10) vDrag.moved = true;
      if (vDrag.moved) { vCam.x = vDrag.cx + dx / vCam.z; vCam.y = vDrag.cy + dy / vCam.z; vClampCam(); }
    }
  });
  vCv.addEventListener('pointercancel', function (e) { delete vPtrs[e.pointerId]; vDrag = null; vPinch = null; });
  vCv.addEventListener('wheel', function (e) {
    if (screen !== 'village') return;
    e.preventDefault();
    vCam.z *= e.deltaY > 0 ? 0.92 : 1.08; vClampCam();
  }, { passive: false });
  vCv.addEventListener('pointerup', function (e) {
    if (screen !== 'village') return;
    var doTap = vDrag && !vDrag.moved && !vPinch;
    delete vPtrs[e.pointerId];
    if (Object.keys(vPtrs).length < 2) vPinch = null;
    if (Object.keys(vPtrs).length === 0) vDrag = null;
    if (!doTap) return;
    var rect = vCv.getBoundingClientRect();
    var cell = R.villageCellAt(e.clientX - rect.left, e.clientY - rect.top);
    if (!cell) return;
    Sfx.play('click');
    if (vMoveFrom) {
      var err = M.move(save, vMoveFrom.r, vMoveFrom.c, cell.r, cell.c);
      if (err) toast(err); else { toast('Moved!'); persist(); }
      vMoveFrom = null; vSel = cell; buildVillage(); return;
    }
    var occ = M.vGet(save, cell.r, cell.c);
    if (vTool && !occ) {
      var err2 = M.place(save, cell.r, cell.c, vTool);
      if (err2) toast(err2); else { Sfx.play('coin'); persist(); }
      vSel = cell; buildVillage(); return;
    }
    vSel = cell;
    if (!occ) { toast('Pick a building in the tray, then tap this plot.'); return; }
    var title = occ.deco ? (D.DECOS.filter(function (d) { return d.id === occ.id; })[0] || { name: occ.id }).name : D.BUILD[occ.code].name + (occ.lv ? ' · Lv ' + occ.lv : '');
    var upBtn = (!occ.deco && occ.code) ? '<button class="btn small green" id="v-up">Upgrade</button>' : '';
    modal('<h2>' + title + '</h2><p class="info">' + (occ.deco ? 'Decoration. Looks pretty, does nothing in a storm.' : (M.vDef(occ.code) || { desc: '' }).desc) + '</p>' +
      '<div class="btns"><div class="row">' + upBtn + '<button class="btn small blue" id="v-move">Move</button></div>' +
      (occ.code === 'F' ? '' : '<button class="btn small ghost" id="v-sell">Sell for half</button>') +
      '<button class="btn small ghost" id="m-close">Close</button></div>');
    if ($('#v-up')) $('#v-up').onclick = function () { var e = M.upgradeBuilding(save, cell.r, cell.c); if (e) toast(e); else { Sfx.play('coin'); persist(); closeModal(); buildVillage(); } };
    $('#v-move').onclick = function () { vMoveFrom = cell; vTool = null; closeModal(); buildVillage(); toast('Tap an empty plot.'); };
    if ($('#v-sell')) $('#v-sell').onclick = function () { var e = M.sell(save, cell.r, cell.c); if (e) toast(e); else { persist(); closeModal(); buildVillage(); } };
    $('#m-close').onclick = closeModal;
  });

  // ---------- raid lobby ----------
  function timeLeft(ms) {
    ms = Math.max(0, ms); var m = Math.floor(ms / 60000), h = Math.floor(m / 60); m = m % 60;
    return h ? h + 'h ' + m + 'm' : m + 'm';
  }
  function miniVillage(cv, grid) {
    var x = cv.getContext('2d');
    x.clearRect(0, 0, cv.width, cv.height);
    R.drawVillage(x, grid, { W: cv.width, H: cv.height, t: 0.4, mini: true });
  }
  function buildRaid() {
    var now = Date.now();
    var lg = M.league(save.trophies);
    $('#r-cups').textContent = '\uD83C\uDF0A ' + (save.trophies || 0);
    if ($('#r-league')) $('#r-league').textContent = lg.name;
    var sh = (save.shieldUntil || 0) > now ? 'Safe harbour for ' + timeLeft(save.shieldUntil - now) + '. Your village is safe.' : 'No safe harbour. Other captains may storm your village while you are away.';
    $('#r-shield').textContent = sh;
    function paintOpps(list) {
      $('#r-list').innerHTML = list.map(function (o, i) {
        var lg = M.league(o.trophies);
        return '<div class="opp" data-opp="' + i + '"><canvas width="168" height="112"></canvas><div><h3>' + o.name + '</h3><p>' + o.trophies + ' tidemarks · ' + lg.name.replace(' Shore','').replace(' League','') + '</p></div><button class="btn small orange" data-raid="' + i + '">Storm</button><button class="btn tiny ghost" data-report="' + i + '">Report</button></div>';
      }).join('') || '<p class="shop-note">No beaches left today. Come back tomorrow, or tap New beaches.</p>';
      $$('#r-list canvas').forEach(function (c, i) { if (list[i] && list[i].grid) miniVillage(c, list[i].grid); });
      $$('[data-raid]').forEach(function (b) {
        b.onclick = function () { Sfx.play('click'); startPvp(list[+b.getAttribute('data-raid')]); };
      });
      $$('[data-report]').forEach(function (b) {
        b.onclick = function (ev) { ev.stopPropagation(); Sfx.play('click'); openReport(list[+b.getAttribute('data-report')]); };
      });
    }
    var list = M.listOpponents(save);
    paintOpps(list);
    if (M.RaidAPI && M.RaidAPI.opponents) {
      var paintOnline = function () {
        return M.RaidAPI.opponents(save).then(function (online) { if (online && online.length) paintOpps(online); });
      };
      if (M.RaidAPI.pullInbox) {
        M.RaidAPI.pullInbox(save).then(function (ev) {
          if (ev && ev.length) {
            persist();
            $('#r-log').innerHTML = (save.raidLog || []).length ? save.raidLog.map(function (r) { return logLine(r, 'def'); }).join('') : '<p class="shop-note">No one has stormed you yet.</p>';
            bindLogButtons();
            if (ev.some(function (r) { return r.win; })) toast(ev.length === 1 ? ev[0].name + ' stormed your village!' : ev.length + ' captains stormed your village!');
          }
          return paintOnline();
        }).catch(function () { paintOnline(); });
      } else paintOnline().catch(function () {});
    }
    $('#r-refresh').onclick = function () { Sfx.play('click'); M.refreshOpponents(save); persist(); buildRaid(); };
    function logLine(r, kind) {
      var when = new Date(r.t).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' });
      if (kind === 'def') {
        return '<div class="log"><div><b>' + r.name + '</b> ' + (r.win ? 'stormed you and stole ' + r.stolen + ' Sand' : 'tried to storm you and failed') + ' (' + (r.delta >= 0 ? '+' : '') + r.delta + ' tidemarks)<br><span style="opacity:.7">' + when + '</span></div>' +
          '<button class="btn small ghost" data-watch="' + r.id + '">Watch</button>' +
          '<button class="btn small orange" data-rev="' + r.id + '">Storm back</button>' +
          '<button class="btn small ghost" data-report-log="' + r.id + '">Report</button></div>';
      }
      return '<div class="log"><div>You ' + (r.win ? 'stormed' : 'failed to storm') + ' <b>' + r.name + '</b> · ' + (r.trophies >= 0 ? '+' : '') + r.trophies + ' tidemarks · +' + r.sand + ' Sand<br><span style="opacity:.7">' + when + '</span></div></div>';
    }
    $('#r-log').innerHTML = (save.raidLog || []).length ? save.raidLog.map(function (r) { return logLine(r, 'def'); }).join('') : '<p class="shop-note">No one has stormed you yet.</p>';
    $('#r-atk').innerHTML = (save.attacks || []).length ? save.attacks.map(function (r) { return logLine(r, 'atk'); }).join('') : '<p class="shop-note">You have not stormed anyone yet.</p>';
    bindLogButtons();
    function bindLogButtons() {
      $$('[data-watch]').forEach(function (b) { b.onclick = function () { watchReplay(b.getAttribute('data-watch')); }; });
      $$('[data-report-log]').forEach(function (b) {
        b.onclick = function () {
          var rec = (save.raidLog || []).filter(function (r) { return r.id === b.getAttribute('data-report-log'); })[0];
          if (rec) openReport({ id: rec.playerId || rec.botId, name: rec.name });
        };
      });
      $$('[data-rev]').forEach(function (b) {
        b.onclick = function () {
          var rec = (save.raidLog || []).filter(function (r) { return r.id === b.getAttribute('data-rev'); })[0];
          if (!rec) return;
          Sfx.play('click');
          var pid = rec.playerId || rec.botId;
          if (pid && String(pid).indexOf('bot-') !== 0 && M.RaidAPI && M.RaidAPI.fetchVillage) {
            M.RaidAPI.fetchVillage(pid).then(function (opp) {
              if (opp && opp.grid) startPvp(opp, 'Storm back ' + rec.name);
              else toast('That beach could not be found just now.');
            });
            return;
          }
          var seed = parseInt(String(rec.botId || '').replace('bot-', ''), 36) || 1;
          startPvp(M.genBot(seed, rec.trophies || save.trophies), 'Storm back ' + rec.name);
        };
      });
    }
  }

  // ---------- shop / pass / cards / quests ----------
  function buildShop() {
    var ads = [
      { id: 'daily_gems', name: 'Daily Gems', desc: '+8 Gems for watching a preview video.', ok: !save.adsToday },
      { id: 'speed_chest', name: 'Ready the free chest', desc: 'Skip the wait on today\u2019s free chest.', ok: !M.chestReady(save) }
    ];
    $('#shop-ads').innerHTML = ads.map(function (a) {
      return '<div class="card"><h3>' + a.name + '</h3><p>' + a.desc + '</p><button class="btn small green" data-ad="' + a.id + '"' + (save.adsRemoved && false ? '' : '') + '>Watch preview</button></div>';
    }).join('');
    $$('[data-ad]').forEach(function (b) { b.onclick = function () { watchAd(b.getAttribute('data-ad')); }; });
    $('#shop-list').innerHTML = M.SHOP.map(function (p) {
      var owned = (save.bought || {})[p.sku];
      return '<div class="card"><h3>' + p.name + '</h3><p>' + p.desc + '</p><button class="btn small ' + (p.type === 'gem' ? 'blue' : 'ghost') + '" data-sku="' + p.sku + '"' + (owned && p.once ? ' disabled' : '') + '>' + (owned && p.once ? 'Owned' : p.price) + '</button></div>';
    }).join('');
    $$('[data-sku]').forEach(function (b) { b.onclick = function () { buySku(b.getAttribute('data-sku')); }; });
    updateWallet();
  }
  function grantAdReward(kind, label) {
    if (kind === 'daily_gems') { if (save.adsToday) { toast('Come back tomorrow.'); return; } save.adsToday = M.dayKey(); M.grant(save, { gems: 8 }, 'ad'); persist(); toast('+8 Gems' + (label || '') + '.'); updateWallet(); }
    else if (kind === 'speed_chest') { save.dailies.chestAt = Date.now() - 1; persist(); toast('Free chest is ready!'); }
  }
  function watchAd(kind) {
    var mode = window.Ads && window.Ads.mode ? window.Ads.mode() : 'simulated';
    if (mode === 'simulated') {
      modal('<h2>Preview video</h2><p>This is a placeholder. In the app a short rewarded ad would play here. Nothing is charged, and no video is loaded.</p><div class="btns"><button class="btn green" id="ad-ok">Pretend I watched</button><button class="btn small ghost" id="m-close">Cancel</button></div>');
      $('#ad-ok').onclick = function () { closeModal(); window.Ads.showRewarded(kind).then(function () { grantAdReward(kind, ' (preview)'); }); };
      $('#m-close').onclick = closeModal;
      return;
    }
    window.Ads.showRewarded(kind).then(function (res) {
      if (res && res.ok) grantAdReward(kind, mode === 'test' ? ' (test ad)' : '');
      else toast('The video is not ready just now.');
    });
  }
  function buySku(sku) {
    var p = M.SHOP.filter(function (x) { return x.sku === sku; })[0];
    if (p && p.type === 'gem') {
      var r = M.buy(save, sku, false);
      if (r.err) toast(r.err); else { Sfx.play('coin'); persist(); cloudNotify('purchase'); toast('Bought ' + p.name + '!'); buildShop(); }
      return;
    }
    var mode = window.IAP && window.IAP.mode ? window.IAP.mode() : 'simulated';
    if (mode === 'simulated') {
      modal('<h2>' + p.name + '</h2><p>' + p.desc + '</p><p class="tip">Preview only. Nothing will be charged. If you confirm, the items are added to this save so we can test the shop.</p><div class="btns"><button class="btn orange" id="buy-ok">Preview purchase</button><button class="btn small ghost" id="m-close">Cancel</button></div>');
      $('#buy-ok').onclick = function () {
        var r = M.buy(save, sku, true);
        closeModal();
        if (r.err) toast(r.err); else { Sfx.play('coin'); persist(); cloudNotify('purchase'); toast('Preview: ' + p.name + ' added.'); buildShop(); updateWallet(); }
      };
      $('#m-close').onclick = closeModal;
      return;
    }
    modal('<h2>' + p.name + '</h2><p>' + p.desc + '</p><p class="tip">' + (mode === 'test' ? 'Sandbox purchase. A test product id will be used and you should not be charged real money.' : 'This is a real store purchase.') + '</p><div class="btns"><button class="btn orange" id="buy-ok">Continue</button><button class="btn small ghost" id="m-close">Cancel</button></div>');
    $('#buy-ok').onclick = function () {
      closeModal();
      window.IAP.purchase(sku).then(function (res) {
        if (!res || !res.ok) { toast('Purchase did not complete.'); return; }
        var r = M.buy(save, sku, true);
        if (r.err) toast(r.err); else { Sfx.play('coin'); persist(); cloudNotify('purchase'); toast(p.name + ' added.'); buildShop(); updateWallet(); }
      });
    };
    $('#m-close').onclick = closeModal;
  }
  function rewText(r) {
    if (!r) return '';
    var bits = [];
    if (r.sand) bits.push(r.sand + ' Sand');
    if (r.pearls) bits.push(r.pearls + (r.pearls === 1 ? ' Pearl' : ' Pearls'));
    if (r.gems) bits.push(r.gems + ' Gems');
    if (r.chest) bits.push((D.CHESTS[r.chest] || { name: 'Chest' }).name);
    if (r.skin) bits.push('skin');
    if (r.hat) bits.push('hat');
    if (r.deco) bits.push('decoration');
    if (r.xp) bits.push(r.xp + ' XP');
    return bits.join(', ') || 'a surprise';
  }
  function buildPass() {
    var tier = M.passTier(save), acc = 0, next = D.PASS[tier] ? D.PASS[tier].xp : 0;
    for (var i = 0; i < tier; i++) acc += D.PASS[i].xp;
    var pct = next ? Math.min(100, (save.pass.xp - acc) / next * 100) : 100;
    $('#pass-status').textContent = (save.pass.premium ? 'Premium track unlocked (preview).' : 'Free track. Premium is a preview and is not charged.') + '  Points: ' + save.pass.xp;
    $('#pass-xpbar').style.width = pct + '%';
    $('#pass-track').innerHTML = D.PASS.map(function (row, i) {
      var freeOk = i < tier, premOk = i < tier && save.pass.premium;
      var fGot = save.pass.freeClaim.indexOf(i) >= 0, pGot = save.pass.premClaim.indexOf(i) >= 0;
      return '<div class="pass-row"><div class="n">' + (i + 1) + '</div>' +
        '<div class="pass-cell">Free<br>' + rewText(row.free) + (fGot ? '<button class="btn small ghost" disabled>Claimed</button>' : '<button class="btn small green" data-pf="' + i + '"' + (freeOk ? '' : ' disabled') + '>Claim</button>') + '</div>' +
        '<div class="pass-cell prem">Premium<br>' + rewText(row.prem) + (pGot ? '<button class="btn small ghost" disabled>Claimed</button>' : '<button class="btn small blue" data-pp="' + i + '"' + (premOk ? '' : ' disabled') + '>' + (save.pass.premium ? 'Claim' : 'Locked') + '</button>') + '</div></div>';
    }).join('');
    $$('[data-pf]').forEach(function (b) { b.onclick = function () { var r = M.claimPass(save, +b.getAttribute('data-pf'), 'free'); if (r.err) toast(r.err); else { Sfx.play('coin'); persist(); buildPass(); updateWallet(); } }; });
    $$('[data-pp]').forEach(function (b) { b.onclick = function () { var r = M.claimPass(save, +b.getAttribute('data-pp'), 'prem'); if (r.err) toast(r.err); else { Sfx.play('coin'); persist(); buildPass(); updateWallet(); } }; });
  }
  function buildCards() {
    $('#card-list').innerHTML = ['shieldcrab', 'lobster', 'eel', 'spinner', 'puffer'].map(function (id) {
      var c = save.cards[id], cost = M.cardUpgradeCost(save, id), def = D.TROOPS[id];
      var pips = ''; for (var i = 0; i < 5; i++) pips += '<i class="' + (i < c.lv ? 'on' : '') + '"></i>';
      var btn = cost ? '<button class="btn small green" data-card="' + id + '"' + (c.copies >= cost.copies && save.sand >= cost.sand ? '' : ' disabled') + '>Upgrade · ' + cost.copies + ' copies + ' + cost.sand + ' Sand</button>' : '<button class="btn small ghost" disabled>Maxed out</button>';
      return '<div class="card"><div class="row"><canvas width="96" height="96" data-tr="' + id + '"></canvas><div><h3>' + def.name + ' · Lv ' + c.lv + '</h3><div class="pips">' + pips + '</div><p>' + c.copies + ' copies</p></div></div><p>' + def.desc + ' +20% health and damage per level.</p>' + btn + '</div>';
    }).join('');
    $$('#card-list [data-tr]').forEach(function (c) { R.drawTroop(c.getContext('2d'), c.getAttribute('data-tr'), 48, 54, 70, 0.3, { brute: save.cards[c.getAttribute('data-tr')].lv >= 4, hat: save.cosmetics.hat }); });
    $$('[data-card]').forEach(function (b) { b.onclick = function () { if (M.upgradeCard(save, b.getAttribute('data-card'))) { Sfx.play('coin'); persist(); buildCards(); updateWallet(); toast('Troop upgraded!'); } }; });
    $('#meta-up').innerHTML = D.UPGRADES.filter(function (u) { return !D.TROOPS[u.id]; }).map(function (u) {
      var lv = save.up[u.id] || u.start, idx = lv - u.start, cost = u.cost[idx];
      var pips = ''; for (var i = u.start; i < u.max; i++) pips += '<i class="' + (i < lv ? 'on' : '') + '"></i>';
      var btn = cost == null ? '<button class="btn small ghost" disabled>Maxed out</button>' : '<button class="btn small ' + (u.cur === 'pearls' ? 'blue' : 'green') + '" data-mu="' + u.id + '"' + (save[u.cur] >= cost ? '' : ' disabled') + '>Upgrade · ' + cost + ' ' + u.cur + '</button>';
      return '<div class="card"><h3>' + u.name + '</h3><div class="pips">' + pips + '</div><p>' + u.desc + '</p>' + btn + '</div>';
    }).join('');
    $$('[data-mu]').forEach(function (b) { b.onclick = function () { if (M.upgradeMeta(save, b.getAttribute('data-mu'))) { Sfx.play('coin'); persist(); buildCards(); updateWallet(); } else toast('Cannot afford that.'); }; });
    updateWallet();
  }
  function buildQuests() {
    var st = save.dailies.streak || 1;
    $('#streak-row').innerHTML = D.STREAK.map(function (r, i) {
      var on = i === st - 1, claimed = save.dailies.claimed && on;
      return '<div class="streak-day' + (on ? ' on' : '') + (claimed ? ' claimed' : '') + '"><b>Day ' + (i + 1) + '</b><br>' + rewText(r) + '</div>';
    }).join('') + (save.dailies.claimed ? '' : '<button class="btn small orange" id="claim-streak">Claim today</button>');
    if ($('#claim-streak')) $('#claim-streak').onclick = function () { var g = M.claimStreak(save); if (g) { Sfx.play('coin'); persist(); showRew('Daily login, day ' + st, g); buildQuests(); } };
    $('#quest-list').innerHTML = (save.dailies.quests || []).map(function (q) {
      var btn = q.claimed ? '<button class="btn small ghost" disabled>Claimed</button>' : q.done ? '<button class="btn small green" data-cq="' + q.id + '">Claim</button>' : '<button class="btn small ghost" disabled>' + q.progress + ' / ' + q.target + '</button>';
      return '<div class="card"><h3>' + q.title + '</h3><p>' + rewText(q.reward) + '</p>' + btn + '</div>';
    }).join('');
    $$('[data-cq]').forEach(function (b) { b.onclick = function () { var g = M.claimQuest(save, b.getAttribute('data-cq')); if (g) { Sfx.play('quest'); persist(); showRew('Quest complete', g); buildQuests(); } }; });
    var ready = M.chestReady(save);
    var left = Math.max(0, (save.dailies.chestAt || 0) - Date.now());
    $('#free-chest').innerHTML = '<div class="card"><h3>Beach Chest</h3><p>' + (ready ? 'Ready to open!' : 'Ready in ' + timeLeft(left)) + '</p><button class="btn ' + (ready ? 'orange' : 'ghost') + '" id="free-open"' + (ready ? '' : ' disabled') + '>' + (ready ? 'Open' : 'Waiting') + '</button></div>';
    if ($('#free-open')) $('#free-open').onclick = function () { var c = M.collectFreeChest(save); if (c) { persist(); openChest(c.id); buildQuests(); } };
    updateWallet();
  }
  function showRew(title, g) {
    var bits = [];
    if (g.sand) bits.push('+' + g.sand + ' Sand');
    if (g.pearls) bits.push('+' + g.pearls + (g.pearls === 1 ? ' Pearl' : ' Pearls'));
    if (g.gems) bits.push('+' + g.gems + ' Gems');
    if (g.copies && g.copies.length) bits.push(g.copies.length + ' card copies');
    if (g.chests && g.chests.length) bits.push('a chest');
    if (g.cosmetics && g.cosmetics.length) bits.push(g.cosmetics.join(', '));
    if (g.xp) bits.push('+' + g.xp + ' XP');
    toast(title + ': ' + (bits.join(', ') || 'Nice!') , 2800);
    updateWallet();
    if (g.levelUps && g.levelUps.length) showLevelUps(g.levelUps);
  }
  function showLevelUps(ups) {
    if (!ups || !ups.length) return;
    Sfx.play('levelup');
    var u = ups[0];
    modal('<h2>Level ' + u.level + '!</h2><p>Your crew is growing.</p><p class="tip">Bonus: ' + rewText(u.bonus) + '</p><div class="btns"><button class="btn orange" id="m-close">Hooray</button></div>');
    $('#m-close').onclick = function () { closeModal(); if (ups.length > 1) showLevelUps(ups.slice(1)); };
  }
  function openChest(id) {
    var got = M.openChest(save, id); if (!got) return;
    persist(); Sfx.play('chest');
    modal('<h2>' + (D.CHESTS[got.chest.type] || { name: 'Chest' }).name + '</h2><div class="chest-open">\uD83C\uDF81</div><p>' +
      (got.sand ? '+' + got.sand + ' Sand<br>' : '') +
      (got.pearls ? '+' + got.pearls + ' Pearls<br>' : '') +
      (got.gems ? '+' + got.gems + ' Gems<br>' : '') +
      (got.copies && got.copies.length ? got.copies.length + ' card copies' : '') + '</p>' +
      '<div class="btns"><button class="btn orange" id="m-close">Lovely</button></div>', 'win');
    $('#m-close').onclick = closeModal;
    updateWallet();
  }

  // ---------- game ----------
  var TUT = [
    { sp: 'board', text: 'Swipe two treasures to line up three. That is how every turn starts.' },
    { sp: 'board', text: 'Every match sends a crab up that column\u2019s lane to attack the castle.' },
    { sp: 'castle', text: 'Crabs hit the FRONT building in their lane first. Numbers on towers count down to their next shot.' },
    { sp: 'flagbar', text: 'This bar is the Flag Tower\u2019s health. Drop it to zero to win. Go on, Captain!' }
  ];
  function start(i, seed) {
    pendingOpp = null; replay = null;
    s = E.newState(i, save.up, seed == null ? (Date.now() & 0xffffff) : seed);
    afterStart(D.LEVELS[i] ? D.LEVELS[i].name : 'Siege', 'Siege ' + (i + 1));
    if (i === 0 && !save.seen.tutorial) { tutStep = 0; showTut(); } else { tutStep = 99; $('#coach').hidden = true; R.spotlight = null; }
    saveBattle();
  }
  function startPvp(opp, title) {
    pendingOpp = opp; replay = null;
    var moves = 20 + Math.min(6, opp.power || 1) + (save.up.harbour || 0);
    s = E.newStateSpec({ lanes: E.villageToLanes(opp.grid), moves: moves - (save.up.harbour || 0), up: save.up, seed: Date.now() & 0xffffff, mode: 'pvp', title: title || ('Storm ' + opp.name) });
    afterStart(s.title, 'PvP');
    $('#coach').hidden = true; R.spotlight = null; tutStep = 99;
    saveBattle();
  }

  // ---------- storm in progress survives a reload ----------
  var BATTLE_KEY = 'pinchshore-battle-v1', lastCycleMs = 0, lastCycleInfo = null;
  function saveBattle() {
    if (!s || replay || s.mode === 'replay' || s.status !== 'play') return;
    try { localStorage.setItem(BATTLE_KEY, JSON.stringify({ v: 1, at: Date.now(), s: s, opp: pendingOpp || null, extra: extraUsed })); } catch (e) {}
  }
  function clearBattle() { try { localStorage.removeItem(BATTLE_KEY); } catch (e) {} }
  function loadBattle() {
    try {
      var b = JSON.parse(localStorage.getItem(BATTLE_KEY) || 'null');
      if (!b || b.v !== 1 || !b.s || b.s.status !== 'play' || !b.s.grid || Date.now() - (b.at || 0) > 3 * 24 * 3600 * 1000) { clearBattle(); return null; }
      return b;
    } catch (e) { clearBattle(); return null; }
  }
  function resumeBattle(b) {
    pendingOpp = b.opp || null; replay = null;
    s = b.s;
    var label = s.mode === 'pvp' ? 'PvP' : 'Siege ' + ((s.level || 0) + 1);
    afterStart(s.mode === 'pvp' ? s.title : ((D.LEVELS[s.level] || {}).name || s.title), label);
    extraUsed = !!b.extra;
    tutStep = 99; $('#coach').hidden = true; R.spotlight = null;
  }
  function offerResume(b) {
    var what = b.s.mode === 'pvp' ? b.s.title : 'Siege ' + ((b.s.level || 0) + 1);
    modal('<h2>Storm in progress</h2><p>You left <b>' + what + '</b> with ' + b.s.moves + ' moves to go. Pick up where you left off?</p>' +
      '<div class="btns"><button class="btn big orange" id="bt-resume">Resume</button><button class="btn small ghost" id="bt-quit">Give up this storm</button></div>');
    $('#bt-resume').onclick = function () { closeModal(); resumeBattle(b); };
    $('#bt-quit').onclick = function () { closeModal(); resumeBattle(b); s.status = 'lost'; clearBattle(); result(); };
  }
  function watchReplay(id) {
    var rec = (save.raidLog || []).filter(function (r) { return r.id === id; })[0];
    if (!rec || !rec.snap) { toast('Replay is missing.'); return; }
    replay = { moves: rec.moves || [], i: 0, rec: rec };
    s = E.newStateSpec({ lanes: E.villageToLanes(rec.snap), moves: 24, up: { shieldcrab: 2, lobster: 2, eel: 2, spinner: 2, puffer: 2 }, seed: rec.seed || 1, mode: 'replay', title: rec.name + ' storms you' });
    afterStart(s.title, 'Replay');
    $('#coach').hidden = true; R.spotlight = null;
    runReplay();
  }
  async function runReplay() {
    busy = true; setSpeed(1);
    await wait(600);
    while (replay && replay.i < replay.moves.length && s && s.status === 'play') {
      var m = replay.moves[replay.i++];
      await runMove(m[0], m[1], true);
    }
    busy = false;
    if (s && s.status === 'play') s.status = replay.rec.win ? 'won' : 'lost';
    await wait(600); result();
  }
  function afterStart(name, label) {
    battleId++; setPaused(false); setSpeed(1);
    R.reset(); busy = false; extraUsed = false; idleT = 0;
    show('game');
    hud(name, label);
    R.showBanner(label, name, null, 'field');
  }
  function showTut() {
    var step = TUT[tutStep]; if (!step) { $('#coach').hidden = true; R.spotlight = null; save.seen.tutorial = 1; persist(); return; }
    R.spotlight = step.sp;
    var c = $('#coach');
    // One fixed card for every step, so Next never moves: it sits over the (still empty) battlefield, between the
    // castle and the lane numbers. No step points at it (steps talk about the board, the castle and the flag bar),
    // so it never covers the board, the castle, THEIR CASTLE or the Flag Tower bar. It hides itself while a turn plays.
    var v = R.view;
    c.style.bottom = 'auto';
    c.style.top = Math.ceil(v.bfTop + 1) + 'px';
    c.style.height = Math.round(Math.min(v.cbY + v.cbH - v.bfTop - 2, v.rh * 3 + 8 + 22)) + 'px';
    c.className = 'coach-' + step.sp;
    c.innerHTML = '<span>' + step.text + '</span><button class="btn small blue" id="tut-next">' + (tutStep === TUT.length - 1 ? 'Go!' : 'Next') + '</button>';
    c.hidden = false;
    var fs = 15; c.style.fontSize = fs + 'px';
    while (c.scrollHeight > c.clientHeight + 1 && fs > 11) { fs--; c.style.fontSize = fs + 'px'; }
    $('#tut-next').onclick = function () { tutStep++; showTut(); };
  }
  // 'v0.3.1 · 1a2b3c4' (version from brand.js, short git sha stamped by tools/stamp-build.js)
  function versionLabel() { var B = window.CCBrand || {}; return 'v' + (B.VERSION || '0') + ' \u00B7 ' + (B.BUILD || 'dev'); }
  function hud(name, label) {
    if (!s) return;
    $('#h-level').textContent = label || (s.mode === 'pvp' ? 'Storm' : (s.mode === 'replay' ? 'Replay' : 'Siege ' + ((s.level || 0) + 1)));
    $('#h-name').textContent = name || s.title || (D.LEVELS[s.level] || { name: 'Siege' }).name;
    $('#h-moves').textContent = s.moves;
    $('#h-moves-chip').classList.toggle('low', s.moves <= 3 && s.status === 'play');
  }
  $('#h-pause').onclick = function () {
    if (!s || !$('#modal-root').hidden) return; Sfx.play('click');
    setPaused(true);
    modal('<h2>Paused</h2><div class="info"><p><b>How it works</b></p><p>Match 3 to send a troop up <b>that column</b>. Match 4 for a Brute. L/T shapes drop a Pearl Bomb, 5 in a row makes a Riptide.</p><p>Health bars sit under every crab and every building. The golden bar at the top is the <b>Flag Tower</b> — drop it to zero to win.</p><p>Numbers on enemy towers show how many turns until they fire. Crabs always hit the front building in their lane. Tap a building to learn what it does.</p><p>Tap the screen during a turn to speed it up.</p></div><p class="tip version" id="p-version">' + versionLabel() + '</p>' +
      '<div class="btns"><button class="btn green" id="p-resume">Resume</button><div class="row"><button class="btn small ghost" id="p-snd">Sound: ' + (save.sound ? 'on' : 'off') + '</button><button class="btn small ghost" id="p-mus">Music: ' + (save.music ? 'on' : 'off') + '</button></div><div class="row"><button class="btn small blue" id="p-restart">Restart</button><button class="btn small orange" id="p-map">Leave storm</button></div></div>');
    $('#p-resume').onclick = function () { closeModal(); setPaused(false); };
    $('#p-snd').onclick = function () { save.sound = !save.sound; Sfx.set('sound', save.sound); persist(); this.textContent = 'Sound: ' + (save.sound ? 'on' : 'off'); soundLabels(); };
    $('#p-mus').onclick = function () { save.music = !save.music; Sfx.set('music', save.music); persist(); this.textContent = 'Music: ' + (save.music ? 'on' : 'off'); soundLabels(); };
    $('#p-restart').onclick = function () { closeModal(); setPaused(false); if (pendingOpp) startPvp(pendingOpp); else start(s.level); };
    $('#p-map').onclick = function () { closeModal(); battleId++; setPaused(false); clearBattle(); s = null; busy = false; show(pendingOpp ? 'raid' : 'map'); };
  };

  var cv = $('#game');
  function pt(e) { return { x: e.clientX, y: e.clientY }; }
  cv.addEventListener('pointerdown', function (e) {
    if (screen === 'game' && s && busy && !paused) { setSpeed(0.25); return; } // tap = fast-forward the running turn
    if (screen !== 'game' || !s || s.status !== 'play' || replay) return;
    var p = pt(e), cell = R.cellAt(p.x, p.y); idleT = 0; R.hint = null;
    if (!cell) {
      var st = R.structAt(s, p.x, p.y);
      if (st) { var d = D.BUILD[st.b.code]; toast(d.name + ' (' + Math.ceil(st.b.hp) + ' / ' + Math.ceil(st.b.max) + ' HP): ' + d.desc + (st.b.cd ? ' Fires in ' + st.b.t + ' turn' + (st.b.t === 1 ? '' : 's') + '.' : ''), 3600); }
      R.sel = null; R.lane = -1; return;
    }
    if (busy) return;
    if (R.sel && Math.abs(R.sel[0] - cell[0]) + Math.abs(R.sel[1] - cell[1]) === 1) { var a = R.sel; R.sel = null; attempt(a, cell); return; }
    R.sel = cell; R.lane = cell[1]; drag = { cell: cell, x: p.x, y: p.y };
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag || busy || replay) return;
    var p = pt(e), dx = p.x - drag.x, dy = p.y - drag.y, th = R.view.ts * 0.32;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return;
    var b = Math.abs(dx) > Math.abs(dy) ? [drag.cell[0], drag.cell[1] + (dx > 0 ? 1 : -1)] : [drag.cell[0] + (dy > 0 ? 1 : -1), drag.cell[1]];
    var a = drag.cell; drag = null; R.sel = null;
    if (b[0] < 0 || b[1] < 0 || b[0] >= D.ROWS || b[1] >= D.COLS) { R.lane = -1; return; }
    attempt(a, b);
  });
  cv.addEventListener('pointerup', function () { drag = null; if (!R.sel) R.lane = -1; });
  cv.addEventListener('pointercancel', function () { drag = null; });

  function attempt(a, b) {
    if (busy || !s || s.status !== 'play' || replay) return;
    if (!E.validSwap(s, a, b)) {
      var why = !E.swappable(s, a) || !E.swappable(s, b);
      Sfx.play('bad'); R.lane = -1;
      if (why) { var x = s.grid[a[0]][a[1]], y = s.grid[b[0]][b[1]]; toast((x.lock || y.lock) ? 'Barnacles! Include that tile in a match to break it free.' : 'Sand clumps can\'t be moved. Match next to them to clear them.'); return; }
      busy = true; E.swap(s, a, b);
      wait(150).then(function () { E.swap(s, a, b); return wait(150); }).then(function () { busy = false; });
      return;
    }
    if (tutStep === 0 && !save.seen.tutorial) { tutStep = 1; showTut(); }
    runMove(a, b);
  }

  function structPos(id, lane) {
    var vs = R.svis[id];
    if (vs) return { x: R.laneX(vs.lane), y: vs.y };
    return { x: R.laneX(lane || 0), y: R.slotY(0) };
  }
  function troopPos(id) { var vt = R.tvis[id]; return vt ? { x: vt.x, y: vt.y } : null; }
  function fire(kind, from, to, dur, cb) { if (FAST) { cb(); return; } R.shoot(kind, from.x, from.y, to.x, to.y, dur, cb); }
  function waitProj() {
    var id = battleId;
    return new Promise(function (res) { (function chk() { if (id !== battleId) return; if (FAST || !R.projPending()) res(); else setTimeout(chk, 30); })(); });
  }

  function hitFx(e) {
    var p = structPos(e.id, e.lane), vs = R.svis[e.id];
    if (vs) vs.flash = 0.35;
    R.hitHp(e.id, e.dmg);
    R.float(p.x, p.y - 10, '', '#FFE36E', 24, { sum: dmgSum('s' + e.id, e.dmg) });
    Sfx.play('hit');
    if (e.k === 'flag' && R._hp) R._hp.pulse = 1;
    if (e.killed) {
      if (vs) vs.dead = true;
      R.burst(p.x, p.y, '#F2D497', 22, 1.3); R.burst(p.x, p.y, '#A67A3A', 8, 1);
      R.shake = Math.max(R.shake, e.k === 'flag' ? 18 : 9); Sfx.play('crumble'); vibrate(30);
      if (e.loot) { R.float(p.x, p.y - 30, '+' + e.loot + ' Sand', '#FFF3B0', 22); Sfx.play('coin'); }
      if (e.k === 'flag') { Sfx.play('flag'); R.flash = 0.6; }
    }
  }
  function spellFx(e) {
    if (e.type === 'spell' && e.k === 'bomb') {
      var p = { x: R.laneX(e.col), y: R.slotY(0) };
      R.ring(p.x, p.y, '#FFFFFF', 260); R.ring(p.x, p.y, '#B9A6FF', 180); R.burst(p.x, p.y, '#E4DBFF', 26, 1.5);
      R.shake = 14; Sfx.play('bomb'); R.showBanner('PEARL BOMB!', null, '#E4DBFF'); vibrate(40);
    } else if (e.type === 'spell' && e.k === 'riptide') {
      R.flash = 0.35; Sfx.play('riptide'); R.showBanner('RIPTIDE!', 'Every lane takes a hit', '#7FE7FF');
      for (var c = 0; c < D.COLS; c++) R.burst(R.laneX(c), R.view.bfTop, '#7FE7FF', 10, 1.2);
    } else if (e.type === 'wash') {
      e.cells.forEach(function (q) { var pp = R.cellXY(q.r, q.c); R.burst(pp.x, pp.y, '#9BE8FF', 6, 0.8); R.ghosts.push({ r: q.r, c: q.c, t: -1, life: 0.35, max: 0.35 }); });
    } else if (e.type === 'hit') hitFx(e);
  }

  async function runMove(a, b, fromReplay) {
    busy = true; R.sel = null; R.lane = -1; R.hint = null;
    if (!fromReplay) setSpeed(1);
    var t0 = performance.now();
    if (!fromReplay) { s.moveLog = s.moveLog || []; s.moveLog.push([a, b]); }
    R.holdHp(s); // HP bars only drop when the hit is shown
    E.swap(s, a, b); s.moves--; hud(); Sfx.play('swap');
    await wait(80);
    var combo = 0, hint = b;
    for (;;) {
      var st = E.resolveStep(s, hint, combo);
      if (!st) break;
      st.cleared.forEach(function (q) { var p = R.cellXY(q.r, q.c); R.ghosts.push({ r: q.r, c: q.c, t: q.t, life: 0.25, max: 0.25 }); R.burst(p.x, p.y, D.TILES[q.t].col, 6, 0.8); });
      st.sand.forEach(function (q) { var p = R.cellXY(q.r, q.c); R.ghosts.push({ r: q.r, c: q.c, t: -1, life: 0.3, max: 0.3 }); R.burst(p.x, p.y, '#D9AE66', 8, 0.9); });
      st.unlocked.forEach(function (q) { var p = R.cellXY(q.r, q.c); R.burst(p.x, p.y, '#B0BEC5', 10, 0.9); });
      Sfx.play('pop', combo);
      st.deploy.forEach(function (d) {
        var p = R.cellXY(d.fromRow, d.troop.lane);
        R.tvis[d.troop.id] = { x: p.x, y: p.y, hp: d.troop.hp, a: 1, seed: d.troop.id * 1.7, tr: d.troop, gone: 0 };
        if (d.troop.brute) R.callout('BRUTE ' + D.TROOPS[d.troop.k].name + '!', '#FFD23F', 24);
        Sfx.play(d.troop.brute ? 'brute' : 'deploy');
        if (tutStep === 1) { tutStep = 2; if (!save.seen.tutorial) showTut(); }
      });
      st.events.forEach(spellFx);
      if (st.events.some(function (e) { return e.type === 'hit'; }) && tutStep === 2) { tutStep = 3; if (!save.seen.tutorial) showTut(); }
      if (combo >= 1) R.callout('Combo x' + (combo + 1) + '!', '#FF8A2B', 24 + Math.min(6, combo * 2));
      // later cascade steps speed up, so a long chain stays snappy
      await wait(Math.max(45, 100 - combo * 20));
      E.gravity(s);
      await wait(Math.max(60, 120 - combo * 20));
      hint = null; combo++;
      if (combo > 40) break;
    }
    s.stats.best = Math.max(s.stats.best, combo);
    var tE = performance.now();
    if (s.status === 'play') await enemy(E.enemyTurn(s));
    lastCycleInfo = { cascades: combo, boardMs: Math.round(tE - t0), enemyMs: Math.round(performance.now() - tE) };
    while (s.status === 'play' && s.moves <= 0 && s.charge < E.FINAL_TICKS) {
      if (s.charge === 0) { R.showBanner('Final charge!', 'Your troops make a last push', '#FF8A2B'); await wait(600); }
      s.charge++; await enemy(E.enemyTurn(s));
    }
    if (s.status === 'play' && s.moves <= 0) s.status = 'lost';
    if (s.status === 'play' && !E.findMove(s)) { E.shuffle(s); R.vis = {}; toast('No moves left, reshuffling the beach!'); }
    R.releaseHp();
    hud();
    busy = false;
    lastCycleMs = Math.round(performance.now() - t0);
    if (!fromReplay) setSpeed(1);
    if (!fromReplay && s.status === 'play') saveBattle();
    if (!fromReplay && s.status !== 'play') { clearBattle(); await wait(s.status === 'won' ? 700 : 450); result(); }
  }

  async function enemy(ev) {
    var marched = false;
    for (var i = 0; i < ev.length; i++) { if (ev[i].type === 'move' || ev[i].type === 'scuttle') { if (!marched) { Sfx.play('march'); marched = true; } } }
    if (marched) await wait(110);
    // all crabs lunge together, then every hit lands at once (with flash + damage number + HP drop)
    var homes = {};
    var lunges = ev.filter(function (x) { return x.type === 'attack'; });
    lunges.forEach(function (x) { var vt = R.tvis[x.id]; if (vt) vt.lunge = 1; });
    if (lunges.length) await wait(70);
    for (i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (e.type === 'attack') continue;
      else if (e.type === 'hit') hitFx(e);
      else if (e.type === 'pop') { var p = troopPos(e.id); if (p) { R.burst(p.x, p.y, '#FFD23F', 18, 1.2); R.ring(p.x, p.y, '#FFF3A6', 140); } Sfx.play('puff'); if (R.tvis[e.id]) R.tvis[e.id].dying = 'fade'; }
      else if (e.type === 'home') { if (R.tvis[e.id]) R.tvis[e.id].dying = 'home'; var ph = troopPos(e.id); if (ph) { var hk = Math.round(ph.x); (homes[hk] = homes[hk] || { x: ph.x, y: ph.y, n: 0 }).n++; } }
    }
    // crabs going home share ONE float per spot ('Home!' -> 'Home! x2' ...), merged by screen position in the renderer
    Object.keys(homes).forEach(function (k) { var h = homes[k]; for (var q = 0; q < h.n; q++) R.float(h.x, h.y - 20, 'Home!', '#BFF0FF', 13, { merge: { key: 'home', fmt: function (n) { return n > 1 ? 'Home! \u00D7' + n : 'Home!'; } } }); });
    if (s.status === 'won') return;
    var shots = ev.filter(function (x) { return ['shoot', 'lob', 'gull', 'glue'].indexOf(x.type) >= 0; });
    if (shots.length) await wait(40);
    for (i = 0; i < shots.length; i++) {
      (function (e) {
        var from = structPos(e.from, e.lane);
        if (R.svis[e.from]) R.svis[e.from].fire = 0.45;
        if (e.type === 'shoot') {
          var ids = e.all || [e.to];
          var to = troopPos(ids[0]) || { x: R.laneX(e.lane), y: R.posY(1) };
          Sfx.play('cannon');
          fire(e.k === 'cat' ? 'coco' : 'ball', from, to, 0.22, function () {
            ids.forEach(function (id) {
              var vt2 = R.tvis[id], p = troopPos(id);
              R.hitHp(id, e.dmg, true);
              if (vt2) { vt2.hurt = 0.4; var alive = s.troops.filter(function (t) { return t.id === id; })[0]; if (!alive) { vt2.hp = 0; vt2.dying = 'fade'; } }
              if (p) { R.float(p.x, p.y - 14, '', '#FF6B6B', 18, { sum: dmgSum('t' + id, e.dmg) }); R.burst(p.x, p.y, e.k === 'cat' ? '#8D6E63' : '#455A64', 8, 0.8); }
            });
            Sfx.play('hit'); R.shake = Math.max(R.shake, 5);
          });
        } else if (e.type === 'lob' || e.type === 'gull') {
          if (e.type === 'gull') Sfx.play('click'); else Sfx.play('cannon');
          e.drops.forEach(function (d) {
            R.held[d.id] = 1; R.keep[d.old] = 1;
            var to2 = R.cellXY(d.r, d.c);
            fire(e.type === 'gull' ? 'gull' : 'sand', from, to2, e.type === 'gull' ? 0.4 : 0.35, function () {
              delete R.held[d.id]; delete R.keep[d.old];
              R.vis[d.id] = { x: d.c, y: d.r, vy: 0, sc: 0.3 };
              R.burst(to2.x, to2.y, '#D9AE66', 10, 0.9); Sfx.play('splat');
            });
          });
        } else if (e.type === 'glue') {
          Sfx.play('cannon');
          e.locks.forEach(function (d) {
            R.heldLock[d.id] = 1;
            var to3 = R.cellXY(d.r, d.c);
            fire('barn', from, to3, 0.35, function () { delete R.heldLock[d.id]; R.burst(to3.x, to3.y, '#B0BEC5', 10, 0.9); Sfx.play('splat'); });
          });
        }
      })(shots[i]);
      if (i < shots.length - 1) await wait(40);
    }
    await waitProj();
    await wait(20);
  }

  function result() {
    if (s.mode === 'replay') {
      var rec = replay && replay.rec;
      modal('<h2 class="' + ((rec && rec.win) ? 'lose' : '') + '">' + ((rec && rec.win) ? 'They toppled your flag' : 'You held the beach!') + '</h2><p>' + (rec && rec.win ? rec.name + ' stole ' + rec.stolen + ' Sand.' : 'Your defences stood firm.') + '</p><div class="btns"><button class="btn orange" id="r-map">Back to beaches</button></div>');
      $('#r-map').onclick = function () { closeModal(); s = null; replay = null; show('raid'); };
      return;
    }
    if (s.status === 'won') {
      var stars = E.stars(s);
      var rew = pendingOpp ? M.pvpReward(save, s, stars, pendingOpp) : M.campaignReward(save, s, stars);
      persist(); Sfx.play('win');
      if (refOn() && !s.refCounted) { s.refCounted = true; Ref.recordPlayUnit(); }
      if (pendingOpp) {
        M.recordAttack(save, pendingOpp, s, rew);
        if (M.RaidAPI && M.RaidAPI.submitRaid) M.RaidAPI.submitRaid(save, pendingOpp, s, rew);
      }
      persist(); cloudNotify('level');
      var st = ''; for (var k = 0; k < 3; k++) st += '<span class="' + (k < stars ? 'on' : '') + '">\u2605</span>';
      var next = !pendingOpp && s.level + 1 < D.LEVELS.length;
      modal('<h2>Castle toppled!</h2><div class="stars">' + st + '</div><p>' + (s.charge ? 'Won in the final charge!' : s.moves + ' moves to spare') + ' &middot; ' + s.stats.troops + ' troops sent</p>' +
        '<div class="rewards"><span class="chip"><i class="ico-sand"></i>+' + rew.sand + '</span>' +
        (rew.pearls ? '<span class="chip"><i class="ico-pearl"></i>+' + rew.pearls + '</span>' : '') +
        (rew.trophies ? '<span class="chip cups">' + (rew.trophies > 0 ? '+' : '') + rew.trophies + ' tidemarks</span>' : '') +
        (rew.xp ? '<span class="chip">+' + rew.xp + ' XP</span>' : '') + '</div>' +
        (rew.copies && rew.copies.length ? '<p>Card copies: ' + rew.copies.join(', ') + '</p>' : '') +
        (rew.chest ? '<p class="tip">You earned a ' + (D.CHESTS[rew.chest.type] || { name: 'chest' }).name + '!</p>' : '') +
        '<div class="btns">' + (rew.chest ? '<button class="btn big orange" id="r-chest">Open chest</button>' : '') +
        (next ? '<button class="btn ' + (rew.chest ? 'small' : 'big') + ' orange" id="r-next">Next siege</button>' : '') +
        '<div class="row"><button class="btn small blue" id="r-base">' + (pendingOpp ? 'Village' : 'Village') + '</button><button class="btn small green" id="r-again">Replay</button></div><button class="btn small ghost" id="r-map">Map</button></div>', 'win');
      if (rew.chest) $('#r-chest').onclick = function () { closeModal(); openChest(rew.chest.id); };
      if (next) $('#r-next').onclick = function () { closeModal(); intro(s.level + 1); };
      if (rew.levelUps && rew.levelUps.length) { /* show after they close chest or later */ }
    } else {
      Sfx.play('lose');
      if (refOn() && !s.refCounted) { s.refCounted = true; Ref.recordPlayUnit(); }
      var f = E.flag(s);
      if (pendingOpp) {
        var rew2 = M.pvpReward(save, s, 0, pendingOpp);
        M.recordAttack(save, pendingOpp, s, rew2);
        if (M.RaidAPI && M.RaidAPI.submitRaid) M.RaidAPI.submitRaid(save, pendingOpp, s, rew2);
        persist();
      }
      modal('<h2 class="lose">The tide turned...</h2><p>The Flag Tower held with <b>' + (f ? Math.ceil(f.hp) : 0) + ' HP</b> left.</p>' +
        '<p class="tip">Tip: send troops up the flag\u2019s column, take out cannons that cover it, and upgrade your army and village.</p>' +
        '<div class="btns">' + (extraUsed || pendingOpp ? '' : '<button class="btn green" id="r-extra">+3 moves (preview ad)</button>') +
        '<div class="row"><button class="btn small orange" id="r-again">Try again</button><button class="btn small blue" id="r-base">Village</button></div><button class="btn small ghost" id="r-map">Map</button></div>', 'lose');
      if ($('#r-extra')) $('#r-extra').onclick = function () {
        modal('<h2>Preview video</h2><p>A rewarded ad would play here in the app. Nothing is charged.</p><div class="btns"><button class="btn green" id="ad-ok">Pretend I watched</button><button class="btn small ghost" id="m-close">Cancel</button></div>');
        $('#ad-ok').onclick = function () { extraUsed = true; closeModal(); s.status = 'play'; s.moves += 3; s.charge = 0; hud(); saveBattle(); toast('+3 moves! (Preview — a rewarded ad will go here in the app.)'); };
        $('#m-close').onclick = closeModal;
      };
    }
    if ($('#r-again')) $('#r-again').onclick = function () { closeModal(); if (pendingOpp) startPvp(pendingOpp); else start(s.level); };
    if ($('#r-base')) $('#r-base').onclick = function () { closeModal(); s = null; show('village'); };
    if ($('#r-map')) $('#r-map').onclick = function () { closeModal(); s = null; show(pendingOpp ? 'raid' : 'map'); };
    clearBattle();
    updateWallet();
  }

  // ---------- loop ----------
  var last = performance.now(), T = 0, bctx = vCv.getContext('2d'), slowT = 0, fastT = 0, lastDraw = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    // Under a modal (pause, results) the board barely changes: redraw ~8 times a second so taps stay instant.
    var covered = !$('#modal-root').hidden;
    var cc = $('#coach'); if (!cc.hidden) cc.classList.toggle('away', !!busy);
    if (covered && now - lastDraw < 120) return;
    var raw = (now - last) / 1000;
    var dt = Math.min(0.1, raw); last = now; T += dt; lastDraw = now;
    // adaptive quality: slow frames (software rendering, old phones) drop the canvas to 1x
    if (!covered) {
      if (raw > 0.034) { slowT += raw; fastT = 0; } else { fastT += raw; slowT = Math.max(0, slowT - raw * 0.5); }
      if (R.quality && slowT > 1.2) { R.setQuality(0); R.vis = {}; slowT = 0; }
    }
    if (screen === 'game' && s) {
      R.frame(s, T, dt);
      idleT += dt;
      if (idleT > 6 && !busy && s.status === 'play' && !R.hint && !replay) { R.hint = E.findMove(s); }
    } else {
      var ctx = cv.getContext('2d'), v = R.view, dpr = cv.width / Math.max(1, v.W);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // only the title screen shows the beach scene; the other screens cover the canvas completely
      if (screen === 'title') R.drawScene(ctx, v.W, v.H, T, save.up, { seaY: 0.12, castleY: 0.1, scale: 0.16 });
      if (screen === 'village') {
        var sz = vResize();
        if (sz) {
          bctx.setTransform(sz.d, 0, 0, sz.d, 0, 0);
          R.drawVillage(bctx, save.village.grid, { W: sz.w, H: sz.h, t: T, sel: vSel, skin: save.cosmetics.skin || 'default', cam: vCam, placing: !!(vTool || vMoveFrom), moveFrom: vMoveFrom });
          if (R.hasArt('flag') && !vCv._artTray) {
            vCv._artTray = 1;
            $$('#v-tray [data-vb]').forEach(function (c) {
              var x = c.getContext('2d'), k = D.BUILD[c.getAttribute('data-vb')].k;
              x.clearRect(0, 0, 72, 72); R.drawArt(x, k, 36, 66, 48, 0.4, {});
            });
            $$('#v-tray [data-deco]').forEach(function (c) {
              var x = c.getContext('2d'), id = c.getAttribute('data-deco');
              x.clearRect(0, 0, 72, 72); R.drawArt(x, id, 36, 66, 50, 0.4, {});
            });
          }
        }
      }
    }
  }
  window.addEventListener('resize', function () { R.resize(); R.vis = {}; if (screen === 'village') vResize(); });

  R.init(cv);
  Sfx.set('sound', save.sound); Sfx.set('music', save.music); soundLabels();
  show('title');
  if (M.RaidAPI && M.RaidAPI.connect) {
    M.RaidAPI.connect(save).then(function (res) {
      if (res && res.status && res.status.online) persist();
      var ev = res && res.inbox;
      if (ev && ev.length) {
        persist();
        var stole = ev.reduce(function (a, r) { return a + (r.stolen || 0); }, 0);
        toast((ev.length === 1 ? ev[0].name + ' stormed your village!' : ev.length + ' captains stormed your village!') + (stole ? ' They stole ' + stole + ' Sand.' : ''), 4000);
      }
    }).catch(function () {});
  }
  requestAnimationFrame(loop);
  if (document.fonts && document.fonts.load) document.fonts.load('20px "Lilita One"');

  // invite link / install referrer pre-fill, daily open, reward sync (all no-ops while the flag is off)
  if (refOn()) {
    Ref.recordDayOpen();
    try { Ref.ingestLaunch({ url: location.href }); } catch (e) {}
    Ref.readInstallReferrer().then(function (r) { if (r && r.ok && $('#modal-root').hidden) openCodePrompt(null); }).catch(function () {});
    var capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (capApp && capApp.addListener) capApp.addListener('appUrlOpen', function (e) { var r = Ref.ingestLaunch({ url: e && e.url }); if (r.ok) openCodePrompt(null); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { Ref.recordDayOpen(); refSync(); } });
    refSync();
  }

  // first-session welcome / streak
  function showWelcome() {
    modal('<h2>Welcome to the beach!</h2><p>Match treasures at the bottom to send crabs up each lane and topple the Flag Tower. Between sieges, build your own sandcastle village, and storm the beaches of other captains.</p><div class="btns"><button class="btn big orange nowrap" id="w-play">Start storming!</button><button class="btn small ghost" id="m-close">I\u2019ll look around</button></div>');
    $('#w-play').onclick = function () { closeModal(); show('map'); intro(0); };
    $('#m-close').onclick = closeModal;
  }
  var pendingBattle = loadBattle();
  if (pendingBattle) {
    offerResume(pendingBattle);
  } else if (bootEvents.login && !save.seen.welcome) {
    save.seen.welcome = 1; persist();
    // shown straight away (no delay), so the first tap on the menu is never swallowed by a modal fading in
    if (refOn() && Ref.shouldPrompt()) openCodePrompt(showWelcome); else showWelcome();
  } else if (bootEvents.login && !save.dailies.claimed) {
    setTimeout(function () { show('quests'); }, 400);
    if (refOn() && Ref.status().pendingCode) setTimeout(function () { openCodePrompt(null); }, 700);
  } else if (refOn() && Ref.status().pendingCode) {
    setTimeout(function () { openCodePrompt(null); }, 700);
  }
  if (bootEvents.incoming && bootEvents.incoming.length) {
    setTimeout(function () {
      var n = bootEvents.incoming.length, stole = bootEvents.incoming.reduce(function (a, r) { return a + (r.stolen || 0); }, 0);
      toast((n === 1 ? 'Someone stormed your village!' : n + ' captains stormed your village!') + (stole ? ' They stole ' + stole + ' Sand.' : ''), 4000);
    }, 900);
  }


  function policyUrl(page) {
    var base = (window.CCBrand && CCBrand.POLICY_BASE) || 'https://jonidge.com/pinchshore/';
    return base + page;
  }
  function wireLegalLinks() {
    [['link-privacy','privacy'],['link-terms','terms'],['link-support','support'],['link-deletion','data-deletion'],['t-privacy','privacy'],['t-terms','terms']].forEach(function (pair) {
      var a = document.getElementById(pair[0]);
      if (a) a.setAttribute('href', policyUrl(pair[1]));
    });
  }
  function openReport(target) {
    if (!target || !target.id || String(target.id).indexOf('bot-') === 0) {
      toast('You can only report another captain.');
      return;
    }
    modal('<h2>Report a captain</h2><p>Tell us why you are reporting <b>' + (target.name || 'this captain') + '</b>. We will review the name and recent storms. False reports may be ignored.</p>' +
      '<div class="btns">' +
      '<button class="btn orange" data-rsn="offensive_name">Offensive name</button>' +
      '<button class="btn orange" data-rsn="cheating">Cheating or unfair play</button>' +
      '<button class="btn orange" data-rsn="impersonation">Pretending to be someone else</button>' +
      '<button class="btn orange" data-rsn="other">Something else</button>' +
      '<button class="btn small ghost" id="m-close">Cancel</button></div>');
    $$('#modal [data-rsn]').forEach(function (b) {
      b.onclick = function () {
        var reason = b.getAttribute('data-rsn');
        closeModal();
        var api = M.RaidAPI;
        if (api && api.reportPlayer) {
          api.reportPlayer(target.id, reason).then(function (res) {
            toast((res && res.ok) ? 'Thanks. We have your report.' : 'Could not send the report just now. Please try again later.');
          });
        } else toast('Reporting is not available offline.');
      };
    });
    if ($('#m-close')) $('#m-close').onclick = closeModal;
  }
  function confirmDeleteAccount() {
    modal('<h2>Delete my account &amp; data</h2><p>This removes your captain, village and storm history from our servers and clears the game from this device. This cannot be undone.</p>' +
      '<div class="btns"><button class="btn orange" id="del-yes">Delete everything</button><button class="btn small ghost" id="m-close">Keep my data</button></div>');
    if ($('#m-close')) $('#m-close').onclick = closeModal;
    $('#del-yes').onclick = function () {
      $('#del-yes').disabled = true;
      var api = M.RaidAPI;
      var done = function () {
        try { localStorage.removeItem('pinchshore-save-v1'); } catch (e) {}
        try { localStorage.removeItem('clawcastle-save-v1'); } catch (e) {}
        try { localStorage.removeItem('pinchshore-offline'); } catch (e) {}
        try { localStorage.removeItem('clawcastle-offline'); } catch (e) {}
        try { localStorage.removeItem('pinchshore-cloud-meta-v1'); localStorage.removeItem('pinchshore-save-backup-v1'); } catch (e) {}
        if (window.CCReferrals) CCReferrals.clearLocal();
        closeModal();
        toast('Your account and local save have been deleted.');
        setTimeout(function () { location.reload(); }, 800);
      };
      var wipeCloud = cloudOn() ? CS.wipe(M.defaults()) : Promise.resolve(); // the backup in the player's own iCloud / Play Games too
      wipeCloud.catch(function () {}).then(function () {
        if (api && api.deleteMyData) {
          api.deleteMyData().then(function () { done(); }).catch(function () { done(); });
        } else done();
      });
    };
  }
  if ($('#btn-delete-account')) $('#btn-delete-account').onclick = function () { Sfx.play('click'); confirmDeleteAccount(); };

  // ---- Restore purchases (store app builds only; hidden on the web, where there is nothing to restore) ----
  function applyOwned(res, loud) {
    var added = (res && res.ok) ? CS.applyEntitlements(save, res.skus) : [];
    if (added.length) { persist(); cloudNotify('purchase'); updateWallet(); if (screen === 'shop') buildShop(); }
    if (loud) {
      if (!res || !res.ok) toast('Could not reach the store. Try again in a moment.');
      else toast(added.length ? 'Restored: ' + added.map(function (k) { var p = M.SHOP.filter(function (x) { return x.sku === k; })[0]; return p ? p.name : k; }).join(', ') : 'Everything you bought is already here.', 3000);
    }
    return added;
  }
  function restorePurchases() {
    if (!window.IAP || !window.IAP.restore || !CS) return Promise.resolve([]);
    var b = $('#btn-restore'); if (b) b.disabled = true;
    return window.IAP.restore().then(function (res) { if (b) b.disabled = false; return applyOwned(res, true); });
  }
  (function initRestore() {
    // Intended: the Restore button follows IAP availability, NOT the cloud-save flag. Apple (and good practice on Play) require
    // Restore Purchases for non-consumables in any build that sells them, whether or not cloud save is switched on.
    var b = $('#btn-restore'), avail = !!(window.IAP && window.IAP.available && window.IAP.available());
    if (b) { b.hidden = !avail; b.onclick = function () { Sfx.play('click'); restorePurchases(); }; }
    if (avail && window.IAP.ownedOnStart && CS) window.IAP.ownedOnStart().then(function (r) { applyOwned(r, false); }).catch(function () {});
    var note = $('#cloud-note');
    if (note && cloudOn()) { note.hidden = false; $('#cloud-where').textContent = CS.status().kind === 'icloud' ? 'iCloud' : CS.status().kind === 'playgames' ? 'Google Play Games' : 'cloud'; }
  })();
  // cloud sync on launch, on resume and when going to the background (all no-ops while the flag is off)
  if (cloudOn()) {
    setTimeout(function () { cloudSync('launch'); }, 300);
    document.addEventListener('visibilitychange', function () { if (document.hidden) cloudNotify('background'); else cloudSync('resume'); });
    var capApp2 = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (capApp2 && capApp2.addListener) {
      capApp2.addListener('pause', function () { cloudNotify('background'); });
      capApp2.addListener('resume', function () { cloudSync('resume'); });
    }
  }
  wireLegalLinks();
  if (typeof CCBrand !== 'undefined' && CCBrand.apply) CCBrand.apply(document);

  window.__cc = {
    get state() { return s; }, get screen() { return screen; }, get busy() { return busy; }, get save() { return save; },
    get paused() { return paused; }, get lastCycleMs() { return lastCycleMs; }, get lastCycleInfo() { return lastCycleInfo; }, get speed() { return speedMul; }, get battleId() { return battleId; },
    set fast(v) { FAST = !!v; }, E: E, M: M, start: start, startPvp: startPvp, show: show, intro: intro,
    openNamePicker: openNamePicker, openReport: openReport, confirmDeleteAccount: confirmDeleteAccount, setName: function (n) { var e = M.setName(save, n); if (!e) persist(); return e; },
    botMove: function () { if (!s || busy || s.status !== 'play') return false; var m = E.botMove(s); if (!m) return false; runMove(m[0], m[1]); return true; },
    attempt: attempt, openChest: openChest, openInvite: openInvite, openCodePrompt: openCodePrompt, Ref: Ref,
    reset: function () { save = M.defaults(); persist(); },
    CS: CS, cloudSync: cloudSync, restorePurchases: restorePurchases
  };
})();
