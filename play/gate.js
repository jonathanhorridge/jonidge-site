/* Jonidge play gate. The game list is AES-encrypted; this file does not contain the password. */
(function (global) {
  "use strict";

  var STORAGE = "jonidge-play-v1";
  var PAYLOAD = {"v":1,"iter":150000,"salt":"14cb348a297076bcf57a6628771a3918","iv":"934a734b63a6467386b8202916deffbb","ct":"2gxxamXhL5SE04rD41hQFRlrP6VLDb3fzSasujzS11/6SfLC+LawfnBwt1h6TIuC6Cv8SBPXW/Tp3oeyJl07ejJ9S0duTNwBEpbnrDTesz3TCli0A6mGULOSns8P1oRhTP3pOmToz82RkOTETGHy2BviI/6TK6npDoZmezCrTSQPoEPnFA509jF9L/aX+gqemZxmVd7trXJDzvOZ5U1H6bKELUJbA1UEYGsotleLJuMLGSCtVc9JBLkJEgRS61TOCVdcRsppUmRAeicRC/DJ4VRE97L2YaB+zTA/PooS/9dRbtBb4ahNY/276vfk8fNO6kLjIA3BavY/GalhAQ5TixJYUMS24x0xjCRDegiJxzFAJXiha5V/wYYwRnVHMH4WtkagdCdwAs0zXW4YuLl41uY0P6ndN+gwA6M++tHmgdE2vYC/tWkC5y1T2/KOTp/kUEcS4Izan53VySMNZKlf9YnNZCOphVkHLrGKd6+2wjSBMxH+FLZtGSvl5B1uBqL23Rq95qJC76zcUadOyfQYponXuB5S33bE54j2wt6SZLZG6kZ1fEwSYzMIw8lCayRexqU62s4ZOrfEL+MOeirHY9wkt3K/ljDTE2+nnEUNc/x4i4aXDUrXlYCO3Dw/wFvia+c2gj2PVe7CTEQJBfEAU/l4UuJxba2JOY3LxOPwCEyvKRZkCfvsWH82ng4dDARcFsMwcuK53OUaj5cc8daxCWqQxqg3pIWOVhXUrW8+cRZtC1Fxga4RN7qqzMmlu8FSiFgeMED/li5jx2fnusji2edrIfK91uXVyNRHeLn6sFtgYuUhAB3Sy4QsD9IHEHlGrs2Hn8GCmha3ozKH4k5BOQ9onPnmAWzlSpgjH3FS/y0qiPF1k6zEOjrTjs56dSrRE0bIywe6o/MiSqpT5qrlDR8JSIUd/L3kinBKURTUdVZZXnPdvUVXd8eTSBuy8rwCs54s7uCp1MyIkc3PANG/yyTGY7uOBegrheTjn6iGn/6qIP1iddS9Skuqqql1ZMu/S/+VCa2QdAYtMmnK7RHag+BG5WVqsJ/CAeqwaFsmlcfCUVsrQ775f55XjbHkWS1oI6VKAI5w2UX4Fw+1yee08ch6V2GKiy0/KrBhzskN2YeB+mmFGnKrJISkqAeXwuHd4XVq7cwpZp0/0sHdgSlJkjfTZzR1ot2FtgX/fIRsUpZkyHzERXOhxezpBighYllqEY1wNNyDmA6g3jp+NTbujmd8UwLQlzxnbs2a5DxvFwPKc8kc+RPqrFsnj8d1zwHDlpfYAtQkEypnTCetVsl5m6PTli4YWwRBOjyRFZ4ixMNxpD7TJaLY6wZnN0FVfMLOfcxPyN4Lf4/HLh5ucK+Cjn76Sd6s3x7y8Jka4C05nvlAzcXChNRSAa3DNt6UcqNbJ/QkjrxVUXtGMHck4hIoP7h0gjFMwUCGK9wSUSudGZh2KT7WI0A9WHyCFi+Y11gb655qsK7EfPHKHWLwSPrsCcbytm/GnpKZgHsyS49ZbQhBt+PMJLgOw4VLHJp6aPYC1wep4z4FGDxFzxx2GHZr46tmH/bph4dxkiFdPH4aaYJbObqrOB62PhwYWHz0TG8iuZt+wC+ODBrSyczY/Lbge8dKjjs5sP5IBsvZ7JBcrM3bzsuKDOHC7NuSNIyr9Aqfytrb/M4L9SAZu+R4DR2n1PcPmBIhRqEauxFWLdHsOk65icwyhZV8qHcxR59q4dezCSTIHhzBnVlTWtokYgKT6CqEXNY1/UXEx+CTgyZVRYAbKRxIVKxhLszIDmsqoWWJxIauEwbg3y64xZYrMXwaJV0WWwtvUkEzoS/jExbMFJyR4ndfEFETVXUhr3zoM0cHvZCPzIlJKaG3ZJiX6xh3tFykheDpuWY0RHV5pIe6Wdxz7bUe+J4c6GZhJ0kvXhIfQdFNjeWUncfqGtDAIw5jlApLnifQpdNbB7vVzP/jev/Er83BNMU4eqGMzrnYXVDLbfz+RvZ5TcNdnSwbiuU9JWF5UZKWANNsuEFsyKCT0dkPFSJd02NVybTX7Z82doDks5naD2Bhx26QHCWJHC2+h/MqSzVgXpims94LejoghKtwvzqmPKS+Qu0lEDhXfnCdGRncCqb9jkIWKa/OCoJlvVb37vYDF4iUK240iw88bz54nv7fGX1dLmpLPtSk53veDBkYCApcDl47Mv5rmEOWbftfTNg3h+knEzKXiY1A9KPDMkcrocWXlvesjhtSOjAq1++SEqoOEGGn+BV2bx1+/unodMQOXT+YnYmyMvw6Wmkx68xSyFNfcKHyFjUPp1xecnbUOhtR4OUUw1yHCpEy7Uj3JMHVjm0ZxjD253q/FQAwy/ibR2UWKwsz9euLKTnWA3zfdBPXNWGJRX+kWVG4KgWUG1Q/oXIdBKVg1tJqeMjm9mGtie4OBy0o63+20LxNRm9K6dV+Aus6JiuQfTspnGESfH3Q+gQwQKHmaAeanuaPG9O4QACggw9wOWMT1b94IdfuEelI8dLeLVerPytn6eznj27phHs7MvMetnQJcoBou5SVJn6TLGTLcpuB0Jg3dsoSECogiEcE98Q/gqEgGnB+FePJKGJXbx4lC8bX082UlM6lEJAxGdMFlWr3d3MV8NQXz2eUHyIaJ/0UlPFDifQDIMvEDBvm9s8ipcqGl+NrAlEeUqIVGICRJw8Et5Mv6wz8QNBUrw9fxD9jf4KyrTlpxFq4ICVVa7U2xmgyy1PBxHfjzwhPDftEE5XVr9q22+tnaWqvS/lKFaf5vdBJfTwBi//Qwjbd5lWBpDgybyKbSU5VZGPJZr1cYbG3yDWCafYkYp5eQT6VTo9hGET5TppLYyxL6HjcP3jb6H5C3hlLL7FZGngpIW6MI078LgS1QeP7J0G58+8wp5jTI7qTIFI4WQ+zcbMV5UJXCHlQv1nx1U1aGus/jfckPPBkRVkD2w1L8b4NOgnON3LPCT6t9J84FQhrZnph6Dygxpb9nc9pMgOeycJMM3fHe+CNAeKkhekbsvsZw7MIZVrD5hloppD8+njTClRsUhlnZzNQXDQZv8s9Is9zh15uSvOHHeiyowV5J9PL9cMO2F0j7MrFT3FA+jGyEWZTtmOKGSW795swH9iz1HvgNmeISbtv7QKlc3l5/n554018lEdGTPmRXqmWdnCJD+Rudx1qsIqNZ2d952hNfVS2tW1fBK5Tf46978y1SHZQYnc2EJYPuFqeyWngUa3skkcl58KYwhZO4iWgHQsDVc0Qc1NWWE17r2TBlOuO7Uyknm5tp64W1oaHJfma/Wg0K/1bGPVwvFGvrOrc9Wrc8jI6u80rWFAgNp7QjRTVOI9gGbG5n8dl4EWFqe9x2uKujBwJABiNuOREZedf6SfcRawoetq5e/BxRItpBHn0th+lDoKLluPxJlKNA1eRjKC1LF9GjQGWw64BbEMJ86bcohZHXBgbvn6R5Ktaap2WqZ1ckus84aGExkxKAgFyuIlC9PcxLLbN3ZZyeRVz0h6oA4vsjRF+X3plD4qg7wMu4ws+71/fMfh1KilU4c6r6ArEwC+UmtXkwgswOIxVaSaA8LIeECzLIDIyyDv8EJPKbnuJFc8+4RPrlBhrlD5v1kvYERTlv9OKDWz44NYTEUi2lDsIwTM2ySmP6JqICwp6Rbfish4rQJBsFJGl23YyqTD34GyRG7qD0gHhWWMJ1cpJiGbt4nyf/7BSN/Bnwymoe0FjywtS/ohK1ApAWHg4Dpu1MryEviLD8XxmeywWHbaZPKW42QxxowcEEABua1s/I7S7oe2CEX4FSsZVjUBcpJer1tSI3cdzEvS912V4YbdcpAbHL4JhLfDLy8DLE2TKclx/E4sTKSY6ukISnvH8wrmzNWEl3FV4ObQbtn5AJJH63ORvx9xHBBeL/CnvEwWlENl38KSmqNdWXdZ/jo1FeTRXusDa2ykfChk9tNnEGxGuTsAsHnwwZ9FiVtawcHUk+fL7nI74Az0BUVUBZKxzpD6S2A5YgJD8bOlstQT96Noq8FMMJCKitYqdkB1ZC67kPOG6K75EqjdphetuIWdA4iBuWSQZZhqhL/66I/uScXAoLSKd1cdoekpLmbp2GknRWeDyQOAxGgHCTWLc7yQYEbrIR6SvvEbKgL103kODyksNKcH46xvolm/86O0PGXeFZkXNGxcq9rYavSmEFnAJe+r9BVAmIKmRy5hcuO3lELHvb5WVcytsu1RQy7BYu8zHM/C5nTbO+690xOWkrrZylbIJ+N7lLVBuq4Vsb73tGvs2XTsHaQXEb/tXfsT+8sGm8py3/0XUMl/z3hYjPbBH/zUf4zvtlb0eLECclOM/3OkzvpOQR1c3Vz2yDOu0fMH+xVNVpqEdWcGQxcdJK2+Gdgmk28Th2b6uCdNXlVnNxc8W+nl8b6rCgAtGTcvWVPenwS8sl9HuwOWvAgvlzBadhuyK8GqOczPDJCfxoAhMDKfoQ/iUeajwDFcUrxAFoKJI0Tij4p/Gp59DTyUNyaP2tLMgLL4a4e1TNk1qROZQcIdLIKw2OKq5YKKDfCbew3A0QTvPUoI2Y5afb/4giYELuXn4Xp2E8+KVOlTrG49iBroPupKC8rAcxVZSl7UQUjZ40b3iv8/BRZLssPH1LR8TtBYz2dWRfF/eKiGJmfc4nirjThJQfPrtkn2eGD2uKluu2TgueoccFuLdlS5S/THxxCr7TD11vumD59kcP9B0+W7XIOwoInHbQMu0lrQ8z7VL1zgOnYCoVuyOBVDTCT1Lk91hgprePKgurjlJe82SpLWeSPkNkz2eGp1MODiaukbV/7/yXCegc25YdA2V4EjNvcZIhuoaTRgWUBck/NnDze4pZ4CSbPU00CloXpPi4yWNJRoj0lQlmcUQWG9L4cGAhewOa2oIo7wEF4F1sQMB3FseHiqUH+u8Nt9AIsKaCSUGM2XOyL+uyYNZ5ebPjgPqu0vNxB2Cf9wpAdfzPb7UAKRRqm0EBM0wa4W3EMIkoU8hWBfmO1RCih6f6z8xgyhbviRbXP/fn9XX+JW1V7DZTviq49zg1wt8FuYGPpuAAgrpoSLP7nfLX4KbQ15EmgeJ1QXlDDgIvOukWiAjsUPDqYRRbgb4WtPgMybg5m4aU7nW+E2v95NNuA2KKntgn6/2vZODrGQ8hXJqfuELel9bCRJli7UfnIfhCMs+vlNePp4ezDcXibcXsTPZFrPXtPeS1GtZmSE2SqJaxpkxI0nSM/aMx1aWVzuc/1/vJ2g58NrvbrqkfZFTWPZ2j7/dcScAXyLLFgll+bDefQ4Vl6yF264bgTv+lltwDIb7UHidQu63hHvNQiWWM/CMkevkJN/a69Dg3NFAhqruBHhgM0R2ycR004Qj3HkMDP/Z/6gC30Iuej5lAK/rtRejrzD8OfZ6qhbDpfZbVRH4OorZEs8tvGIwhnBmQhqrM3AyVKXBTZK7hQ8fzmAbCaezbrpl6suHYPElxCaBOD8pAhL/smrjKngqgf9Bt+vBmN4sdpv+ZVBN8boKz+7dZ6PaqZstwqAUChB8x7le2Q4X1jws12UwtdcHm1zud48Df3WP7cJd76sHROe9sGxv99KV8APkl9cvM7bBleeQQ9EW8CyZCtuWEv93q3HAtxqVDEnB7bPz3vel1ZmbjatWdr1HVm/lwSBnEteQW8JG6seD7JEc/mmtyKu0X4PcjDD66S160fr1TZwwF0wtElBDigI1zuoAPoHJKTHByQE33sYKbFgXHM2v93GVdFH5x3qM+jE37Ds8qfakLgXpqtV318ZY0AkEIN3lEQYCoK4+1pPcMEbwd+pEUqAAOvMyOHLwrkMJ70xSzzB+Xt8Nta8NHTW+lyH0jQM3y3whqpiYImnUXRonBpabzz7tTck8JEwMW3yTcT3eVHU7facl1MdjxcvH03pt687aCkHvx5LxgBwq0PxEbfwWsfkhHCjPIjuPofQj5lXAJfGshC2L6yZiVqXK4QUM5o2+Ohor6UxnQ0RMK/ngfQkrkwTjXCfsY13JYAzjrMHXE61OvPbJFjU/1VTWY1+IC3r9//OYpcVZyELdLkWA2ypy70BU+OQcyW1qifWbiYuZ81KnWfXpbK45uDUNjTlCyppvxapQAfepq1LWxzivk3evxE/dX20TRh9DFpcaV0A/reCxcCEUNnVkxcbyu/4owHkhbIRJ3osos1nzaalYy7uWIfI5CZJW96i2kVh+n4ef/ICWNb34RG7LkBlaeAFrUsiWAbO8+Lj3KpfWzT5Hqaxe66PNcV6+Llb0WvsCUwo5","mac":"3177edc4f6cfdee7914479ac1d63f421ab7062cc13b01df18f802cd8fc0ef33a"};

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
