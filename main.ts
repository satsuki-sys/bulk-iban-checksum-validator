import * as fs from "node:fs";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const names = fs.readdirSync(inDir);
let name = names[0];
for (let i = 0; i < names.length; i++) {
  if (names[i].endsWith(".in")) { name = names[i]; break; }
}
const buf = fs.readFileSync(inDir + "/" + name);
const n = buf.length;

// Byte value table: digit -> 0..9, letter (either case) -> 10..35, else -1.
const tbl = new Int8Array(256).fill(-1);
for (let i = 0; i < 10; i++) tbl[48 + i] = i;
for (let i = 0; i < 26; i++) { tbl[65 + i] = 10 + i; tbl[97 + i] = 10 + i; }

let out = Buffer.allocUnsafe((n >> 1) + 4096);
let o = 0;

let pos = 0;            // non-space chars seen on this line
let cc0 = 88, cc1 = 88; // uppercased country letters ('X' placeholder)
let ccOk = 1;
let ok = 1;             // pattern still valid
let v0 = 0, v1 = 0;     // expanded country values 10..35
let chk = 0;            // check digits value
let r = 0;              // tail (pos >= 4) expanded value, reduced mod 97 lazily

for (let i = 0; i < n; i++) {
  const b = buf[i];
  if (b <= 32) {
    if (b !== 10) continue; // space (the only other whitespace per spec)
    // Emit one answer line, inlined to keep loop state in registers.
    if (o + 11 > out.length) {
      const bigger = Buffer.allocUnsafe(out.length * 2 + 4096);
      out.copy(bigger, 0, 0, o);
      out = bigger;
    }
    if (ccOk && pos >= 2) { out[o++] = cc0; out[o++] = cc1; }
    else { out[o++] = 88; out[o++] = 88; }
    out[o++] = 32;
    // Rearranged value = tail * 10^6 + head, and 10^6 mod 97 = 27,
    // where head = v0*10000 + v1*100 + chk (the first four chars expanded).
    if (ok && pos >= 15 && pos <= 34 &&
        ((r % 97) * 27 + v0 * 10000 + v1 * 100 + chk) % 97 === 1) {
      out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    } else {
      out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
      out[o++] = 76; out[o++] = 73; out[o++] = 68;
    }
    out[o++] = 10;
    pos = 0; ccOk = 1; ok = 1; v0 = 0; v1 = 0; chk = 0; r = 0;
    continue;
  }
  if (pos >= 4) {
    if (ok && pos < 34) {
      const v = tbl[b];
      if (v < 0) ok = 0;
      else if (v < 10) r = r * 10 + v;
      else r = r * 100 + v;
      // Keep r a V8 small integer: reducing at 1e5 benchmarked fastest
      // (r*100 stays around 1e7, well inside the Smi range).
      if (r > 100000) r %= 97;
    }
  } else if (pos < 2) {
    const v = tbl[b];
    if (v >= 10) {
      if (pos === 0) { cc0 = v + 55; v0 = v; }
      else { cc1 = v + 55; v1 = v; }
    } else { ccOk = 0; ok = 0; }
  } else {
    const v = tbl[b];
    if (v >= 0 && v < 10) chk = pos === 2 ? v * 10 : chk + v;
    else ok = 0;
  }
  pos++;
}
// Final line without a trailing LF still counts; an empty file has no lines.
if (n > 0 && buf[n - 1] !== 10) {
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 4096);
    out.copy(bigger, 0, 0, o);
    out = bigger;
  }
  if (ccOk && pos >= 2) { out[o++] = cc0; out[o++] = cc1; }
  else { out[o++] = 88; out[o++] = 88; }
  out[o++] = 32;
  if (ok && pos >= 15 && pos <= 34 &&
      ((r % 97) * 27 + v0 * 10000 + v1 * 100 + chk) % 97 === 1) {
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
  } else {
    out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
    out[o++] = 76; out[o++] = 73; out[o++] = 68;
  }
  out[o++] = 10;
}

const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
fs.writeFileSync(outDir + "/" + outName, out.subarray(0, o));
