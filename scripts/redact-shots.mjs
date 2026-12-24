#!/usr/bin/env node
// Redacts raw Raycast window captures: shots/<name>.png -> media/<name>.png.
// Zero deps (zlib PNG codec, same philosophy as make-icons.mjs). Output keeps the
// EXACT pixel dimensions of the input (store validators reject resized/cropped
// captures) and mosaics the configured regions: each region is split into cell x
// cell-average color blocks — classic 打码 look, text becomes unreadable shapes.
//
// Regions live in scripts/shot-regions.json (committed — geometry only, no
// sensitive text): { "<name>": [ { "label", "x", "y", "w", "h", "cells"? } ] }
// with x/y/w/h as fractions of width/height (0..1), cells = blocks across the
// region width (height blocks derived from aspect; default 14).
//
// Usage:
//   node scripts/redact-shots.mjs            # all files in shots/ that have a region entry
//   node scripts/redact-shots.mjs devices    # one shot (no .png)
import { inflateSync, deflateSync } from "node:zlib";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cfg = JSON.parse(readFileSync(join(root, "scripts", "shot-regions.json"), "utf8"));
// keys starting with "_" are comments, not shot names
const regions = Object.fromEntries(Object.entries(cfg).filter(([k]) => !k.startsWith("_")));

// --- PNG decode (8-bit, non-interlaced, RGBA/RGB/gray/palette) ---
function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
  let off = 8;
  let w, h, depth, ctype, palette, trns, interlace;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      depth = data[8];
      ctype = data[9];
      interlace = data[12];
    } else if (type === "PLTE") palette = data;
    else if (type === "tRNS") trns = data;
    else if (type === "IDAT") idat.push(data);
    off += 12 + len;
  }
  if (depth !== 8 || interlace !== 0) throw new Error(`only 8-bit non-interlaced supported (depth=${depth} interlace=${interlace})`);
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ctype];
  if (!channels) throw new Error(`bad color type ${ctype}`);
  const bpp = channels; // bytes per pixel at depth 8
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const out = Buffer.alloc(h * stride);
  let pos = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[pos++];
    const line = raw.subarray(pos, pos + stride);
    pos += stride;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev ? prev[x] : 0;
      const c = prev && x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (f === 1) v = (v + a) & 0xff;
      else if (f === 2) v = (v + b) & 0xff;
      else if (f === 3) v = (v + ((a + b) >> 1)) & 0xff;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff;
      } else if (f !== 0) throw new Error(`bad filter ${f}`);
      cur[x] = v;
    }
  }
  // normalize to RGBA
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    if (ctype === 6) {
      out.copy(rgba, i * 4, i * bpp, i * bpp + 4);
    } else if (ctype === 2) {
      rgba[i * 4] = out[i * 3];
      rgba[i * 4 + 1] = out[i * 3 + 1];
      rgba[i * 4 + 2] = out[i * 3 + 2];
      rgba[i * 4 + 3] = 255;
    } else if (ctype === 0) {
      rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = out[i];
      rgba[i * 4 + 3] = 255;
    } else if (ctype === 4) {
      rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = out[i * 2];
      rgba[i * 4 + 3] = out[i * 2 + 1];
    } else {
      const idx = out[i];
      rgba[i * 4] = palette[idx * 3];
      rgba[i * 4 + 1] = palette[idx * 3 + 1];
      rgba[i * 4 + 2] = palette[idx * 3 + 2];
      rgba[i * 4 + 3] = trns && idx < trns.length ? trns[idx] : 255;
    }
  }
  return { w, h, data: rgba };
}

// --- PNG encode (RGBA, filter 0) ---
const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng({ w, h, data }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc(h * (1 + w * 4));
  let o = 0;
  for (let y = 0; y < h; y++) {
    raw[o++] = 0;
    data.copy(raw, o, y * w * 4, (y + 1) * w * 4);
    o += w * 4;
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// --- mosaic: average-color blocks over each region ---
function mosaic(img, rects) {
  for (const r of rects) {
    const x0 = Math.max(0, Math.round(r.x * img.w));
    const y0 = Math.max(0, Math.round(r.y * img.h));
    const x1 = Math.min(img.w, Math.round((r.x + r.w) * img.w));
    const y1 = Math.min(img.h, Math.round((r.y + r.h) * img.h));
    const cells = r.cells ?? 14;
    const bw = Math.max(2, Math.ceil((x1 - x0) / cells));
    const bh = Math.max(2, bw);
    for (let by = y0; by < y1; by += bh) {
      for (let bx = x0; bx < x1; bx += bw) {
        let sr = 0, sg = 0, sb = 0, n = 0;
        for (let y = by; y < Math.min(by + bh, y1, img.h); y++) {
          for (let x = bx; x < Math.min(bx + bw, x1, img.w); x++) {
            const i = (y * img.w + x) * 4;
            if (img.data[i + 3] < 8) continue;
            sr += img.data[i];
            sg += img.data[i + 1];
            sb += img.data[i + 2];
            n++;
          }
        }
        if (!n) continue;
        const ar = Math.round(sr / n), ag = Math.round(sg / n), ab = Math.round(sb / n);
        for (let y = by; y < Math.min(by + bh, y1, img.h); y++) {
          for (let x = bx; x < Math.min(bx + bw, x1, img.w); x++) {
            const i = (y * img.w + x) * 4;
            img.data[i] = ar;
            img.data[i + 1] = ag;
            img.data[i + 2] = ab;
            img.data[i + 3] = Math.max(img.data[i + 3], 255);
          }
        }
      }
    }
  }
}

export { decodePng, encodePng };

const isMain = process.argv[1] && import.meta.url === new URL(`file://${resolve(process.argv[1])}`).href;
if (!isMain) {
  // imported as a codec library (e.g. replace-icon.mjs) — skip CLI work
} else {
const arg = process.argv[2];
const names = arg ? [arg.replace(/\.png$/, "")] : Object.keys(regions);
let done = 0;
for (const name of names) {
  const src = join(root, "shots", `${name}.png`);
  if (!existsSync(src)) {
    console.warn(`skip ${name}: shots/${name}.png not found`);
    continue;
  }
  if (!regions[name]) {
    console.warn(`skip ${name}: no regions entry in scripts/shot-regions.json`);
    continue;
  }
  const img = decodePng(readFileSync(src));
  console.log(`${name}: ${img.w}x${img.h}, ${regions[name].length} regions (${regions[name].map((r) => r.label).join(", ")})`);
  mosaic(img, regions[name]);
  writeFileSync(join(root, "media", `${name}.png`), encodePng(img));
  done++;
}
console.log(`wrote ${done} redacted image(s) to media/`);
}
