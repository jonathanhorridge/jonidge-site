/* Jonidge play gate. The game list is AES-encrypted; this file does not contain the password. */
(function (global) {
  "use strict";

  var STORAGE = "jonidge-play-v1";
  var PAYLOAD = {"v":1,"iter":150000,"salt":"347b2f3bc466c0aaffc1b05adbc766d2","iv":"17084d478ee682ee824e202252b825ce","ct":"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","mac":"5ae3caafd1ff3cec0742dc2c3467c758a2dd83e7544d89453ffaa4e636ecca7a"};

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
