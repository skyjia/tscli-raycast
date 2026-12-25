#!/usr/bin/env node
// Column-density x-ray for redaction band measurement: finds horizontal text
// runs in a row band of a PNG, in exact pixel coordinates.
//   node scripts/text-xray.mjs <img.png> <y0> <y1> [x0] [x1] [threshold]
// A column is "text" if any pixel in [y0,y1) has brightness >= threshold
// (UI text is near-white on dark chrome). Prints runs as `x..x width` lines,
// merging gaps <= 14px (intra-glyph/word spacing) so words stay whole.
// Fractions for shot-regions.json = px/2000 (x) and px/1250 (y).

import { readFileSync } from "node:fs";
import { decodePng } from "./redact-shots.mjs";

const [img, y0a, y1a, x0a, x1a, thA] = process.argv.slice(2);
if (!img || y0a === undefined || y1a === undefined) {
  console.error("usage: node scripts/text-xray.mjs <img.png> <y0> <y1> [x0] [x1] [threshold]");
  console.error("       node scripts/text-xray.mjs rows <img.png> <x0> <x1> <y0> <y1> [threshold]");
  process.exit(1);
}
// rows mode: vertical run scan within an x window — measures where text lines
// actually sit on the y axis (use to align band y/h to glyph extents).
//   node scripts/text-xray.mjs rows <img.png> <x0> <x1> <y0> <y1> [threshold]
const rowsMode = img === "rows";
const { w, h, data } = decodePng(readFileSync(rowsMode ? process.argv[3] : img));

if (rowsMode) {
  const [rx0, rx1, ry0, ry1, rth] = process.argv.slice(4);
  const X0 = +rx0,
    X1 = +rx1,
    Y0 = +ry0,
    Y1 = ry1 === undefined ? h : +ry1,
    TH = rth === undefined ? 150 : +rth;
  const rowsOut = [];
  let rs = -1;
  for (let y = Y0; y <= Y1; y++) {
    let on = false;
    if (y < Y1) {
      for (let x = X0; x < X1; x++) {
        const i = (y * w + x) * 4;
        if ((data[i] + data[i + 1] + data[i + 2]) / 3 >= TH) {
          on = true;
          break;
        }
      }
    }
    if (on && rs < 0) rs = y;
    if (!on && rs >= 0) {
      if (rowsOut.length && y - rowsOut[rowsOut.length - 1][1] <= 4) rowsOut[rowsOut.length - 1][1] = y;
      else rowsOut.push([rs, y]);
      rs = -1;
    }
  }
  console.log(`rows scan x ${X0}..${X1} y ${Y0}..${Y1} th ${TH}  (fractions: y/1250)`);
  for (const [a, b] of rowsOut) {
    console.log(`  y ${String(a).padStart(4)}..${String(b).padStart(4)}  h=${String(b - a).padStart(3)}   fy=${(a / h).toFixed(4)} fh=${((b - a) / h).toFixed(4)}`);
  }
  process.exit(0);
}

const y0 = +y0a,
  y1 = +y1a;
const x0 = x0a === undefined ? 0 : +x0a;
const x1 = x1a === undefined ? w : +x1a;
const th = thA === undefined ? 150 : +thA;

const col = new Uint8Array(x1 - x0);
for (let x = x0; x < x1; x++) {
  for (let y = y0; y < y1; y++) {
    const i = (y * w + x) * 4;
    if ((data[i] + data[i + 1] + data[i + 2]) / 3 >= th) {
      col[x - x0] = 1;
      break;
    }
  }
}

const runs = [];
let s = -1;
for (let i = 0; i <= col.length; i++) {
  const on = i < col.length && col[i];
  if (on && s < 0) s = i;
  if (!on && s >= 0) {
    if (runs.length && i - runs[runs.length - 1][1] <= 14) runs[runs.length - 1][1] = i;
    else runs.push([s, i]);
    s = -1;
  }
}
console.log(`${img} band y ${y0}..${y1} x ${x0}..${x1} th ${th}  (fractions: /2000 x, /1250 y)`);
for (const [a, b] of runs) {
  if (b - a < 4) continue;
  const xa = x0 + a,
    xb = x0 + b;
  console.log(`  ${String(xa).padStart(4)}..${String(xb).padStart(4)}  w=${String(xb - xa).padStart(3)}   fx=${(xa / w).toFixed(4)} fw=${((xb - xa) / w).toFixed(4)}`);
}
