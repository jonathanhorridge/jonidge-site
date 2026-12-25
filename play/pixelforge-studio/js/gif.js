/* PixelForge Studio — pure JS GIF89a encoder (LZW, transparency, animation loop) */
(function (root) {
  "use strict";

  // frames: [{ data: Uint8ClampedArray RGBA, delayCs: number }]
  // Builds a global palette from all opaque colors (exact if <= 255 colors, otherwise median-cut-ish quantization).
  function buildPalette(frames) {
    const counts = new Map();
    let hasAlpha = false;
    for (const f of frames) {
      const d = f.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) { hasAlpha = true; continue; }
        const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    let colors = Array.from(counts.keys());
    const maxColors = 255; // one slot reserved for transparent
    if (colors.length > maxColors) colors = quantize(counts, maxColors);
    return { colors, hasAlpha, counts };
  }

  function quantize(counts, maxColors) {
    // Median cut on unique colors weighted by frequency.
    let boxes = [Array.from(counts.keys())];
    const range = (box) => {
      const mn = [255, 255, 255], mx = [0, 0, 0];
      for (const c of box) for (let k = 0; k < 3; k++) { const v = (c >> (16 - 8 * k)) & 255; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
      let best = 0; for (let k = 1; k < 3; k++) if (mx[k] - mn[k] > mx[best] - mn[best]) best = k;
      return { ch: best, size: mx[best] - mn[best] };
    };
    while (boxes.length < maxColors) {
      let bi = -1, bs = 0;
      boxes.forEach((b, i) => { if (b.length > 1) { const r = range(b); if (r.size > bs || bi < 0) { bs = r.size; bi = i; } } });
      if (bi < 0) break;
      const box = boxes[bi]; const ch = range(box).ch; const sh = 16 - 8 * ch;
      box.sort((a, b) => ((a >> sh) & 255) - ((b >> sh) & 255));
      const total = box.reduce((s, c) => s + counts.get(c), 0);
      let acc = 0, cut = 1;
      for (let i = 0; i < box.length - 1; i++) { acc += counts.get(box[i]); if (acc >= total / 2) { cut = i + 1; break; } }
      boxes.splice(bi, 1, box.slice(0, cut), box.slice(cut));
    }
    return boxes.map((box) => {
      let r = 0, g = 0, b = 0, n = 0;
      for (const c of box) { const w = counts.get(c); r += ((c >> 16) & 255) * w; g += ((c >> 8) & 255) * w; b += (c & 255) * w; n += w; }
      return (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n);
    });
  }

  function nearestIndex(palette, r, g, b, cache) {
    const key = (r << 16) | (g << 8) | b;
    if (cache.has(key)) return cache.get(key);
    let best = 0, bd = Infinity;
    for (let i = 0; i < palette.length; i++) {
      const p = palette[i];
      const dr = r - ((p >> 16) & 255), dg = g - ((p >> 8) & 255), db = b - (p & 255);
      const d = dr * dr + dg * dg + db * db;
      if (d < bd) { bd = d; best = i; if (d === 0) break; }
    }
    cache.set(key, best);
    return best;
  }

  // GIF-flavoured LZW compression. Returns array of bytes (without sub-block framing).
  function lzwEncode(indices, minCodeSize) {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    let dict = new Map();
    const out = [];
    let bitBuf = 0, bitCount = 0;
    const writeCode = (code) => {
      bitBuf |= code << bitCount;
      bitCount += codeSize;
      while (bitCount >= 8) { out.push(bitBuf & 0xff); bitBuf >>= 8; bitCount -= 8; }
    };
    writeCode(clearCode);
    if (indices.length === 0) { writeCode(eoiCode); if (bitCount > 0) out.push(bitBuf & 0xff); return out; }
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const key = prefix * 4096 + k;
      const found = dict.get(key);
      if (found !== undefined) { prefix = found; continue; }
      writeCode(prefix);
      if (nextCode < 4096) {
        dict.set(key, nextCode);
        nextCode++;
        // Increase code size once the table has filled the current width.
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        writeCode(clearCode);
        dict = new Map();
        codeSize = minCodeSize + 1;
        nextCode = eoiCode + 1;
      }
      prefix = k;
    }
    writeCode(prefix);
    writeCode(eoiCode);
    if (bitCount > 0) out.push(bitBuf & 0xff);
    return out;
  }

  function encode(width, height, frames, opts) {
    opts = opts || {};
    const loop = opts.loop !== false;
    const { colors, hasAlpha } = buildPalette(frames);
    const transparentIndex = 0;
    const offset = hasAlpha ? 1 : 0;
    const tableEntries = colors.length + offset;
    let bits = 1; while ((1 << bits) < tableEntries) bits++;
    if (bits < 2) bits = 2; // GIF minimum color table is 4 entries; LZW min code size >= 2
    const tableSize = 1 << bits;
    const bytes = [];
    const push = (...b) => { for (const x of b) bytes.push(x & 0xff); };
    const str = (s) => { for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i)); };
    const u16 = (v) => push(v & 0xff, (v >> 8) & 0xff);

    str("GIF89a");
    u16(width); u16(height);
    push(0x80 | ((bits - 1) << 4) | (bits - 1)); // GCT flag, color resolution, GCT size
    push(hasAlpha ? transparentIndex : 0); // background color index
    push(0); // pixel aspect ratio
    for (let i = 0; i < tableSize; i++) {
      const c = i < offset ? 0 : colors[i - offset];
      if (i >= offset && c !== undefined) push((c >> 16) & 255, (c >> 8) & 255, c & 255);
      else push(0, 0, 0);
    }
    if (loop && frames.length > 1) {
      push(0x21, 0xff, 0x0b); str("NETSCAPE2.0"); push(0x03, 0x01); u16(opts.loopCount || 0); push(0x00);
    }
    const cache = new Map();
    const colorIndex = new Map();
    colors.forEach((c, i) => colorIndex.set(c, i + offset));
    const minCodeSize = bits;
    for (const f of frames) {
      const d = f.data;
      const idx = new Uint8Array(width * height);
      for (let p = 0, i = 0; p < idx.length; p++, i += 4) {
        if (d[i + 3] < 128) { idx[p] = hasAlpha ? transparentIndex : 0; continue; }
        const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        let ci = colorIndex.get(key);
        if (ci === undefined) ci = nearestIndex(colors, d[i], d[i + 1], d[i + 2], cache) + offset;
        idx[p] = ci;
      }
      const delay = Math.max(2, Math.round(f.delayCs || 10));
      // Graphic Control Extension: disposal = 2 (restore to background) so transparent pixels don't leave trails
      push(0x21, 0xf9, 0x04, (2 << 2) | (hasAlpha ? 1 : 0)); u16(delay); push(hasAlpha ? transparentIndex : 0, 0x00);
      // Image descriptor
      push(0x2c); u16(0); u16(0); u16(width); u16(height); push(0x00);
      push(minCodeSize);
      const data = lzwEncode(idx, minCodeSize);
      for (let i = 0; i < data.length; i += 255) {
        const chunk = data.slice(i, i + 255);
        push(chunk.length);
        for (const b of chunk) bytes.push(b);
      }
      push(0x00);
    }
    push(0x3b);
    return new Uint8Array(bytes);
  }

  root.PFGif = { encode, lzwEncode };
})(typeof window !== "undefined" ? window : globalThis);
