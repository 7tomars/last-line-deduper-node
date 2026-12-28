const fs = require("fs");
const path = require("path");

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = fs.readdirSync(inDir).find((f) => f.endsWith(".in"));
let buf = fs.readFileSync(path.join(inDir, name));
if (buf.length > 0 && buf[buf.length - 1] !== 10) {
  buf = Buffer.concat([buf, Buffer.from([10])]);
}
const n = buf.length;

// Walk the file backwards. The first time a line is met from the end is its
// last occurrence, so kept lines are compacted in place into the tail of the
// buffer (the write cursor never reaches unscanned bytes) and the answer is
// the final slice. Two tables remember lines already met:
//  - short lines (<= 6 bytes, no NUL exists in the input) packed exactly
//    into two integers, so a table hit is proof of equality;
//  - longer lines by a sampled hash, always confirmed byte for byte
//    against the kept copy, so collisions can only cost time.
let cap = 1024;
while (cap < n / 6) cap <<= 1;
let mask = cap - 1;
let tLo = new Int32Array(cap);
let tHi = new Int32Array(cap).fill(-1);
let tCount = 0;

let lcap = 1024;
while (lcap < n / 32) lcap <<= 1;
let lmask = lcap - 1;
let lStart = new Int32Array(lcap).fill(-1);
let lLen = new Int32Array(lcap);
let lHash = new Uint32Array(lcap);
let lCount = 0;

let write = n;
let end = n - 1; // index of the LF ending the current line

while (end >= 0) {
  let i = end - 1;
  let lo = 0;
  let hi = 0;
  let len = 0;
  while (len < 6 && i >= 0) {
    const b = buf[i];
    if (b === 10) break;
    if (len < 4) lo |= b << (len << 3);
    else hi |= b << ((len - 4) << 3);
    len++;
    i--;
  }

  if (i < 0 || buf[i] === 10) {
    // Short line [i+1, end), packed by distance from its end.
    hi |= len << 16;
    if (tCount * 2 > cap) {
      const nLo = new Int32Array(cap * 2);
      const nHi = new Int32Array(cap * 2).fill(-1);
      const nmask = cap * 2 - 1;
      for (let j = 0; j < cap; j++) {
        if (tHi[j] !== -1) {
          let hh = Math.imul(tLo[j] ^ tHi[j], 2246822519);
          hh ^= hh >>> 13;
          let k = hh & nmask;
          while (nHi[k] !== -1) k = (k + 1) & nmask;
          nLo[k] = tLo[j];
          nHi[k] = tHi[j];
        }
      }
      tLo = nLo; tHi = nHi; cap *= 2; mask = nmask;
    }
    let h = Math.imul(lo ^ hi, 2246822519);
    h ^= h >>> 13;
    let idx = h & mask;
    while (tHi[idx] !== -1) {
      if (tHi[idx] === hi && tLo[idx] === lo) break;
      idx = (idx + 1) & mask;
    }
    if (tHi[idx] === -1) {
      tHi[idx] = hi;
      tLo[idx] = lo;
      tCount++;
      write -= len + 1;
      buf[write + len] = 10;
      // Unpack: byte at distance d from the end sits at write+len-1-d.
      if (len > 0) buf[write + len - 1] = lo;
      if (len > 1) buf[write + len - 2] = lo >> 8;
      if (len > 2) buf[write + len - 3] = lo >> 16;
      if (len > 3) buf[write + len - 4] = lo >> 24;
      if (len > 4) buf[write + len - 5] = hi;
      if (len > 5) buf[write + len - 6] = hi >> 8;
    }
    end = i;
  } else {
    // Long line: find its start, hash sampled windows, confirm exactly.
    const start = buf.lastIndexOf(10, i) + 1;
    const llen = end - start;
    let h = Math.imul(llen, 2654435761);
    if (llen <= 128) {
      // Hash every word: structured lines (logs, identifiers) may differ
      // only in a field a sparse sample would miss, which would cluster.
      for (let j = start; j + 4 <= end; j += 4) {
        h = Math.imul(h ^ (buf[j] | (buf[j + 1] << 8) | (buf[j + 2] << 16) | (buf[j + 3] << 24)), 2246822519);
        h = (h << 5) | (h >>> 27);
      }
      const tail = end - 4;
      h = Math.imul(h ^ (buf[tail] | (buf[tail + 1] << 8) | (buf[tail + 2] << 16) | (buf[tail + 3] << 24)), 3266489917);
    } else {
      for (let s = 0; s < 8; s++) {
        const j = start + (((llen * s) >> 3) & ~3);
        h = Math.imul(h ^ (buf[j] | (buf[j + 1] << 8) | (buf[j + 2] << 16) | (buf[j + 3] << 24)), 2246822519);
        h = (h << 5) | (h >>> 27);
      }
      const tail = end - 4;
      h = Math.imul(h ^ (buf[tail] | (buf[tail + 1] << 8) | (buf[tail + 2] << 16) | (buf[tail + 3] << 24)), 3266489917);
    }
    h ^= h >>> 13;
    h = Math.imul(h, 1274126177);
    h ^= h >>> 16;
    const hash = h >>> 0;

    if (lCount * 2 > lcap) {
      const nStart = new Int32Array(lcap * 2).fill(-1);
      const nLen = new Int32Array(lcap * 2);
      const nHash = new Uint32Array(lcap * 2);
      const nmask = lcap * 2 - 1;
      for (let j = 0; j < lcap; j++) {
        if (lStart[j] !== -1) {
          let k = lHash[j] & nmask;
          while (nStart[k] !== -1) k = (k + 1) & nmask;
          nStart[k] = lStart[j];
          nLen[k] = lLen[j];
          nHash[k] = lHash[j];
        }
      }
      lStart = nStart; lLen = nLen; lHash = nHash;
      lcap *= 2; lmask = nmask;
    }

    let idx = hash & lmask;
    let seen = false;
    while (lStart[idx] !== -1) {
      if (lHash[idx] === hash && lLen[idx] === llen) {
        const other = lStart[idx];
        let same = true;
        for (let j = llen - 1; j >= 0; j--) {
          if (buf[start + j] !== buf[other + j]) { same = false; break; }
        }
        if (same) { seen = true; break; }
      }
      idx = (idx + 1) & lmask;
    }
    if (!seen) {
      write -= llen + 1;
      buf.copy(buf, write, start, end + 1);
      lStart[idx] = write;
      lLen[idx] = llen;
      lHash[idx] = hash;
      lCount++;
    }
    end = start - 1;
  }
}

fs.writeFileSync(path.join(outDir, name.slice(0, -3) + ".out"), buf.subarray(write, n));
