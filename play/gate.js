/* Jonidge play gate. The game list is AES-encrypted; this file does not contain the password. */
(function (global) {
  "use strict";

  var STORAGE = "jonidge-play-v1";
  var PAYLOAD = {"v":1,"iter":150000,"salt":"f8eda9748f4d1b5c879a9fa556e713e0","iv":"3d29106fbdd03f0f4415f8bf672db64f","ct":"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","mac":"ef4a7c2d3aa9c7249cece901771a86a6bd35c53e24bab00bfd4e707c0150467e"};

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
