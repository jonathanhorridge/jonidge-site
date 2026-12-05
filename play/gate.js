/* Jonidge play gate. The game list is AES-encrypted; this file does not contain the password. */
(function (global) {
  "use strict";

  var STORAGE = "jonidge-play-v1";
  var PAYLOAD = {"v":1,"iter":150000,"salt":"968b9db1f819272d00ba618ca7a949eb","iv":"672e706dedc123bcd3214ff4efb252ee","ct":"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","mac":"de185f2e85edb6a6bb494680d6a44fe1b8b38312cb91b47912665e64d79a4c18"};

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
    root.innerHTML = games
      .map(function (game) {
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
      })
      .join("");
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
