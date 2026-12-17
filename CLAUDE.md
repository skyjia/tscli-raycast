# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Raycast Extension (`tscli`, "Tailscale (tscli)") that benchmarks feature-for-feature against the official Raycast Tailscale extension (baseline commit `aac55db85d95e345886a7f5b331f9f36ff1fbcc3`), but sources everything from the **Tailscale SaaS API via the local `tscli` CLI** instead of the `tailscale` binary. The motivating environment: the developer's Mac runs its Tailscale tunnel through **Surge**, so the `tailscale` CLI path (which the official extension spawns) is dead here.

Docs are written in Chinese and are **normative**, not decorative — read them before changing behavior:

- `docs/COMPARISON.md` — the authoritative living feature matrix (official ↔ this project ↔ tscli), with per-row status (✅🟡🔁❌⚪➕) and §四 verified-measurement backfill. Any PR that adds/removes/changes a command or its semantics **must update this table in the same PR**.
- `docs/API-SCOPES.md` — required Tailscale OAuth scope IDs per feature, current grant set, and diagnosis rules. Update when new endpoints are touched.
- `docs/REQUIREMENTS.md` — FR/NFR, milestones (M0–M4), risks; `docs/adr/0001–0006` — the binding decisions (ADR-0002 single TS extension; ADR-0003 tscli-only channel; ADR-0004 local-daemon gaps stay unimplemented; ADR-0005 credentials/tailnet context model; ADR-0006 dual-baseline tracking). Supersede an ADR with a new numbered file; never rewrite history.

## Commands

```bash
npm install
npm run dev          # ray develop — hot-reload into local Raycast (primary workflow)
npm run build        # ray build
npm run lint         # ray lint (ESLint + Prettier + manifest/icon validation)
npm run fix-lint     # ray lint --fix
npx tsc --noEmit     # authoritative type check
npm run icons        # regenerate assets/*.png via scripts/make-icons.mjs (zero-dep PNG writer)
```

No test framework. Verification = `tsc` + `ray build` + real-data probes against the live tailnet using read-only `tscli … -o json` commands (see "Ground truth" below), plus manual acceptance in Raycast via `npm run dev`.

Adapter smoke test outside Raycast: bundle with an @raycast/api stub —
`npx esbuild src/api/tscli.ts --bundle --platform=node --format=cjs --alias:@raycast/api=/tmp/raycast-stub.cjs --outfile=/tmp/tscli-adapter.cjs` then `require()` it in node (stub exports `{ getPreferenceValues: () => ({}), LocalStorage: <getItem/setItem shim> }`). This is the standard way to validate new adapter functions against the real tailnet before touching the UI.

Known lint state: 0 errors. `owner` is deliberately **omitted** from package.json — `ray lint` validates a set owner only against `/api/v1/organizations/<handle>`, which 404s for personal accounts, and an unset owner is valid. Publishing uses the personal Raycast account (GitHub-linked) via `ray publish`, which attributes automatically; do not add an owner field to "fix" anything.

## Architecture

**Single data channel (ADR-0003, hard rule):** every Tailscale read/write goes through `src/api/tscli.ts`, which spawns the local `tscli` binary with `-o json`. Never call the Tailscale HTTP API from extension code, even if tscli lacks a capability — capability gaps are recorded in COMPARISON.md as ❌, not worked around. Commands may only import from the adapter, never `child_process` directly.

The adapter owns: argv-array spawn (no shell interpolation), `-n <tailnet>` injection, TTL cache + in-flight dedup + stale-serving (menu bar polling, NFR-1), the `TscliError` classification model (`binary-missing|auth|bad-request|not-found|rate-limit|network|parse|version|unknown`, with `toDiagnostic()` feeding the Copy Error / doctor views), and binary discovery (pref `tscliPath` → `which` → `/opt/homebrew/bin` → …). Minimum tscli version `0.12.0` (baseline; bump via ADR-0006 process).

**Surge data-plane channel (FR-B9 / ADR-0007):** `src/api/surge.ts` is the *only* place allowed to spawn `surge-cli`, and its command surface is pinned to the single read-only query `proxy-runtime-status Tailnet --raw` (writes permanently banned). Entire feature sits behind the `surgeDataplaneEnabled` opt-in (default off — gate is sealed at the spawn level, an off-gate `loadDataplane` throws `api-denied` without executing anything). Cross-source join: `SurgePeer.stableId` === API `Device.id` (nodeId), fallback FQDN then CGNAT addresses; badges render only for `online && handshakeCompleted` peers (residual fields hidden). Own `SurgeError` model (`cli-missing|api-denied|not-running|parse|network|unknown`) mirrors `TscliError`'s diagnostic contract; views must degrade via `getDataplane()` (null-safe), doctor uses `loadDataplane(true)`. Raw output = sensitive (real FQDNs/node IDs/endpoints): memory-only, never logged or committed.

