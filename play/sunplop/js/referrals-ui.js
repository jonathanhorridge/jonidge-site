/* Invite-a-friend UI for Sunplop (logic: js/referrals.js, design: /workspace/referrals/SPEC.md).
 * Nothing here renders unless SUNPLOP_CONFIG.referrals.enabled is true (default false). Strings are kept in this file
 * (en, de, fr, es, pt) so the feature can be dropped in or removed without touching i18n.js.
 * Never a gate: every screen has "Not now" / Close, the game is fully playable without a code, no rating/review asks,
 * no contacts access, system share sheet only, and the friend is never promised Rays. Hidden for players the store
 * reports as under 13. */
(function (root) {
  'use strict';
  var STR = {
    en: { title: 'Invite a friend', shop_sub: 'Friends play, you earn Rays', code: 'Your invite code', copy: 'Copy', share: 'Share', copied: 'Copied',
      how: 'How it works: share your code with one friend at a time. When your friend has played a few puzzles, you get {a} Rays. If they keep playing, you get {b} more. Up to {cap} friends.',
      optional: 'Inviting is optional. Nobody needs a code to play.', progress: '{n} of {cap} invites used',
      full: '{cap} of {cap} invites used. Thank you! Friends can still use your code to play.',
      waiting: 'We’ll add your invite reward when you’re back online.',
      have: 'Have a friend’s code?', have_body: 'Optional. If a friend invited you, you can enter their code here.', prefilled: 'A friend’s code was found:',
      paste: 'Paste', not_now: 'Not now', confirm: 'Confirm', close: 'Close', placeholder: 'e.g. AB3K9Q',
      saved: 'Thanks! The code is saved.', saved_off: 'Thanks! The code is saved and will be sent when you’re online.',
      used: 'Friend’s code: {code}', e_format: 'That code doesn’t look right. Codes have 6 letters and numbers.', e_own: 'That’s your own code.',
      e_already: 'A friend’s code is already saved on this device.', e_rate: 'Too many tries today. Please try again tomorrow.',
      e_full: 'That code can’t take more friends right now. You can play as usual or try another code.', e_unknown: 'We couldn’t find that code. You can try another one.',
      rew_a: 'Your friend finished their first games. You earned {n} Rays. Thank you for sharing.',
      rew_b: 'Your friend keeps playing. You earned {n} more Rays. Thank you for sharing.', ok: 'OK',
      share_text: 'Play Sunplop with me! Use my invite code {code} when you open the app, or this link: {link}' },
    de: { title: 'Freund einladen', shop_sub: 'Freunde spielen, du bekommst Strahlen', code: 'Dein Einladungscode', copy: 'Kopieren', share: 'Teilen', copied: 'Kopiert',
      how: 'So geht’s: Teile deinen Code mit jeweils einer Person. Wenn sie ein paar Rätsel gespielt hat, bekommst du {a} Strahlen. Spielt sie weiter, bekommst du {b} mehr. Bis zu {cap} Freunde.',
      optional: 'Einladen ist freiwillig. Niemand braucht einen Code zum Spielen.', progress: '{n} von {cap} Einladungen genutzt',
      full: '{cap} von {cap} Einladungen genutzt. Danke! Freunde können deinen Code weiter zum Spielen nutzen.',
      waiting: 'Wir schreiben dir die Belohnung gut, sobald du wieder online bist.',
      have: 'Code von einem Freund?', have_body: 'Freiwillig. Wenn dich jemand eingeladen hat, kannst du den Code hier eingeben.', prefilled: 'Code eines Freundes gefunden:',
      paste: 'Einfügen', not_now: 'Nicht jetzt', confirm: 'Bestätigen', close: 'Schließen', placeholder: 'z. B. AB3K9Q',
      saved: 'Danke! Der Code ist gespeichert.', saved_off: 'Danke! Der Code ist gespeichert und wird gesendet, sobald du online bist.',
      used: 'Code eines Freundes: {code}', e_format: 'Dieser Code stimmt nicht. Codes haben 6 Buchstaben und Ziffern.', e_own: 'Das ist dein eigener Code.',
      e_already: 'Auf diesem Gerät ist schon ein Code gespeichert.', e_rate: 'Zu viele Versuche heute. Bitte morgen erneut versuchen.',
      e_full: 'Dieser Code kann gerade keine weiteren Freunde aufnehmen. Du kannst ganz normal spielen oder einen anderen Code eingeben.', e_unknown: 'Diesen Code haben wir nicht gefunden. Du kannst einen anderen eingeben.',
      rew_a: 'Deine Freundin oder dein Freund hat die ersten Spiele beendet. Du bekommst {n} Strahlen. Danke fürs Teilen.',
      rew_b: 'Deine Freundin oder dein Freund spielt weiter. Du bekommst {n} weitere Strahlen. Danke fürs Teilen.', ok: 'OK',
      share_text: 'Spiel Sunplop mit mir! Gib beim Öffnen der App meinen Einladungscode {code} ein oder nutze diesen Link: {link}' },
    fr: { title: 'Inviter un ami', shop_sub: 'Vos amis jouent, vous gagnez des Rayons', code: 'Votre code d’invitation', copy: 'Copier', share: 'Partager', copied: 'Copié',
      how: 'Comment ça marche : partagez votre code avec une personne à la fois. Quand elle a joué quelques puzzles, vous recevez {a} Rayons. Si elle continue à jouer, vous en recevez {b} de plus. Jusqu’à {cap} amis.',
      optional: 'Inviter est facultatif. Personne n’a besoin d’un code pour jouer.', progress: '{n} invitations sur {cap} utilisées',
      full: '{cap} invitations sur {cap} utilisées. Merci ! Vos amis peuvent toujours utiliser votre code pour jouer.',
      waiting: 'Nous ajouterons votre récompense dès que vous serez de nouveau en ligne.',
      have: 'Un code d’un ami ?', have_body: 'Facultatif. Si un ami vous a invité, vous pouvez saisir son code ici.', prefilled: 'Code d’un ami trouvé :',
      paste: 'Coller', not_now: 'Pas maintenant', confirm: 'Confirmer', close: 'Fermer', placeholder: 'ex. AB3K9Q',
      saved: 'Merci ! Le code est enregistré.', saved_off: 'Merci ! Le code est enregistré et sera envoyé dès que vous serez en ligne.',
      used: 'Code d’un ami : {code}', e_format: 'Ce code ne semble pas correct. Les codes ont 6 lettres et chiffres.', e_own: 'C’est votre propre code.',
      e_already: 'Un code est déjà enregistré sur cet appareil.', e_rate: 'Trop d’essais aujourd’hui. Réessayez demain.',
      e_full: 'Ce code ne peut plus accueillir d’amis pour le moment. Vous pouvez jouer normalement ou essayer un autre code.', e_unknown: 'Nous n’avons pas trouvé ce code. Vous pouvez en essayer un autre.',
      rew_a: 'Votre ami a terminé ses premières parties. Vous gagnez {n} Rayons. Merci d’avoir partagé.',
      rew_b: 'Votre ami continue à jouer. Vous gagnez {n} Rayons de plus. Merci d’avoir partagé.', ok: 'OK',
      share_text: 'Joue à Sunplop avec moi ! Utilise mon code d’invitation {code} en ouvrant l’app, ou ce lien : {link}' },
    es: { title: 'Invitar a un amigo', shop_sub: 'Tus amigos juegan, tú ganas Rayos', code: 'Tu código de invitación', copy: 'Copiar', share: 'Compartir', copied: 'Copiado',
      how: 'Cómo funciona: comparte tu código con una persona cada vez. Cuando haya jugado algunos puzles, recibes {a} Rayos. Si sigue jugando, recibes {b} más. Hasta {cap} amigos.',
      optional: 'Invitar es opcional. Nadie necesita un código para jugar.', progress: '{n} de {cap} invitaciones usadas',
      full: '{cap} de {cap} invitaciones usadas. ¡Gracias! Tus amigos pueden seguir usando tu código para jugar.',
      waiting: 'Añadiremos tu recompensa cuando vuelvas a estar en línea.',
      have: '¿Tienes el código de un amigo?', have_body: 'Opcional. Si un amigo te invitó, puedes introducir su código aquí.', prefilled: 'Se encontró el código de un amigo:',
      paste: 'Pegar', not_now: 'Ahora no', confirm: 'Confirmar', close: 'Cerrar', placeholder: 'p. ej. AB3K9Q',
      saved: '¡Gracias! El código está guardado.', saved_off: '¡Gracias! El código está guardado y se enviará cuando estés en línea.',
      used: 'Código de un amigo: {code}', e_format: 'Ese código no parece correcto. Los códigos tienen 6 letras y números.', e_own: 'Ese es tu propio código.',
      e_already: 'Ya hay un código guardado en este dispositivo.', e_rate: 'Demasiados intentos hoy. Vuelve a intentarlo mañana.',
      e_full: 'Ese código no admite más amigos ahora mismo. Puedes jugar con normalidad o probar otro código.', e_unknown: 'No encontramos ese código. Puedes probar otro.',
      rew_a: 'Tu amigo terminó sus primeras partidas. Has ganado {n} Rayos. Gracias por compartir.',
      rew_b: 'Tu amigo sigue jugando. Has ganado {n} Rayos más. Gracias por compartir.', ok: 'OK',
      share_text: '¡Juega a Sunplop conmigo! Usa mi código de invitación {code} al abrir la app, o este enlace: {link}' },
    pt: { title: 'Convidar um amigo', shop_sub: 'Os teus amigos jogam, tu ganhas Raios', code: 'O teu código de convite', copy: 'Copiar', share: 'Partilhar', copied: 'Copiado',
      how: 'Como funciona: partilha o teu código com uma pessoa de cada vez. Quando ela tiver jogado alguns puzzles, recebes {a} Raios. Se continuar a jogar, recebes mais {b}. Até {cap} amigos.',
      optional: 'Convidar é opcional. Ninguém precisa de um código para jogar.', progress: '{n} de {cap} convites usados',
      full: '{cap} de {cap} convites usados. Obrigado! Os teus amigos podem continuar a usar o teu código para jogar.',
      waiting: 'Vamos adicionar a tua recompensa quando voltares a estar online.',
      have: 'Tens o código de um amigo?', have_body: 'Opcional. Se um amigo te convidou, podes introduzir o código dele aqui.', prefilled: 'Encontrámos o código de um amigo:',
      paste: 'Colar', not_now: 'Agora não', confirm: 'Confirmar', close: 'Fechar', placeholder: 'ex.: AB3K9Q',
      saved: 'Obrigado! O código foi guardado.', saved_off: 'Obrigado! O código foi guardado e será enviado quando estiveres online.',
      used: 'Código de um amigo: {code}', e_format: 'Esse código não parece correto. Os códigos têm 6 letras e números.', e_own: 'Esse é o teu próprio código.',
      e_already: 'Já existe um código guardado neste dispositivo.', e_rate: 'Demasiadas tentativas hoje. Tenta novamente amanhã.',
      e_full: 'Esse código não aceita mais amigos de momento. Podes jogar normalmente ou tentar outro código.', e_unknown: 'Não encontrámos esse código. Podes tentar outro.',
      rew_a: 'O teu amigo terminou os primeiros jogos. Ganhaste {n} Raios. Obrigado por partilhares.',
      rew_b: 'O teu amigo continua a jogar. Ganhaste mais {n} Raios. Obrigado por partilhares.', ok: 'OK',
      share_text: 'Joga Sunplop comigo! Usa o meu código de convite {code} quando abrires a app, ou este link: {link}' }
  };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var X = null, R = root.Referrals;
  function L() { return STR[(root.I18N && root.I18N.lang) || 'en'] || STR.en; }
  function t(k, v) { var s = L()[k] || STR.en[k] || k; Object.keys(v || {}).forEach(function (n) { s = s.split('{' + n + '}').join(v[n]); }); return s; }
  function visible() { return !!(X && R && R.enabled() && !X.isChild()); }

  function shareText() { var s = R.status(); return t('share_text', { code: s.code, link: s.link }); }
  function errText(reason) { return t({ format: 'e_format', own: 'e_own', already: 'e_already', rate: 'e_rate', unknown: 'e_unknown' }[reason] || 'e_format'); }

  /** "Invite a friend" sheet: code, Copy, Share, how it works, progress. */
  function openInvite() {
    if (!visible()) return;
    var s = R.status(), full = s.successfulInvites >= s.cap;
    var h = '<div style="font-size:48px;text-align:center">🤝</div><h2>' + t('title') + '</h2>' +
      '<p class="small">' + t('code') + '</p><div class="ref-code" id="ref-code" style="font:800 34px/1.2 ui-monospace,monospace;letter-spacing:4px;text-align:center;margin:4px 0 10px">' + esc(s.code) + '</div>' +
      '<div class="actions"><button class="btn block" data-ref-share>' + t('share') + '</button><button class="btn ghost block" data-ref-copy>' + t('copy') + '</button></div>' +
      '<p class="small">' + t('how', { a: s.rewardA, b: s.rewardB, cap: s.cap }) + '</p>' +
      '<p class="small"><b id="ref-progress">' + (full ? t('full', { cap: s.cap }) : t('progress', { n: s.successfulInvites, cap: s.cap })) + '</b></p>' +
      (!s.online && s.queued ? '<p class="small muted" id="ref-waiting">' + t('waiting') + '</p>' : '') +
      '<p class="small muted">' + t('optional') + '</p>' +
      '<div class="actions"><button class="btn ghost block" data-x>' + t('close') + '</button></div>';
    X.modal(h, function (el, close) {
      el.querySelector('[data-ref-share]').onclick = function () { X.share(shareText()); };
      el.querySelector('[data-ref-copy]').onclick = function () { X.copyText(shareText()); };
      el.querySelector('[data-x]').onclick = close;
    });
  }

  /** "Have a friend's code?" card: first launch (skippable) and Settings. Pre-filled codes need an explicit Confirm. */
  function openCodeEntry(fromFirstLaunch) {
    if (!visible()) return;
    var s = R.status();
    if (s.redeemedCode && s.redeemState !== 'rejected') {
      return X.modal('<h2>' + t('have') + '</h2><p>' + t('used', { code: esc(s.redeemedCode) }) + '</p><div class="actions"><button class="btn ghost block" data-x>' + t('close') + '</button></div>',
        function (el, close) { el.querySelector('[data-x]').onclick = close; });
    }
    var pre = s.prefill || '';
    var h = '<h2>' + t('have') + '</h2><p class="small">' + (pre ? t('prefilled') : t('have_body')) + '</p>' +
      (s.redeemState === 'rejected' && { unknown: 1, self: 1, full: 1 }[s.redeemReason] ? '<p class="small" style="color:#C0392B">' + t({ unknown: 'e_unknown', self: 'e_own', full: 'e_full' }[s.redeemReason]) + '</p>' : '') +
      '<div class="row" style="gap:8px"><input id="ref-input" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="' + t('placeholder') + '" value="' + esc(pre) + '" style="flex:1;font:700 22px ui-monospace,monospace;letter-spacing:3px;text-transform:uppercase;padding:10px;border-radius:12px;border:2px solid #E8D9C2;min-width:0">' +
      '<button class="btn ghost sm" data-ref-paste>' + t('paste') + '</button></div><p class="small" id="ref-err" style="color:#C0392B;min-height:1.2em"></p>' +
      '<div class="actions"><button class="btn block" data-ref-ok>' + t('confirm') + '</button><button class="btn ghost block" data-ref-later>' + t('not_now') + '</button></div>';
    X.modal(h, function (el, close) {
      var inp = el.querySelector('#ref-input'), err = el.querySelector('#ref-err');
      el.querySelector('[data-ref-paste]').onclick = function () {
        try { navigator.clipboard.readText().then(function (v) { inp.value = String(v || '').trim().slice(0, 8); }, function () {}); } catch (e) {}
      };
      el.querySelector('[data-ref-ok]').onclick = function () {
        var r = R.applyCode(inp.value);
        if (!r.ok) { err.textContent = errText(r.reason); return; }
        close(); X.toast(t(R.status().online ? 'saved' : 'saved_off'), 3200); sync();
      };
      el.querySelector('[data-ref-later]').onclick = function () { if (fromFirstLaunch) R.dismissPrompt(); close(); };
    }, { sticky: !!fromFirstLaunch });
  }

  /** After the first-launch help: offer the (skippable) code card once, or when a link / Play referrer pre-filled a code. */
  function maybeFirstLaunch() {
    if (!visible()) return;
    var s = R.status(), st = R.state();
    if ((s.redeemedCode && s.redeemState !== 'rejected') || (st.promptDone && !s.prefill)) return;
    setTimeout(function () { openCodeEntry(true); }, 350);
  }

  /** Flush the queue, then add any inviter rewards (Rays) and say thank you. Safe to call often; no-op when off/offline. */
  var syncing = false;
  function sync() {
    if (!X || !R || !R.enabled() || syncing) return Promise.resolve([]);
    syncing = true;
    return R.flush().then(function () { return R.pullInboxAndGrant(function (n) { X.grant(n); }); }).then(function (got) {
      syncing = false;
      if (got.length) {
        var msg = got.map(function (g) { return t(g.kind === 'B' ? 'rew_b' : 'rew_a', { n: g.amount }); }).join('<br><br>');
        X.modal('<div style="font-size:52px;text-align:center">🤝</div><h2>' + t('title') + '</h2><p>' + msg + '</p><div class="actions"><button class="btn block" data-x>' + t('ok') + '</button></div>',
          function (el, close) { el.querySelector('[data-x]').onclick = close; });
        X.celebrate();
      }
      return got;
    }, function () { syncing = false; return []; });
  }

  /** Android only, once per install: read the Play install referrer (local plugin) and pre-fill the code. */
  function readPlayReferrer() {
    var P = root.Platform, st = R.state();
    if (!P || !P.native || P.os !== 'android' || !P.N || !P.N.InstallReferrer || st.referrerRead) return Promise.resolve(null);
    return P.N.InstallReferrer.get().then(function (r) { return R.ingestLaunch({ playReferrer: (r && r.referrer) || '' }); }, function () { return null; });
  }

  function start(ctx) {
    X = ctx;
    if (!R || !R.enabled()) return;
    var P = root.Platform;
    if (P && P.native && P.N && P.N.App && P.N.App.addListener) {
      P.N.App.addListener('appUrlOpen', function (e) { if (R.ingestLaunch({ url: e && e.url })) openCodeEntry(false); });
      P.N.App.addListener('resume', function () { sync(); });
    }
    try { root.addEventListener('online', function () { sync(); }); } catch (e) {}
    readPlayReferrer();
    sync();
  }

  function settingsRows() {
    if (!visible()) return '';
    return '<div class="section-t">' + t('title') + '</div><div class="set-list">' +
      '<button class="set-link" data-set="ref_invite"><span>🤝 ' + t('title') + '</span><span class="chev">›</span></button>' +
      '<button class="set-link" data-set="ref_code"><span>🎟️ ' + t('have') + '</span><span class="chev">›</span></button></div>';
  }
  function settingsAction(k) {
    if (k === 'ref_invite') { openInvite(); return true; }
    if (k === 'ref_code') { openCodeEntry(false); return true; }
    return false;
  }
  function shopCard() {
    if (!visible()) return '';
    return '<div class="card item" data-ref-open><div class="ic" style="background:#EAF7EE">🤝</div><div class="txt"><b>' + t('title') + '</b><small>' + t('shop_sub') + '</small></div>' +
      '<button class="btn ghost sm" data-ref-open>' + t('share') + '</button></div>';
  }
  try { document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-ref-open]') && !e.target.closest('#modal-root')) openInvite(); }); } catch (e) {}

  root.ReferralsUI = { start: start, sync: sync, visible: visible, openInvite: openInvite, openCodeEntry: openCodeEntry, maybeFirstLaunch: maybeFirstLaunch,
    settingsRows: settingsRows, settingsAction: settingsAction, shopCard: shopCard, shareText: shareText, STRINGS: STR,
    recordPlayUnit: function () { if (R && R.enabled()) { R.recordPlayUnit(); R.flush(); } },   // silent: no popup mid-game
    recordDayOpen: function (k) { if (R && R.enabled()) { R.recordDayOpen(k); sync(); } } };
})(typeof self !== 'undefined' ? self : this);
