(function () {
  var CODE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;
  var games = window.JONIDGE_INVITE_GAMES || [];
  var bySlug = {};
  games.forEach(function (g) { bySlug[g.slug] = g; });

  function siteBase() {
    var project = location.hostname.endsWith("github.io");
    return project ? "/jonidge-site/" : "/";
  }

  function parsePath() {
    var base = siteBase();
    var path = location.pathname || "/";
    if (base !== "/" && path.indexOf(base) === 0) path = "/" + path.slice(base.length);
    var parts = path.split("/").filter(Boolean);
    var out = { slug: null, code: null };
    if (parts[0] !== "i") return out;
    out.slug = parts[1] || null;
    out.code = parts[2] ? String(parts[2]).toUpperCase() : null;
    var q = new URLSearchParams(location.search);
    var fromQuery = (q.get("invite") || q.get("code") || "").toUpperCase();
    if (!out.code && fromQuery) out.code = fromQuery;
    return out;
  }

  function validCode(code) {
    return !!(code && CODE_RE.test(code));
  }

  function isAndroid() { return /Android/i.test(navigator.userAgent); }

  function httpsInviteUrl(slug, code) {
    return "https://jonidge.com/i/" + encodeURIComponent(slug) + (code ? "/" + encodeURIComponent(code) : "");
  }

  function tryOpenApp(game, code) {
    if (!game || !game.package || !isAndroid()) return false;
    var url = httpsInviteUrl(game.slug, code || "");
    var hostPath = url.replace(/^https:\/\//, "");
    var fallback = location.href;
    var intent =
      "intent://" + hostPath +
      "#Intent;scheme=https;package=" + encodeURIComponent(game.package) +
      ";S.browser_fallback_url=" + encodeURIComponent(fallback) +
      ";end";
    location.href = intent;
    return true;
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function show(id, on) {
    var el = document.getElementById(id);
    if (!el) return;
    el.hidden = !on;
    // Author CSS such as display:flex / inline-flex overrides the hidden attribute, so also set display.
    if (on) el.style.removeProperty("display");
    else el.style.setProperty("display", "none");
  }

  function badgeLink(a, on, src, alt, cls, w, h) {
    if (!a || !on) return;
    a.classList.remove("btn-play");
    var img = a.querySelector("img");
    if (!img) {
      img = document.createElement("img");
      a.textContent = "";
      a.appendChild(img);
    }
    img.className = cls;
    img.src = src;
    img.alt = alt;
    img.width = w;
    img.height = h;
  }

  function render() {
    var parsed = parsePath();
    var game = parsed.slug ? bySlug[parsed.slug] : null;
    var code = validCode(parsed.code) ? parsed.code : null;
    var unknownCode = parsed.code && !code;

    if (parsed.slug && !game) {
      document.title = "Invite — Jonidge";
      setText("invite-title", "We don’t have that game.");
      setText("invite-lead", "Check the link, or go back to Jonidge.");
      show("invite-code-wrap", false);
      show("invite-actions", false);
      show("invite-stores", false);
      show("invite-soon", false);
      show("invite-open", false);
      show("invite-error", false);
      return;
    }

    var name = game ? game.name : "a Jonidge game";
    document.title = game ? ("Play " + game.name + " — Jonidge") : "Invite — Jonidge";
    if (game) {
      setText("invite-title", "A friend invited you to play " + name + ".");
    } else {
      setText("invite-title", "This is an invite link.");
      setText("invite-lead", "Open a game link from a friend to see their code.");
      show("invite-code-wrap", false);
      show("invite-actions", false);
      show("invite-stores", false);
      show("invite-soon", false);
      show("invite-open", false);
      return;
    }

    if (code) {
      setText("invite-code", code);
      document.getElementById("invite-code").classList.remove("is-empty");
      setText("invite-lead", "Enter this code in the app when you open it. You do not need a code to play.");
    } else if (unknownCode) {
      setText("invite-code", "That code doesn’t look right");
      document.getElementById("invite-code").classList.add("is-empty");
      setText("invite-lead", "Invite codes are six letters or numbers. Ask your friend to share the link again.");
    } else {
      setText("invite-code", "No code on this link");
      document.getElementById("invite-code").classList.add("is-empty");
      setText("invite-lead", "If a friend sent you a code, you can type it in the app after you open it.");
    }

    var copyBtn = document.getElementById("invite-copy");
    if (copyBtn) {
      copyBtn.disabled = !code;
      copyBtn.onclick = function () {
        if (!code) return;
        var done = function () {
          copyBtn.textContent = "Copied";
          setTimeout(function () { copyBtn.textContent = "Copy code"; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(done).catch(function () {
            window.prompt("Copy this code", code);
          });
        } else {
          window.prompt("Copy this code", code);
        }
      };
    }

    var openBtn = document.getElementById("invite-open");
    var canTry = game && game.package && isAndroid();
    show("invite-open", canTry);
    if (openBtn) {
      openBtn.onclick = function () { tryOpenApp(game, code); };
    }

    var playA = document.getElementById("invite-play");
    var appA = document.getElementById("invite-appstore");
    var hasPlay = !!(game && game.playUrl);
    var hasApp = !!(game && game.appStoreUrl);
    if (playA) {
      playA.hidden = !hasPlay;
      if (hasPlay) playA.href = game.playUrl;
    }
    if (appA) {
      appA.hidden = !hasApp;
      if (hasApp) appA.href = game.appStoreUrl;
    }
    show("invite-stores", hasPlay || hasApp);
    show("invite-soon", !(hasPlay || hasApp));
    // Games that are live on a store show the official store badges instead of text buttons.
    var stores = document.getElementById("invite-stores");
    if (stores && (hasPlay || hasApp)) {
      stores.classList.add("store-badges");
      badgeLink(appA, hasApp, siteBase() + "assets/badges/download-on-the-app-store.svg", "Download on the App Store", "badge-apple", 120, 40);
      badgeLink(playA, hasPlay, siteBase() + "assets/badges/google-play-badge.png", "Get it on Google Play", "badge-google", 646, 250);
    }

    // One automatic Android try so a phone with the app installed can open it.
    // iOS Universal Links are handled by the system before this page loads.
    if (canTry && code && !sessionStorage.getItem("jonidge-invite-tried-" + game.slug)) {
      try { sessionStorage.setItem("jonidge-invite-tried-" + game.slug, "1"); } catch (e) {}
      tryOpenApp(game, code);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
