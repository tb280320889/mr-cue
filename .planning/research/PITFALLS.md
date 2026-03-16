# Domain Pitfalls

**Domain:** Browser extension prompt launcher (`ChatGPT` / `Gemini` / `Claude`)
**Researched:** 2026-03-13
**Confidence:** HIGH (Chrome extension platform + policy constraints), MEDIUM (ecosystem failure patterns)

## Critical Pitfalls

### Pitfall 1: `Official` update path overwrites `My Copy`

**What goes wrong:**
Official prompt updates accidentally mutate or replace user-edited `My Copy`, breaking asset ownership guarantees.

**Why it happens:**
Teams model prompt identity with a single key (`id`) and forget to separate `version` ownership boundaries (`official` vs `my_copy`) in storage and migration logic.

**How to avoid:**
- Freeze a non-negotiable invariant in spec and code: `My Copy` is writeable only by user actions.
- Store `Official` and `My Copy` as distinct records (not an in-place flag toggle).
- Add migration and update tests: official update must never change `My Copy` body/trigger/aliases.
- Add runtime write guards that reject non-user writes to `My Copy`.

**Warning signs:**
- Update/migration code uses `upsert by id` without version partitioning.
- No acceptance test for “official refresh leaves `My Copy` unchanged”.
- Bug reports like “my custom prompt changed after update”.

**Phase to address:**
`Phase 0` (rule freeze), `Phase 1` (schema design), `Phase 3` (asset behavior tests), `Phase 7` (regression monitoring)

---

### Pitfall 2: Trigger collision handling evolves into hidden priority engine

**What goes wrong:**
Same trigger resolves unpredictably across packs/languages/aliases, causing wrong prompt injection and broken muscle memory.

**Why it happens:**
Projects try to “smartly auto-resolve” collisions instead of enforcing explicit user correction.

**How to avoid:**
- Keep trigger rules minimal (per charter): conflict = explicit prompt to modify.
- Enforce one primary trigger + limited aliases per prompt.
- Validate conflicts on every save/import and block ambiguous states.
- Keep resolution deterministic and explainable in UI.

**Warning signs:**
- New fields like `priority`, `weight`, `fallbackOrder` appear.
- Increasing bug reports: “it launched the wrong prompt”.
- Different behavior between popup launch and inline slash launch.

**Phase to address:**
`Phase 0` (rule boundary), `Phase 1` (asset constraints), `Phase 3` (conflict UX + validation)

---

### Pitfall 3: DOM-coupled injection without site adapter boundaries

**What goes wrong:**
Injection works on one snapshot of each LLM site but breaks quickly when UI changes.

**Why it happens:**
Selectors and injection behavior are hardcoded directly in feature logic instead of isolated per-site adapters.

**How to avoid:**
- Build per-site adapter contracts in `M2` (locate composer, focus, insert, submit capability).
- Keep multiple selector fallbacks + capability checks per site.
- Centralize selector ownership and add adapter contract tests for each site.
- Add graceful fallback UX when injection target is unavailable.

**Warning signs:**
- Repeated selector strings scattered across files.
- Fixes require touching unrelated launch logic.
- “Works on ChatGPT but not Gemini/Claude” churn after minor UI updates.

**Phase to address:**
`Phase 2` (architecture), `Phase 4` (multi-site hardening), `Phase 7` (drift fixes)

---

### Pitfall 4: Wrong injection timing and event model

**What goes wrong:**
Text appears in the editor but host app does not recognize it (or inserts into wrong element/frame), so submit/state logic fails.

**Why it happens:**
Using fixed delays and raw `element.value = ...` writes without site-specific input/change/composition events.

**How to avoid:**
- Prefer lifecycle-aware injection (`document_idle` + readiness checks) over arbitrary timeouts.
- Validate active target before insert; reject if focus context is unsafe.
- Dispatch the host-expected events after insertion.
- Implement retry with bounded backoff and explicit failure state.

