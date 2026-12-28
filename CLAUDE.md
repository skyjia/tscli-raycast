# CLAUDE.md

Guidance for AI coding agents (Claude Code or any other) working in this repository. Everything needed to work on the project is in this file plus the docs it links — no chat history is required.

## What this is

A Raycast extension (`tscli`, display title "Tailscale (tscli)") that benchmarks feature-for-feature against the official Raycast Tailscale extension (baseline commit `aac55db85d95e345886a7f5b331f9f36ff1fbcc3`), but sources everything from the **Tailscale SaaS API via the local `tscli` CLI** instead of the `tailscale` binary. Motivating environment: a Mac whose Tailscale tunnel is managed by **Surge**, where the `tailscale` CLI path the official extension spawns is unavailable.

Docs are normative, not decorative — read them before changing behavior (authoring principles in "Documentation & comment principles" below):

- `docs/COMPARISON.md` — authoritative living feature matrix (official ↔ this project ↔ tscli), per-row status (✅🟡🔁❌⚪➕). Any PR that adds/removes/changes a command or its semantics **must update this table in the same PR**.
- `docs/API-SCOPES.md` — required Tailscale OAuth scope IDs per feature, current grant set, diagnosis rules. Update when new endpoints are touched.
- `docs/REQUIREMENTS.md` — FR/NFR, milestones, risks, non-goals.
- `docs/adr/0001–0007` — binding decisions (single TS extension; tscli-only channel; local-daemon gaps stay unimplemented; credentials/tailnet context; dual-baseline tracking; Surge read-only data-plane channel). Supersede an ADR with a new numbered file; never rewrite an existing decision.
- `docs/upstream-issues.md` — drafted tscli upstream issue reports (verified gaps).

## Documentation & comment principles

This project is built primarily by AI. Docs and comments are written for AI consumption first: **maximize signal per token, minimize context spend.** Apply these when writing or editing any doc/comment:

