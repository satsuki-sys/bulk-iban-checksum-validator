# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/satsuki-sys/bulk-iban-checksum-validator/rank.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/satsuki-sys/bulk-iban-checksum-validator/reward.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Validates IBAN checksums (ISO 13616 mod-97) for ~100k lines per file in a
single pass over the input `Buffer` — no per-line strings, no regex, no
BigInt.

Approach (`main.ts`, run with `node main.ts`, Node stdlib only):

- One byte loop over the whole file. Spaces are skipped, lowercase is
  uppercased via a 256-entry value table (digit → 0–9, letter → 10–35,
  anything else → invalid).
- Only the tail (positions ≥ 4) is accumulated into the running mod-97
  value, reduced whenever it exceeds 100000 so it stays a V8 small
  integer. Lines already known invalid (bad pattern or length > 34)
  skip the arithmetic and just scan to the next LF.
- The head (country + check digits) is folded in at line end:
  the rearranged value is `tail * 10^6 + head`, and `10^6 mod 97 = 27`,
  so validity is `((tail % 97) * 27 + head) % 97 === 1`.
- Answers (`CC VALID` / `CC INVALID`, `XX` when the first two non-space
  characters are not both letters) are written byte-wise into a
  preallocated output buffer.
