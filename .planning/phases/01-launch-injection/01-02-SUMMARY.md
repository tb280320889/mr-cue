---
phase: 01-launch-injection
plan: "02"
subsystem: injection
tags: [wxt, injection, retry, typed-error, vitest]

requires:
  - phase: 01-launch-injection
    provides: 启动判定与站点适配基础（01-01）
provides:
  - 激活输入区注入主流程（替换选中/光标插入）
  - typed error 分类与建议动作映射
  - 自动重试一次 + 手动重试可继续且状态不丢失
affects: [01-03, launcher-ui, toast-inline-error]

tech-stack:
  added: []
  patterns: [active-input-handle, typed-injection-error, single-auto-retry-state-machine]

key-files:
  created:
    - apps/extension/src/core/inject/types.ts
    - apps/extension/src/core/inject/active-input.ts
    - apps/extension/src/core/inject/injector.ts
    - apps/extension/src/core/inject/error-handling.ts
    - apps/extension/src/core/inject/retry-state.ts
    - apps/extension/src/tests/injector.test.ts
  modified:
    - apps/extension/src/core/inject/injector.ts
    - apps/extension/src/tests/injector.test.ts

key-decisions:
  - "注入层统一返回 UI 可消费结果对象，并显式声明 didAutoSend=false"
  - "自动重试仅允许 initial 触发路径执行一次，manual 重试不再自动级联"

patterns-established:
  - "Pattern: active input 抽象为 ActiveInputHandle，隔离 textarea/contenteditable 差异"
  - "Pattern: 失败路径先 typed classify，再由 retry-state 决策自动重试/手动重试"

requirements-completed: [LAUN-02, LAUN-03]

duration: 10 min
completed: 2026-03-13
---

# Phase 01 Plan 02: Injection Retry Core Summary

**交付了可复用的注入核心：支持激活输入区替换/插入、typed error 反馈、自动重试一次并保留手动重试上下文状态。**

## Performance

- **Duration:** 10 min
- **Started:** 2026-03-13T13:10:21Z
- **Completed:** 2026-03-13T13:21:09Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments
- 建立 `resolveActiveInput + injectPrompt` 主链路，覆盖 textarea/contenteditable 注入模型。
- 建立 typed error（`NO_FOCUSED_INPUT`/`INJECTION_FAILED` 等）与建议动作映射。
- 建立“自动重试一次 + 手动重试可继续 + 状态不丢失”行为，并由测试矩阵兜底。

## Task Commits

Each task was committed atomically:

1. **Task 1: 构建激活输入解析与注入策略引擎** - `f807ca2` (feat)
2. **Task 2: 实现 typed error、自动重试一次与手动重试状态机** - `7015630` (feat)
3. **Task 3: 为注入/重试建立行为测试矩阵** - `753a79f` (test)

**Plan metadata:** 待本计划元数据提交生成

## Files Created/Modified
- `apps/extension/src/core/inject/types.ts` - 注入结果、错误类型、状态结构定义
- `apps/extension/src/core/inject/active-input.ts` - 激活输入解析与双模型文本写入逻辑
- `apps/extension/src/core/inject/injector.ts` - 注入主流程与重试链路编排
- `apps/extension/src/core/inject/error-handling.ts` - 错误分类与建议动作映射
- `apps/extension/src/core/inject/retry-state.ts` - 自动重试决策与上下文状态快照恢复
- `apps/extension/src/tests/injector.test.ts` - 注入/失败/重试/状态保持测试矩阵

## Decisions Made
- 采用 `ActiveInputHandle` 抽象屏蔽不同输入模型的读写差异，保持注入入口一致。
- 注入结果对象统一包含 `didAutoSend=false`，确保“只写入不发送”可被 UI/测试稳定消费。

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] 修复 typed error 码透传缺失导致误分类**
- **Found during:** Task 2（错误分类联调）
- **Issue:** `NO_FOCUSED_INPUT` 异常在二次分类时被落入 `UNKNOWN_ERROR`
- **Fix:** 在错误归一化逻辑中补充对象形态 `code` 透传分支
- **Files modified:** `apps/extension/src/core/inject/error-handling.ts`
- **Verification:** `bun run --filter @mr-cue/extension test -- src/tests/injector.test.ts` 全绿
- **Committed in:** `7015630` (part of task commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** 修复后错误反馈类型与动作映射稳定，未引入额外范围膨胀。

## Issues Encountered
None

## Authentication Gates
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- 注入核心 contract 已稳定，可在 01-03 直接绑定 `Toast + 内联错误` UI 展示。
- LAUN-02 / LAUN-03 的核心行为已具备测试回归保护。

---
*Phase: 01-launch-injection*
*Completed: 2026-03-13*

## Self-Check: PASSED
