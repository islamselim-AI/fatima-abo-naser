/* Small QR encoder (byte mode, versions 1-6, EC level L/M, mask 0).
   Enough for a short join link. Returns a boolean matrix. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.FANQR = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function mul(a, b) { if (a === 0 || b === 0) return 0; return EXP[LOG[a] + LOG[b]]; }
  var TOTAL = { 1: 26, 2: 44, 3: 70, 4: 100, 5: 134, 6: 172 };
  var BLOCKS = {
    L: { 1: [7, 1, 19], 2: [10, 1, 34], 3: [15, 1, 55], 4: [20, 1, 80], 5: [26, 1, 108], 6: [18, 2, 68] },
    M: { 1: [10, 1, 16], 2: [16, 1, 28], 3: [26, 1, 44], 4: [18, 2, 32], 5: [24, 2, 43], 6: [16, 4, 27] }
  };
  var ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34] };
  var EC_BITS = { L: 1, M: 0 };
  function dataCodewords(v, lvl) { var b = BLOCKS[lvl][v]; return b[1] * b[2]; }
  function rsPoly(n) {
    var g = [1];
    for (var i = 0; i < n; i++) {
      var next = new Array(g.length + 1).fill(0);
      for (var j = 0; j < g.length; j++) {
        next[j] ^= g[j];
        next[j + 1] ^= mul(g[j], EXP[i]);
      }
      g = next;
    }
    return g;
  }
  function rsEncode(data, ecLen) {
    var g = rsPoly(ecLen);
    var res = data.slice();
    for (var i = 0; i < ecLen; i++) res.push(0);
    for (var k = 0; k < data.length; k++) {
      var coef = res[k];
      if (coef !== 0) for (var j = 0; j < g.length; j++) res[k + j] ^= mul(g[j], coef);
    }
    return res.slice(data.length);
  }
  function bchDigit(d) { var n = 0; while (d !== 0) { n++; d >>>= 1; } return n; }
  function formatBits(lvl, mask) {
    var data = (EC_BITS[lvl] << 3) | mask, d = data << 10;
    while (bchDigit(d) - bchDigit(0x537) >= 0) d ^= 0x537 << (bchDigit(d) - bchDigit(0x537));
    return ((data << 10) | d) ^ 0x5412;
  }
  function encode(text, lvl) {
    lvl = lvl || "M";
    var bytes = new TextEncoder().encode(text);
    var version = 0;
    for (var v = 1; v <= 6; v++) {
      if (4 + 8 + bytes.length * 8 <= dataCodewords(v, lvl) * 8) { version = v; break; }
    }
    if (!version) return null;
    var bits = [];
    function push(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    push(4, 4); push(bytes.length, 8);
    for (var i = 0; i < bytes.length; i++) push(bytes[i], 8);
    var capacity = dataCodewords(version, lvl) * 8;
    for (var t = 0; t < 4 && bits.length < capacity; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    var words = [];
    for (var w = 0; w < bits.length; w += 8) {
      var byte = 0;
      for (var b = 0; b < 8; b++) byte = (byte << 1) | bits[w + b];
      words.push(byte);
    }
    var pads = [0xEC, 0x11], p = 0;
    while (words.length < capacity / 8) { words.push(pads[p % 2]); p++; }
    var spec = BLOCKS[lvl][version], ecLen = spec[0], blocks = spec[1], per = spec[2];
    var dataBlocks = [], ecBlocks = [];
    for (var n = 0; n < blocks; n++) {
      var chunk = words.slice(n * per, (n + 1) * per);
      dataBlocks.push(chunk);
      ecBlocks.push(rsEncode(chunk, ecLen));
    }
    var out = [];
    for (var c = 0; c < per; c++) for (var q = 0; q < blocks; q++) out.push(dataBlocks[q][c]);
    for (var e = 0; e < ecLen; e++) for (var r = 0; r < blocks; r++) out.push(ecBlocks[r][e]);
    return { version: version, codewords: out, level: lvl };
  }
  function matrix(text, lvl) {
    var info = encode(text, lvl || "M");
    if (!info) return null;
    var version = info.version, size = version * 4 + 17;
    var mods = [], reserved = [];
    for (var r = 0; r < size; r++) {
      mods.push(new Array(size).fill(false));
      reserved.push(new Array(size).fill(false));
    }
    function setFn(r, c, dark) { mods[r][c] = !!dark; reserved[r][c] = true; }
    function finder(r0, c0) {
      for (var i = -1; i <= 7; i++) for (var j = -1; j <= 7; j++) {
        var rr = r0 + i, cc = c0 + j;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        var on = (i >= 0 && i <= 6 && (j === 0 || j === 6)) ||
                 (j >= 0 && j <= 6 && (i === 0 || i === 6)) ||
                 (i >= 2 && i <= 4 && j >= 2 && j <= 4);
        setFn(rr, cc, on);
      }
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    for (var i8 = 8; i8 < size - 8; i8++) {
      setFn(6, i8, i8 % 2 === 0);
      setFn(i8, 6, i8 % 2 === 0);
    }
    var ap = ALIGN[version];
    for (var a = 0; a < ap.length; a++) for (var b2 = 0; b2 < ap.length; b2++) {
      var ar = ap[a], ac = ap[b2];
      if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
      for (var dr = -2; dr <= 2; dr++) for (var dc = -2; dc <= 2; dc++) {
        var on2 = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
        setFn(ar + dr, ac + dc, on2);
      }
    }
    var fmt = formatBits(info.level, 0);
    for (var f = 0; f < 15; f++) {
      var bit = ((fmt >> f) & 1) === 1;
      if (f < 6) setFn(f, 8, bit); else if (f < 8) setFn(f + 1, 8, bit); else setFn(size - 15 + f, 8, bit);
      if (f < 8) setFn(8, size - f - 1, bit); else if (f < 9) setFn(8, 15 - f, bit); else setFn(8, 15 - f - 1, bit);
    }
    setFn(size - 8, 8, true);
    var cw = info.codewords, idx = 0, bitIndex = 7, inc = -1, row = size - 1;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (;;) {
        for (var side = 0; side < 2; side++) {
          var cc2 = col - side;
          if (!reserved[row][cc2]) {
            var dark = false;
            if (idx < cw.length) dark = ((cw[idx] >>> bitIndex) & 1) === 1;
            if ((row + cc2) % 2 === 0) dark = !dark;
            mods[row][cc2] = dark;
            bitIndex--;
            if (bitIndex === -1) { idx++; bitIndex = 7; }
          }
        }
        row += inc;
        if (row < 0 || row >= size) { row -= inc; inc = -inc; break; }
      }
    }
    return mods;
  }
  return { matrix: matrix };
});
