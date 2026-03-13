---
phase: 01-launch-injection
plan: "01"
subsystem: api
tags: [wxt, content-script, launcher, trigger, adapter, vitest]
requires: []
provides:
  - ChatGPT/Gemini/Claude 站点输入适配器与分发注册表
  - 启动判定核心（快捷键优先 + 完整 token 触发词检测）
  - 表驱动触发边界测试样例
affects: [P1, launch, injection, trigger-management]
tech-stack:
  added: []
  patterns: [site-adapter-registry, token-boundary-matching, table-driven-tests]
key-files:
  created:
    - apps/extension/src/core/adapters/types.ts
    - apps/extension/src/core/adapters/chatgpt.ts
    - apps/extension/src/core/adapters/gemini.ts
    - apps/extension/src/core/adapters/claude.ts
    - apps/extension/src/core/adapters/registry.ts
    - apps/extension/src/core/launch/trigger-detector.ts
    - apps/extension/src/core/launch/shortcut.ts
    - apps/extension/src/tests/launch-trigger-detector.test.ts
  modified: []
key-decisions:
  - "触发词命中采用完整 token 边界规则，禁止子串命中触发"
  - "launch 判定使用快捷键优先策略，触发词仅作为次级入口"
  - "适配器返回 supported-unfocused 状态用于未聚焦输入区反馈"
patterns-established:
  - "Pattern 1: 站点差异通过 SiteAdapter 接口隔离"
  - "Pattern 2: 启动判定纯函数化，输出结构化 reason/source"
requirements-completed: [LAUN-01]
duration: 6 min
completed: 2026-03-13
---

# Phase 1 Plan 1: Launch Core Baseline Summary

**交付了可复用的三站点启动入口核心：输入适配分发、完整 token 触发检测与快捷键优先判定，且具备边界回归测试。**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-13T12:57:09Z
- **Completed:** 2026-03-13T13:03:43Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments
- 建立 ChatGPT/Gemini/Claude 三站点 SiteAdapter 与 registry 分发能力。
- 落地 `isFullTokenMatch` 与 `shouldOpen` 纯函数，满足“快捷键优先 + 完整 token + 输入聚焦”约束。
- 建立表驱动测试覆盖标点、换行、部分匹配、无焦点、快捷键优先等关键边界。

## Task Commits

Each task was committed atomically:

1. **Task 1: 建立三站点输入适配器与注册表** - `390548e` (feat)
2. **Task 2: 实现触发词完整 token 检测与快捷键优先判定** - `de34880` (feat)
3. **Task 3: 为触发判定建立表驱动测试** - `7fa028c` (test)

**Plan metadata:** `待生成` (docs: complete plan)

## Files Created/Modified
- `apps/extension/src/core/adapters/types.ts` - 统一适配器接口与输入状态模型
- `apps/extension/src/core/adapters/chatgpt.ts` - ChatGPT 输入识别与聚焦提示
- `apps/extension/src/core/adapters/gemini.ts` - Gemini 输入识别与聚焦提示
- `apps/extension/src/core/adapters/claude.ts` - Claude 输入识别与聚焦提示
- `apps/extension/src/core/adapters/registry.ts` - 站点 adapter 分发与未聚焦状态输出
- `apps/extension/src/core/launch/trigger-detector.ts` - token 边界检测与统一启动决策
- `apps/extension/src/core/launch/shortcut.ts` - 快捷键优先判定函数
- `apps/extension/src/tests/launch-trigger-detector.test.ts` - 表驱动触发规则测试

## Decisions Made
- 使用 `AdapterInputState` 显式区分 `ready / supported-unfocused / unsupported`，让上层可给出明确聚焦反馈而非静默失败。
- token 边界默认纳入空白符、换行与中英文常见标点，确保触发词只在完整 token 命中时生效。
- 启动决策统一由 `shouldOpen` 输出 `source/reason`，便于后续注入与 UI 层复用。

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] gsd-tools 无法写入当前 STATE.md 结构**
- **Found during:** Plan metadata/state update
- **Issue:** `state advance-plan / update-progress / record-metric / add-decision / record-session` 均因 STATE.md 缺少预期段落结构而返回失败。
- **Fix:** 保持计划目标不变，改为手动更新 `.planning/STATE.md` 的当前位置、决策、会话与产物信息；并继续使用可用命令更新 ROADMAP/REQUIREMENTS。
- **Files modified:** `.planning/STATE.md`
- **Verification:** `STATE.md` 已反映 `01-01` 完成、下一计划位置与关键决策。
- **Committed in:** `f7ccc48` (metadata commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** 仅影响状态写回方式，不影响本计划功能交付与验收。

## Issues Encountered
None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- P1 启动入口判定基线已就绪，可直接复用于后续注入执行与失败重试状态机。
- 当前模块保持最小复杂度，无额外架构负债阻塞下一计划。

---
*Phase: 01-launch-injection*
*Completed: 2026-03-13*

## Self-Check: PASSED

- FOUND: `.planning/phases/01-launch-injection/01-01-SUMMARY.md`
- FOUND commits: `390548e`, `de34880`, `7fa028c`
