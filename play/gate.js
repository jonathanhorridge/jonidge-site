/* Jonidge play gate. The game list is AES-encrypted; this file does not contain the password. */
(function (global) {
  "use strict";

  var STORAGE = "jonidge-play-v1";
  var PAYLOAD = {"v":1,"iter":150000,"salt":"5fec56a61b3439d6cee9d748aa969cde","iv":"1e41e4286176726f55a9f25bb420b574","ct":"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","mac":"4549aedce3746bb14615acd8a2b89dcabb3ab2dc2ea8d9e0c6d9d0fad1eac707"};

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
