---
phase: 05
slug: backup-recovery
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-03-18
---

# Phase 05 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + playwright |
| **Config file** | `apps/extension/vitest.config.ts`, `apps/extension/playwright.config.ts` |
| **Quick run command** | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/backup.test.ts` |
| **Full suite command** | `bun run --filter @mr-cue/extension test:gate` |
| **Estimated runtime** | ~90 seconds |

---

## Sampling Rate

- **After every task commit:** Run `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/backup.test.ts`
- **After every plan wave:** Run `bun run --filter @mr-cue/extension test:gate`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 1 | BKUP-01 | unit | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/backup.test.ts` | ✅ | ⬜ pending |
| 05-01-02 | 01 | 1 | BKUP-03 | unit | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/backup.test.ts` | ✅ | ⬜ pending |
| 05-02-01 | 02 | 2 | BKUP-02 | unit | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/backup.test.ts src/tests/prompt-assets/commands.test.ts` | ✅ | ⬜ pending |
| 05-02-02 | 02 | 2 | BKUP-02, BKUP-03 | e2e | `bun run --filter @mr-cue/extension test:e2e -- prompt-assets.spec.ts` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `apps/extension/src/tests/prompt-assets/backup.test.ts` — backup 导出/导入校验与原子恢复用例

---

## Manual-Only Verifications

All phase behaviors have automated verification.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
