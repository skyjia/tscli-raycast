---
name: redact-screenshots
description: Redact raw Raycast window captures in shots/ into media/ with mosaic instead of crop/erase; partial-mask only the identifying sub-segment; keep exact pixel size; update region config and captions accordingly. Use when screenshots need (re)capturing, new UI needs docs coverage, or a raw PNG appears in shots/.
---

# Redact screenshots (shots/ -> media/)

Raw captures live in `shots/` (git-ignored, contains REAL tailnet identifiers — never commit, never
paste into docs/issues). Redacted outputs are the tracked `media/*.png` that README/README.zh-CN/docs/STORE.md
reference **by path**, so replacing a file auto-updates every doc render.

Shot set (must match media/ filenames): `devices`, `keys`, `widgets`, `report-issue`, `preferences`.
Store `metadata/` set (also git-ignored) = devices/keys/widgets/report-issue only, 2000x1250 dark
single-wallpaper captures via official Capture Window -> Save to Metadata; see docs/STORE.md for rules.
(`preferences.png` is docs-only: settings window capture, 2100x2024.)

## Mask policy: PARTIAL, not full-run (user requirement)

Cover only the identifying sub-segment; keep generic prefixes/skeleton readable:

- Device names: keep the common prefix (e.g. `sky-`), mosaic the distinguishing suffix only.
- IPs: mosaic the middle octets, keep first (`100.`) and last octet visible.
- Emails: mosaic the random local part, keep `@privaterelay…` visible.
- Tailnet handles (`tail2cec99.ts.net`): mosaic the random segment, keep `tail`/`.ts.net`.
- NOT sensitive, never mask: key names in the Keys view, `created/last seen` durations, OS labels,
  relay/P2P badges, Write Protection chrome, generic Homebrew paths, version numbers, and the Raycast
  account name in settings (it is the public Store author name).
- `keys`, `report-issue`, `preferences` currently have no sensitive runs -> `[]` pass-through entries.

## Procedure

1. **Capture**: quit `ray develop` first (dev views show "(development)"/Development badge; and an open
   view from a dead dev session is merely re-focused by the deep link — Esc back to the launcher first so
   the store build re-creates it). Open a command via `open "raycast://extensions/skyjia/tscli/<cmd>"`,
   then send the Capture Window hotkey EXACTLY ONCE per view:
   `osascript -e 'tell application "System Events" to keystroke "m" using {command down, option down, shift down}'`.
   The hotkey is a TOGGLE — sending it twice opens-then-closes ("闪一下", nothing saved); re-sending after
   a flash without checking is the usual cause of "capture did nothing". Raycast may ask
   "Request to run … triggered outside of Raycast" once per (command × session): any confirm click
   silences that command afterwards; a new command prompts once again (per-command, by design).
   User saves inside Capture Window (Cmd+S); each save overwrites `metadata/tscli-1.png` — move one out
   (`mv metadata/tscli-1.png shots/<name>.png`) before the next save. If the user instead pastes captures
   into chat, copy the full-res attachments (under `/private/tmp/claude-501/…/images/`) to `shots/<name>.png`.
2. **Verify provenance**: `sips -g pixelWidth -g pixelHeight shots/*.png` — store-bound shots must be
   2000x1250; never crop or resize at any later step (store validators reject tampered chrome).
3. **Derive regions**: read each raw PNG (vision) at full size, locate sensitive runs, and write PARTIAL
   boxes (per policy above) into `scripts/shot-regions.json` (`x,y,w,h` in 0..1 relative to image size;
   `cells` = mosaic blocks across region width — pick so blocks stay ~12-18px). Per-row y bands drift
   with list length/section chrome — re-measure every cycle, never reuse old fractions blindly.
4. **Run**: `node scripts/redact-shots.mjs [name]` -> writes `media/<name>.png` mosaic-style, exact
   input dimensions preserved (zero-dep PNG codec).
5. **Verify**: read each output image; confirm no random identifier survives at band EDGES (typical
   failures: last chars of an email local part, first masked char eating into a visible prefix) —
   extend the specific band by a few px and re-run. Also confirm nothing OVER-masked (prefixes, badges
   still readable) per the partial policy.
6. **Docs sync**: if the UI content changed vs the old caption (new marker, new action), update the
   matching caption in README.md, README.zh-CN.md and the STORE.md screenshot-captions table in the
   same commit; captions must state what the shot actually shows.
7. **Hygiene**: leave raw files in shots/ for re-measurement convenience; `git status` must show no
   shots/ entries; region config contains geometry only, never the observed text.

## Hard rules

- Mosaic (average-color blocks) only — no cropping, no resize, no clone-erase (store review history).
- Partial-mask policy: never mosaic an entire name/IP/domain when a sub-segment carries the identity.
- `shots/` and `metadata/` are git-ignored; verify before every commit in screenshot work.
- Raw captures and any derived-but-unredacted images never leave the machine (docs/issues use placeholders).
