#!/usr/bin/env node
// Overwrite a stale extension-icon patch inside an already-clean screenshot:
// auto-locates the old icon by scanning for cobalt-blue pixels in the top-center
// window of <target.png>, then alpha-composites the current <icon.png> (box-downscaled,
// a few px margin to swallow the old glyph's antialiasing) centered over it.
//
//   node scripts/replace-icon.mjs media/preferences.png assets/command-icon.png
//
// Intended for docs-only shots (README media) awaiting a clean re-capture; NOT for
// store `metadata/` images. Codec reused from redact-shots.mjs (zero deps).
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { decodePng, encodePng } from "./redact-shots.mjs";

const [targetPath, iconPath] = process.argv.slice(2).map((p) => resolve(p));
if (!targetPath || !iconPath) {
  console.error("usage: node scripts/replace-icon.mjs <target.png> <icon.png>");
  process.exit(1);
}

const img = decodePng(readFileSync(targetPath));
const icon = decodePng(readFileSync(iconPath));
const px = img.data; // RGBA rows

// 1) locate the old icon: cobalt pixels (blue-dominant) in the top-center band
let x0 = Infinity,
  y0 = Infinity,
  x1 = -1,
  y1 = -1;
const sx0 = Math.floor(img.w * 0.4),
  sx1 = Math.ceil(img.w * 0.8),
  sy0 = Math.floor(img.h * 0.12),
  sy1 = Math.ceil(img.h * 0.4);
for (let y = sy0; y < sy1; y++) {
  for (let x = sx0; x < sx1; x++) {
    const i = (y * img.w + x) * 4;
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    if (b > 140 && b - r > 40 && b - g > 20 && g > 50) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
}
if (x1 < 0) {
  console.error("no cobalt icon found in scan window");
  process.exit(2);
}

// 2) paste size/position: cover the old bbox + 8px margin, keep it square & centered
const size = Math.max(x1 - x0, y1 - y0) + 8;
const cx = (x0 + x1) / 2;
const cy = (y0 + y1) / 2;
const ox = Math.round(cx - size / 2);
const oy = Math.round(cy - size / 2);

// 3) box-downscale the icon then source-over composite
for (let dy = 0; dy < size; dy++) {
  for (let dx = 0; dx < size; dx++) {
    const u0 = Math.floor((dx * icon.w) / size);
    const u1 = Math.max(u0 + 1, Math.floor(((dx + 1) * icon.w) / size));
    const v0 = Math.floor((dy * icon.h) / size);
    const v1 = Math.max(v0 + 1, Math.floor(((dy + 1) * icon.h) / size));
    let r = 0,
      g = 0,
      b = 0,
      a = 0,
      n = 0;
    for (let v = v0; v < v1; v++) {
      for (let u = u0; u < u1; u++) {
        const j = (v * icon.w + u) * 4;
        r += icon.data[j] * icon.data[j + 3];
        g += icon.data[j + 1] * icon.data[j + 3];
        b += icon.data[j + 2] * icon.data[j + 3];
        a += icon.data[j + 3];
        n++;
      }
    }
    const A = a / n; // source alpha 0..255
    if (!A) continue;
    const X = ox + dx,
      Y = oy + dy;
    if (X < 0 || Y < 0 || X >= img.w || Y >= img.h) continue;
    const i = (Y * img.w + X) * 4;
    const sr = r / a,
      sg = g / a,
      sb = b / a,
      sa = A / 255;
    px[i] = Math.round(sr * sa + px[i] * (1 - sa));
    px[i + 1] = Math.round(sg * sa + px[i + 1] * (1 - sa));
    px[i + 2] = Math.round(sb * sa + px[i + 2] * (1 - sa));
    px[i + 3] = Math.max(px[i + 3], A);
  }
}

writeFileSync(targetPath, encodePng(img));
console.log(`replaced icon in ${targetPath}: old bbox ${x0},${y0}-${x1},${y1} -> ${size}px at ${ox},${oy}`);
