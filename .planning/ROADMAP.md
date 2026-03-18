# v1 Roadmap: Prompt Launcher

**Defined:** 2026-03-13  
**Source of truth:** `.planning/REQUIREMENTS.md` v1 requirements only

## Milestone & TRD Scope

- Current milestone context: `Phase 0` planning baseline (roadmap and traceability ready)
- TRD scope for this roadmap: v1 requirement set (`LAUN-*`, `ASST-*`, `OWNR-*`, `TRIG-*`, `BKUP-*`, `LANG-*`)

## Goal

Deliver a lightweight, reliable launcher flow for ChatGPT / Gemini / Claude where users can quickly inject high-quality prompts and safely own long-term prompt assets (`My Copy` never auto-overwritten).

## Scope

- Trigger/shortcut launch and injection loop on target sites
- Prompt asset browsing, preview, CRUD, and search
- Ownership/version behavior (`Official` + auto `My Copy`)
- Trigger and alias management with conflict blocking
- Local backup import/export with schema validation
- Bilingual official prompt support (`zh-CN`, `en`) with shared identity

## Non-Goals

- Heavy prompt management platform
- Team collaboration, account system, cloud sync in v1
- Complex variable/template engine
- Complex version tree/permission systems
- Site expansion beyond ChatGPT/Gemini/Claude in v1

## Phases (Derived Directly from v1 Requirement Groups)

| Phase | Derived from Requirements Group | Requirement IDs |
|------|----------------------------------|-----------------|
| Phase 01: Launch & Injection | Launch & Injection | LAUN-01, LAUN-02, LAUN-03 |
| Phase 02: Prompt Assets | Prompt Assets | ASST-01, ASST-02, ASST-03, ASST-04 |
| Phase 03: Ownership & Versioning | Ownership & Versioning | OWNR-01, OWNR-02, OWNR-03, OWNR-04 |
| Phase 04: Trigger Management | Trigger Management | TRIG-01, TRIG-02, TRIG-03 |
| Phase 05: Backup & Recovery | Backup & Recovery | BKUP-01, BKUP-02, BKUP-03 |
| Phase 06: Language Support | Language Support | LANG-01, LANG-02, LANG-03 |

## Phase Success Criteria (Observable User Behaviors)

### Phase 01: Launch & Injection

- User opens launcher via configured trigger or shortcut on ChatGPT, Gemini, and Claude pages.
- User injects selected prompt into active input area with one action.
- User sees clear injection failure feedback and retries without losing selected prompt.

### Phase 02: Prompt Assets

**Goal:** Deliver a dedicated Prompt Assets workspace where users can browse official prompts by Pack/Level, preview full content, manage personal prompts locally, and search across both official and personal assets without crossing into ownership/versioning scope.

- **Plans:** 5/5 plans complete

Plans:
- [x] 02-01-PLAN.md — Establish the prompt asset schema, local storage boundary, and options-page shell
- [x] 02-02-PLAN.md — Build official prompt catalog browsing and full preview components
- [x] 02-03-PLAN.md — Add personal prompt CRUD modules and cross-source search logic
- [x] 02-04-PLAN.md — Integrate the Prompt Assets page and verify the end-to-end user flows
- [ ] 02-05-PLAN.md — Close the orphaned official grouping path by wiring the shared selector/component into the real options workspace

- User browses official prompts grouped by `Pack` and `Level` (`Lite`, `Full`, `Pro`).
- User previews full prompt content before injection.
- User creates, edits, and deletes personal prompts from the asset page.
- User searches personal and official prompts by title, trigger, and tags.

### Phase 03: Ownership & Versioning

- User receives automatic `My Copy` on first edit of an official prompt.
- User receives automatic `My Copy` on first official trigger modification.
- User observes `My Copy` remains unchanged after official prompt updates.
- User sets default launch version (`Official` or `My Copy`) per prompt.

### Phase 04: Trigger Management

**Goal:** Deliver trigger management in the options workspace so users can safely maintain one primary trigger plus a small alias set per prompt with immediate persistence and deterministic conflict blocking.

- **Plans:** 2/2 plans complete

Plans:
- [ ] 04-01-PLAN.md — Implement trigger rules, global conflict detection, and command-layer save blocking
- [ ] 04-02-PLAN.md — Integrate on-blur trigger/alias editing UX with conflict guidance and E2E coverage

- User sets one primary trigger per prompt and sees saved value persist.
- User sets a small alias list per prompt and sees aliases persist.
- User is blocked from saving conflicting trigger/alias and sees resolution guidance.

### Phase 05: Backup & Recovery

**Goal:** Deliver a local-first backup and recovery flow in the options workspace so users can export personal prompt assets with explicit schema versioning, restore from valid backup files atomically, and receive actionable validation errors before any write.

- **Plans:** 2/2 plans complete

Plans:
- [ ] 05-01-PLAN.md — Build backup domain contracts for JSON export schema, dry-run validation, and atomic restore commit
- [ ] 05-02-PLAN.md — Integrate backup export/import UX in options and lock success/failure flows with E2E

- User exports personal prompt assets to a local backup file containing schema version.
- User imports a valid backup file and recovers personal prompt assets.
- User gets validation errors for malformed/incompatible backup files before import.

### Phase 06: Language Support

**Goal:** Deliver bilingual official prompt support (`zh-CN` + `en`) with single-identity language variants, synchronized options/launcher language behavior, and non-blocking English fallback when a variant is missing.

- **Plans:** 3 plans

Plans:
- [ ] 06-01-PLAN.md — Build bilingual official catalog identity contracts, language resolution, and preference storage foundations
- [ ] 06-02-PLAN.md — Integrate single-identity language switching and preview fallback behavior in options workspace
- [ ] 06-03-PLAN.md — Wire launcher/content runtime language injection path and lock end-to-end bilingual flows

- User uses official prompts in `zh-CN`.
- User uses official prompts in `en`.
- User sees both language variants tied to the same prompt identity.

## Acceptance

- Each v1 requirement maps to exactly one phase.
- Every phase has 2–5 observable user behavior success criteria.
- Traceability table in `.planning/REQUIREMENTS.md` is fully populated.
- Coverage validation shows 100% mapped and 0 unmapped v1 requirements.

## Risks

- Site DOM changes can break launch/injection reliability.
- Ownership logic regressions could accidentally overwrite `My Copy`.
- Import files with conflicts or invalid schema can corrupt user expectations.

## Rollback / Degradation

- If site injection breaks, temporarily degrade by disabling affected site adapter and show explicit unsupported-state feedback.
- If ownership safety check fails, block write path and preserve existing `My Copy` data as read-only until fixed.
- If backup import validation fails, cancel import atomically and keep current local assets unchanged.

## Coverage Validation

- v1 requirements total: **20**
- Mapped exactly once: **20**
- Unmapped: **0**
- Duplicate mappings: **0**
- Coverage: **100%**

## Plan Execution Progress

| Phase | Plans | Summaries | Status |
|------|-------|-----------|--------|
| 01-launch-injection | 3 | 3 | Complete (2026-03-13) |
| 02-prompt-assets | 5 | 5 | Complete (2026-03-16) |
| 03-ownership-versioning | 3 | 3 | Complete (2026-03-17) |

---
*Roadmap created: 2026-03-13*
