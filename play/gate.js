/* Jonidge play gate. The game list is AES-encrypted; this file does not contain the password. */
(function (global) {
  "use strict";

  var STORAGE = "jonidge-play-v1";
  var PAYLOAD = {"v":1,"iter":150000,"salt":"74fbbb48073565733b2900559ce6ba90","iv":"f574ab49fa7ed59a00997acd0d20d357","ct":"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","mac":"20c1ae61e74191ad4230eaef0953bc8b83d66ada37ab1c59fda406864abcadd4"};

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
