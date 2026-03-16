# Project Research Summary

**Project:** Prompt Launcher
**Domain:** Lightweight prompt launcher browser extension (ChatGPT / Gemini / Claude)
**Researched:** 2026-03-13
**Confidence:** HIGH

## Executive Summary

This project is a local-first browser extension product in the “prompt launcher” category, where users expect fast trigger-to-injection workflows, reliable personal prompt management, and consistent behavior across major LLM web apps. Research shows mature implementations converge on a minimal but robust architecture: MV3 extension boundaries, background orchestration, isolated site adapters, and strict ownership rules for user-edited assets.

The recommended approach is `WXT + Svelte + TypeScript` on Manifest V3, with `@wxt-dev/storage` and schema-validated data flows. Feature scope should prioritize the core loop: launch/inject, CRUD, trigger conflict prevention, import/export, and the `Official` + `My Copy` non-overwrite model. This keeps the MVP aligned with the product charter (lightweight launcher, not a heavy prompt platform) while still preserving future scaling paths.

The main risks are ownership regression (`My Copy` overwritten), multi-site DOM fragility, MV3 worker lifecycle assumptions, and permission/sync misuse. Mitigation is explicit in architecture and roadmap sequencing: freeze invariants early, centralize rules in background/core, isolate adapters per site, enforce schema/version checks for backups, and gate releases with permission/policy audits.

## Key Findings

### Recommended Stack

From `.planning/research/STACK.md`, the stack is high-confidence and current for 2025/2026 extension development. It emphasizes small runtime footprint, type-safe domain logic, and fast iteration. It also matches repo constraints (`Bun-first`) and avoids common compatibility pitfalls by staying within WXT-supported ranges.

The stack recommendation is intentionally minimal at launch: use typed storage and lightweight search first, then introduce heavier persistence (Dexie) only when prompt volume and query patterns justify it.

**Core technologies:**
- `Manifest V3`: extension platform baseline — required modern model with service workers and stricter security.
- `WXT 0.20.18`: framework/build/runtime — best-fit DX for MV3 entrypoints, packaging, and extension ergonomics.
- `Svelte 5`: popup/options UI — lightweight runtime and simple state model for fast launcher UX.
- `TypeScript 5.9`: schema/adapters/contracts — prevents drift across storage, messaging, and multi-site behavior.
- `@wxt-dev/storage`: storage abstraction — cleaner typed persistence than ad hoc `chrome.storage` wrappers.
- `Zod + Fuse.js`: validation + search — safe import/migration paths and fast local prompt retrieval.

### Expected Features

From `.planning/research/FEATURES.md`, launch success depends on getting table-stakes right before adding platform-like features. The differentiator is not prompt quantity; it is trust and reliability: protected ownership (`Official` vs `My Copy`), deterministic trigger behavior, and consistent injection across the core three sites.

**Must have (table stakes):**
- Multi-site trigger-to-injection flow (`ChatGPT`, `Gemini`, `Claude`) — users expect model switching without workflow breakage.
- Trigger/shortcut launcher with conflict blocking — core speed promise fails without deterministic trigger behavior.
- Prompt library CRUD + lightweight organization/search — required once prompt count grows beyond a handful.
- Import/export backups with schema versioning — baseline user ownership and recovery guarantee.
- `Official` read-only + auto-generated `My Copy` — protects user edits from official updates.

**Should have (competitive):**
- `Pack × Level` curation (`Lite/Full/Pro`) — reduces cognitive load versus large undifferentiated catalogs.
- Bilingual parity by shared prompt identity (`zh-CN` + `en`) — targeted accessibility without broad localization cost.
- Quality gate for official prompts — maintains high-frequency, low-overlap content quality over time.

**Defer (v2+):**
- Cloud sync/account system and team collaboration — high scope/compliance overhead and conflicts with local-first MVP.
- Advanced variable engine (conditions/loops/forms) — high complexity and mainstream UX burden.
- Public marketplace/community feed — moderation and abuse surface too large for P0/P1 goals.

### Architecture Approach

From `.planning/research/ARCHITECTURE.md`, use background-orchestrated application services with strict runtime boundaries: UI and commands send typed intents, background resolves domain/storage rules, and content scripts execute site-specific injection only. Keep official assets immutable in-repo, merge with user state at read time, and enforce copy-on-first-edit for ownership safety.

**Major components:**
1. `Background Service Worker` — command routing, prompt resolution, conflict checks, storage orchestration, tab dispatch.
2. `Prompt Domain Service` — `Pack × Level × Version` rules, `My Copy` generation, trigger normalization/validation.
3. `Site Adapter Registry + Injection Engine` — per-site editor detection, insertion/event dispatch, retries/fallbacks.
4. `Storage + Backup Repositories` — schema-versioned persistence, migrations, import/export validation.

### Critical Pitfalls

From `.planning/research/PITFALLS.md`, these are the highest-impact failure modes for roadmap planning:

