# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/); versions follow [SemVer](https://semver.org/). The release/versioning process is in [RELEASE.md](RELEASE.md). Detailed verification probes and incident forensics live in git history and [CLAUDE.md](CLAUDE.md) (Ground truth), not here.

## [Unreleased]

<!-- Accumulate changes here; move them into a dated [X.Y.Z] section when releasing (see RELEASE.md). -->

## [1.5.5] — 2026-12-29

### Fixed
- Device Approval: the Refresh failure path now reports caught errors via `showFailureToast` (the Store `failure-toasts` rule for foreground commands, already the repo's write-form convention) instead of a hand-built Failure toast. (Store review, Greptile round 9.)

## [1.5.4] — 2026-12-29

### Fixed
- Setup guide: every action in the checklist panels now has an icon (copy actions → clipboard, browser/open actions → globe). The Store `action-organization` rule requires all-or-none icons per action panel; the guide mixed the two. (Store review, Greptile round 8.)

## [1.5.3] — 2026-12-29

### Fixed
- Device Approval: the empty-queue row ("No devices awaiting approval" / unknown-state wording) no longer renders during the first load — it waits for the load to settle, per the Store loading-placeholder rule and the existing subnet-routes convention. (Store review, Greptile round 7.)

## [1.5.2] — 2026-12-29

### Fixed
- Device Approval: approving from the detail view now pops **back to the refreshed queue** — the 1.5.1 fix used `popToRoot`, which closes the whole window instead (a reopen per device). (Store review, Greptile round 6.)
- Device Approval: empty-state Refresh no longer reports false success. A resolving forced reload doesn't prove the API was reached — the adapter serves stale cache on transient failure (NFR-1) — so the view checks `readWasStale` and shows an honest failure toast ("API unreachable — showing the previously loaded list") when the data is stale.

## [1.5.1] — 2026-12-29

### Fixed
- **Device Approval queue: the Reject action is removed** (Store review, blocking). Every queued device is already `authorized:false`, so `--approve=false` was a confirm→toast→no-op; actually denying a device needs `DELETE /device/{id}`, which tscli does not expose (single-device-delete gap, ADR-0003). The queue's honest scope is approve; deny/remove stays in the Admin Console.
- Approving from the pushed detail view pops back to the refreshed list (the detail used to stay stale with dead actions).
- Empty-state Refresh bypasses the device cache and ends in one terminal toast (the animated toast was never dismissed; `Toast.update` is private, so no dangling animated state).
- Unreadable/absent `devicesApprovalOn` renders as "unknown", not "off"; the settings read can no longer fail the whole queue (`.catch(() => undefined)`); the unknown wording no longer blames the `feature_settings` scope for any settings error.
- SetupGuide "Open Extension Preferences" opens extension preferences (tscliPath is extension-level, not command-scoped); the credentials row now surfaces the adapter's `error.hint`, keeping scope guidance when a permission/403 error is classified as `auth`.

### Changed
- Setup-guard wording (READMEs, Store docs): the in-app checklist auto-opens for **missing / mis-pathed / unauthenticated** tscli. The version baseline (≥ 0.12.0) is enforced by **Run Doctor**, not by command failures — earlier "too old/outdated" wording overstated the trigger. `[1.4.0]`/`[1.5.0]` sections above keep their original text as published history; this section corrects the claims forward.

## [1.5.0] — 2026-12-28

### Added
- **Device Approval queue (➕A9)** — new `device-approval` command lists joining-but-unauthorized devices (`authorized:false`), reflects the admin-console `devicesApprovalOn` toggle (empty state links to the console's Device Management settings), and approves/rejects via the existing N2 write channel (Write Protection applies; reject is confirm-gated destructive). Detail view reuses the rich device detail with Approve/Reject actions injected. Approve/reject live-verified against a real pending device.

### Fixed
- SetupGuide renders without `navigationTitle` (it only ever appears as a command root view — Raycast shows the command title there; Store rule).
- Menu bar launch failures (incl. "Set up tscli") surface via `showHUD` instead of a silent catch or a toast — background-command sessions must not use toasts for explicit item actions.

## [1.4.0] — 2026-12-25

### Added
- **First-run setup guard (FR-C6, ➕A8)** — cold-start failures no longer dead-end in a raw error view. When tscli is missing, the configured path is invalid, the binary is older than 0.12.0, or credentials are missing, list commands render a guided checklist (install / version / credentials) with copyable fixes (`brew tap jaxxstorm/tap && brew install tscli`, `tscli config setup`), Re-detect, "Open Extension Preferences", a "Check now" jump through the normal command path, and a link to the README's setup guide. The menu bar gains a "Set up tscli" jump item; widgets switch to matching wording with a "Setup Guide" card action. Row states are inferred from the failing call — no extra probes.

### Fixed
- **Install hint now includes the Homebrew tap** — `tscli` is not in homebrew-core; every in-app hint/docs said plain `brew install tscli`, which fails on a clean machine. Corrected across adapter/doctor/ErrorList + READMEs (en/zh) with the `brew tap jaxxstorm/tap` step.

### Changed
- README "Prerequisites" rewritten as a step-by-step **Getting started** guide (install → credentials incl. the launchd-env pitfall → verify), mirrored in Chinese.
- Shared diagnosis actions extracted to `src/components/diagnosis.tsx` (ErrorList re-exports; SetupGuide and widgets consume).
- New repo tool `scripts/imgdiff.mjs` — pixel-compares PNGs (base vs others); used to prove Store-side bot re-encoding preserves pixels (hash mismatch ≠ drift, pixel mismatch = drift).

## [1.3.2] — 2026-12-24

### Fixed
- **Store icon resync** — the 1.3.1 Store submission shipped the pre-bold (v2) icon render because the staging copy predates the final v3 SVG tweak; repo tag 1.3.1 itself was correct. No source change: this release re-publishes `assets/command-icon.png` to the Store and bumps `EXTENSION_VERSION` so diagnostics identify the published build.

## [1.3.1] — 2026-12-24

### Changed
- **Extension icon refreshed** — rounded cobalt tile with a white shield and a 3×3 device grid (glare + sheen to match Raycast icon styling), for instant tailnet recognition. Source of truth is now `design/command-icon.svg`, rendered into `assets/command-icon.png` by `npm run icons` (`rsvg-convert`, keeps the transparent rounded corners); the generator keeps producing the original small glyphs (menu bar templates, this-machine discs). Owner-approved design call on brand-evocation; if Store review ever objects, the previous original mark is one checkout away in git history.

## [1.3.0] — 2026-12-23

### Added
- **"Edit Machine Name…"** (COMPARISON N1/N2) — Admin Console rename parity on device rows and in the Device Detail full view. Two modes: auto-generate from the OS hostname (hostname sanitized into a valid MagicDNS label; the custom draft is parked and restored on toggle-off) or a custom label. Tailscale naming rules (`^[a-z]([a-z0-9-]*[a-z0-9])?$`, ≤63 chars, input trimmed+lowercased) are validated client-side before any spawn, with a live "accessible as … using MagicDNS" preview. Write stays on the adapter's `setDeviceName` (Write Protection fail-closed; cache invalidation as usual).
- **Device Detail Identity now lists Machine, FQDN and Hostname separately** — the editable machine label (first DNS label) is explicit next to the OS hostname instead of only the view title.

### Changed
- Docs/store screenshots re-captured from the installed 1.2.3 build: redaction switched from whole-run mosaics to **partial masks** (only device-name suffixes, middle IP octets, email local parts; generic prefixes stay readable). Key names / report-issue diagnostics / settings placeholders carry no identifiers and are unmasked; the public Raycast author name stays visible by owner decision. Pipeline: `scripts/redact-shots.mjs` + `scripts/shot-regions.json` + `.claude/skills/redact-screenshots` (raw captures stay in git-ignored `shots/`).

## [1.2.3] — 2026-12-22

Review findings on raycast/extensions#35673 (all three confirmed):

### Fixed
- **Status sync is awaited** (P1): Raycast tears down a `no-view` command process once the main promise resolves — the detached `void syncStatusWidgetSnapshot()` could lose the write mid-`widgetContextKey()`. The sync now runs (awaited) after `updateCommandMetadata`, still reusing the tick's resolved data.
- **Synced status card keeps the tailnet name** (P1): the command now resolves the effective scope (`resolveTailnetScope`: override > stored > active profile, local config only) — the same source the widget uses in its own refresh — instead of passing possibly-empty stored value, so command-synced and self-refreshed subtitles match.
- **Widget pull floor** (P1): the 1m wake-up is a *render* tick; each widget's own background pull is gated at `max(refreshInterval, 2m)` (`widgetPullTtlMs`), so the 5m→1m tick change cannot silently multiply API load (at default 1m cadence the widgets would otherwise re-pull every wake). Foreground-command syncs still land on the next 1m render tick.
- `refreshInterval` preference description rewritten to state the widget render/pull split accurately.

## [1.2.2] — 2026-12-22

### Added
- **Foreground fetches refresh the widget snapshots**: All Devices / My Devices / Device Detail rewrite the `widget-devices-snapshot`, and a Status command run rewrites the `widget-status-snapshot` (`at = now`, current context fingerprint) after a successful load, so widgets show the state the user just confirmed instead of waiting for the next background tick (e.g. disconnecting Surge). Shared snapshot builders live in `src/lib/widgetSync.ts` (widgets refactored onto them — single source for row/status shapes). Best-effort, errored data never persisted; Exit Nodes (subset view) deliberately does not sync. Provenance invariant: every snapshot write is backed by a fetch at most one cadence window old, and each widget **still self-refetches whenever the snapshot age exceeds `refreshInterval`, foreground or not** — syncs only add freshness, never replace the periodic pull. Status sync reuses the command tick's already-resolved data (no second probe round per tick).
- **Widget wake-up tick 5m → 1m** (`widget-status` / `widget-devices` manifest `interval`): the Raycast API has no way for a command to push a widget re-render, so UI lag after a foreground refresh was bounded by the tick. 1m wake-ups inside the cadence are pure snapshot reads (zero extra API), shrinking "command ran → widget matches" to ≤1m. `refreshInterval` preference description updated to match.

### Fixed
- **This-machine icon semantics (N21)**: the device-detail picker and devices widget previously used `Icon.Monitor` — a white outline glyph that reads as "not connected". All device lists (All/My Devices, Exit Nodes) additionally only marked self via subtitle text, keeping the plain state circle. Replaced with custom 32px assets (`assets/self-online.png` / `self-offline.png`, generated by `scripts/make-icons.mjs`): green filled disc + white monitor silhouette when online, grey hollow ring + grey monitor when offline — the same filled=connected / hollow=disconnected semantics as `statusIcon`, plus shape-level self identification.

## [1.2.1] — 2026-12-22

### Changed
- Dependency updates per the upgrade discipline (CLAUDE.md): `@raycast/api` ^2.18.0 → **^2.18.1** (verified with `npx ray migrate` — no migrations to apply), `@types/react` 19.3.0 → **19.3.4**. No behavior change. `@types/node` stays on the 22.x line (matches the Raycast Node 22 runtime); eslint 10 / TypeScript 7 majors deliberately not adopted until the Raycast toolchain targets them.
- CLAUDE.md: recorded the dependency upgrade discipline (`npm outdated` detection + `npx ray migrate` as the formal path for `@raycast/api` bumps).

## [1.2.0] — 2026-12-22

### Added
- **This-machine visual marker** (COMPARISON N21): the device resolved as "this machine" (explicit binding via "Set as This Machine", `selfDeviceName` preference, or auto-detection) is now distinguished everywhere it appears — "This machine ·" subtitle prefix in the All/My Devices and Device Detail pickers (Monitor icon in the picker and the devices widget), the widget row switches to the Monitor icon with a "this machine · online" subtitle, pushed detail titles get a "· this machine" suffix + identity line, and the Device Detail full view carries a "This machine: yes/no" row. Unresolved self → no marker (never faked).
- **"Unbind This Machine" action** on the bound self device row (reverts to name/IP auto-detection).

## [1.1.0] — 2026-12-22

### Added
- **Copy SSH / Copy Mosh** device-row actions (COMPARISON A7): copy `ssh <host>` / `mosh <host>` for the device's Tailscale IPv4; new optional `SSH User` preference (`sshUser`) prepends the username (blank → bare `ssh <ip>`). Shown only when the device has an IPv4.

### Docs
- `docs/STORE.md`: recorded the publish pitfall — `ray publish` / `pull-contributions` must never run from this project root (they reverse-merge upstream `extensions/tscli/` into it and create add/add conflicts); the fork-branch flow is the only correct path.

## [1.0.3] — 2026-12-20

The release merged into the Raycast Store ([raycast/extensions#35425](https://github.com/raycast/extensions/pull/35425), approved & merged 2026-12-20). Store-review hardening plus the official-guideline compliance pass.

### Fixed
- **User-facing copy carries no internal references:** requirement/ADR IDs (`FR-C5`, `FR-B6`, `ADR-0004/0007`), `batch-B … scope` jargon and `docs/*.md` pointers removed from list subtitles, tooltips, empty states, error hints and the Surge preference description; markdown asterisks that render literally in `Form.Description` removed (tags help, routes heading, cleanup confirm). Detail views and the GitHub feedback bundle keep markdown.

### Changed
- **`store/` dissolved:** screenshots moved to `media/` (mirrors the Store branch layout, single copy per repo); listing metadata + PR template moved to `docs/STORE.md`; CLAUDE.md/README references updated.
- **Store-guideline compliance pass** (developers.raycast.com "Prepare an extension for Store"): `@raycast/api` bumped to ^2.18.0 (latest); every `List` has a search placeholder; copy actions in mixed-icon panels get `Icon.Clipboard`; action titles Title Cased ("Expire Device Key Now…", "Disable All Enabled Routes…", "Allow Writes"/"Block Writes"); `Services` command gains the service subtitle; `tailnetOverride` preference gains a placeholder.
- **Store screenshots recaptured with the official Raycast `Capture Window` → Save to Metadata flow** (2000×1250, single dark wallpaper, dev chrome hidden): metadata set = All Devices, Access Keys, root-search widget previews, Report Issue detail; the Settings pane capture (non-16:10, Development badge) ships in README `media/` only. All sensitive identifiers redacted to placeholders; raw captures stay out of git (`metadata/` ignored).

## [1.0.2] — 2026-12-18

Store-review hardening from the raycast/extensions#35425 automated review (25 findings): correctness fixes here, Store-packaging fixes in the Store copy only.

### Fixed
- **Policy backup safety:** `policyBackup` is scoped to the resolved tailnet; "Restore Last Backup" refuses a cross-tailnet archive; a failed archive now aborts the whole-file replace instead of silently removing the rollback path.
- **New auth key UX:** creation shows a success toast and keeps the one-time secret visible (no HUD that hides Raycast); `Copy Key` uses `concealed` so the secret never enters Clipboard History.
- **Subnet routes honesty:** per-device route read failures render a "Could not check N device(s)" section with retry + diagnostic instead of masquerading as an empty route list.
- **Widget recovery & cadence:** always-present `Widget.EmptyState` plus card-level Retry / Open Doctor; both widgets persist a snapshot (`widget-*-snapshot`) so `refreshInterval` holds across widget runs.
- **Destructive expire-key:** `Action.Style.Destructive` + destructive `confirmAlert` (opt-in per action via `writeFlow`).
- **Handled recovery launches:** every `launchCommand` recovery action (ErrorList, DeviceListView, menubar, dns, keys, report-issue, widgets) awaits and catches, showing a failure toast.
- **Menu bar freshness:** `isLoading` during first load; offline stale fallback is labeled `· stale` and never renews the snapshot age; `invalidateCache` generation guard stops pre-write reads from refilling the cache.
- **Write failure visibility:** failed writes keep a persistent in-list row with the standard diagnostic actions (Try Again / Doctor / Copy Error / Report).
- **Cleanup navigation:** root `navigationTitle` removed (section/description headings instead); preview pushed via `useNavigation()` so back navigation works.
- **Forms:** field errors surface at validation time; `RoutesEnableForm` passes its loading state through; caught write errors use the standard `showFailureToast` (platform error actions stay reachable).
- **Widget snapshot context:** saved widget snapshots carry a fingerprint (tailnet, self-device binding, Surge opt-in, cadence); switching any of them invalidates the snapshot immediately so a long `refreshInterval` cannot show or copy IPs from the wrong network.
- **Concrete tailnet scope:** cache keys and policy-backup scoping use `resolveTailnetScope()`, which falls back to the tscli active profile name — an implicit "default" context no longer conflates distinct real tailnets.
- **Keys UX (real-machine accepted):** create/revoke pop only the pushed form (never `popToRoot`, which closed the whole window); after create the list selection lands on the "Newly created — copy now" row and the success toast carries a concealed **Copy Key** primary action so attention and action coincide; failures keep the form open with the error.
- **Form copy:** `Form.Description` is plain text — markdown asterisks that rendered literally removed (device/policy/cleanup forms); subnet-routes empty-state copy no longer references a milestone.
- **Status widget** displays the concrete tailnet name instead of an implicit "default".

### Changed
- Preference types are now **generated** from package.json (`raycast-env.d.ts`, included by tsconfig); hand-written `GlobalPreferences`/`StatusPrefs` removed.
- Prettier `printWidth` 120 (Raycast repository rule).
- package.json description shortened to Store limits and no longer advertises exit-node browsing; command/preference descriptions match shipped behavior (debug logging logs arguments/diagnostics, not HTTP bodies; write-capable commands no longer labeled read-only).

### Store packaging (raycast/extensions copy only)
- Single `## [Initial Version]` CHANGELOG entry; user-facing README; `metadata/` screenshots (redacted); agent-only and repo-only maintenance files excluded from the extension folder.

## [1.0.1] — 2026-12-18

Docs, verification, and tooling since v1.0.0 (no extension behavior change).

### Added
- **Tool-agnostic task runbooks** (`runbooks/`): `verify-adapter`, `cut-release`, `tscli-upgrade` — plain Markdown usable by any AI coding tool or human (no tool-specific format), each pointing to the authoritative docs for facts. `AGENTS.md` added as a cross-tool entry point; CLAUDE.md and README reference the runbooks; the CI doc-language guard now also covers `runbooks/` and `AGENTS.md`. (Directory is `runbooks/`, not `skills/` — the latter is a reserved Raycast AI-skill layout that `ray build` validates.)

### Changed
- **CI:** bumped `actions/checkout` and `actions/setup-node` to v5 (silences the Node 20 deprecation; v5 runs on Node 24). `dependency-review-action` stays v4.
- **Docs consistency:** REQUIREMENTS G4 now includes N20 (milestones M2–M4); corrected `isMullvadDevice` → `isMullvad` in COMPARISON #1 and CLAUDE.md to match the actual function (`src/types.ts`).

### Verified
- **report-issue (N20 / FR-B10) real-machine acceptance passed in Raycast (2026-12-18):** the privacy-safe diagnostic Detail (extension/tscli/Raycast/OS versions, Write Protection & Surge state, tailnet value redacted) and the Copy Diagnostic Context / Report a Bug / Request a Feature / Open Pull Requests actions render correctly; no real identifiers leaked. Recorded in COMPARISON N20.

## [1.0.0] — 2026-12-18

First public release and SemVer baseline (`v1.0.0`). A Raycast extension that manages Tailscale through the local `tscli` CLI (Tailscale SaaS API), benchmarking the official Raycast Tailscale extension while working where the `tailscale` CLI is unavailable (e.g. Surge-managed tunnels). Milestones M1–M3 feature-complete plus M4 release preparation.

### Added
- **Parity commands (M1):** `devices`, `my-devices`, `services`, `switch-tailnet`, `exit-nodes`, `admin-console`, `status` (menu bar), `doctor`, `menubar`; generic error view (Try Again / Copy Error / Run Doctor).
- **Management surface (M2/M3):** `device-detail`, `subnet-routes`, `dns` (MagicDNS toggle + nameservers/search-paths/split-dns editing), `keys` (list/create/revoke, credential-type aware), `policy-view` (HuJSON), `tailnet-info`, `contacts-view`, `users`, `webhooks`, `oauth-apps`.
- **Device writes (N2/N3):** rename/tags/authorize/expiry/ip/routes actions on every device row; bulk `device-cleanup` with native dry-run preview → typed `DELETE` confirmation → `--confirm` (triple gate).
- **Write surfaces (M3 batch B):** policy edit (with pre-edit archival + restore), users delete, webhooks/oauth-apps CRUD, settings/contacts editing. All gated by `assertWritable`; destructive ops use `confirmAlert`.
- **Write Protection (N19):** global fail-closed write guard, default ON; preference + `write-protection` command (LocalStorage override, reset-to-preference); state surfaced in keys/dns lock rows, menubar, doctor.
- **Surge data-plane (N18, [ADR-0007](docs/adr/0007-surge-local-dataplane-channel.md)):** opt-in read-only local channel (`surge-cli proxy-runtime-status Tailnet --raw`); per-peer three-state path badges (`P2P · Nms` / `relay · P2P ready` / `relay · DERP xx`), home DERP/netcheck observation; surfaced in device lists, detail, status, menubar, widgets. Sealed at spawn level when off.
- **Feedback & diagnostics channel (N20 / FR-B10):** `report-issue` command + an ErrorList "Report Issue / Feedback" action. Builds a **privacy-safe** diagnostic context (versions, OS, Write Protection & Surge state, error kind + sanitized tscli subcommand) to **copy** into a GitHub issue/PR; nothing is uploaded automatically (NFR-5), real identifiers excluded. Captured error context stashed in LocalStorage (`feedbackError`, safe fields only), clearable.
- **Widgets:** `widget-status`, `widget-devices` (sync components, `usePromise`).
- **Self-device binding:** My Devices picker + "Set as This Machine" on every row; resolution priority binding > preference > CGNAT IP > exact name > unique token-score (ties degrade to explicit unresolved, never guessed).
- **Background refresh preference:** `refreshInterval` (10s–1h, default 1m) via adapter cache TTL; menubar snapshot-first instant render with honest "cached" labeling.
- **Community infrastructure:** GitHub issue forms (bug/feature) + PR template + `config.yml` contact links; GitHub Actions (`ci.yml` typecheck/build/lint gate, `pr-conventions.yml` COMPARISON-sync/secret/doc-language guards, `dependency-review.yml`); English repository topics; original icon assets (`scripts/make-icons.mjs`, zero-dep PNG writer; no official art).

### Changed
- **M4 release preparation:** documentation restructured to English-default (Chinese kept only for the user-facing `README.zh-CN.md`); removed redundant iteration-history narration from docs/comments; added `LICENSE` (MIT). Inter-doc consistency aligned (CLAUDE.md / COMPARISON / API-SCOPES / REQUIREMENTS). README serves both end users and contributors ("For developers and AI agents" section + expanded MIT/trademark notice); CLAUDE.md records the documentation & comment authoring principles (AI-friendly density).

### Known gaps / pending (deliberate, see [COMPARISON.md](docs/COMPARISON.md))
- Local-daemon actions absent (Connect/Disconnect/Toggle/Toggle-DNS/Netcheck, exit-node activation) — unreachable via the API ([ADR-0004](docs/adr/0004-local-daemon-gap-policy.md)).
- `exit-nodes` is a guided empty state — tscli drops `advertisesExitNode` (upstream gap).
- Single-device delete not exposed by tscli 0.12 (bulk cleanup exists).
- Mullvad filter functional but unverified against real Mullvad devices (🟡).
- Paid-plan-only capabilities out of scope (network flow logs, log streaming) — Personal subscription boundary.
- Posture-integration CRUD (N12) deferred.
- Real-write acceptance of the batch-B write surfaces awaits the user granting the write scopes in the Admin Console ([API-SCOPES.md](docs/API-SCOPES.md)); code is complete and gated by Write Protection (default ON).

## [0.0.0] — 2026-12-16

### Added
- M0 documentation baseline: README, requirements, feature matrix, ADRs 0001–0006; git repository initialized.