**Write Protection (FR-C5 / N19, fail-closed):** every adapter write function must `await assertWritable("<op>")` before spawning — default ON (`writeProtection` preference checkbox, default true), runtime override in LocalStorage `writeProtectionOverride` ("on"/"off") toggled by the `write-protection` view command (with "reset to preference"). Blocked writes throw `TscliError` kind `write-blocked` with fix hint; UI surfaces state via keys/dns top lock row, menubar Status line, doctor check. New M3 write surfaces (device ops, policy edit) inherit the guard for free — never add a write function without `assertWritable`.

**Extension state** lives in Raycast `LocalStorage`, not in preferences and never in `~/.tscli.yaml` (ADR-0005): keys `activeTailnet` (switch-tailnet), `selfDeviceId` (self binding), `writeProtectionOverride` (FR-C5), `menuSnapshot` (menubar snapshot-first instant render, `{at,state}`, 24h max age, adapter `saveMenuSnapshot`/`loadMenuSnapshot` — error states are never persisted). Credentials are entirely tscli's business (env / `~/.tscli.yaml`); the extension never stores or reads key values.

**Self-device resolution** (`resolveSelfDevice`) is the most delicate logic and the root of several real-machine fixes. Priority: stored binding > `selfDeviceName` pref > local CGNAT (100.64/10) interface IP ∩ device addresses > exact normalized name > token-score fuzzy (possessive-normalized tokens, OS-family tiebreak, unique-winner only). Under Surge the CGNAT IP is *not* visible in `networkInterfaces()`, and admin-console renames break name matching — hence first-class binding UI: My Devices picker + "Set as This Machine" on every device row. Never "guess and present as truth" — ties degrade to explicit unresolved states (NFR-3).

## Ground truth: verified tscli v0.12.0 / Tailscale API behaviors

Learned the hard way against the real tailnet; re-verify with probes when tscli upgrades:

