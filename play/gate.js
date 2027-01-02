/* Jonidge play gate. The game list is AES-encrypted; this file does not contain the password. */
(function (global) {
  "use strict";

  var STORAGE = "jonidge-play-v1";
  var PAYLOAD = {"v":1,"iter":150000,"salt":"af47550e917ea607b918cc15e3cce40e","iv":"a17802b14802e4fa338869260d3e4d67","ct":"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","mac":"a0a0c4923be3832a106cc57078387eaff380488616248240f63c6c0ce8eee086"};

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
