# tscli-raycast

> A Tailscale management extension for Raycast, built on [tscli](https://github.com/jaxxstorm/tscli) (the Tailscale API CLI). Benchmarks feature-for-feature against the official Raycast Tailscale extension.

**English** · [简体中文](README.zh-CN.md)

[![CI](https://github.com/skyjia/tscli-raycast/actions/workflows/ci.yml/badge.svg)](https://github.com/skyjia/tscli-raycast/actions/workflows/ci.yml)
[![PR conventions](https://github.com/skyjia/tscli-raycast/actions/workflows/pr-conventions.yml/badge.svg)](https://github.com/skyjia/tscli-raycast/actions/workflows/pr-conventions.yml)

*This README serves both end users and contributors (human or AI). Users: start with "Why this exists" and "Getting started". Contributors: read [CLAUDE.md](CLAUDE.md) and "For developers and AI agents" below.*

Repository: <https://github.com/skyjia/tscli-raycast>. Identifiers like `<your-tailnet>.ts.net` / `<user-relay-email>` in the docs are deliberate placeholders; real values live only in your local `~/.tscli.yaml` and never enter the repo.

## Why this exists

The official [Raycast Tailscale extension](https://github.com/raycast/extensions/tree/aac55db85d95e345886a7f5b331f9f36ff1fbcc3/extensions/tailscale) works by **spawning the local `tailscale` CLI** (talking to the local `tailscaled` / Tailscale-for-Mac daemon). That requires the official Tailscale client running with a usable CLI.

In some environments the `tailscale` CLI is unavailable — the motivating case is a Mac whose **Tailscale tunnel is managed by Surge** (Surge's tunnel module owns the connection; there is no official `tailscale` CLI session to drive). The official extension fails entirely there.

This project instead fetches data and performs management actions through **tscli**, a CLI client for the Tailscale **HTTP API**, removing the dependency on a local tailscale daemon. Every Raycast command is a thin wrapper over a local `tscli` subprocess (`tscli … -o json` → parse → render).

## Goals

1. **Feature parity with the official extension** — commands, widgets, menu bar, actions, and preferences compared item-by-item in the [feature matrix](docs/COMPARISON.md), the project's authoritative requirements baseline and living document.
2. **Track tscli's capabilities** — this project's ceiling is tscli's ceiling; upstream evolution is tracked per [ADR-0006](docs/adr/0006-tracking-alignment-baseline.md).
3. **Never fake what it can't do** — capabilities that need the local daemon (Connect/Disconnect, Netcheck, exit-node activation) are unreachable via the API and marked ❌ with reasons, not faked.
4. **Add the API route's extra value** — tailnet management (ACL/policy, DNS, auth keys, users, webhooks, OAuth apps, **device approval**, multi-tailnet switching) that the official extension lacks. When the Admin Console turns on Device Approval, the **Device Approval** command lists joining-but-unauthorized devices for one-key approval (denying/removing stays in the Admin Console — the API-side single-device delete isn't exposed by tscli).

## Key differences at a glance

| Aspect | Official Tailscale extension | This project |
|---|---|---|
| Data source | local `tailscale` CLI (local daemon) | local `tscli` subprocess (Tailscale SaaS API) |
| Prerequisite | Tailscale for Mac / tailscale CLI available | tscli + Tailscale API key (or OAuth), independent of how you connect |
| Local connection control | up/down/exit-node/accept-dns | ❌ unreachable (owned by Surge or another connection manager) |
| Tailnet management | none (device viewing only) | ➕ ACL/DNS/keys/users/webhooks/device-approval/… |
| "Online" signal | local live state | API `connectedToControl` / `lastSeen`, minute-granular |
| Write safety | — | ➕ Write Protection (default ON, fail-closed) |
| First-run experience | raw CLI errors | ➕ guided setup checklist when tscli is missing/mis-pathed/unauthenticated (version baseline via Doctor) |
| Surge data-plane | — | ➕ opt-in local P2P/relay/latency badges (read-only) |

## Screenshots

**All Devices** — online state, OS, Tailscale IP, "this machine" marker, Copy IPv4/IPv6/MagicDNS/SSH/mosh row actions, Write Protection lock row, bulk cleanup:

![All Devices](media/devices.png)

![Access Keys](media/keys.png)

**Report Issue / Feedback** — privacy-safe diagnostic context you can copy into a GitHub issue/PR (nothing auto-uploaded):

![Report Issue / Feedback](media/report-issue.png)

**Widgets** — Tailnet Devices (online-first, per-peer path) and Tailscale Status:

![Widgets](media/widgets.png)

**Preferences** — binary paths, tailnet override, self-device binding, refresh cadence, Write Protection (default ON), debug and Surge opt-in:

![Preferences](media/preferences.png)

_Screenshots are mosaic-redacted over identifying parts only (device-name suffixes, middle IP octets, email local parts)._

## Getting started

Requirements: macOS + [Raycast](https://www.raycast.com/). The extension talks to the Tailscale SaaS API **only through the local [`tscli`](https://github.com/jaxxstorm/tscli) CLI** — it ships no network client of its own, so tscli must be installed and authenticated first. Everything below runs in your terminal.

### 1. Install tscli (≥ 0.12.0)

```bash
brew tap jaxxstorm/tap && brew install tscli
tscli version   # expect >= 0.12.0
```

Alternatives: `go install github.com/jaxxstorm/tscli@latest`, or release binaries — see the [tscli README](https://github.com/jaxxstorm/tscli). If tscli lives somewhere unusual, point the extension at it via the **tscli Path** preference (`~/` prefixes are not expanded — use an absolute path). Auto-discovery order without that preference: `$PATH` (`which tscli`) → `/opt/homebrew/bin` → `/usr/local/bin` → `~/.local/bin` → `~/go/bin`.

### 2. Configure credentials

```bash
tscli config setup
```

This writes `~/.tscli.yaml` (`api-key` + `tailnet`). Get an API key from the [Admin Console](https://login.tailscale.com/admin/settings/keys) (Access Control → API keys); OAuth clients need the matching per-feature scopes ([API-SCOPES.md](docs/API-SCOPES.md)).

> **Important — env vars set in your shell are invisible to Raycast.** GUI apps launch with the macOS launchd environment, not your shell profile, so a `TAILSCALE_API_KEY` exported in `~/.zshrc` will *not* reach the extension. Either use `tscli config setup` (recommended, works everywhere) or export it globally: `launchctl setenv TAILSCALE_API_KEY tskey-…` (lost after reboot; add a LaunchAgent if you want it persistent).

The extension **stores no credentials** — it fully reuses tscli's configuration and profiles ([ADR-0005](docs/adr/0005-credentials-and-tailnet-context.md)).

### 3. Verify in Raycast

- Run **Tailscale (tscli): All Devices** — your tailnet should appear.
- If anything is missing or misconfigured, the command shows a **guided setup checklist** instead of a raw error: install (copyable `brew` command), version, credentials — each with fix actions, plus **Re-detect** and **Run Doctor**.
- **Run Doctor** gives the full diagnostic view (binary, version, credentials, scopes, self-device resolution).

Write actions are blocked by **Write Protection** (default ON) until you turn it off per-session.

## Development

```bash
npm install
npm run icons      # regenerate assets/*.png (zero-dep writer)
npm run dev        # ray develop — hot-reload into local Raycast
npm run build      # ray build
npm run lint       # ray lint
npx tsc --noEmit   # type check
```

## For developers and AI agents

**Read [CLAUDE.md](CLAUDE.md) first** — it is the onboarding anchor: architecture, verified tscli/API behaviors ("Ground truth"), Raycast platform gotchas, and the deliberate non-goals. Everything needed to work on the project is there plus the docs it links; no chat history is required, so context survives switching tools/models or restarting a session.

Essentials:

- **Stack:** `@raycast/api` 2.17.1 + TypeScript, Node ≥ 22.22.2; the `ray build/develop/lint` toolchain. Command entries are `src/<name>.tsx`, widgets `src/widgets/<name>.tsx` (manifest `name` = file name).
- **Single data channel ([ADR-0003](docs/adr/0003-tscli-only-data-channel.md), hard rule):** every Tailscale read/write goes through `src/api/tscli.ts` (argv-array spawn of `tscli … -o json`, TTL cache + in-flight dedup, a unified `TscliError` model). Never call the Tailscale HTTP API directly — capability gaps are recorded in [COMPARISON.md](docs/COMPARISON.md) as ❌, not worked around. The Surge data-plane (`src/api/surge.ts`) is the only other spawn: read-only, opt-in, command-pinned ([ADR-0007](docs/adr/0007-surge-local-dataplane-channel.md)).
- **Write Protection (FR-C5, fail-closed):** every adapter write must `await assertWritable()` before spawning; default ON. Destructive operations additionally use `confirmAlert`.
- **Privacy:** never commit real identifiers (tailnet DNS name, account emails, device lists, tokens from live probes) — docs use placeholders. Never log credentials (`tscli --debug` dumps the Authorization header in plaintext).
- **Verification (no test framework):** `npx tsc --noEmit` + `npm run build` + `npm run lint`, plus read-only real-tailnet probes (`tscli … -o json`) and an esbuild-stub adapter smoke test (recipe in CLAUDE.md). Any PR that adds/removes/changes a command or its semantics updates COMPARISON.md in the same PR ([ADR-0006](docs/adr/0006-tracking-alignment-baseline.md)). GitHub Actions enforces this on every PR: `ci.yml` runs the typecheck/build/lint gate, and `pr-conventions.yml` checks the COMPARISON sync, committed secrets, and English-only docs/code.
- **Task runbooks:** tool-agnostic plain-Markdown procedures in [`runbooks/`](runbooks/README.md) (verify-adapter, cut-release, tscli-upgrade), usable by any AI tool or human. [`AGENTS.md`](AGENTS.md) is the cross-tool entry point.

## Documentation map

English is the default and normative documentation language. `README.zh-CN.md` is a Chinese translation kept for end users; AI/engineering-facing docs are English-only.

| Doc | Content |
|---|---|
| [CLAUDE.md](CLAUDE.md) | AI/engineer onboarding: architecture, commands, verified behaviors, platform gotchas |
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | goals/non-goals, functional & non-functional requirements, milestones, risks |
| [docs/COMPARISON.md](docs/COMPARISON.md) | **feature matrix**: official ↔ this project ↔ tscli, per-item status |
| [docs/API-SCOPES.md](docs/API-SCOPES.md) | required OAuth scope IDs per feature, current grant set, diagnosis rules |
| [docs/adr/](docs/adr/) | architecture decision records (7), index in the [ADR README](docs/adr/README.md) |
| [docs/upstream-issues.md](docs/upstream-issues.md) | drafted tscli upstream issue reports (verified gaps) |
| [CHANGELOG.md](CHANGELOG.md) | release history |
| [RELEASE.md](RELEASE.md) | SemVer versioning & release process (baseline `v1.0.0`) |
| [runbooks/](runbooks/README.md) | tool-agnostic task runbooks: verify-adapter, cut-release, tscli-upgrade |
| [AGENTS.md](AGENTS.md) | cross-tool AI entry point (points to CLAUDE.md + runbooks) |

## Baseline

Fixed baselines for comparison and tracking (updating a baseline requires updating the matrix and ADRs):

- Official extension: `raycast/extensions` commit `aac55db85d95e345886a7f5b331f9f36ff1fbcc3` (`extensions/tailscale`)
- tscli: `v0.12.0`
- Tailscale API: as wrapped by tscli

## Layout

```
tscli-raycast/
├── README.md / README.zh-CN.md / CHANGELOG.md
├── CLAUDE.md                 # AI/engineer onboarding anchor
├── docs/                     # REQUIREMENTS / COMPARISON / API-SCOPES / adr / upstream-issues
├── package.json              # single-extension manifest (name: "tscli", ADR-0002)
├── assets/                   # original icons (scripts/make-icons.mjs; no official art)
├── scripts/make-icons.mjs    # zero-dep PNG generator (npm run icons)
└── src/
    ├── <command>.tsx         # command entries (ray build convention: directly under src/)
    ├── widgets/              # widget entries (must be under src/widgets/)
    ├── api/
    │   ├── tscli.ts          # the single tscli adapter (spawn/JSON/cache/errors/tailnet context)
    │   └── surge.ts          # the only surge-cli channel (read-only, opt-in, ADR-0007)
    ├── components/           # shared views and forms
    ├── lib/                  # formatting, paths, helpers
    └── types.ts              # domain models (defensive normalize)
```

## Feedback & contributing

- **Report a bug / request a feature:** run the **Report Issue / Feedback** command in Raycast. It builds a *privacy-safe* diagnostic context (extension/tscli/Raycast/OS versions, Write Protection & Surge state, error kind + sanitized command) that you can copy straight into a GitHub issue. **Nothing is sent automatically**, and real identifiers (tailnet name, device IDs/names, IPs, emails, keys/tokens) are excluded. Every error view also has a "Report Issue / Feedback" action that captures the error context for you.
- **Raw logs:** the error view's "Copy Error" and doctor's "Copy All Diagnostics" give full local detail that *may* contain real identifiers — redact manually before pasting into a public issue. Never share API keys or tokens.
- **GitHub templates:** bug/feature issue forms and a PR template guide contributions; the PR checklist mirrors the project rules (update COMPARISON.md in the same PR, ADR for new decisions, `assertWritable` + `confirmAlert` for writes, single tscli channel, English docs, no real identifiers).

## License

Licensed under the **MIT License** — see [LICENSE](LICENSE). Copyright (c) 2026 Sky Jia.

You are free to use, copy, modify, merge, publish, distribute, sublicense, and sell copies of the software, provided you retain the copyright notice and this permission notice in all copies or substantial portions. The software is provided "as is", without warranty of any kind; the authors are not liable for any claim or damages arising from its use.

The extension's icons are original artwork generated by `scripts/make-icons.mjs` — no official Tailscale or Raycast art assets are used. The manifest name `tscli` and title "Tailscale (tscli)" are chosen to avoid confusion with the official extension. "Tailscale" is a trademark of Tailscale Inc.; this project is an independent community extension, not affiliated with or endorsed by Tailscale Inc. or Raycast.
