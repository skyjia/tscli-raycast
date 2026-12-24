#!/usr/bin/env node
// Generates the small raster assets with zero dependencies (zlib PNG writer).
// Outputs: media/menubar.png, media/menubar-connected.png, media/menubar-offline.png (32),
// assets/self-online.png, assets/self-offline.png (32).
// assets/command-icon.png is NOT generated here: its source of truth is
// design/command-icon.svg, rendered by `npm run icons` via `rsvg-convert` (preserves the
// rounded tile's transparent corners; owner-approved shield + dot-grid design, 2026-12-24;
// evokes tailnet branding deliberately — residual trade-dress risk vs the official Tailscale
// mark is an accepted owner decision, R6 note).
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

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

/** shape(x, y, S) -> [r,g,b] or null (transparent). x,y in [0,S). */
function png(S, shape) {
  const SS = 4; // supersample grid per axis
  const raw = Buffer.alloc(S * (1 + S * 4));
  let o = 0;
  for (let y = 0; y < S; y++) {
    raw[o++] = 0; // filter: none
    for (let x = 0; x < S; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = shape(x + sx / SS, y + sy / SS, S);
          if (c) {
            r += c[0];
            g += c[1];
            b += c[2];
            a += 255;
          }
        }
      }
      const n = SS * SS;
      const A = a / n;
      raw[o++] = A ? Math.round(r / (a / 255)) : 0;
      raw[o++] = A ? Math.round(g / (a / 255)) : 0;
      raw[o++] = A ? Math.round(b / (a / 255)) : 0;
      raw[o++] = Math.round(A);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(S, 0);
  ihdr.writeUInt32BE(S, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const WHITE = [255, 255, 255];
const INK = [0, 0, 0];
const GREEN = [52, 199, 89];
const GRAY = [128, 128, 128];

function dist(x, y, cx, cy) {
  return Math.hypot(x - cx, y - cy);
}


// --- 32 menubar template: ring + core (black w/ alpha) ---
function templateRing(x, y, S) {
  const c = S / 2;
  const d = dist(x, y, c, c);
  if (d >= S * 0.30 && d <= S * 0.44) return INK;
  if (d <= S * 0.16) return INK;
  return null;
}

// --- 32 connected: green disc with white check ---
function connectedDot(x, y, S) {
  const c = S / 2;
  const d = dist(x, y, c, c);
  if (d <= S * 0.46) {
    const t = 0.07 * S;
    const p1 = { x: S * 0.29, y: S * 0.52 }, p2 = { x: S * 0.44, y: S * 0.66 }, p3 = { x: S * 0.71, y: S * 0.36 };
    if (distToSegment(x, y, p1.x, p1.y, p2.x, p2.y) <= t || distToSegment(x, y, p2.x, p2.y, p3.x, p3.y) <= t) return WHITE;
    return GREEN;
  }
  return null;
}

// --- 32 offline: gray hollow ring ---
function offlineDot(x, y, S) {
  const c = S / 2;
  const d = dist(x, y, c, c);
  if (d >= S * 0.30 && d <= S * 0.46) return GRAY;
  return null;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// --- 32 this-machine (N21): keeps the disc/ring connected-state semantics of
// statusIcon, plus a monitor silhouette identifying "this machine". White mark on
// green disc = online; gray mark inside gray hollow ring = offline.
function monitorMark(x, y, S, k) {
  const c = S / 2;
  const rect = (x0, x1, y0, y1) => x >= c - x1 * S * k && x <= c - x0 * S * k && y >= c + y0 * S * k && y <= c + y1 * S * k;
  return (
    rect(-0.25, 0.25, -0.26, 0.10) || // screen
    rect(-0.045, 0.045, 0.10, 0.165) || // stem
    rect(-0.18, 0.18, 0.165, 0.22) // base
  );
}
function selfOnline(x, y, S) {
  const d = dist(x, y, S / 2, S / 2);
  if (d > S * 0.46) return null;
  return monitorMark(x, y, S, 1) ? WHITE : GREEN;
}
function selfOffline(x, y, S) {
  const d = dist(x, y, S / 2, S / 2);
  if (d >= S * 0.30 && d <= S * 0.46) return GRAY;
  if (d < S * 0.30) return monitorMark(x, y, S, 0.66) ? GRAY : null;
  return null;
}

function write(rel, S, shape) {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, png(S, shape));
  console.log("wrote", rel, `${S}x${S}`);
}

write("assets/menubar.png", 32, templateRing);
write("assets/menubar-connected.png", 32, connectedDot);
write("assets/menubar-offline.png", 32, offlineDot);
write("assets/self-online.png", 32, selfOnline);
write("assets/self-offline.png", 32, selfOffline);
