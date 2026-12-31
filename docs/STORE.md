# Store listing & submission copy

Ready-to-use metadata for the Raycast Store listing. The submission PR
([raycast/extensions#35425](https://github.com/raycast/extensions/pull/35425)) was
**approved and merged 2026-12-20**; follow-up update PRs
**#35667** (https://github.com/raycast/extensions/pull/35667) (tscli 1.2.0) approved (0xdhrv) & merged 2026-12-22, and
[#35673](https://github.com/raycast/extensions/pull/35673) (tscli 1.2.3) merged 2026-12-22, and
**[#35801](https://github.com/raycast/extensions/pull/35801) (tscli 1.3.1) merged 2026-12-24** (squash
`507b96e39e`; published same day — Greptile flagged duplicate changelog entries + a wording inaccuracy,
both fixed pre-merge in that PR). Follow-up **[#35873](https://github.com/raycast/extensions/pull/35873)
(tscli 1.3.2, icon resync) **merged 2026-12-24** (squash `5f6de106d5`, published same day; Greptile 5/5,
no threads)**: the 1.3.1 listing had shipped the pre-bold icon render (staging copy predated repo `4bfaf9d`);
repo tag 1.3.1 was correct. Verified post-merge: upstream `command-icon.png` is pixel-identical to repo v3
(bot re-encoding is file-level only — media/metadata/small-asset byte diffs after merge are that re-encoding,
content identical, not drift). Update PR **[#35955](https://github.com/raycast/extensions/pull/35955)
(tscli 1.4.0: setup guard + tap-corrected install hint + single-session re-shot screenshots)** opened 2026-12-25
(branch `tscli-store-1.4.0` off `5a2f945e`, commit `e0d5bc16`; mirror README Setup rewritten to match repo
Getting-started). Re-shoot TODO is now closed by this PR — devices/widgets bands re-measured with
`scripts/text-xray.mjs` (row pitch 76px; eyeballed bands leaked); status-card bands finalized against the
owner's manual mosaic. Greptile round 1: 6 threads — 3 valid and fixed in `910f70f6` (deleted `[1.3.2]`
CHANGELOG heading, root-view `navigationTitle`, silent menubar catch), 3 answered as false-positive/by-design
(tsc+CI green; 404-scope never routes to the guide; Check-Now design), all replied and resolved in one batched
GraphQL mutation. API note: `addPullRequestReviewThreadReply` takes `pullRequestReviewThreadId` (not `threadId`).
Round 2: 1 new P2 — menubar failure path used `showToast` via the round-1 fix's shared helper; Store rule requires
`showHUD` in background-command sessions → local `launch` switched to HUD (`e75fa697`), toast helper kept for
foreground contexts only; lesson: any handler reachable from a menu-bar item (including shared helpers) must be
HUD-only. Round 3: **all checks green incl. Greptile pass**, 7/7 threads resolved, `MERGEABLE` / `REVIEW_REQUIRED` —
awaiting Raycast team human approve/merge (not AI-merged). **Folded update (2026-12-28):** owner directed merging
the 1.5.0 release into this same PR — store branch `b43b43e8` adds `device-approval.tsx` + N2/RichDevice/menubar
changes, `EXTENSION_VERSION` 1.5.0, and the changelog is re-merged into ONE `## [1.5.0] - {PR_MERGE_DATE}` entry
(1.4.0 items folded in, one-entry rule); PR retitled "tscli 1.5.0", body rewritten. Repo keeps both tags
(v1.4.0/v1.5.0) — Store publishes one build. Greptile round 4 on the folded diff: 3 valid P1/P2s on
`device-approval` (toggle-read failure killed the queue w/o `feature_settings:read`; `adminBase` double `/machines`
with the default pref; write actions in secondary slots) — all fixed in `b3da59e3`, replied + resolved.
Lessons kept in code comments: settings reads are decoration not dependency; `adminConsoleURL` ends in
`/machines` by convention; Store action-order rule = secondary slot read-only. Round 5: **Greptile pass on
`b3da59e3`** — all checks SUCCESS, 0 unresolved threads, `MERGEABLE`/`REVIEW_REQUIRED`; the single PR now carries
both releases (repo tags v1.4.0+v1.5.0, Store build 1.5.0). **Human review round (0xdhrv, 2026-12-28):**
COMMENTED review + PR converted to draft — 1 blocking + 3 should-fix + 3 optional, all verified valid and all
fixed (repo v1.5.1 `b6b7081`; mirror `29268e0f` + `3505c5e5`): **Reject action dropped** (pending rows already
carry `authorized:false` so `--approve=false` is a no-op, and tscli exposes no `DELETE /device/{id}` on 0.12.0
or upstream `main` — the queue is approve-only, deny/remove stays in the Admin Console; manifest description +
copy aligned), approve-from-detail pops back to the refreshed list, Refresh force-bypasses the device cache and
ends with one terminal toast, absent `devicesApprovalOn` renders as *unknown* (no `feature_settings` blame),
SetupGuide shows `error.hint` and uses `openExtensionPreferences`, "outdated version" setup wording corrected
(no command raises a `version`-kind error; baseline is Doctor-verified). PR retitled "tscli 1.5.1", changelog
re-merged to ONE `## [1.5.1]` entry, item-by-item reply comment posted, `gh pr ready`. The manifest-description
wording fix rode in mirror `3505c5e5` one commit after repo tag v1.5.1; repo `90b88d2` carries it, so tag
v1.5.2 re-converges the two trees.
Lesson kept: human reviewers trace action *effects* — never ship a button whose underlying call can't change
state. Greptile round 6 on the un-drafted PR: 2 valid P1 inline threads — the 1.5.1 "pop back to list" fix used
`popToRoot` (closes the whole window; correct primitive for returning to a still-mounted parent view is
`useNavigation().pop()`), and a forced refresh claimed Success even when `cachedJson` had served stale after a
failed fetch (resolving ≠ reached the API; check `readWasStale` like menubar does) — fixed in repo v1.5.2
(`0d8622b3` mirror, changelog re-merged to ONE `## [1.5.2]` entry, PR retitled), replied + resolved in one
batched mutation. Round 7: 1 valid P2 — the approval queue's empty-state row rendered during the first load
(`pending ?? []` fallback while `isLoading`); gated on `!isLoading` (subnet-routes convention) → repo v1.5.3,
mirror `67f5f342`, single entry re-titled `## [1.5.3]`, PR retitled, thread replied + resolved. Lesson: new
list views must copy the `!isLoading` empty-state gate — `isLoading` on `List` alone doesn't suppress children.
Round 8: 1 valid P2 — SetupGuide action panels mixed iconed/icon-less actions (`action-organization` =
all-or-none per panel); copy actions got `Icon.Clipboard`, open actions `Icon.Globe` → repo v1.5.4,
mirror `d4abf995`, entry re-titled `## [1.5.4]`, PR retitled, thread replied + resolved. Round 9: 1 valid P2 —
`failure-toasts` rule: foreground commands must report caught errors via `showFailureToast(error, …)`
(`@raycast/utils`), not hand-built Failure toasts — Refresh's catch branch converted (message override keeps
`failureText`) → repo v1.5.5, mirror `6e1b7f46`, entry re-titled `## [1.5.5]`, PR retitled, thread replied +
resolved.
**Merged 2026-12-29 — approved by 0xdhrv, squash `72dc4abcf5`, published same day as tscli 1.5.5.**
Post-merge verified: merged tree carries `EXTENSION_VERSION = 1.5.5` and the single
`## [1.5.5] - 2026-12-29` entry; upstream `command-icon.png` pixel-identical to repo (`imgdiff`); Store
listing shows 1.5.5 (Device Approval + setup guard, 6 releases total). Fork branch `tscli-store-1.4.0` spent.

**Store staging mirror (persistent — never re-clone into /tmp; macOS purges it):**
`~/Codes/skyjia@GitHub/raycast-extensions` — blob:none partial clone of the fork, `origin` =
`skyjia/raycast-extensions`, `upstream` = `raycast/extensions`, sparse-checkout limited to
`extensions/tscli` (`git sparse-checkout set extensions/tscli`), `gc.auto 0` (run `git gc --prune=now`
manually if it bloats). When Surge's local proxy is down, run network git commands with
`-c http.proxy= -c https.proxy=`. Per release (since the old fork branch is spent after each merge):

1. `git fetch upstream main` (depth 1 suffices), then `git checkout -b tscli-store-X.Y.Z FETCH_HEAD`.
2. Sync from this repo into `extensions/tscli/`: `src/`, `assets/`, `media/`, `package.json`
   (**strip repo-only tooling: `icons`/`prepare` scripts + `lefthook` devDependency** — the pre-commit lint gate is repo-side), `raycast-env.d.ts`, `package-lock.json`;
   `metadata/` shots when store screenshots change.
3. Hand-edit the Store `README.md` (user-facing sections only) and prepend the single
   `## [X.Y.Z] - {PR_MERGE_DATE}` CHANGELOG entry.
4. `git push -u origin <branch>`, then `gh pr create --repo raycast/extensions`.

Store-only rules (unchanged):
- The extension is published from upstream `main` (post-merge Publish workflow runs automatically).
- `media/`/`metadata/` shots follow the repo redaction policy (CLAUDE.md "Screenshot pipeline"; partial-mask rules in the
  `redact-screenshots` skill) — in the Store copy this additionally means **no fully readable real device/IP/email/tailnet identifier**.
- **The Store `extensions/tscli/README.md` is hand-maintained, never generated** — the store "Documentation" tab renders
  that file verbatim (only `{PR_MERGE_DATE}` in CHANGELOG is filled by Raycast's merge bot; listing title/description/keywords/
  icon come from the package.json manifest). Every user-facing change must therefore be written into **both READMEs separately**
  in the same PR — repo `README.md`/`README.zh-CN.md` (dual audience, repo-relative docs links) and the Store README
  (end-user sections only: Features / Setup / Preferences / Limitations / Screenshots; no repo-only content).
- No per-extension `LICENSE` file (the repo-root MIT covers it), no docs/runbooks/AGENTS/CLAUDE, no `README.zh-CN`.
- **`metadata/*.png` must be one consistent capture set.** The `metadata-images` validator checks ~12% padding
  on all sides **and background similarity across the whole set** (max difference 12.0) — a desktop-wallpaper
  change between captures fails it (PR #35801 hit `report-issue.png` vs `devices.png` diff 70.4). Ship metadata
  as a batch from a single session; partial refreshes (some images newer wallpaper) break CI. `media/` (repo README)
  has no such constraint. Do not pixel-fake metadata consistency (version/diagnostic text must stay truthful).

**Never run `npm run publish` / `pull-contributions` (or `ray publish`/`ray pull-contributions`) from this project root.**
Those CLI commands treat the CWD repo as the extension's home *inside* the `raycast/extensions` checkout and reverse-merge
upstream `extensions/tscli/` into it — producing add/add conflicts across `.gitignore`, CHANGELOG, README, media PNGs and
src, and polluting the repo with a `contributions/merge-*` branch. They only work in a clone of `raycast/extensions` with
the extension at `extensions/tscli/` (the fork-branch flow above). If run by accident: `git merge --abort` + delete the
stray branch immediately.

## Listing metadata

| Field | Value |
|---|---|
| name | `tscli` |
| title | Tailscale (tscli) |
| categories | Developer Tools, System |
| author | skyjia (personal account; `owner` omitted) |
| license | MIT |
| keywords | tailscale, tscli, tailnet, vpn, networking, surge, dns, acl, wireguard, raycast |

**Short description** (package.json `description`):
> Manage Tailscale devices, DNS, access keys and policies with the tscli CLI, with optional local connection status from Surge.

## Feature highlights (long description)

- **Devices at a glance** — online/offline, OS, Tailscale IPv4/IPv6, MagicDNS / SSH / mosh copy, "this machine" marker on your own device (list, detail and widget); per-peer P2P/relay path + latency when the optional Surge data-plane is enabled.
- **Tailnet management** — DNS (MagicDNS/nameservers/search/split), auth keys, policy/ACL view + edit, settings, contacts, users, webhooks, OAuth apps.
- **Safe by default** — Write Protection (fail-closed, default ON) gates every write; destructive ops require confirmation; bulk device cleanup uses dry-run preview + typed confirmation.
- **Works without the tailscale CLI** — sources everything from the Tailscale SaaS API via the local `tscli` CLI; ideal for Surge-managed tunnels.
- **Menu bar + widgets** — status and device widgets; adjustable background refresh.
- **Built-in feedback** — `report-issue` builds a privacy-safe diagnostic context to copy into a GitHub issue/PR; nothing is uploaded automatically.

## Screenshot captions

| File | Caption |
|---|---|
| `media/devices.png` | All Devices: this-machine icon + "This machine" tag, online state, OS, Tailscale IP, relay/P2P path badges, Write Protection lock row, bulk cleanup entry. (redacted; metadata) |
| `media/keys.png` | Access Keys: Write Protection lock row, key list with expiry/kind, create entry. (redacted; metadata) |
| `media/report-issue.png` | Report Issue / Feedback: privacy-safe diagnostic context, copy-only. (redacted; metadata) |
| `media/widgets.png` | Root launcher with both widget cards (Tailscale Status + Tailnet Devices: online/offline rows, this-machine tag, path badges, IPs) and the command list. (redacted; metadata) |
| `media/preferences.png` | Settings pane: binary paths, tailnet override, self-device binding, refresh cadence, Write Protection / debug / Surge toggles. (redacted; README media only — Settings window is not 16:10) |

All captures come from the official Raycast `Capture Window` → Save to Metadata flow (2000×1250, single dark wallpaper); raw captures never enter git.
Next Store PR also syncs repo 1.4.0 docs: Store README Setup section rewritten as the step-by-step
**Getting started** guide (incl. `brew tap jaxxstorm/tap` — plain `brew install tscli` fails, tscli is not in
homebrew-core — and the launchd-env credentials pitfall), plus the first-run setup guard in Features.

Metadata set history: the 1.2.3-era captures (old pill icon) stayed live only because the
background-consistency validator rejected a mixed-day set; #35955 replaces them with a single-session
1.3.2-build batch (new icon, `1.3.2 (store)` diagnostics, uniform background, xray-measured mosaic bands).
`preferences.png` (docs-only, not a Store metadata shot) was patched in place with `scripts/replace-icon.mjs`.

## PR description template (kept as reference; #35425 merged — adapt for future update PRs, replacing "Adds" with the change summary)

```markdown
### Description
Adds `tscli` (title "Tailscale (tscli)"): a Tailscale management extension that sources
everything from the Tailscale SaaS API via the local `tscli` CLI, so it works where the
official `tailscale` CLI is unavailable (e.g. Surge-managed tunnels). Benchmarks the official
Tailscale extension and adds API-side management (DNS, keys, policy, users, webhooks, OAuth apps).

### Features
- Device list/detail, subnet routes, device writes + bulk cleanup (Write Protection default ON).
- DNS / auth keys / policy / settings / contacts / users / webhooks / OAuth apps.
- Menu bar + 2 widgets; optional read-only Surge data-plane (P2P/relay badges).
- `report-issue`: privacy-safe, copy-only diagnostic context for GitHub issues/PRs.

### Screenshots
(redacted — placeholder device names/IPs/emails)
[attach media/devices.png, media/keys.png, media/report-issue.png, media/widgets.png]

### Checklist
- [x] `ray lint` passes (0 errors; two deliberate title-case warnings keep the CLI's lowercase "tscli").
- [x] Original icons (no official Tailscale/Raycast art). MIT licensed.
- [x] No real identifiers in code/docs/screenshots.
- [x] README + CHANGELOG included; docs English-default.

### Notes
Independent community extension; not affiliated with or endorsed by Tailscale Inc. or Raycast.
"Tailscale" is a trademark of Tailscale Inc.
```

## Privacy & trademark

- Screenshots and docs use placeholders; real identifiers never enter the repo.
- Independent community extension; not affiliated with/endorsed by Tailscale Inc. or Raycast.
- Extension icon ships from `design/command-icon.svg` (owner-approved shield + dot-grid design; see CLAUDE.md "License & publishing" for the R6 risk note); small glyphs original via `scripts/make-icons.mjs`; no official art files copied.
