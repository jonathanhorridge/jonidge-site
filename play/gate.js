/* Jonidge play gate. The game list is AES-encrypted; this file does not contain the password. */
(function (global) {
  "use strict";

  var STORAGE = "jonidge-play-v1";
  var PAYLOAD = {"v":1,"iter":150000,"salt":"6151e18bc0eb7ae8df0d8ec903513889","iv":"5286acfafe942b4f632e2c15a181ef77","ct":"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","mac":"e8a20b7f76759484fc273b6fc9ee68ba9599204d59ae8d77ed98884284116bcd"};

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
