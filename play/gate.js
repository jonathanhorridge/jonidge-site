/* Jonidge play gate. The game list is AES-encrypted; this file does not contain the password. */
(function (global) {
  "use strict";

  var STORAGE = "jonidge-play-v1";
  var PAYLOAD = {"v":1,"iter":150000,"salt":"8249cd6ac1aabb9ad43454d9139af9ae","iv":"c7520776b36c569aab4e1fd3707e64df","ct":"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","mac":"db3bdf589e13812aa9f24f2e820e7de9bef508021ff49dc4f87fbc72c44a16d9"};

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
