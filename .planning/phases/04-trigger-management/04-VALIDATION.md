---
phase: 04
slug: trigger-management
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-18
---

# Phase 04 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest + Playwright |
| **Config file** | `apps/extension/vitest.config.ts` (若存在) / Playwright 默认配置 |
| **Quick run command** | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/trigger-rules.test.ts src/tests/prompt-assets/trigger-conflicts.test.ts src/tests/prompt-assets/commands.test.ts` |
| **Full suite command** | `bun run --filter @mr-cue/extension test:unit && bun run --filter @mr-cue/extension test:e2e -- prompt-assets.spec.ts` |
| **Estimated runtime** | ~60 seconds |

---

## Sampling Rate

- **After every task commit:** Run `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/trigger-rules.test.ts src/tests/prompt-assets/trigger-conflicts.test.ts src/tests/prompt-assets/commands.test.ts`
- **After every plan wave:** Run `bun run --filter @mr-cue/extension test:unit && bun run --filter @mr-cue/extension test:e2e -- prompt-assets.spec.ts`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | TRIG-01, TRIG-02 | unit | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/trigger-rules.test.ts` | ✅ | ⬜ pending |
| 04-01-02 | 01 | 1 | TRIG-03 | unit | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/trigger-conflicts.test.ts` | ✅ | ⬜ pending |
| 04-01-03 | 01 | 1 | TRIG-01, TRIG-02, TRIG-03 | unit | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/commands.test.ts` | ✅ | ⬜ pending |
| 04-02-01 | 02 | 2 | TRIG-01, TRIG-02 | typecheck | `bun run --filter @mr-cue/extension typecheck` | ✅ | ⬜ pending |
| 04-02-02 | 02 | 2 | TRIG-03 | unit | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/commands.test.ts` | ✅ | ⬜ pending |
| 04-02-03 | 02 | 2 | TRIG-01, TRIG-02, TRIG-03 | e2e | `bun run --filter @mr-cue/extension test:e2e -- prompt-assets.spec.ts` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

All phase behaviors have automated verification.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
