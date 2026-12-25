/* Jonidge play gate. The game list is AES-encrypted; this file does not contain the password. */
(function (global) {
  "use strict";

  var STORAGE = "jonidge-play-v1";
  var PAYLOAD = {"v":1,"iter":150000,"salt":"a98b3e2bcf0b152832a2f6b23cdfee96","iv":"6eb4d537858b690c21669f12ce174f1d","ct":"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","mac":"e53c1fd49550d6b713f05dbc3c76dbf4f8508c3358047828b9e097a94db6b444"};

  function hasCryptoJs() {
    return typeof global.CryptoJS !== "undefined" && CryptoJS.AES && CryptoJS.PBKDF2;
  }

  function materialFromPassword(password, saltHex, iter) {
    var salt = CryptoJS.enc.Hex.parse(saltHex);
    var material = CryptoJS.PBKDF2(password, salt, {
      keySize: 16,
      iterations: iter,
      hasher: CryptoJS.algo.SHA256
    });
    return splitMaterial(material);
  }

  function materialFromStored(hex) {
    var material = CryptoJS.enc.Hex.parse(hex);
    return splitMaterial(material);
  }

  function splitMaterial(material) {
    return {
      encKey: CryptoJS.lib.WordArray.create(material.words.slice(0, 8), 32),
      macKey: CryptoJS.lib.WordArray.create(material.words.slice(8, 16), 32),
      hex: material.toString(CryptoJS.enc.Hex)
    };
  }

  function decryptPayload(keys) {
    var macSrc = PAYLOAD.salt + PAYLOAD.iv + PAYLOAD.ct;
    var mac = CryptoJS.HmacSHA256(macSrc, keys.macKey).toString(CryptoJS.enc.Hex);
    if (mac !== PAYLOAD.mac) throw new Error("mac");
    var raw = CryptoJS.AES.decrypt(
      { ciphertext: CryptoJS.enc.Base64.parse(PAYLOAD.ct) },
      keys.encKey,
      {
        iv: CryptoJS.enc.Hex.parse(PAYLOAD.iv),
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
      }
    );
    var text = raw.toString(CryptoJS.enc.Utf8);
    if (!text) throw new Error("empty");
    return JSON.parse(text);
  }

  function readToken() {
    try {
      return localStorage.getItem(STORAGE) || "";
    } catch (e) {
      return "";
    }
  }

  function writeToken(hex) {
    localStorage.setItem(STORAGE, "v1." + hex);
  }

  function clearToken() {
    try {
      localStorage.removeItem(STORAGE);
    } catch (e) {}
  }

  function tokenHex() {
    var t = readToken();
    if (!t || t.indexOf("v1.") !== 0) return "";
    var hex = t.slice(3);
    if (!/^[0-9a-f]{128}$/i.test(hex)) return "";
    return hex;
  }

  function unlock(password) {
    if (!hasCryptoJs()) return Promise.reject(new Error("crypto"));
    return new Promise(function (resolve, reject) {
      try {
        var keys = materialFromPassword(password, PAYLOAD.salt, PAYLOAD.iter);
        var catalog = decryptPayload(keys);
        writeToken(keys.hex);
        resolve(catalog);
      } catch (err) {
        reject(err);
      }
    });
  }

  function loadCatalog() {
    if (!hasCryptoJs()) return Promise.resolve(null);
    var hex = tokenHex();
    if (!hex) return Promise.resolve(null);
    return new Promise(function (resolve) {
      try {
        resolve(decryptPayload(materialFromStored(hex)));
      } catch (err) {
        clearToken();
        resolve(null);
      }
    });
  }

  function lock() {
    clearToken();
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function iconHTML(game) {
    if (game.icon) {
      return '<img class="icon" src="' + esc(game.icon) + '" width="192" height="192" alt="">';
    }
    var letter = (game.name || "?").trim().charAt(0).toUpperCase();
    return '<span class="icon play-placeholder" aria-hidden="true">' + esc(letter) + "</span>";
  }

  function renderGames(catalog, root) {
    var games = (catalog && catalog.games) || [];
    var card = function (game) {
        var notes = ["Prototype, may be buggy"].concat(game.notes || []);
        var href = "/play/" + encodeURIComponent(game.slug) + "/";
        var action = game.kind === "app" ? "Open" : "Play";
        return (
          '<article class="app-card play-card">' +
            iconHTML(game) +
            "<div>" +
              "<h2>" + esc(game.name) + "</h2>" +
            "</div>" +
            '<p class="oneliner">' + esc(game.blurb) + "</p>" +
            '<p class="play-note">' + esc(notes.join(" · ")) + "</p>" +
            '<div class="meta">' +
              '<span class="pill">Prototype</span>' +
              '<a class="btn-play" href="' + href + '">' + action + "</a>" +
            "</div>" +
          "</article>"
        );
      };
    var section = function (title, id, items) {
      if (!items.length) return "";
      return (
        '<h2 class="section-kicker play-group-title" id="' + id + '">' + title + "</h2>" +
        '<div class="play-grid" aria-labelledby="' + id + '">' + items.map(card).join("") + "</div>"
      );
    };
    var onlyGames = games.filter(function (g) { return g.kind !== "app"; });
    var onlyApps = games.filter(function (g) { return g.kind === "app"; });
    root.innerHTML = section("Games", "play-group-games", onlyGames) + section("Apps", "play-group-apps", onlyApps);
  }

  function showList(catalog) {
    var lockEl = document.getElementById("play-lock");
    var listEl = document.getElementById("play-list");
    var grid = document.getElementById("play-grid");
    if (!listEl || !grid) return;
    if (lockEl) lockEl.hidden = true;
    listEl.hidden = false;
    renderGames(catalog, grid);
  }

  function showLock(error) {
    var lockEl = document.getElementById("play-lock");
    var listEl = document.getElementById("play-list");
    var err = document.getElementById("play-error");
    if (listEl) listEl.hidden = true;
    if (lockEl) lockEl.hidden = false;
    if (err) {
      err.hidden = !error;
    }
    var input = document.getElementById("play-password");
    if (input && error) {
      input.focus();
      input.select();
    }
  }

  function initHub() {
    var form = document.getElementById("play-form");
    var relock = document.getElementById("play-relock");
    if (relock) {
      relock.addEventListener("click", function () {
        lock();
        showLock(false);
        var input = document.getElementById("play-password");
        if (input) {
          input.value = "";
          input.focus();
        }
      });
    }
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var input = document.getElementById("play-password");
        var password = input ? input.value : "";
        var err = document.getElementById("play-error");
        if (err) err.hidden = true;
        unlock(password).then(
          function (catalog) {
            showList(catalog);
          },
          function () {
            showLock(true);
          }
        );
      });
    }
    loadCatalog().then(function (catalog) {
      if (catalog) showList(catalog);
      else showLock(false);
    });
  }

  global.JonidgePlay = {
    STORAGE: STORAGE,
    unlock: unlock,
    loadCatalog: loadCatalog,
    lock: lock,
    tokenOk: function () {
      return !!tokenHex();
    },
    initHub: initHub
  };
})(window);
