---
phase: 03-ownership-versioning
plan: "03"
subsystem: ui
tags: [ownership, versioning, launcher, options, playwright]

# Dependency graph
requires:
  - phase: 03-01
    provides: originOfficialId identity、版本偏好与回退解析纯函数
  - phase: 03-02
    provides: fork-on-write 编辑链路与 Official/My Copy 语义
provides:
  - content 注入链路按 per-prompt 默认版本运行时解析
  - options 页可配置 Official/My Copy 默认启动版本并持久化
  - My Copy 缺失回退与官方更新提示去重的端到端回归保护
affects: [phase-04-trigger-management, phase-05-backup-recovery]

# Tech tracking
tech-stack:
  added: []
  patterns: [runtime launch resolution, per-prompt version preference, one-time notice dedupe]

key-files:
  created: []
  modified:
    - apps/extension/src/entrypoints/content.ts
    - apps/extension/src/ui/launcher/Launcher.svelte
    - apps/extension/src/ui/launcher/store.ts
    - apps/extension/src/features/prompt-assets/storage.ts
    - apps/extension/src/features/prompt-assets/commands.ts
    - apps/extension/src/entrypoints/options/App.svelte
    - apps/extension/e2e/launcher-smoke.spec.ts
    - apps/extension/e2e/prompt-assets.spec.ts

key-decisions:
  - "content 注入只做版本选择与回退，不直接改写 official/personal 正文。"
  - "官方更新提示按 identity + official updatedAt 去重，并保持非阻塞。"

patterns-established:
  - "注入前统一 resolvePreferredVersion -> resolveLaunchRecord，回退信号单向传给 UI。"
  - "options 默认版本设置与提示展示使用同一 identity 维度，避免跨 Prompt 污染。"

requirements-completed: [OWNR-03, OWNR-04]

# Metrics
duration: 1 min
completed: 2026-03-17
---

# Phase 03 Plan 03: 默认启动版本闭环接入 Summary

**content 注入链路正式切换为按 Prompt 身份与默认版本偏好的运行时解析，并在 options 与 E2E 端完成回退与提示去重闭环。**

## Performance

- **Duration:** 1 min
- **Started:** 2026-03-17T12:15:59+08:00
- **Completed:** 2026-03-17T12:16:39+08:00
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments
- content launcher 注入不再依赖静态 PROMPTS，改为 Official/My Copy + 默认版本偏好运行时解析。
- options 页面新增 per-prompt 默认启动版本切换（Official/My Copy）与官方更新一次性提示、查看入口。
- Playwright E2E 覆盖默认版本注入、缺失回退、跨 Prompt 独立与官方更新提示去重路径。

## Task Commits

Each task was committed atomically:

1. **Task 1: 将 content 注入从静态 PROMPTS 迁移为 runtime 版本解析** - `0ae0927` (feat)
2. **Task 2: 在 options 提供 per-prompt 默认版本设置与官方更新提示** - `b4e881a` (feat)
3. **Task 3: 用 E2E 锁定默认版本注入与回退提示行为** - `1deac0a` (test)

## Files Created/Modified
- `apps/extension/src/entrypoints/content.ts` - 注入前读取偏好并解析目标版本，处理缺失副本回退。
- `apps/extension/src/ui/launcher/Launcher.svelte` - 增加版本来源展示与去重提示显示。
- `apps/extension/src/ui/launcher/store.ts` - 增加 notice 状态管理。
- `apps/extension/src/features/prompt-assets/storage.ts` - 扩展 ownership notice 类型与状态结构。
- `apps/extension/src/features/prompt-assets/commands.ts` - 修复 personal 更新时保留 `originOfficialId`。
- `apps/extension/src/entrypoints/options/App.svelte` - 默认版本设置入口、官方更新提示与查看入口。
- `apps/extension/e2e/launcher-smoke.spec.ts` - 覆盖 My Copy 默认注入、缺失回退与偏好修正行为。
- `apps/extension/e2e/prompt-assets.spec.ts` - 覆盖 per-prompt 独立偏好与官方更新提示去重。

## Decisions Made
- 版本偏好解析结果由 content 注入路径实时计算，避免 options-only 状态与实际注入源不一致。
- 官方更新提示采用非阻塞“查看入口 + 知道了”模式，不引入强制合并与自动覆盖。

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] 修复 content 入口 top-level await 构建失败**
- **Found during:** Task 1
- **Issue:** content entrypoint 输出为 iife，`async main` 触发 top-level await 构建失败。
- **Fix:** 改回同步 `main`，并将异步数据读取收敛到注入回调路径。
- **Files modified:** `apps/extension/src/entrypoints/content.ts`
- **Verification:** `bun run --filter @mr-cue/extension typecheck` 与 `test:e2e` 构建阶段通过。
- **Committed in:** `0ae0927`

**2. [Rule 1 - Bug] 修复 personal 更新后丢失 originOfficialId 导致身份漂移**
- **Found during:** Task 3
- **Issue:** 编辑 My Copy 时 `updatePersonalPrompt` 未保留 `originOfficialId`，导致后续版本偏好匹配异常。
- **Fix:** 在 personal 更新路径显式继承已有 `originOfficialId`。
- **Files modified:** `apps/extension/src/features/prompt-assets/commands.ts`
- **Verification:** 目标 E2E 用例与版本提示去重用例通过。
- **Committed in:** `b4e881a`

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug)
**Impact on plan:** 修复均为保证注入链路正确性与版本身份稳定性的必要改动，无额外范围蔓延。

## Issues Encountered
- 部分新增 E2E 断言初版依赖直接 storage 注入与 toast 可见性，实际运行中不稳定；已调整为通过 options 实际用户流驱动与可观测状态断言。

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- OWNR-04 默认启动版本已接入真实注入链路，并具备端到端回归保护。
- Phase 03 全部计划可进入收口，后续可转入 Phase 04 Trigger Management。

---
*Phase: 03-ownership-versioning*
*Completed: 2026-03-17*

## Self-Check: PASSED

- FOUND: `.planning/phases/03-ownership-versioning/03-ownership-versioning-03-SUMMARY.md`
- FOUND: `0ae0927`
- FOUND: `b4e881a`
- FOUND: `1deac0a`
