#!/usr/bin/env node
// Pixel-compare PNGs: node scripts/imgdiff.mjs <base.png> <other.png> [...]
// Reports dimensions + differing byte count between the base image and each
// subsequent one (0 = pixel-identical). Reuses the zero-dep decoder from
// redact-shots.mjs. Primary use: after a Store PR merges, Raycast's bot
// re-encodes PNGs (byte diffs are expected) — this proves the *pixels* are
// unchanged vs the repo renders, so icon/screenshot drift is caught honestly
// (hash mismatch alone is not drift; pixel mismatch is).

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { decodePng } from "./redact-shots.mjs";

function load(path) {
  try {
    return decodePng(readFileSync(resolve(path)));
  } catch (e) {
    console.error(`${path}: ${e.message}`);
    process.exit(1);
  }
}

if (process.argv.length < 4) {
  console.error("usage: node scripts/imgdiff.mjs <base.png> <other.png> [...]");
  process.exit(1);
}

const [base, baseName] = [load(process.argv[2]), process.argv[2]];
console.log(`base ${baseName}  ${base.w}x${base.h}`);

let worst = 0;
for (const arg of process.argv.slice(3)) {
  const other = load(arg);
  const shape = other.w !== base.w || other.h !== base.h;
  let diff = 0;
  const n = Math.min(base.data.length, other.data.length);
  for (let i = 0; i < n; i++) if (base.data[i] !== other.data[i]) diff++;
  const sizeMismatch = base.data.length !== other.data.length;
  if (shape || sizeMismatch) diff = -1;
  worst = Math.max(worst, diff < 0 ? 1 : diff);
  console.log(
    shape
      ? `${arg}: DIMS MISMATCH ${other.w}x${other.h}`
      : sizeMismatch
        ? `${arg}: BUFFER SIZE MISMATCH (${base.data.length} vs ${other.data.length})`
        : `${arg}: ${diff === 0 ? "pixel-identical" : `${diff} differing bytes`}`,
  );
}
process.exit(worst === 0 ? 0 : 2);
