#!/usr/bin/env node
// Pixel diff regions between two PNGs of the same size: prints bounding boxes
// of changed areas (connected via coarse 8px grid) — used to see which mosaic
// bands a manual image edit added, so shot-regions.json can be kept in sync.
//   node scripts/pixdiff.mjs <a.png> <b.png> [tolerance=8]

import { readFileSync } from "node:fs";
import { decodePng } from "./redact-shots.mjs";

const [a, b, tolA] = process.argv.slice(2);
if (!a || !b) {
  console.error("usage: node scripts/pixdiff.mjs <a.png> <b.png> [tolerance]");
  process.exit(1);
}
const tol = tolA === undefined ? 8 : +tolA;
const A = decodePng(readFileSync(a));
const B = decodePng(readFileSync(b));
if (A.w !== B.w || A.h !== B.h) {
  console.error(`size mismatch ${A.w}x${A.h} vs ${B.w}x${B.h}`);
  process.exit(1);
}
const G = 8;
const gw = Math.ceil(A.w / G);
const touched = new Uint8Array(gw * Math.ceil(A.h / G));
let total = 0;
for (let y = 0; y < A.h; y++) {
  for (let x = 0; x < A.w; x++) {
    const i = (y * A.w + x) * 4;
    const d = Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]);
    if (d > tol) {
      total++;
      touched[Math.floor(y / G) * gw + Math.floor(x / G)] = 1;
    }
  }
}
// merge touched cells into rectangles (greedy row-run union with 1-cell gap tolerance)
const boxes = [];
const gh = Math.ceil(A.h / G);
for (let gy = 0; gy < gh; gy++) {
  let gx = 0;
  while (gx < gw) {
    if (!touched[gy * gw + gx]) {
      gx++;
      continue;
    }
    const x0 = gx;
    while (gx < gw && touched[gy * gw + gx]) gx++;
    const x1 = gx;
    // extend down while next row overlaps
    let y1 = gy;
    for (let ny = gy + 1; ny < gh; ny++) {
      let overlap = false;
      for (let nx = x0; nx < x1; nx++) if (touched[ny * gw + nx]) overlap = true;
      if (overlap) y1 = ny;
      else break;
    }
    boxes.push([x0 * G, gy * G, x1 * G, (y1 + 1) * G]);
  }
}
// merge vertically-adjacent boxes with same x span
const merged = [];
for (const bx of boxes.sort((p, q) => p[0] - q[0] || p[1] - q[1])) {
  const last = merged[merged.length - 1];
  if (last && Math.abs(last[0] - bx[0]) <= 16 && Math.abs(last[2] - bx[2]) <= 16 && bx[1] - last[3] <= 16) {
    last[3] = bx[3];
  } else merged.push(bx);
}
console.log(`${a} vs ${b}: ${total} px differ (tol ${tol}), ${merged.length} region(s):`);
for (const [x0, y0, x1, y1] of merged) {
  console.log(
    `  x ${x0}..${x1} y ${y0}..${y1}  fx=${(x0 / A.w).toFixed(4)} fy=${(y0 / A.h).toFixed(4)} fw=${((x1 - x0) / A.w).toFixed(4)} fh=${((y1 - y0) / A.h).toFixed(4)}`,
  );
}