**Warning signs:**
- Flaky “sometimes inserts, sometimes not”.
- Many chained `setTimeout` calls in injection code.
- Manual paste works, extension inject does not trigger host UI state.

**Phase to address:**
`M2` (injection baseline), `M4` (site compatibility stabilization)

---

### Pitfall 5: Treating MV3 service worker as always alive

**What goes wrong:**
State disappears after idle shutdown; pending flows fail because globals are lost between events.

**Why it happens:**
MV2-era assumptions: background process is persistent and in-memory cache is reliable.

**How to avoid:**
- Persist canonical state in `chrome.storage` (not service-worker globals).
- Use async preload-before-handle pattern for event handlers.
- Make message handlers idempotent and restart-safe.
- Keep worker logic minimal and stateless where possible.

**Warning signs:**
- Features only work immediately after extension reload.
- Null/undefined cache errors after idle periods.
- Event handlers depend on module-level mutable state.

**Phase to address:**
`M2` (runtime architecture), `M3` (stability tests)

---

### Pitfall 6: Over-broad permissions that damage trust and updates

**What goes wrong:**
Install conversion drops due to scary permission warnings; updates adding new warnings disable extension until user re-accepts.

**Why it happens:**
Teams request broad host/API access early (`<all_urls>`, expansive host permissions) for development convenience.

**How to avoid:**
- Use least-privilege by default; map each permission to one user-facing capability.
- Prefer `activeTab` for user-invoked injection paths.
- Use optional permissions/optional host permissions where feasible.
- Add release gate: permission diff review before every store submission.

**Warning signs:**
- Manifest permissions grow without a linked feature rationale.
- Review feedback/questions around unnecessary access.
- Users report extension disabled after update.

**Phase to address:**
`M2` (permission model), `M5` (release prep audit), `M6` (store submission gate)

---

### Pitfall 7: Wrong storage tier for prompt assets and backups

**What goes wrong:**
Prompt bodies, backups, or frequent edits hit storage quotas/throttling, causing silent data loss or failed writes.

**Why it happens:**
Everything is put in `storage.sync` to “get sync for free” despite strict quotas and write limits.

**How to avoid:**
- Use `storage.local` for prompt assets and backup blobs.
- Keep `storage.sync` for tiny preferences only (e.g., selected pack/last used).
- Add explicit error handling for quota/write-limit failures.
- Debounce writes and batch updates.

**Warning signs:**
- `runtime.lastError` quota/write-limit failures in logs.
- Frequent per-keystroke writes.
- Imported assets disappear or partially save.

**Phase to address:**
`Phase 3` (data layer implementation), `Phase 4` (reliability hardening)

---

### Pitfall 8: Import/export without schema versioning and conflict rules

**What goes wrong:**
Backup restore breaks across versions, or merges corrupt prompt ownership/trigger uniqueness.

**Why it happens:**
Import/export is treated as raw JSON dump/restore without migration or validation pipeline.

**How to avoid:**
- Include `schemaVersion`, export timestamp, and extension version in backup payload.
- Build dry-run import validator (schema, trigger conflicts, duplicate IDs, language completeness).
- Define deterministic merge policy: `Official` immutable; `My Copy` merged by stable identity.
- Add rollback path on import failure (transaction-like restore).

**Warning signs:**
- Import accepts malformed payloads without preview/report.
- No backward-compat tests using old backups.
- Restore success rate depends on extension version parity.

**Phase to address:**
`Phase 3` (feature implementation), `Phase 4` (migration and compatibility tests), `Phase 7` (ongoing schema evolution)

---

### Pitfall 9: Language variants drift into separate identities

**What goes wrong:**
`zh-CN` and `en` variants behave like different prompts (different IDs/defaults/triggers), fragmenting user assets.

**Why it happens:**
Language is modeled as independent prompt records without a shared canonical identity.