- Device JSON is **lowerCamelCase** (`name`,`hostname`,`addresses`,`user`,`lastSeen`,`connectedToControl`,…). Online signal = `connectedToControl`; there is no `Online`/`Connected` field like the tailscale CLI's status JSON.
- `name` is the FQDN (`host.tailnet.ts.net`); `hostname` can be a *uniform* value across devices. `tags` and `advertisesExitNode` are **dropped by tscli** (verified in list and single-device `--all`) → the Mullvad filter is a no-op and the exit-nodes view is an empty state (issue candidate upstream).
- `get dns configuration` → `{preferences:{magicDNS:true}}`; `config profiles list` → `{active-tailnet, tailnets:[{name,tailnet,active,auth-type}]}`; `list services` → `{vipServices:[…]}`; `get policy` returns **HuJSON text**, not JSON (use `runText`).
- `get device --name` matches the (uniform, useless) hostname field — prefer matching client-side over `list devices`.
- **Insufficient scope returns 404 `{"message":"not found"}`, never 403**, for tailnet-level OAuth credentials. Diagnose by control experiment: a granted endpoint returns 200, an ungranted one 404; do not conclude "feature disabled" from a single 404. Org-level `tailnets:read` works fine on this tailnet OAuth client once granted. A **403** (e.g. log_streaming `feature not available on current billing plan`) means the scope passed and a plan gate fired — a different failure class.
- The Admin Console OAuth-client **scope picker lists human labels, not raw IDs**: "Network flow logs (read-only)" = `logs:network:read`; a separate **Legacy group** maps to old endpoint names (`network-logs:read` → `/network-logs`, not `/logging/network`) — never select legacy variants (scope still 404s against tscli's new endpoint). And **`/user-invites` is under no OAuth scope at all** (verified: tscli `list invites user` always 404 with trust credentials; `device_invites:read` only covers `/device/{id}/device-invites` — use `list invites device` as that scope's probe).
- Auth key creation is governed by the **credential type** (tailscale.com/docs/reference/tailscale-api#authentication — the two API auth methods tscli must be configured with, and the extension must stay compatible with both): a **full-access API key** (bound to its creator user) creates **user-owned** keys by default (no tags needed; devices lost if that user is offboarded), while **trust credentials** (OAuth client with delegated scopes — what this dev tailnet uses, ADR-0005 context) has no user owner and can ONLY create **tailnet/tag-owned** keys: no tags → **400 `tailnet-owned auth key must have tags set`**; a tag not preselected on the client → **400 `requested tags [...] are invalid or not permitted`** (both verified live; THIS dev's client happens to carry tag set `{tag:tscli}` — a freely chosen name, not a project convention; the extension is tag-name agnostic and never hardcodes or validates specific tags beyond non-emptiness — rule: [docs/features/tags](https://tailscale.com/docs/features/tags) exact-full-set-or-tagOwners). The keys form's Owner dropdown therefore expresses credential-dependent capability, not a switch we control. tscli 0.12.0's missing `--user` only blocks *targeting another specific user* as owner, not the credential-owner default.
- tscli's error text embeds "auth-key", which a loose `/auth/` classification pattern misreads as a credential failure; 400 detection (`bad-request`) must precede auth patterns.
- **Pairwise P2P/relay state is NOT in the SaaS API** (`client_connectivity` is device→control only). It IS observable locally on Surge-managed machines via `surge-cli proxy-runtime-status Tailnet --raw` (per-peer `connectionType/directAddress/derpRegionCode/latencyMs`, local `state/derpOnly/homeDERP/netcheck/exitNode.status`) — verified on Surge Mac 6.13.0; channel governance in `docs/adr/0007-surge-local-dataplane-channel.md` (Accepted 2026-12-17; **explicit opt-in** via `surgeDataplaneEnabled` pref, default off = no probe/no spawn/no UI at all; read-only, command surface pinned to that one query, no config writes, graceful degradation when opted in but Surge absent, raw output never committed).
- `Toast.show` does not exist in `@raycast/api` — the function is **`showToast(options)`** (`Toast` is only the Style/Props namespace). Form error handlers must `await showToast(...)` so the pushed form stays open with the failure visible.

## Raycast platform gotchas (this repo's toolchain: @raycast/api 2.17.1, Node ≥ 22.22.2)

- Command entries must be `src/<command-name>.tsx` — `ray build` does **not** look in `src/commands/`. Manifest command `name` = file name. **Widget entries must be `src/widgets/<name>.tsx`** (discovered via build error `Missing widget entry point: src/widgets/<name>`); widget manifest objects allow only `name/title/description/icon/interval/preferences` (interval = `\d+(s|m|h|d)`). `Widget.List.Item` requires an `id` prop; `Action.LaunchCommand` and `Form.name` do not exist; `Widget` props: `isLoading` required, no Push/Form actions. **Widget components must be sync client components** — an `async` default export logs "`<X> is an async Client Component`" in `ray develop`; fetch data inside with `usePromise` from `@raycast/utils` and drive `isLoading` from the hook.
- `owner` in package.json is **optional** — omit it for personal publishing (a set owner is validated against `/api/v1/organizations/<x>`, which 404s for personal accounts; `ray publish` attributes to the authenticated GitHub-linked account automatically).
- Top-level `preferences` in package.json must be an **array** of objects (not a map); manifest `icon` paths are resolved relative to `assets/` (so `"icon": "command-icon.png"`).
- `usePromise` from `@raycast/utils` exposes `revalidate()` / `mutate()` — there is no `refresh`.
- `List.Item` has no `onAction` prop — wire selection via `ActionPanel` actions. Custom images: `Image.Asset = string` (plain filenames under `assets/` work); menu bar uses `MenuBarExtra` (Section/Item/Submenu) and works with `mode: "menu-bar"`.
- Icon is an enum in `types/index.d.ts`; several plausible names don't exist (`Icon.Hash`, `Icon.Server`, `Icon.Cross` → use `Icon.XMarkCircle`, `Icon.InfoFilled` → use `Icon.Info`, `Icon.CodeS`). Grep the d.ts or let tsc tell you.
- Manifest `interval` per command (status/menubar 1m, widgets 5m) is a static platform *wake-up tick* and cannot be preference-driven. The user-adjustable API cadence is the `refreshInterval` global preference (10s–1h, default 1m): background callers pass `ttlMs: backgroundTtlMs()` into `listDevices`/`resolveSelfDevice` so wake-ups inside the TTL are pure cache hits; the menubar process additionally self-polls via `useEffect`+`setInterval` (it stays alive, so it can beat its 1m tick). Foreground views keep the short 15s list TTL. (NFR-1)
- A `Form` as the return value of `Action.onAction` renders **nothing** (silent no-op — the handler's JSX is discarded). Push forms via `<Action.Push target={<MyForm .../>} />` and call `popToRoot()` (exists in `@raycast/api`) after submit; return results to the list through callbacks passed as props.
- **Preference values are not shell-expanded** — a user-entered `~/bin/x` reaches the extension literally (their fish/bash PATH works, Raycast doesn't shell). Path-type prefs must go through `expandHome()` (`src/lib/path.ts`) before `existsSync`; applies to `tscliPath` and `surgeCliPath`. surge-cli canonical location: `/Applications/Surge.app/Contents/Applications/surge-cli`.
- Manifest validation (owner/org, categories enum) hits live raycast.com APIs during `ray lint`; ESLint config is flat-config `eslint.config.js` consuming `@raycast/eslint-config`.

**Privacy rule for docs**: never commit real identifiers (tailnet DNS name, account emails, device lists from live probes). Docs use placeholders `<your-tailnet>.ts.net` / `<user-relay-email>`. Canonical remote: `https://github.com/skyjia/tscli-raycast-scripts` (private until stable; personal publish, owner field omitted).

## Deliberate non-goals (do not "fix")

Connect/Disconnect/Toggle Connection/Toggle-DNS/Netcheck and exit-node *activation* are impossible via the Tailscale API and intentionally absent (ADR-0004) — not placeholder'd, not faked. Widgets (`connection-status`, `tailnet-devices`) are M2-scope. Publishing to the Raycast Store is deferred (M4); `access: "public"` in the manifest is a store-listing field, irrelevant to private installs. **Keys is feature-parity/demo only** (user decision 2026-12-17): do not add policy-side validation (tagOwners coverage, grants existence, OAuth-client tag-set probing) — ACL management belongs to the Admin Console. Verified loop: tag-owned create (tag:tscli via tagOwners) returns `{secret,id}` and revoke-by-id works.