- **English is default and normative.** `README.md` is English; `README.zh-CN.md` is a Chinese translation for end users only. All other docs and code comments are English-only.
- **Facts over process narration.** Record what the code does and the durable verified behavior — not the iteration history. Keep dated play-by-play ("verified 2026-12-XX", probe-by-probe matrices, smoke-test logs, incident forensics) out of docs/comments; that history lives in `git log` and `CHANGELOG.md`. A comment states the *why / invariant*, not *when it was added*.
- **Single source of truth.** State each fact once; elsewhere point to it. Verified API/CLI behaviors live in "Ground truth" below — other docs reference it, never copy it. Keep cross-references stable (file paths, section names, FR/NFR/ADR/N# IDs) so they survive rewrites; fix refs when a doc is restructured.
- **Self-contained reconstructability.** A new engineer or AI session must rebuild all necessary context from this file + linked docs alone — no chat history, across tool/model switches. Keep what is necessary; cut what is redundant.
- **Honest status, no unverified claims.** Don't upgrade a status (e.g. to ✅) without positive evidence; use 🟡/unverified/deferred otherwise. Mark deliberate gaps ❌ with reasons; never fake capability. Distinguish failure classes before attributing a bug (missing-scope 404 vs plan-gate 403 vs tscli struct/command-level defect).
- **Concise density.** Prefer tight bullets/tables over prose; never restate the same fact across docs. README serves both users and contributors; deep AI-facing detail stays in this file.

## Commands

```bash
npm install
npm run dev          # ray develop — hot-reload into local Raycast (primary workflow)
npm run build        # ray build
npm run lint         # ray lint (ESLint + Prettier + manifest/icon validation)
npm run fix-lint     # ray lint --fix
npx tsc --noEmit     # authoritative type check
npm run icons        # regenerate assets/*.png (command-icon from design/command-icon.svg via rsvg-convert; rest via scripts/make-icons.mjs zero-dep PNG writer)
node scripts/redact-shots.mjs [name]  # mosaic-redact shots/<name>.png -> media/<name>.png (regions: scripts/shot-regions.json)
node scripts/replace-icon.mjs <media.png> assets/command-icon.png  # docs-only: composite current icon over a stale one
node scripts/imgdiff.mjs <base.png> <other.png>...  # pixel-compare PNGs (0 diff = identical; used to prove Store bot re-encoding is lossless)
node scripts/text-xray.mjs <img> <y0> <y1> [x0] [x1] [th]  # column scan of a y-band -> text-run x bounds (px)
node scripts/text-xray.mjs rows <img> <x0> <x1> <y0> <y1> [th]  # row scan of an x-window -> text-line y positions (px)
node scripts/pixdiff.mjs <a.png> <b.png> [tol]  # bounding boxes of changed regions; used to fold a manual mosaic fix back into shot-regions.json
```

**Screenshot pipeline (policy):** raw captures → `shots/` (git-ignored, real identifiers — never commit); redaction is **mosaic over configured regions (`scripts/shot-regions.json`, fraction coords), never crop/resize** (store validators reject tampered chrome); `media/*.png` are path-referenced, docs update when outputs are replaced. Capture procedure (Raycast Capture Window hotkey is a toggle, per-command deep-link confirmation, save-slot cycle) in the `redact-screenshots` skill. Region bands must be **measured with `text-xray` from the raw capture every cycle, never eyeballed** (glyph bands drift: the devices list pitch is 76px, not the 72px grid that leaked rows 4–6 once); after generation, audit with `pixdiff` against any manually fixed `media/` file (manual fix = source of truth, fold its boxes back into the bands) — not by squinting at full images.

No test framework. Verification = `tsc` + `ray build` + read-only real-data probes against the live tailnet (`tscli … -o json`, see "Ground truth"), plus manual acceptance in Raycast via `npm run dev`.

**Continuous integration** (`.github/workflows/`): `ci.yml` gates both PRs to `main` and direct pushes to `main` (`npm ci` → `tsc --noEmit` → `ray build` → `ray lint`, Node 22; `ray` ships in `@raycast/api`'s bin). `pr-conventions.yml` (PR events only — direct pushes skip it) encodes the binding rules generic CI can't: **comparison-sync** (a change to a command entry `src/<name>.tsx` / `src/widgets/<name>.tsx` or `package.json` requires `docs/COMPARISON.md` in the same PR — ADR-0006/NFR-7), **privacy-guard** (hard-fail on committed `tskey-…`/Bearer tokens/private keys — FR-C4), **doc-language** (CJK hard-fail in `docs/`/`CLAUDE.md`/`CHANGELOG.md`/`RELEASE.md`/`AGENTS.md`/`runbooks/`/`src`; `README*.md` exempt). `dependency-review.yml` flags new high-severity vulnerable deps (public repos only — skips while private, since the dependency graph needs GHAS on private repos). Issue forms + PR template live in `.github/`.

Adapter smoke test outside Raycast: **procedure in [runbooks/verify-adapter.md](runbooks/verify-adapter.md)** (esbuild-stub bundle + read-only probes + WP-ON write-safety). Use it after any `src/api/*` change, before touching the UI.

**Commit gate (binding):** every commit must pass `npm run lint`. Managed by **lefthook** (`lefthook.yml`, devDependency; same pattern as the owner's ai-dotfiles repo) — `npm install` auto-installs the hook via the package.json `prepare` script; re-arm manually with `npx lefthook install`. On failure, fix and recommit (`npm run fix-lint` resolves Prettier issues); `git commit --no-verify` is an emergency escape only. Agents must not treat "lint after commit" as acceptable.

Lint baseline: 0 errors; Prettier `printWidth` is **120** (Raycast repo rule) — run `npm run fix-lint` after reformat-sensitive changes. `owner` is deliberately **omitted** from package.json — `ray lint` validates a set owner only against `/api/v1/organizations/<handle>`, which 404s for personal accounts; an unset owner is valid. Publishing uses the personal GitHub-linked Raycast account via `ray publish` (attributes automatically). Do not add an owner field to "fix" anything.

## Project runbooks

Tool-agnostic plain-Markdown procedures in [`runbooks/`](runbooks/README.md) — readable by any AI tool or human, no tool-specific format. (Not Raycast AI skills: `skills/` is a reserved Raycast directory, so these live in `runbooks/`.) Load the one whose "When to use" matches the task; each is the *procedure* and points to the authoritative docs for facts (single source of truth):

- **verify-adapter** — smoke-test the tscli/surge adapter against the real tailnet (esbuild-stub recipe, read-only probes, WP-ON write-safety). Use after changing `src/api/*`.
- **cut-release** — SemVer release checklist (CHANGELOG promotion, `EXTENSION_VERSION` sync, verify, tag, push, GitHub Release). Builds on RELEASE.md.
- **tscli-upgrade** — ADR-0006 tracking inventory (command-tree diff, ground-truth re-probe, doc write-back, min-version bump via new ADR).

`AGENTS.md` is the cross-tool entry pointer to this file and the runbooks.

## Architecture

**Single data channel (ADR-0003, hard rule):** every Tailscale read/write goes through `src/api/tscli.ts`, which spawns the local `tscli` binary with `-o json`. Never call the Tailscale HTTP API from extension code, even if tscli lacks a capability — capability gaps are recorded in COMPARISON.md as ❌, not worked around. Commands import only from the adapter, never `child_process` directly.

The adapter owns: argv-array spawn (no shell interpolation), `-n <tailnet>` injection, TTL cache + in-flight dedup + stale-serving (NFR-1; cache keys and policy-backup scope use `resolveTailnetScope()`, falling back to the tscli active profile so implicit contexts stay distinct), a generation guard so pre-write reads cannot refill an invalidated cache, the `TscliError` classification model (`binary-missing|auth|bad-request|not-found|rate-limit|network|parse|version|write-blocked|unknown`, with `toDiagnostic()` feeding Copy Error / doctor), and binary discovery (pref `tscliPath` → `which` → `/opt/homebrew/bin` → …). Minimum tscli version `0.12.0` (bump via ADR-0006). Reads use `runJson`/`cachedJson`; writes use `runText` (tscli write receipts are human text, no stable JSON — exit 0 = success).

**Surge data-plane channel (ADR-0007):** `src/api/surge.ts` is the *only* place allowed to spawn `surge-cli`, pinned to the single read-only query `proxy-runtime-status Tailnet --raw` (writes permanently banned). Behind the `surgeDataplaneEnabled` opt-in (default off — sealed at spawn level; off-gate `loadDataplane` throws `api-denied` without executing). Cross-source join: `SurgePeer.stableId` === API `Device.id` (nodeId), fallback FQDN then CGNAT addresses; badges render only for `online && handshakeCompleted` peers. Own `SurgeError` model mirrors `TscliError`'s diagnostic contract; views degrade via null-safe `getDataplane()`, doctor uses `loadDataplane(true)`. Raw output is sensitive (real FQDNs/node IDs/endpoints): memory-only, never logged or committed.

**First-run setup guard (FR-C6, ➕A8):** `ErrorList` routes `TscliError` kinds in `SETUP_GUIDE_KINDS` (`src/api/tscli.ts`: `binary-missing|version|auth`) to `src/components/SetupGuide.tsx` — a checklist (install / version / credentials) with copyable fixes (`brew tap jaxxstorm/tap && brew install tscli` — tscli is NOT in homebrew-core; `tscli config setup`), Re-detect (`resetDiscovery()` + retry), `openCommandPreferences()`, and a README setup-guide link (`Action.Open`). Row states are inferred from the error kind — never probe on render; unrelated rows show "not checked" with a "Check now" (launches `status`). Shared diagnosis actions live in `src/components/diagnosis.tsx` (ErrorList re-exports them). Menubar inserts a "Set up tscli" item (Item has `onAction` only, no `actions`); widgets switch EmptyState wording + a "Setup Guide" card action via `setup` flag on snapshots (`lib/widgetSync`). Write-form failures keep the plain error path.

**Write Protection (FR-C5, fail-closed):** every adapter write function must `await assertWritable("<op>")` before spawning. Default ON (`writeProtection` preference, default true); runtime override in LocalStorage `writeProtectionOverride` ("on"/"off") toggled by the `write-protection` command (with "reset to preference"). Blocked writes throw `TscliError` kind `write-blocked`. UI surfaces state via keys/dns lock rows, menubar Status line, doctor check. Never add a write function without `assertWritable`. Destructive operations additionally use `confirmAlert` with `primaryAction: { style: Alert.ActionStyle.Destructive }` (FR-C3).

**Extension state** lives in Raycast `LocalStorage`, never in preferences or `~/.tscli.yaml` (ADR-0005). Keys: `activeTailnet`, `selfDeviceId`, `writeProtectionOverride`, `menuSnapshot` (`{at,state}`, 24h max age, error states never persisted), `policyBackup` (`{at,text,tailnet}`, pre-edit policy archive for rollback, scoped to the resolved tailnet), `widget-devices-snapshot` / `widget-status-snapshot` (`{at,ctx,…}` JSON strings; cadence gate so widget ticks inside `refreshInterval` reuse the last good snapshot, invalidated when the `ctx` fingerprint — tailnet/self binding/Surge/cadence — changes; the devices snapshot is also rewritten by successful All/My Devices/Device Detail foreground loads and the status snapshot by Status command runs — `src/lib/widgetSync.ts`, shared with both widgets; full-list fetches only for devices), `feedbackError` (`{kind,command,hint?}`, safe error fields only, captured at the problem site for `report-issue`). Credentials are entirely tscli's business (env / `~/.tscli.yaml`); the extension never stores or reads key values.

**Self-device resolution** (`resolveSelfDevice`) is delicate. Priority: stored binding > `selfDeviceName` pref > local CGNAT (100.64/10) interface IP ∩ device addresses > exact normalized name > token-score fuzzy (possessive-normalized tokens, OS-family tiebreak, unique-winner only). Under Surge the CGNAT IP is *not* visible in `networkInterfaces()`, and admin-console renames break name matching — hence first-class binding UI (My Devices picker + "Set as This Machine" on every device row). Never guess and present as truth; ties degrade to explicit unresolved states (NFR-3).

**Write surfaces:** device writes (FR-B6), policy edit (with pre-edit archival + restore), users delete, webhooks/oauth-apps CRUD, settings/contacts writes. All inherit `assertWritable`. Policy edit archives the current text to `policyBackup` before applying a whole-file replace; a failed archive aborts the replace, and restore refuses a backup from another tailnet. Settings forms must not send fields absent from the loaded settings object (avoids zeroing toggles when settings failed to load).

**Feedback channel (N20 / FR-B10):** `report-issue` + the ErrorList "Report Issue / Feedback" action build a **privacy-safe** diagnostic context (`src/lib/feedback.ts`) for the user to copy into a GitHub issue/PR — never auto-uploaded (NFR-5). `sanitizeCommand` keeps only the leading tscli subcommand words (drops every flag value, so tailnet/device/email/entry never leak); `redactPath` maps home → `~`; the bundle excludes the tailnet value, device data, and raw error message/stderr (those stay in the local Copy Error / doctor diagnostics for manual redaction). Only safe error fields are stashed in `feedbackError`. GitHub issue forms + PR template live in `.github/`; keep them aligned with these rules.

## Ground truth: verified tscli 0.12.0 / Tailscale API behaviors

Re-verify with probes when tscli upgrades (ADR-0006):

- Device JSON is **lowerCamelCase** (`name`,`hostname`,`addresses`,`user`,`lastSeen`,`connectedToControl`,…). Online signal = `connectedToControl` (no `Online`/`Connected` field like the tailscale CLI status JSON).
- `name` is the FQDN (`host.tailnet.ts.net`); `hostname` can be a *uniform* value across devices. **`advertisesExitNode` is dropped by tscli** — its `pkg/apitype` Device struct defines no such field (Go unmarshal ignores it, re-marshal omits), so the exit-nodes view is an empty state (upstream issue). **`tags` is NOT dropped** — the struct defines `Tags []string json:"tags,omitempty"` and the adapter maps it (`normalizeDevice` → `d.tags`); absent output means the device is untagged (omitempty hides empty). The Mullvad filter (`isMullvad` via `d.tags.includes`) is functional but unverified against real Mullvad devices (none on the dev tailnet), so COMPARISON #1 stays 🟡. These are struct/command-level facts, independent of subscription plan.
- `get dns configuration` → `{preferences:{magicDNS:true}}`; `config profiles list` → `{active-tailnet, tailnets:[{name,tailnet,active,auth-type}]}`; `list services` → `{vipServices:[…]}`; `get policy` returns **HuJSON text**, not JSON (use `runText`).
- Device approval (A9): pending == `authorized === false` (the **standard** `list devices` view carries `authorized`; live-verified); admin-console toggle == flat `get settings.devicesApprovalOn` (absent → unknown, not off; best-effort read that must never block the queue). Approve = `set device authorization --device <id> --approve=true` → SDK v2 `SetAuthorized` → `POST device/{id}/authorized {"authorized":true}` (scope `devices:core`). **Approve-only**: `--approve=false` on an already-unauthorized pending row is a no-op, and true deny/remove needs `DELETE /device/{id}` which tscli does not expose (see single-device-delete gap below) — do not add a Reject action; direct users to the Admin Console. Approve live-verified against a real pending device.
- No command raises a `version`-kind error for an outdated binary: the version baseline (≥ 0.12.0, `compareSemver`) is enforced only in **doctor**. Cold-start commands surface `binary-missing`/`auth`; phrase setup-guard copy as missing/mis-pathed/unauthenticated, never "outdated opens the checklist".
- Single-device delete remains a gap in tscli **both** at 0.12.0 and on upstream `main` (docs `tscli_delete_device.md` shows only the group's `--device` flag + invite/posture/routes subcommands, no direct delete-by-id; verified against local `--help` too). API has `DELETE /device/{id}` — upstream issue stands; do not work around (ADR-0003).
- Empty-list shapes differ per endpoint: `list webhooks` and `list invites device` return bare `null`; `list oauth-apps` returns `{oauthApps:[…]}`; `list users` returns a bare array. Adapter unwraps defensively.
- `get device --name` matches the (uniform, useless) hostname field — prefer client-side matching over `list devices`.
- Failure classes for tailnet-level OAuth creds: **401** invalid credential · **404 `{"message":"not found"}` = missing scope disguised** (never 403; diagnose by control experiment, not a single 404) · **403 = plan gate** (scope passed). Full rules + picker gotchas + per-feature scope table: **API-SCOPES.md** (canonical).
- tscli error text embeds "auth-key", which a loose `/auth/` pattern misreads as a credential failure; 400 detection (`bad-request`) must precede auth patterns. Credential-type key-creation model (user-owned vs tag-owned, the two 400 texts, `--user` gap): **API-SCOPES.md "Credential-type auth model"**; extension is tag-name agnostic (non-emptiness only).
- **Pairwise P2P/relay state is NOT in the SaaS API** (`client_connectivity` is device→control only). It is observable locally on Surge-managed machines via `surge-cli proxy-runtime-status Tailnet --raw` (per-peer `connectionType/directAddress/derpRegionCode/latencyMs`; local `state/derpOnly/homeDERP/netcheck/exitNode.status`). Path badges are three-state: `P2P · Nms` / `relay · P2P ready` / `relay · DERP xx`; direct↔relay flapping is activity-driven (NAT UDP mapping expiry), not measurement noise.
- `Toast.show` does not exist in `@raycast/api` — use **`showToast(options)`** (`Toast` is only the Style/Props namespace). Form error handlers must `await showToast(...)` so the pushed form stays open with the failure visible.
- tscli `--debug` dumps the `Authorization: Bearer` header in plaintext. Never enable it in a way that logs credentials (FR-C4); the `debugLogging` preference is a known exposure risk.

## Raycast platform gotchas (toolchain: @raycast/api 2.18.x, Node ≥ 22.22.2)

- **Dependency upgrade discipline:** detection = `npm outdated`; for `@raycast/api` bumps the *formal* path is the official migration tool — `npx ray migrate` (ships with the `ray` CLI; docs: developers.raycast.com/misc/migration). It detects the previously used API version and applies code migrations mechanically; always review the diff, then `tsc --noEmit` + `build` + `lint`. Patch bumps (x.y.Z) rarely carry migrations — still check the API changelog. Stay on the runtime-matching line for non-Raycast toolchain majors (`@types/node` tracks Node 22; do not chase eslint 10 / TypeScript 7 until Raycast's toolchain adopts them).

- Command entries must be `src/<command-name>.tsx` (manifest `name` = file name); `ray build` does not look in `src/commands/`. Widget entries must be `src/widgets/<name>.tsx`; widget manifest objects allow only `name/title/description/icon/interval/preferences` (interval = `\d+(s|m|h|d)`). `Widget.List.Item` requires `id`; `Action.LaunchCommand` and `Form.name` do not exist; `Widget` requires `isLoading`, no Push/Form actions. **Widget components must be sync client components** — fetch with `usePromise` and drive `isLoading` from the hook (an async default export logs an error in `ray develop`).
- Top-level `preferences` in package.json must be an **array** of objects; manifest `icon` paths resolve relative to `assets/` (e.g. `"icon": "command-icon.png"`).
- `usePromise` exposes `revalidate()` / `mutate()` — no `refresh`. Pass `[]` as the deps array for fetch-once detail components (a non-empty deps array triggers the paginated overload and mis-infers the return type).
- `List.Item` has no `onAction` — wire selection via `ActionPanel`. `Image.Asset = string` (plain filenames under `assets/`). Menu bar uses `MenuBarExtra` with `mode: "menu-bar"`.
- `Icon` is an enum in `types/index.d.ts`; several plausible names don't exist (`Icon.Hash`, `Icon.Server`, `Icon.Cross` → `Icon.XMarkCircle`; `Icon.InfoFilled` → `Icon.Info`). Grep the d.ts or let tsc tell you.
- Manifest `interval` (status/menubar/widgets all 1m) is a static platform wake-up tick, not preference-driven; there is **no API to push a widget re-render from a command** — so widgets tick 1m for RENDER freshness while their own background PULL is floored at `max(refreshInterval, 2m)` (`lib/widgetSync widgetPullTtlMs`) to keep the tick change from multiplying API load; foreground command syncs land on the next render tick. The user-adjustable API cadence is the `refreshInterval` preference (10s–1h, default 1m): background callers pass `ttlMs: backgroundTtlMs()` so wake-ups inside the TTL are cache hits; the menubar process self-polls via `useEffect`+`setInterval`. Foreground views keep a short 15s list TTL (NFR-1).
- A `Form` returned from `Action.onAction` renders **nothing** (silent no-op). Push forms via `<Action.Push target={<MyForm/>} />`; return results via callback props. Pushed forms do **not** auto-close on submit: pop explicitly on success (`useNavigation().pop()` to return to the list; `popToRoot()` closes the whole window — only when intended), and simply do not pop on failure so the form stays open with the error.
- `confirmAlert` options use `primaryAction` / `dismissAction` (not `confirmAction`); destructive style is `Alert.ActionStyle.Destructive`.
- **Preference values are not shell-expanded** — `~/bin/x` arrives literally. Path-type prefs go through `expandHome()` (`src/lib/path.ts`) before `existsSync` (`tscliPath`, `surgeCliPath`). surge-cli canonical location: `/Applications/Surge.app/Contents/Applications/surge-cli`.
- Manifest validation (owner/org, categories) hits live raycast.com APIs during `ray lint`; ESLint is flat-config `eslint.config.js` consuming `@raycast/eslint-config`.
- **Preference/argument types are generated** from package.json into `raycast-env.d.ts` (`Preferences`, `Preferences.<Command>`); tsconfig `include` covers it. Never hand-write preference interfaces — a renamed preference must fail type checking.
- `Form.Section` does not exist; use `Form.Description` headings. `push` is not exported — navigate via `useNavigation()` / `Action.Push`. Widgets: `Widget.EmptyState` takes only title/subtitle; card-level recovery goes on `Widget.List` `actions`.

## Privacy rule

Never commit real identifiers (tailnet DNS name, account emails, device lists, tokens from live probes). Docs use placeholders `<your-tailnet>.ts.net` / `<user-relay-email>`. Canonical remote: `https://github.com/skyjia/tscli-raycast`.

## License & publishing

- **MIT** (`LICENSE`, `package.json` `"license": "MIT"`), Copyright (c) 2026 Sky Jia. Independent community extension — not affiliated with/endorsed by Tailscale Inc. or Raycast; "Tailscale" is Tailscale Inc.'s trademark. Extension icon = shield + 3×3 dot-grid on cobalt, source `design/command-icon.svg` → `assets/command-icon.png` via `npm run icons` (owner-approved 2026-12-24: deliberately tailnet-evocative; residual trade-dress similarity to Tailscale's dot-matrix mark is an accepted owner risk — if Store review objects, swap to the fallback original mark in git history). Small glyphs (menubar/self discs) remain generator-original (`scripts/make-icons.mjs`). Never copy official Tailscale/Raycast **art files** into any asset (risk R6).
- **Versioning: SemVer, baseline `v1.0.0` (2026-12-18).** Policy (source of truth = git tag + CHANGELOG section, bump rules, no `version` field in package.json, `EXTENSION_VERSION` sync) in [RELEASE.md](RELEASE.md); executable checklist in [runbooks/cut-release.md](runbooks/cut-release.md).
- README.md serves both end users and contributors; README.zh-CN.md is the Chinese user-facing translation. AI/engineering-facing docs are English-only and normative.
- **The Store copy diverges on purpose** — `extensions/tscli/` on `raycast/extensions` `main` is the live listing; code fixes land in this repo first, Store syncs go through PRs. Everything Store-side (submission history, persistent staging mirror + per-release procedure, listing metadata, PR template, Store-only rules) is canonical in **[docs/STORE.md](docs/STORE.md)**.

## Deliberate non-goals (do not "fix")

- **Personal-subscription scope only:** paid-plan-only capabilities are permanently out of scope (not TODO) — network flow logs (`logs:network`) and log streaming (`log_streaming`). Do not chase them or add grants.
- **Local-daemon actions are impossible via the API and intentionally absent** (ADR-0004): Connect/Disconnect/Toggle/Toggle-DNS/Netcheck and exit-node *activation*. Not placeholder'd, not faked.
- **Keys is feature-parity/demo only:** do not add policy-side validation (tagOwners coverage, grants existence, OAuth-client tag-set probing) — ACL management belongs to the Admin Console.
- **Single-device delete** is a tscli 0.12 command-surface gap (API has `DELETE /device/{id}`); do not work around it (ADR-0003). Bulk `device-cleanup` exists.
