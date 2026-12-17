<!-- Thanks for contributing! Read CLAUDE.md first — it is the onboarding anchor. Keep docs/comments English (normative). -->

## Summary

<!-- What does this PR change and why? Link the related issue. -->

Closes #

## Type

- [ ] feat (new capability)
- [ ] fix (bug fix)
- [ ] docs (documentation only)
- [ ] chore / refactor (no behavior change)

## Project checklist

- [ ] `npx tsc --noEmit`, `npm run build`, and `npm run lint` all pass (lint baseline: 0 errors).
- [ ] **COMPARISON.md updated in this same PR** if any command was added/removed/changed or its semantics changed (ADR-0006 / NFR-7).
- [ ] New architectural decision recorded as a **new numbered ADR** (never rewrite an existing decision).
- [ ] Every new adapter write function calls `await assertWritable("<op>")` before spawning (FR-C5, fail-closed); destructive ops use `confirmAlert` (FR-C3).
- [ ] All Tailscale access goes through `src/api/tscli.ts`; no direct HTTP calls (ADR-0003). Surge access stays read-only/opt-in in `src/api/surge.ts` (ADR-0007).
- [ ] Docs/comments are English; no redundant iteration-history narration (see CLAUDE.md "Documentation & comment principles").

## Privacy confirmation

- [ ] **No real identifiers committed** — tailnet DNS name, account emails, device lists, IPs, keys/tokens from live probes. Docs use placeholders (`<your-tailnet>.ts.net`, `<user-relay-email>`).
- [ ] No credentials logged (`tscli --debug` dumps the Authorization header — never enable it in a way that logs credentials).
- [ ] Surge raw output (real FQDNs/node IDs/endpoints) is memory-only, never logged or committed.

## Notes for reviewers

<!-- Anything tricky, trade-offs, or follow-ups. -->