**How to avoid:**
- Keep one stable prompt identity with language variants attached.
- Enforce language completeness checks for launch-critical packs.
- Keep trigger semantics consistent unless explicitly localized by rule.
- Validate export/import preserves cross-language linkage.

**Warning signs:**
- Duplicated “same prompt” entries per language in UI.
- Missing sibling locale record for the same prompt concept.
- Different default version selected per locale unexpectedly.

**Phase to address:**
`M1` (asset modeling), `M3` (asset page UX), `M4` (cross-site/cross-locale regression)

---

### Pitfall 10: Remote logic execution triggers MV3 policy rejection

**What goes wrong:**
Store review rejects extension because behavior depends on remotely executed code/commands.

**Why it happens:**
Teams try to ship rapid behavior changes via fetched JS, eval-like execution, or remote “rule interpreters”.

**How to avoid:**
- Keep functional logic fully packaged in extension code.
- Remote fetches must be data-only (prompt content/config), never executable logic.
- Ban `eval`/string execution patterns and enforce via lint/static checks.
- Add pre-submit policy audit checklist tied to MV3 requirements.

**Warning signs:**
- Code paths that execute fetched strings or command DSL as logic.
- Reviewer cannot infer full behavior from submitted package.
- “Hotfix behavior from server” process bypasses release pipeline.

**Phase to address:**
`M2` (architecture boundary), `M5` (policy compliance prep), `M6` (store submission)

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hardcode all site selectors directly in feature code | Fast MVP | Multi-site breakage and costly hotfixes | Only for throwaway spike code before `M2` architecture freeze |
| Store all prompt data in `storage.sync` | Easy cross-device demo | Quota/write failures, partial saves | Never for full prompt bodies/backups |
| Resolve trigger conflicts automatically with hidden priority | Fewer conflict dialogs | Unpredictable launches, trust loss | Never (conflicts should be explicit) |
| Skip backup schema versioning | Faster first export/import | Restore failures after schema changes | Never beyond local prototype |

## Integration Gotchas

Common mistakes when connecting extension layers and external environments.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Content script ↔ host editor | Assume raw value set is enough | Use site adapter: target detection + event dispatch + verification |
| Service worker ↔ storage | Rely on in-memory globals | Persist canonical state; preload before handling events |
| Permission model ↔ launch UX | Request broad hosts up front | Use least privilege + `activeTab` + optional host permissions |
| Chrome Web Store review ↔ release process | Treat policy review as final-day task | Add policy checks in `M5` before packaging |

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Re-scan full DOM with many observers | CPU spikes on long chat pages | Scope observers to composer subtree, throttle updates | Multi-hour chat sessions / SPA route churn |
| Trigger matching against full asset set on every keystroke | Typing lag in input box | Pre-index triggers and alias maps in memory | Dozens of prompts + high-frequency typing |
| Persist every edit immediately | Write-throttle errors, sluggish asset page | Debounce writes and batch operations | Rapid edits/imports in `storage.sync` especially |

## Security Mistakes

Domain-specific security issues beyond generic web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Rendering prompt preview/import content as unsanitized HTML | XSS in extension UI contexts | Sanitize/escape previews; treat imported content as untrusted |
| Broad host permissions without necessity | Larger blast radius if compromised | Minimize host scope and permission surface |
| Executing remote command/config as logic | Store rejection, potential abuse path | Keep logic packaged; remote payloads data-only |
| Storing sensitive prompt data in page-shared storage contexts | Data leakage to site/page scripts | Use `chrome.storage` with proper access boundaries |

## UX Pitfalls

