---
phase: 06
slug: language-support
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-18
---

# Phase 06 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + playwright |
| **Config file** | `apps/extension/vitest.config.ts`, `apps/extension/playwright.config.ts` |
| **Quick run command** | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/selectors.test.ts src/tests/prompt-assets/versioning.test.ts` |
| **Full suite command** | `bun run --filter @mr-cue/extension test:unit && bun run --filter @mr-cue/extension test:e2e -- prompt-assets.spec.ts launcher-smoke.spec.ts` |
| **Estimated runtime** | ~90 seconds |

---

## Sampling Rate

- **After every task commit:** Run `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/selectors.test.ts src/tests/prompt-assets/versioning.test.ts`
- **After every plan wave:** Run `bun run --filter @mr-cue/extension test:unit && bun run --filter @mr-cue/extension test:e2e -- prompt-assets.spec.ts launcher-smoke.spec.ts`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 06-01-01 | 01 | 1 | LANG-03 | unit | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/selectors.test.ts src/tests/prompt-assets/versioning.test.ts` | ✅ | ⬜ pending |
| 06-01-02 | 01 | 1 | LANG-01/LANG-02 | typecheck | `bun run --filter @mr-cue/extension typecheck` | ✅ | ⬜ pending |
| 06-02-01 | 02 | 2 | LANG-01/LANG-02/LANG-03 | unit | `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/selectors.test.ts src/tests/prompt-assets/versioning.test.ts src/tests/prompt-assets/commands.test.ts` | ✅ | ⬜ pending |
| 06-02-02 | 02 | 2 | LANG-03 | e2e | `bun run --filter @mr-cue/extension test:e2e -- prompt-assets.spec.ts` | ✅ | ⬜ pending |
| 06-03-01 | 03 | 3 | LANG-01/LANG-02 | e2e | `bun run --filter @mr-cue/extension test:e2e -- launcher-smoke.spec.ts` | ✅ | ⬜ pending |
| 06-03-02 | 03 | 3 | LANG-03 | full | `bun run --filter @mr-cue/extension test:unit && bun run --filter @mr-cue/extension test:e2e -- prompt-assets.spec.ts launcher-smoke.spec.ts` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Options 语言切换的视觉可理解性（切换控件、当前注入语言标记、英文兜底徽标） | LANG-01/LANG-02/LANG-03 | 自动化可验证状态与文案，但“是否易理解”仍需人工判断 | 打开 options 页面，切换 `zh-CN/en`，确认列表单行 identity 不拆分、预览同步、缺失翻译时出现非阻断英文兜底标识 |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
