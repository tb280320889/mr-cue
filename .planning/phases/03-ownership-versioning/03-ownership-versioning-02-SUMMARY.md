---
phase: 03-ownership-versioning
plan: "02"
subsystem: ownership
tags: [ownership, versioning, fork-on-write, options-ui, svelte, vitest]

requires:
  - phase: 03-ownership-versioning
    provides: originOfficialId identity、版本偏好解析与回退基础能力
provides:
  - Official 首次编辑（正文/trigger）统一自动分叉到 My Copy
  - options 工作区自动切换编辑目标并给出轻提示
  - Official/My Copy 的当前编辑态与当前生效态可视化标识
affects: [trigger-management, backup-recovery, language-support]

tech-stack:
  added: []
  patterns: [fork-on-write command routing, official-readonly boundary, identity-anchored ownership]

key-files:
  created:
    - apps/extension/src/tests/prompt-assets/ownership.test.ts
  modified:
    - apps/extension/src/features/prompt-assets/ownership.ts
    - apps/extension/src/features/prompt-assets/commands.ts
    - apps/extension/src/entrypoints/options/App.svelte
    - apps/extension/src/features/prompt-assets/components/AssetPreviewPane.svelte
    - apps/extension/src/features/prompt-assets/components/AssetGroupList.svelte
    - apps/extension/src/tests/prompt-assets/commands.test.ts

key-decisions:
  - "Official 的正文与 trigger 编辑统一经由 updatePromptForWorkspace -> ensureMyCopyForEdit，避免双分支漂移。"
  - "列表与预览同时展示当前编辑态/当前生效态，降低用户误判‘改了 Official’的风险。"

patterns-established:
  - "Pattern: official edit intent routes to fork-on-write command, then writes only personal storage"
  - "Pattern: ownership feedback uses non-blocking inline notice with immediate selection switch"

requirements-completed: [OWNR-01, OWNR-02, OWNR-03]

duration: 1 min
completed: 2026-03-17
---

# Phase 03 Plan 02: Ownership First-Write Flow Summary

**Official 首次编辑会自动生成并切换到 My Copy，且在 options 中持续可见 Official/My Copy 角色与当前生效状态。**

## Performance

- **Duration:** 1 min
- **Started:** 2026-03-17T11:39:17+08:00
- **Completed:** 2026-03-17T11:40:25+08:00
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments
- 建立 `ensureMyCopyForEdit` / `forkOfficialForPersonalCopy` 统一 fork-on-write 领域命令，首次编辑 Official 自动创建 My Copy。
- options 页面接入 Official 编辑自动分叉与自动切换，并以轻提示明确“已创建 My Copy，Official 不受影响”。
- 单测锁定正文与 trigger 的 first-write 一致性、复用副本策略与 Official 只读边界。

## Task Commits

1. **Task 1: 实现统一 fork-on-write 命令并接入编辑命令层** - `37a66dd` (feat)
2. **Task 2: 在 options 工作区接入自动分叉、自动切换与轻提示** - `43bf0d1` (feat)
3. **Task 3: 用单测锁定 first-write 一致性与只读边界** - `c930f8f` (test)

**Plan metadata:** 待本计划文档提交生成

## Files Created/Modified
- `apps/extension/src/features/prompt-assets/ownership.ts` - 新增 fork-on-write 命令，统一首次分叉与复用逻辑。
- `apps/extension/src/features/prompt-assets/commands.ts` - 新增 workspace 编辑路由，Official 编辑自动转入 My Copy 更新。
- `apps/extension/src/entrypoints/options/App.svelte` - 接入自动分叉切换、轻提示与当前生效态标识。
- `apps/extension/src/features/prompt-assets/components/AssetPreviewPane.svelte` - 增加当前编辑/当前生效版本徽标。
- `apps/extension/src/features/prompt-assets/components/AssetGroupList.svelte` - Official 列表增加当前生效标记，强化版本认知。
- `apps/extension/src/tests/prompt-assets/commands.test.ts` - 补充 Official body/trigger 编辑统一经由 fork-on-write 的测试。
- `apps/extension/src/tests/prompt-assets/ownership.test.ts` - 新增 ownership 规则测试（首次分叉、复用、副本不覆盖 Official）。

## Decisions Made
- 使用 `updatePromptForWorkspace` 作为 UI 唯一编辑入口，保证 Official 与 Personal 编辑路径收敛到同一命令层。
- 不引入阻塞确认弹窗，采用内联轻提示反馈 fork 结果，符合低摩擦体验目标。

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] 计划引用的 ownership.test.ts 缺失导致验证路径不完整**
- **Found during:** Task 1
- **Issue:** 计划指定 `apps/extension/src/tests/prompt-assets/ownership.test.ts`，仓库中不存在该文件，无法覆盖 first-write 规则。
- **Fix:** 新建 ownership 测试文件并补齐首次分叉、复用副本与 Official 只读断言。
- **Files modified:** `apps/extension/src/tests/prompt-assets/ownership.test.ts`
- **Verification:** `bun run --filter @mr-cue/extension test:unit -- src/tests/prompt-assets/commands.test.ts src/tests/prompt-assets/ownership.test.ts`
- **Committed in:** `c930f8f`

**2. [Rule 2 - Missing Critical] 仅在 personal 列表显示“当前生效”会造成 Official 侧识别盲区**
- **Found during:** Task 2
- **Issue:** 若当前生效为 Official，用户在 Official 列表无法稳定识别生效项，存在状态误判风险。
- **Fix:** 扩展 `AssetGroupList` 显示 Official 当前生效标识，保证双源列表都能感知当前生效版本。
- **Files modified:** `apps/extension/src/features/prompt-assets/components/AssetGroupList.svelte`, `apps/extension/src/entrypoints/options/App.svelte`
- **Verification:** `bun run --filter @mr-cue/extension typecheck`
- **Committed in:** `43bf0d1`

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing critical)
**Impact on plan:** 均为完成计划目标与避免状态误导所必需，无范围外扩张。

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- OWNR-01/02 first-write 主链路与 UI 识别能力已落地并有回归测试。
- 可继续推进 03-03 中默认版本设置入口与官方更新提示等余量能力。

## Self-Check: PASSED