Common user experience mistakes in prompt launcher extensions.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| `Official` and `My Copy` states are visually ambiguous | Users fear edits will be lost or overwritten | Clear ownership badges + immutable official affordance |
| Trigger conflict feedback is late (at launch time) | Users lose confidence due to random behavior | Validate and block conflicts at edit/save/import time |
| First-run offers too many packs/options | Users fail “10-second understand, 1-minute success” goal | Ship minimal curated defaults (Lite-first) |
| Failed injection has no recovery guidance | User assumes extension is broken | Show actionable fallback (“refocus input”, “retry”, “open asset picker”) |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **`My Copy` protection:** Official update path never mutates user-owned records.
- [ ] **Trigger reliability:** Save/import path blocks all ambiguous trigger collisions.
- [ ] **Multi-site resilience:** `ChatGPT` / `Gemini` / `Claude` all pass adapter contract tests.
- [ ] **MV3 resilience:** Core actions still work after service worker idle restart.
- [ ] **Permission safety:** Manifest permission diff reviewed for warning/disable impact.
- [ ] **Backup durability:** Import/export validated across at least one older schema version.

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| `My Copy` overwrite | HIGH | Stop rollout; restore from auto-backup snapshot; add write guard + migration patch; publish incident note |
| Trigger ambiguity in production | MEDIUM | Ship deterministic conflict detector; mark ambiguous triggers invalid; prompt user remap wizard |
| Site injection broken after host UI update | MEDIUM | Toggle per-site safe fallback mode; patch adapter selectors/events; ship hotfix release |
| Import corruption from schema drift | HIGH | Add migration tool and dry-run validator; isolate bad records; allow user partial recovery report |
| Permission-related extension disable after update | MEDIUM | Roll back permission increase; re-stage with optional permissions + in-product rationale |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| `My Copy` overwrite risk | `Phase 0`, `Phase 1`, `Phase 3` | Automated test: official refresh leaves all `my_copy` fields unchanged |
| Trigger priority complexity | `Phase 0`, `Phase 1`, `Phase 3` | Save/import fails on conflicts; no hidden priority fields in schema |
| DOM-coupled injection fragility | `Phase 2`, `Phase 4` | Per-site adapter tests pass for composer locate/insert/focus |
| Timing/event model mismatch | `Phase 2`, `Phase 4` | Integration tests validate insert recognized by host submit flow |
| MV3 worker lifecycle failures | `Phase 2`, `Phase 3` | Post-idle restart smoke test passes without manual reload |
| Permission overreach | `Phase 2`, `Phase 5`, `Phase 6` | Permission diff checklist approved before release tag |
| Storage quota misuse | `Phase 3`, `Phase 4` | Load test shows no quota/write-limit errors under edit/import scenarios |
| Import/export schema drift | `Phase 3`, `Phase 4`, `Phase 7` | Backward compatibility test imports previous-version backup successfully |
| Language identity drift | `Phase 1`, `Phase 3` | Locale variants share canonical prompt identity in storage and UI |
| Remote logic policy violation | `Phase 2`, `Phase 5`, `Phase 6` | Static scan confirms no remote code execution/eval paths |

## Sources

- Internal baseline: `docs/local-AIDP/README.md`, `docs/local-AIDP/core/05-范围与边界.md`, `docs/local-AIDP/core/06-业务规则与关键对象.md`, `docs/local-AIDP/core/10-验收标准.md`, `.planning/PROJECT.md` (HIGH)
- Chrome Extensions: Service worker lifecycle (HIGH) — https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle
- Chrome Extensions: Content scripts (HIGH) — https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
- Chrome Extensions: Declare permissions (HIGH) — https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions
- Chrome Extensions: `activeTab` permission (HIGH) — https://developer.chrome.com/docs/extensions/develop/concepts/activeTab
- Chrome Extensions: Permission warning guidelines (HIGH) — https://developer.chrome.com/docs/extensions/develop/concepts/permission-warnings
- Chrome Extensions API: `chrome.storage` quotas and limits (HIGH) — https://developer.chrome.com/docs/extensions/reference/api/storage
- Chrome Web Store policy: Additional MV3 requirements (HIGH) — https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements

---
*Pitfalls research for: Browser extension prompt launcher*
*Researched: 2026-03-13*