1. **`My Copy` overwrite during official updates** — separate `official` and `my_copy` records, add write guards, and test update invariants.
2. **Trigger conflicts hidden behind priority heuristics** — block ambiguous save/import states and require explicit user renaming.
3. **DOM-coupled injection logic scattered in feature code** — isolate selectors/events in per-site adapters behind one contract.
4. **MV3 service worker treated as always alive** — persist canonical state in storage, rebuild cache on wake, keep handlers idempotent.
5. **Over-broad permissions and sync misuse** — least-privilege permissions and `storage.local` for prompt bodies/backups.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Domain Contract & Ownership Guardrails (M0-M1)
**Rationale:** Data invariants and boundaries must be frozen before UI/runtime implementation to avoid expensive rework.
**Delivers:** `Prompt Schema v1`, version semantics (`official`/`my_copy`), trigger constraints, language identity rules.
**Addresses:** `Official` + `My Copy`, trigger conflict policy, bilingual shared identity.
**Avoids:** Ownership overwrite and hidden-priority trigger anti-patterns.

### Phase 2: Core Runtime & Single-Site Injection Baseline (M2)
**Rationale:** Prove end-to-end launch reliability early with one adapter before scaling to all sites.
**Delivers:** Typed background router, command/message contracts, one-site adapter + injection fallback model.
**Uses:** `WXT`, `TypeScript`, MV3 messaging/service worker model.
**Implements:** Background orchestration and adapter strategy pattern.

### Phase 3: Asset Workflow & Data Safety (M3)
**Rationale:** Once launch works, ownership and day-2 operations determine user trust and retention.
**Delivers:** Asset page CRUD, auto-`My Copy` generation, trigger conflict UX, import/export with schema validation.
**Uses:** `@wxt-dev/storage`, `Zod`, Svelte options UI.
**Implements:** Storage repository + backup service + conflict validator.

### Phase 4: Multi-Site Hardening & Reliability (M4)
**Rationale:** Expand from proven baseline to ChatGPT/Gemini/Claude parity with controlled blast radius.
**Delivers:** Three-site adapter coverage, fallback hardening, compatibility tests across target flows.
**Uses:** Adapter registry and contract tests.
**Implements:** Site execution resilience and deterministic failure handling.

### Phase 5: Release Compliance & Distribution Gates (M5-M6)
**Rationale:** Store policy and permission mistakes can block launches even when product logic is correct.
**Delivers:** Permission diff gate, MV3 policy checklist, packaging/release QA.
**Uses:** Least-privilege permission model and release audit process.
**Implements:** Submission safety controls.

### Phase 6: Operations, Regression Monitoring & Evolution (MX)
**Rationale:** DOM drift and schema evolution are continuous; ongoing controls prevent regression loops.
**Delivers:** Adapter drift regression checks, backup compatibility tests, incident recovery playbooks.
**Uses:** Existing test harness and versioned schema discipline.
**Implements:** Sustainable maintenance pipeline.

### Phase Ordering Rationale

- Schema and ownership invariants precede UI/features because most downstream components depend on them.
- Background orchestration and one-site adapter proof reduce uncertainty before multi-site scale-out.
- Data safety features (import/export, conflict checks) are sequenced before broader hardening to protect user assets early.
- Compliance gates are placed pre-release to prevent policy/permission surprises from blocking distribution.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2:** Site-specific editor/event contracts need targeted spike tests per host app version.
- **Phase 4:** Cross-site parity and fallback behavior need ongoing DOM-change tracking and regression datasets.
- **Phase 5:** Chrome Web Store policy interpretation should be re-validated near submission date.

Phases with standard patterns (skip research-phase):
- **Phase 1:** Schema/version ownership modeling is well defined by current project docs and extension best practices.
- **Phase 3:** Local storage + validated import/export follows established MV3 patterns.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Versions and compatibility verified against official docs/registries. |
| Features | MEDIUM | Strong market signal, but final prioritization still depends on target-user validation. |
| Architecture | HIGH | Matches stable MV3 + WXT patterns and current project constraints. |
| Pitfalls | HIGH | Consistent with platform constraints and repeated extension failure modes. |

**Overall confidence:** HIGH

### Gaps to Address

- **Adapter drift frequency baseline:** Establish monitoring cadence and test matrix during M4 hardening.
- **Storage growth threshold for Dexie adoption:** Instrument usage/size and define concrete switch criteria.
- **Placeholder scope boundaries:** Validate when simple `{{variable}}` is insufficient before considering advanced templating.
- **Cloud/team demand signal:** Validate post-MVP retention before opening v2 collaboration roadmap.

## Sources

### Primary (HIGH confidence)
- Chrome Extensions official docs — MV3 service workers, content scripts, messaging, storage, permissions.
- WXT official docs (`wxt.dev`) — entrypoints, storage, messaging, framework guidance.
- Project internal baselines — `docs/local-AIDP/README.md`, `docs/local-AIDP/core/01-项目总览.md`, `docs/local-AIDP/core/05-范围与边界.md`, `docs/local-AIDP/core/06-业务规则与关键对象.md`, `docs/local-AIDP/core/10-验收标准.md`.
- npm registries for pinned stack versions — `wxt`, `@wxt-dev/module-svelte`, `svelte`, `typescript`, `@wxt-dev/storage`, `vitest`, `@playwright/test`.

### Secondary (MEDIUM confidence)
- Chrome Web Store listings and vendor feature pages (`AIPRM`, `AI Prompt Genius`, `PromptStorm`, `WebChatGPT`, `XXL Prompt Manager`) for feature expectation and competitive pattern signals.

### Tertiary (LOW confidence)
- None required for core decisions in this research cycle.

---
*Research completed: 2026-03-13*
*Ready for roadmap: yes*
