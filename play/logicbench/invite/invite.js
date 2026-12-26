/*!
 * Jonidge Invite — shared "Invite a Friend" module.
 * Zero dependencies (QR via qr.js, loaded automatically from the same folder if missing).
 * Offline-ready, local-only: no contacts, no auto-messages, no tracking, never unlocks Pro.
 * Exposes window.JonidgeInvite.
 */
(function () {
  "use strict";
  if (window.JonidgeInvite) return;

  var BASE = "https://jonidge.com/play/";
  var CODE_RE = /^[A-Z0-9]{8}$/;
  var MAX_CHALLENGE = 8000; // Copy Link / Share may carry a shared project; the QR code falls back to the plain invite link when it cannot fit (QR stays within version 10).
  var ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I to keep codes easy to type
  var scriptSrc = (document.currentScript && document.currentScript.src) || "";

  var A = null;            // adapter
  var inited = false;
  var initTime = 0;
  var ui = {};
  var lastFocus = null;

  // ---------- storage helpers (never throw) ----------
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function slug() { return A && A.slug ? A.slug : "app"; }
  function kMy() { return "jonidge.invite.myCode." + slug(); }
  function kPack() { return "jonidge.invite.friendPack." + slug(); }
  function kRedeemed() { return "jonidge.invite.redeemed." + slug(); }
  function kPrompt() { return "jonidge.invite.promptDay." + slug(); }

  function myCode() {
    var c = lsGet(kMy());
    if (c && CODE_RE.test(c)) return c;
    var out = "";
    var buf = new Uint8Array(8);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(buf);
    else for (var j = 0; j < 8; j++) buf[j] = Math.floor(Math.random() * 256);
    for (var i = 0; i < 8; i++) out += ALPHABET[buf[i] % ALPHABET.length];
    lsSet(kMy(), out);
    return out;
  }
  function normCode(s) { return String(s == null ? "" : s).trim().toUpperCase().replace(/[\s-]+/g, ""); }

  // ---------- payload encoding ----------
  function b64urlEncode(str) {
    var bytes = new TextEncoder().encode(str), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlDecode(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad chars");
    var b = s.replace(/-/g, "+").replace(/_/g, "/");
    while (b.length % 4) b += "=";
    var bin = atob(b), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
  var BAD_KEYS = { "__proto__": 1, "prototype": 1, "constructor": 1 };
  function safeShape(v, depth) {
    if (depth > 8) return false;
    if (v === null) return true;
    var t = typeof v;
    if (t === "string") return v.length <= MAX_CHALLENGE;
    if (t === "number") return isFinite(v);
    if (t === "boolean") return true;
    if (t !== "object") return false;
    if (Array.isArray(v)) { if (v.length > 500) return false; for (var i = 0; i < v.length; i++) if (!safeShape(v[i], depth + 1)) return false; return true; }
    var keys = Object.keys(v);
    if (keys.length > 200) return false;
    for (var k = 0; k < keys.length; k++) { if (BAD_KEYS[keys[k]]) return false; if (!safeShape(v[keys[k]], depth + 1)) return false; }
    return true;
  }
  /** Strictly parse a challenge param. Returns the payload object or null. Never evaluates. */
  function parseChallenge(param) {
    if (typeof param !== "string" || !param || param.length > MAX_CHALLENGE) return null;
    try {
      var obj = JSON.parse(b64urlDecode(param));
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
      if (!safeShape(obj, 0)) return null;
      if (obj.label != null && typeof obj.label !== "string") return null;
      if (typeof obj.label === "string" && obj.label.length > 120) obj.label = obj.label.slice(0, 120);
      if (!("data" in obj) && !("label" in obj)) return null;
      return obj;
    } catch (e) { return null; }
  }
  function currentShare() {
    var p = null;
    try { if (A && typeof A.getSharePayload === "function") p = A.getSharePayload(); } catch (e) { p = null; }
    if (!p || typeof p !== "object") return null;
    var out = { label: typeof p.label === "string" ? p.label.slice(0, 120) : "", data: p.data === undefined ? null : p.data };
    if (!safeShape(out, 0)) return null;
    return out;
  }
  function encodeChallenge(payload) {
    try { var s = b64urlEncode(JSON.stringify(payload)); return s.length <= MAX_CHALLENGE ? s : null; } catch (e) { return null; }
  }
  /** True when the app offers a share payload that cannot be encoded within MAX_CHALLENGE. */
  function shareTooLarge() {
    var raw = null;
    try { if (A && typeof A.getSharePayload === "function") raw = A.getSharePayload(); } catch (e) { raw = null; }
    if (!raw || typeof raw !== "object") return false;
    var p = currentShare();
    if (!p) return true;
    return !encodeChallenge(p);
  }
  function buildLink(withChallenge) {
    var url = BASE + encodeURIComponent(slug()) + "/?invite=" + myCode();
    if (withChallenge) {
      var p = currentShare();
      var enc = p ? encodeChallenge(p) : null;
      if (enc) url += "&challenge=" + enc;
    }
    return url;
  }

  // ---------- friend pack ----------
  function isFriendPackUnlocked(s) {
    s = s || slug();
    return lsGet("jonidge.invite.friendPack." + s) === "1";
  }
  function unlockFriendPack(reason) {
    if (isFriendPackUnlocked()) return false;
    lsSet(kPack(), "1");
    var items = packItems();
    toast("Friend Pack unlocked: " + items.join(", ") + ".");
    try { if (A && typeof A.onFriendPackUnlocked === "function") A.onFriendPackUnlocked(); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("jonidge:friendpack", { detail: { slug: slug(), reason: reason } })); } catch (e) {}
    renderPack();
    return true;
  }
  function packItems() {
    var it = (A && Array.isArray(A.friendPackItems)) ? A.friendPackItems.slice(0, 3).map(String) : [];
    while (it.length < 3) it.push("Bonus cosmetic " + (it.length + 1));
    return it;
  }

  // ---------- redeem ----------
  /** Returns { ok, reason, message } */
  function redeem(code) {
    var c = normCode(code);
    if (!CODE_RE.test(c)) return { ok: false, reason: "format", message: "Codes are 8 letters or digits." };
    if (c === myCode()) return { ok: false, reason: "self", message: "That's your own code. Share it with a friend instead." };
    if (lsGet(kRedeemed())) return { ok: false, reason: "already", message: "A friend code was already redeemed on this device." };
    lsSet(kRedeemed(), c);
    var fresh = unlockFriendPack("redeem");
    return { ok: true, reason: "redeemed", message: fresh ? "Friend code redeemed. Friend Pack unlocked!" : "Friend code redeemed. Thanks!" };
  }

  // ---------- DOM helpers ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function ensureQR(cb) {
    if (window.JonidgeQR) return cb(true);
    var s = document.createElement("script");
    var base = scriptSrc ? scriptSrc.replace(/[^\/]*$/, "") : "./invite/";
    s.src = base + "qr.js";
    s.onload = function () { cb(!!window.JonidgeQR); };
    s.onerror = function () { cb(false); };
    document.head.appendChild(s);
  }
  var toastTimer = null;
  function toast(msg) {
    if (!ui.toast) { ui.toast = el("div", "ji-toast"); ui.toast.setAttribute("role", "status"); document.body.appendChild(ui.toast); }
    ui.toast.textContent = msg; ui.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { ui.toast.hidden = true; }, 3200);
  }

  // ---------- modal ----------
  function buildModal() {
    if (ui.overlay) return;
    var ov = el("div", "ji-overlay"); ov.hidden = true; ov.id = "jiOverlay";
    var dlg = el("div", "ji-dialog"); dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-labelledby", "jiTitle");
    var head = el("div", "ji-head");
    var title = el("h2", "ji-title", "Invite a Friend"); title.id = "jiTitle";
    var x = el("button", "ji-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.id = "jiClose";
    head.appendChild(title); head.appendChild(x);
    var sub = el("p", "ji-sub"); sub.id = "jiSub";

    var card = el("div", "ji-card"); card.id = "jiCard";
    var qr = el("div", "ji-qr"); qr.id = "jiQr"; qr.setAttribute("aria-label", "QR code for your invite link");
    var code = el("div", "ji-code"); code.id = "jiMyCode";
    var link = el("input", "ji-link"); link.id = "jiLink"; link.readOnly = true; link.setAttribute("aria-label", "Your invite link");
    var note = el("p", "ji-note"); note.id = "jiQrNote";
    var bigNote = el("p", "ji-note ji-big-note"); bigNote.id = "jiBigNote"; bigNote.hidden = true;
    card.appendChild(qr); card.appendChild(code); card.appendChild(link); card.appendChild(note); card.appendChild(bigNote);

    var actions = el("div", "ji-actions");
    var share = el("button", "ji-btn ji-btn-primary", "Share"); share.type = "button"; share.id = "jiShare";
    var copy = el("button", "ji-btn", "Copy Link"); copy.type = "button"; copy.id = "jiCopy";
    var dl = el("button", "ji-btn", "Download PNG Card"); dl.type = "button"; dl.id = "jiDownload";
    actions.appendChild(share); actions.appendChild(copy); actions.appendChild(dl);

    var rs = el("div", "ji-section");
    var rh = el("h3", "ji-h", "Redeem a Friend's Code");
    var row = el("div", "ji-redeem");
    var inp = el("input", "ji-input"); inp.id = "jiRedeemInput"; inp.maxLength = 12; inp.placeholder = "ABCD2345"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("aria-label", "Friend's code");
    var rb = el("button", "ji-btn", "Redeem"); rb.type = "button"; rb.id = "jiRedeemBtn";
    row.appendChild(inp); row.appendChild(rb);
    var msg = el("p", "ji-msg"); msg.id = "jiRedeemMsg"; msg.setAttribute("role", "status");
    rs.appendChild(rh); rs.appendChild(row); rs.appendChild(msg);

    var ps = el("div", "ji-section ji-pack"); ps.id = "jiPack";
    var ph = el("h3", "ji-h", "Friend Pack");
    var pst = el("p", "ji-pack-status"); pst.id = "jiPackStatus";
    var ul = el("ul"); ul.id = "jiPackList";
    var fine = el("p", "ji-fine", "Bonus cosmetics only. Sharing is optional and never required to play.");
    ps.appendChild(ph); ps.appendChild(pst); ps.appendChild(ul); ps.appendChild(fine);

    dlg.appendChild(head); dlg.appendChild(sub); dlg.appendChild(card); dlg.appendChild(actions); dlg.appendChild(rs); dlg.appendChild(ps);
    ov.appendChild(dlg); document.body.appendChild(ov);
    ui.overlay = ov; ui.dialog = dlg; ui.sub = sub; ui.qr = qr; ui.code = code; ui.link = link; ui.note = note; ui.bigNote = bigNote; ui.redeemInput = inp; ui.redeemMsg = msg;

    x.addEventListener("click", closeModal);
    ov.addEventListener("click", function (e) { if (e.target === ov) closeModal(); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); closeModal(); }
      if (e.key === "Tab") { // simple focus trap
        var f = dlg.querySelectorAll("button, input, [href], [tabindex]:not([tabindex='-1'])");
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    share.addEventListener("click", function () { shareLink(); });
    copy.addEventListener("click", function () { copyLink(); });
    dl.addEventListener("click", function () { downloadCard(); });
    function doRedeem() {
      var r = redeem(inp.value);
      msg.textContent = r.message; msg.className = "ji-msg " + (r.ok ? "ji-ok" : "ji-err");
      if (r.ok) inp.value = "";
    }
    rb.addEventListener("click", doRedeem);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doRedeem(); } });
  }

  function renderPack() {
    if (!ui.overlay) return;
    var un = isFriendPackUnlocked();
    var st = document.getElementById("jiPackStatus"), ul = document.getElementById("jiPackList"), ps = document.getElementById("jiPack");
    st.textContent = un ? "Unlocked: 3 bonus cosmetics" : "Locked: share an invite or redeem a friend's code to unlock";
    st.className = "ji-pack-status" + (un ? " ji-unlocked" : "");
    ps.classList.toggle("ji-unlocked", un);
    ul.textContent = "";
    packItems().forEach(function (t) { ul.appendChild(el("li", "", (un ? "✓ " : "🔒 ") + t)); });
  }

  function renderCard() {
    var link = buildLink(true);
    ui.link.value = link;
    ui.code.textContent = myCode();
    var p = currentShare();
    var name = (A && A.appName) || "this app";
    ui.sub.textContent = p && p.label ? "Share your challenge: " + p.label : ((A && A.tagline) ? A.tagline : "Send a friend a link to " + name + " by Jonidge.");
    ui.qr.textContent = "";
    ui.note.textContent = "";
    if (ui.bigNote) {
      var tooBig = shareTooLarge();
      ui.bigNote.hidden = !tooBig;
      ui.bigNote.textContent = tooBig ? "This project is too large to fit in an invite link, so the link only carries your invite. To share the project itself, open ✦ Studio → Share and use “Copy share code”." : "";
    }
    ensureQR(function (ok) {
      if (!ok) { ui.note.textContent = "QR code unavailable. Use the link instead."; return; }
      var qrText = link, fellBack = false;
      try { window.JonidgeQR.encode(qrText, { ecl: "M" }); }
      catch (e) { qrText = buildLink(false); fellBack = true; }
      try {
        ui.qr.innerHTML = window.JonidgeQR.toSVG(qrText, { ecl: "M", margin: 4 });
        ui.qr.setAttribute("data-qr-text", qrText);
        if (fellBack) ui.note.textContent = "QR opens your invite link. Use Share or Copy Link to send the full challenge.";
      } catch (e2) { ui.note.textContent = "QR code unavailable. Use the link instead."; }
    });
  }

  function openModal() {
    if (!inited) return;
    buildModal();
    lastFocus = document.activeElement;
    renderCard(); renderPack();
    ui.redeemMsg.textContent = ""; ui.redeemMsg.className = "ji-msg";
    ui.overlay.hidden = false;
    document.getElementById("jiClose").focus();
  }
  function closeModal() {
    if (!ui.overlay) return;
    ui.overlay.hidden = true;
    try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {}
  }

  // ---------- share / copy / card ----------
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext !== false) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      (ui.dialog || document.body).appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy"); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  function copyLink() {
    var link = buildLink(true);
    return copyText(link).then(function (ok) {
      if (ok) { toast("Link copied"); unlockFriendPack("copy"); }
      else { if (ui.link) { ui.link.focus(); ui.link.select(); } toast("Select the link and copy it"); }
      return ok;
    });
  }
  function shareText() {
    var p = currentShare();
    var name = (A && A.appName) || "Jonidge";
    if (p && p.label) return (A && A.kind === "game" ? "Can you beat this? " : "Try this: ") + p.label + " in " + name;
    return "Try " + name + " by Jonidge" + (A && A.tagline ? ": " + A.tagline : "");
  }
  function shareLink() {
    var link = buildLink(true);
    if (typeof navigator.share === "function") {
      var data = { title: ((A && A.appName) || "Jonidge") + " · Invite a Friend", text: shareText(), url: link };
      var go = function (d) {
        return navigator.share(d).then(function () { unlockFriendPack("share"); toast("Thanks for sharing!"); }, function (err) {
          if (err && err.name === "AbortError") return; // user cancelled
          return copyLink();
        });
      };
      return makeCardBlob().then(function (blob) {
        try {
          if (blob && typeof File === "function" && navigator.canShare) {
            var file = new File([blob], slug() + "-invite.png", { type: "image/png" });
            if (navigator.canShare({ files: [file] })) { var d2 = { title: data.title, text: data.text, url: data.url, files: [file] }; return go(d2); }
          }
        } catch (e) {}
        return go(data);
      });
    }
    return copyLink();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrapText(ctx, text, maxW, maxLines) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + " " + words[i] : words[i];
      if (ctx.measureText(t).width <= maxW) cur = t; else { if (cur) lines.push(cur); cur = words[i]; }
      if (lines.length >= maxLines) break;
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }
  /** Draws the 1080×1350 invite/challenge card. Returns a Promise<canvas>. */
  function makeCardCanvas() {
    return new Promise(function (resolve) {
      ensureQR(function () {
        var W = 1080, H = 1350;
        var c = document.createElement("canvas"); c.width = W; c.height = H;
        var ctx = c.getContext("2d");
        var g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#1a1740"); g.addColorStop(1, "#3b2a78");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "rgba(255,255,255,.06)";
        for (var i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(120 + i * 110, 1180 - (i % 3) * 60, 90 + (i % 4) * 20, 0, Math.PI * 2); ctx.fill(); }
        var font = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        ctx.textAlign = "center"; ctx.fillStyle = "#c9c2ff";
        ctx.font = "600 40px " + font; ctx.fillText("JONIDGE", W / 2, 110);
        ctx.fillStyle = "#ffffff"; ctx.font = "800 92px " + font;
        var name = (A && A.appName) || "Jonidge";
        var nl = wrapText(ctx, name, W - 140, 2);
        nl.forEach(function (ln, k) { ctx.fillText(ln, W / 2, 220 + k * 100); });
        var y = 220 + nl.length * 100;
        var p = currentShare();
        var kind = (A && A.kind) || "game";
        var head = p && p.label ? (kind === "game" ? "Challenge: " + p.label : "Shared: " + p.label) : ((A && A.tagline) || "You're invited!");
        ctx.fillStyle = "#ffd27a"; ctx.font = "600 46px " + font;
        wrapText(ctx, head, W - 160, 2).forEach(function (ln) { ctx.fillText(ln, W / 2, y + 10); y += 58; });

        var link = buildLink(true), qrText = link;
        if (window.JonidgeQR) {
          try { window.JonidgeQR.encode(qrText, { ecl: "M" }); } catch (e) { qrText = buildLink(false); }
          try {
            var qr = window.JonidgeQR.encode(qrText, { ecl: "M" });
            var box = 600, margin = 4, scale = Math.floor(box / (qr.size + margin * 2)), dim = (qr.size + margin * 2) * scale;
            var qx = Math.round((W - dim) / 2), qy = Math.max(y + 30, 470);
            ctx.fillStyle = "#ffffff"; roundRect(ctx, qx - 24, qy - 24, dim + 48, dim + 48, 36); ctx.fill();
            ctx.fillStyle = "#111111";
            for (var yy = 0; yy < qr.size; yy++) for (var xx = 0; xx < qr.size; xx++) if (qr.modules[yy][xx]) ctx.fillRect(qx + (xx + margin) * scale, qy + (yy + margin) * scale, scale, scale);
            y = qy + dim + 24;
          } catch (e2) {}
        }
        ctx.fillStyle = "#ffffff"; ctx.font = "700 44px ui-monospace, Menlo, Consolas, monospace";
        ctx.fillText("Invite code: " + myCode(), W / 2, Math.min(y + 80, H - 120));
        ctx.fillStyle = "#c9c2ff"; ctx.font = "500 34px " + font;
        var shortLink = link.length > 70 ? BASE + slug() + "/?invite=" + myCode() : link;
        ctx.fillText(shortLink.replace(/^https:\/\//, ""), W / 2, Math.min(y + 140, H - 60));
        resolve(c);
      });
    });
  }
  function makeCardBlob() {
    return makeCardCanvas().then(function (c) {
      return new Promise(function (res) { try { c.toBlob(function (b) { res(b); }, "image/png"); } catch (e) { res(null); } });
    });
  }
  function downloadCard() {
    return makeCardBlob().then(function (blob) {
      if (!blob) { toast("Could not create the card"); return null; }
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a"); a.href = url; a.download = slug() + "-invite-card.png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast("Invite card saved");
      unlockFriendPack("card");
      return blob;
    });
  }

  // ---------- banners ----------
  function banner(text, buttons) {
    // stack a second banner (e.g. invite + challenge in the same link) instead of replacing the first
    var prev = document.querySelector(".ji-banner:not(.ji-banner-2)");
    var b = el("div", "ji-banner" + (prev ? " ji-banner-2" : "")); b.id = prev ? "jiBanner2" : "jiBanner"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Invite");
    b.appendChild(el("p", "", text));
    buttons.forEach(function (bt) {
      var x = el("button", "ji-btn" + (bt.primary ? " ji-btn-primary" : ""), bt.label); x.type = "button";
      x.addEventListener("click", function () { b.remove(); if (bt.onClick) bt.onClick(); });
      b.appendChild(x);
    });
    document.body.appendChild(b); ui.banner = b;
    if (prev) { var pr = prev.getBoundingClientRect(); b.style.top = Math.round(pr.bottom + 8) + "px"; }
    return b;
  }

  /** Non-pushy contextual prompt: max once per day, never right after launch, dismissible. */
  function maybePrompt(reasonText) {
    if (!inited) return false;
    if (Date.now() - initTime < 3000) return false; // never on launch
    var d0 = new Date(), today = d0.getFullYear() + "-" + (d0.getMonth() + 1) + "-" + d0.getDate();
    if (lsGet(kPrompt()) === today) return false;
    if (ui.overlay && !ui.overlay.hidden) return false;
    lsSet(kPrompt(), today);
    if (ui.prompt) ui.prompt.remove();
    var p = el("div", "ji-prompt"); p.id = "jiPrompt"; p.setAttribute("role", "status");
    var kind = (A && A.kind) || "game";
    var label = reasonText || (kind === "game" ? "Challenge a friend" : kind === "ambient" ? "Share this scene" : "Invite a friend");
    p.appendChild(el("p", "", label));
    var open = el("button", "ji-btn ji-btn-primary", "Invite a Friend"); open.type = "button"; open.id = "jiPromptOpen";
    var close = el("button", "ji-btn", "Not now"); close.type = "button"; close.id = "jiPromptClose";
    open.addEventListener("click", function () { p.hidden = true; openModal(); });
    close.addEventListener("click", function () { p.hidden = true; });
    p.appendChild(open); p.appendChild(close);
    document.body.appendChild(p); ui.prompt = p;
    setTimeout(function () { if (p && !p.hidden) p.hidden = true; }, 12000);
    return true;
  }

  // ---------- incoming links ----------
  function handleIncoming() {
    var params;
    try { params = new URLSearchParams(location.search); } catch (e) { return; }
    var inv = params.get("invite"), ch = params.get("challenge");
    if (inv != null) {
      var c = normCode(inv);
      if (CODE_RE.test(c) && c !== myCode() && !lsGet(kRedeemed())) {
        banner("A friend invited you (code " + c + "). Redeem it to unlock the Friend Pack?", [
          { label: "Redeem", primary: true, onClick: function () { var r = redeem(c); if (!r.ok) toast(r.message); } },
          { label: "No thanks" }
        ]);
      }
    }
    if (ch != null) {
      var payload = parseChallenge(ch);
      if (!payload) { toast("This link could not be opened"); return; }
      if (!A || typeof A.applyChallenge !== "function") return;
      var kind = A.kind || "game";
      var what = payload.label ? '"' + payload.label + '"' : (kind === "game" ? "a challenge" : "a shared preset");
      var verb = kind === "game" ? "Play" : "Preview";
      banner("A friend shared " + what + ". " + (kind === "game" ? "Try it?" : "Open a copy? Your own saves stay untouched."), [
        { label: verb, primary: true, onClick: function () {
            var ok = false;
            try { ok = A.applyChallenge(payload) !== false; } catch (e) { ok = false; }
            if (!ok) toast("This link could not be opened");
          } },
        { label: "Dismiss" }
      ]);
    }
  }

  // ---------- init ----------
  function init(adapter) {
    if (!adapter || typeof adapter !== "object" || !adapter.slug) throw new Error("JonidgeInvite.init: adapter with slug required");
    A = adapter;
    A.slug = String(A.slug).toLowerCase().replace(/[^a-z0-9-]/g, "");
    inited = true; initTime = Date.now();
    myCode();
    var start = function () {
      buildModal();
      if (A.mountSelector) {
        try {
          var host = document.querySelector(A.mountSelector);
          if (host && !host.querySelector(".ji-entry")) {
            var btn = el("button", "ji-entry", "↗ Invite a Friend"); btn.type = "button"; btn.id = "jiEntry";
            btn.addEventListener("click", openModal); host.appendChild(btn);
          }
        } catch (e) {}
      }
      handleIncoming();
    };
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
    return window.JonidgeInvite;
  }

  window.JonidgeInvite = {
    version: "1.0.0",
    init: init,
    openModal: openModal,
    closeModal: closeModal,
    maybePrompt: maybePrompt,
    isFriendPackUnlocked: isFriendPackUnlocked,
    getMyCode: function () { return myCode(); },
    getLink: function (withChallenge) { return buildLink(withChallenge !== false); },
    redeem: redeem,
    parseChallenge: parseChallenge,
    makeCardBlob: makeCardBlob,
    makeCardCanvas: makeCardCanvas
  };
})();
