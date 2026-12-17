# Store listing & submission copy

Ready-to-use metadata for the Raycast Store listing and the submission PR
([raycast/extensions#35425](https://github.com/raycast/extensions/pull/35425)).
Screenshots in this directory are **privacy-redacted** (placeholder device names,
`100.64.0.x` IPs, `user@example.com`); no real tailnet/device/IP/email/token appears.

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
> Manage Tailscale from the API side via tscli: list tailnet devices and copy IPs, browse services and exit nodes, switch tailnets, run doctor. Works when the local tailscale CLI is unavailable (e.g. Surge-managed connections).

## Feature highlights (long description)

- **Devices at a glance** — online/offline, OS, Tailscale IPv4/IPv6, MagicDNS copy; per-peer P2P/relay path + latency when the optional Surge data-plane is enabled.
- **Tailnet management** — DNS (MagicDNS/nameservers/search/split), auth keys, policy/ACL view + edit, settings, contacts, users, webhooks, OAuth apps.
- **Safe by default** — Write Protection (fail-closed, default ON) gates every write; destructive ops require confirmation; bulk device cleanup uses dry-run preview + typed confirmation.
- **Works without the tailscale CLI** — sources everything from the Tailscale SaaS API via the local `tscli` CLI; ideal for Surge-managed tunnels.
- **Menu bar + widgets** — status and device widgets; adjustable background refresh.
- **Built-in feedback** — `report-issue` builds a privacy-safe diagnostic context to copy into a GitHub issue/PR; nothing is uploaded automatically.

## Screenshot captions

| File | Caption |
|---|---|
| `screenshot-devices.png` | All Devices: online state, OS, Tailscale IP, Write Protection lock row and bulk cleanup. (redacted) |
| `screenshot-report-issue.png` | Report Issue / Feedback: privacy-safe diagnostic context, copy-only. (redacted) |
| `screenshot-widgets.png` | Widgets: Tailnet Devices (online-first, per-peer path) + Tailscale Status. (redacted) |
| `screenshot-preferences.png` | Preferences: binary paths, tailnet override, self-device binding, refresh cadence, Write Protection / debug / Surge toggles. (redacted) |

## PR description template (paste into #35425)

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
[attach store/screenshot-devices.png, store/screenshot-report-issue.png, store/screenshot-widgets.png, store/screenshot-preferences.png]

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
- Icons are original (`scripts/make-icons.mjs`); no official art assets.
