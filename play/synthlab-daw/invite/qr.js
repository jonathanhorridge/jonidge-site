/*!
 * Jonidge QR — compact QR Code generator (ISO/IEC 18004).
 * Versions 1–10, error correction L or M, byte mode (UTF-8).
 * Zero dependencies, works offline. Exposes window.JonidgeQR.
 *
 *   JonidgeQR.encode(text, { ecl: "M" })  -> { version, size, ecl, mask, modules }  (modules[y][x] = 0|1)
 *   JonidgeQR.toSVG(text, { ecl, scale, margin, dark, light }) -> SVG string
 *   JonidgeQR.drawCanvas(canvas, text, { ecl, scale, margin, dark, light }) -> canvas
 */
(function (root) {
  "use strict";

  // ---- Galois field GF(256), primitive polynomial 0x11D ----
  var EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function gmul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }

  function rsGenerator(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      // multiply by (x + a^i)
      var next = new Array(poly.length + 1).fill(0);
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gmul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }
  function rsRemainder(data, degree) {
    var gen = rsGenerator(degree);
    var res = new Array(degree).fill(0);
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ res[0];
      res.shift(); res.push(0);
      if (factor !== 0) for (var j = 0; j < degree; j++) res[j] ^= gmul(gen[j + 1], factor);
    }
    return res;
  }

  // ---- Block tables for versions 1–10: [ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] ----
  var BLOCKS = {
    L: [null,
      [7, 1, 19, 0, 0], [10, 1, 34, 0, 0], [15, 1, 55, 0, 0], [20, 1, 80, 0, 0], [26, 1, 108, 0, 0],
      [18, 2, 68, 0, 0], [20, 2, 78, 0, 0], [24, 2, 97, 0, 0], [30, 2, 116, 0, 0], [18, 2, 68, 2, 69]],
    M: [null,
      [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
      [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]]
  };
  var ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  var ECL_BITS = { L: 1, M: 0 };

  function dataCodewords(version, ecl) {
    var b = BLOCKS[ecl][version];
    return b[1] * b[2] + b[3] * b[4];
  }
  function byteCapacity(version, ecl) {
    var bits = dataCodewords(version, ecl) * 8;
    var countBits = version < 10 ? 8 : 16;
    return Math.floor((bits - 4 - countBits) / 8);
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") return Array.prototype.slice.call(new TextEncoder().encode(str));
    var out = [], s = unescape(encodeURIComponent(str));
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }

  function buildCodewords(bytes, version, ecl) {
    var bits = [];
    function put(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); // byte mode
    put(bytes.length, version < 10 ? 8 : 16);
    for (var i = 0; i < bytes.length; i++) put(bytes[i], 8);
    var capacityBits = dataCodewords(version, ecl) * 8;
    put(0, Math.min(4, capacityBits - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    var cw = [];
    for (var k = 0; k < bits.length; k += 8) {
      var v = 0; for (var m = 0; m < 8; m++) v = (v << 1) | bits[k + m];
      cw.push(v);
    }
    for (var p = 0; cw.length < capacityBits / 8; p++) cw.push(p % 2 === 0 ? 0xec : 0x11);

    // split into blocks, compute EC, interleave
    var b = BLOCKS[ecl][version], blocks = [], eccs = [], pos = 0;
    for (var g = 0; g < b[1] + b[3]; g++) {
      var len = g < b[1] ? b[2] : b[4];
      var blk = cw.slice(pos, pos + len); pos += len;
      blocks.push(blk); eccs.push(rsRemainder(blk, b[0]));
    }
    var out = [], maxLen = Math.max(b[2], b[4]);
    for (var c = 0; c < maxLen; c++) for (var bi = 0; bi < blocks.length; bi++) if (c < blocks[bi].length) out.push(blocks[bi][c]);
    for (var e = 0; e < b[0]; e++) for (var bj = 0; bj < eccs.length; bj++) out.push(eccs[bj][e]);
    return out;
  }

  // ---- Matrix ----
  function makeMatrix(version, ecl, codewords) {
    var size = version * 4 + 17;
    var mod = [], fn = [];
    for (var y = 0; y < size; y++) { mod.push(new Array(size).fill(0)); fn.push(new Array(size).fill(false)); }
    function setF(x, y, dark) { if (x < 0 || y < 0 || x >= size || y >= size) return; mod[y][x] = dark ? 1 : 0; fn[y][x] = true; }

    // timing
    for (var i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    // finders + separators
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy));
        setF(cx + dx, cy + dy, d !== 2 && d !== 4);
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    // alignment
    var ap = ALIGN[version], n = ap.length;
    for (var a = 0; a < n; a++) for (var c = 0; c < n; c++) {
      if ((a === 0 && c === 0) || (a === 0 && c === n - 1) || (a === n - 1 && c === 0)) continue;
      for (var ddy = -2; ddy <= 2; ddy++) for (var ddx = -2; ddx <= 2; ddx++)
        setF(ap[c] + ddx, ap[a] + ddy, Math.max(Math.abs(ddx), Math.abs(ddy)) !== 1);
    }
    // reserve format areas (filled later) + dark module
    drawFormat(mod, fn, size, ecl, 0, true);
    if (version >= 7) drawVersion(mod, fn, size, version);

    // place data bits
    var bitIdx = 0, totalBits = codewords.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var jj = 0; jj < 2; jj++) {
          var xx = right - jj;
          var upward = ((right + 1) & 2) === 0;
          var yy = upward ? size - 1 - vert : vert;
          if (!fn[yy][xx] && bitIdx < totalBits) {
            mod[yy][xx] = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
        }
      }
    }

    // choose mask
    var bestMask = 0, bestPenalty = Infinity;
    for (var msk = 0; msk < 8; msk++) {
      applyMask(mod, fn, size, msk);
      drawFormat(mod, fn, size, ecl, msk, false);
      var pen = penalty(mod, size);
      if (pen < bestPenalty) { bestPenalty = pen; bestMask = msk; }
      applyMask(mod, fn, size, msk); // undo (XOR)
    }
    applyMask(mod, fn, size, bestMask);
    drawFormat(mod, fn, size, ecl, bestMask, false);
    return { modules: mod, mask: bestMask, size: size };
  }

  function maskBit(m, x, y) {
    switch (m) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
    }
  }
  function applyMask(mod, fn, size, m) {
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (!fn[y][x] && maskBit(m, x, y)) mod[y][x] ^= 1;
  }

  function drawFormat(mod, fn, size, ecl, mask, reserveOnly) {
    var data = (ECL_BITS[ecl] << 3) | mask;
    var rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
    var bits = ((data << 10) | rem) ^ 0x5412;
    function bit(k) { return reserveOnly ? 0 : (bits >>> k) & 1; }
    function set(x, y, k) { mod[y][x] = bit(k); fn[y][x] = true; }
    for (var a = 0; a <= 5; a++) set(8, a, a);
    set(8, 7, 6); set(8, 8, 7); set(7, 8, 8);
    for (var b = 9; b < 15; b++) set(14 - b, 8, b);
    for (var c = 0; c < 8; c++) set(size - 1 - c, 8, c);
    for (var d = 8; d < 15; d++) set(8, size - 15 + d, d);
    mod[size - 8][8] = 1; fn[size - 8][8] = true; // dark module
  }

  function drawVersion(mod, fn, size, version) {
    var rem = version;
    for (var i = 0; i < 12; i++) rem = (rem << 1) ^ (((rem >>> 11) & 1) * 0x1f25);
    var bits = (version << 12) | rem;
    for (var k = 0; k < 18; k++) {
      var bit = (bits >>> k) & 1;
      var a = size - 11 + (k % 3), b = Math.floor(k / 3);
      mod[b][a] = bit; fn[b][a] = true;
      mod[a][b] = bit; fn[a][b] = true;
    }
  }

  function penalty(mod, size) {
    var score = 0, dark = 0;
    // rule 1 + rule 3 (rows and columns)
    var finder = [1, 0, 1, 1, 1, 0, 1];
    for (var dir = 0; dir < 2; dir++) {
      for (var a = 0; a < size; a++) {
        var runColor = -1, runLen = 0, hist = [];
        for (var b = 0; b < size; b++) {
          var v = dir === 0 ? mod[a][b] : mod[b][a];
          if (dir === 0) dark += v;
          if (v === runColor) { runLen++; if (runLen === 5) score += 3; else if (runLen > 5) score += 1; }
          else { runColor = v; runLen = 1; }
          hist.push(v);
        }
        // rule 3: 1:1:3:1:1 pattern with 4 light modules on either side
        for (var s = 0; s + 7 <= size; s++) {
          var ok = true;
          for (var t = 0; t < 7; t++) if (hist[s + t] !== finder[t]) { ok = false; break; }
          if (!ok) continue;
          var before = true, after = true;
          for (var q = 1; q <= 4; q++) { if (s - q < 0 || hist[s - q] !== 0) { if (s - q >= 0) before = false; } }
          // "before" light run of 4, treating out-of-bounds as light? Spec: quiet zone counts as light.
          before = true; for (var q1 = 1; q1 <= 4; q1++) { if (s - q1 >= 0 && hist[s - q1] !== 0) { before = false; break; } }
          after = true; for (var q2 = 0; q2 < 4; q2++) { if (s + 7 + q2 < size && hist[s + 7 + q2] !== 0) { after = false; break; } }
          if (before || after) score += 40;
        }
      }
    }
    // rule 2: 2x2 blocks
    for (var y = 0; y < size - 1; y++) for (var x = 0; x < size - 1; x++) {
      var c = mod[y][x];
      if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) score += 3;
    }
    // rule 4: dark proportion
    var total = size * size;
    var k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    score += Math.max(0, k) * 10;
    return score;
  }

  function encode(text, opts) {
    opts = opts || {};
    var ecl = String(opts.ecl || "M").toUpperCase();
    if (ecl !== "L" && ecl !== "M") ecl = "M";
    var bytes = utf8Bytes(String(text));
    var version = 0;
    var minV = Math.max(1, Math.min(10, opts.minVersion | 0 || 1));
    for (var v = minV; v <= 10; v++) if (bytes.length <= byteCapacity(v, ecl)) { version = v; break; }
    if (!version && ecl === "M") { // fall back to L for more capacity
      ecl = "L";
      for (var v2 = minV; v2 <= 10; v2++) if (bytes.length <= byteCapacity(v2, ecl)) { version = v2; break; }
    }
    if (!version) throw new Error("QR: data too long for version 10-" + ecl + " (" + bytes.length + " bytes)");
    var cw = buildCodewords(bytes, version, ecl);
    var m = makeMatrix(version, ecl, cw);
    return { version: version, size: m.size, ecl: ecl, mask: m.mask, modules: m.modules };
  }

  function toSVG(text, opts) {
    opts = opts || {};
    var qr = encode(text, opts);
    var margin = opts.margin == null ? 4 : opts.margin;
    var dim = qr.size + margin * 2;
    var dark = opts.dark || "#000000", light = opts.light || "#ffffff";
    var path = "";
    for (var y = 0; y < qr.size; y++) for (var x = 0; x < qr.size; x++) if (qr.modules[y][x]) path += "M" + (x + margin) + " " + (y + margin) + "h1v1h-1z";
    var px = opts.scale ? ' width="' + dim * opts.scale + '" height="' + dim * opts.scale + '"' : "";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + dim + " " + dim + '"' + px + ' shape-rendering="crispEdges" role="img" aria-label="QR code">' +
      '<rect width="' + dim + '" height="' + dim + '" fill="' + light + '"/><path d="' + path + '" fill="' + dark + '"/></svg>';
  }

  function drawCanvas(canvas, text, opts) {
    opts = opts || {};
    var qr = encode(text, opts);
    var margin = opts.margin == null ? 4 : opts.margin;
    var scale = opts.scale || Math.max(1, Math.floor((opts.size || 240) / (qr.size + margin * 2)));
    var dim = (qr.size + margin * 2) * scale;
    canvas.width = dim; canvas.height = dim;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = opts.light || "#ffffff"; ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = opts.dark || "#000000";
    for (var y = 0; y < qr.size; y++) for (var x = 0; x < qr.size; x++) if (qr.modules[y][x]) ctx.fillRect((x + margin) * scale, (y + margin) * scale, scale, scale);
    return canvas;
  }

  var api = { encode: encode, toSVG: toSVG, drawCanvas: drawCanvas, byteCapacity: byteCapacity, version: "1.0.0" };
  root.JonidgeQR = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
