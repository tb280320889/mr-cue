---
phase: 02-prompt-assets
plan: "01"
subsystem: ui
tags: [wxt, svelte, options-page, prompt-assets, storage, shared-schema]

requires: []
provides:
  - Prompt Assets 共享 schema（Pack / Level / Source / Record）
  - personal assets 与 UI state 的 versioned local storage 边界
  - 独立 Prompt Assets options 页面壳层与挂载入口
affects: [ASST-01, ASST-03, ASST-04, ownership-versioning]

tech-stack:
  added: []
  patterns: [shared-prompt-asset-schema, versioned-wxt-storage-items, options-workspace-shell]

key-files:
  created:
    - packages/shared/src/prompt-assets.ts
    - apps/extension/src/features/prompt-assets/types.ts
    - apps/extension/src/features/prompt-assets/storage.ts
    - apps/extension/src/entrypoints/options/index.html
    - apps/extension/src/entrypoints/options/main.ts
    - apps/extension/src/entrypoints/options/App.svelte
    - apps/extension/src/entrypoints/options/app.css
  modified:
    - packages/shared/src/index.ts
    - apps/extension/package.json
    - apps/extension/src/testing/observability/logger.ts
    - apps/extension/src/testing/observability/sentry.ts
    - apps/extension/tsconfig.json

key-decisions:
  - "Prompt Assets 正式落在 options 页面，避免继续耦合 popup 与 content launcher。"
  - "官方与个人 Prompt 共享同一套 schema，但 personal assets 与 UI 偏好分离为两个 versioned storage item。"
  - "extension 通过 workspace 依赖直接复用 @mr-cue/shared，避免复制 schema 或匿名对象漂移。"

patterns-established:
  - "Pattern: 共享 Prompt 领域模型统一放在 packages/shared，并由 extension 侧通过 barrel/type import 复用。"
  - "Pattern: Prompt Assets 页面长期状态使用 storage.defineItem + version=1 + fallback 固化边界。"
  - "Pattern: 资产管理类 UI 使用 options 壳层，左侧列表 / 右侧详情结构先于具体功能落地。"

requirements-completed: [ASST-01, ASST-03]

duration: 8 min
completed: 2026-03-16
---

# Phase 02 Plan 01: Prompt Assets Foundation Summary

**交付了 Prompt Assets 基础设施：共享 Prompt 资产 schema、版本化本地存储边界，以及可独立打开的 options 工作区壳层。**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-16T12:54:20Z
- **Completed:** 2026-03-16T13:02:40Z
- **Tasks:** 3
- **Files modified:** 12

## Accomplishments
- 把 PromptAsset 从极简占位类型升级为可表达官方/个人来源边界的正式共享模型，并锁定 Pack/Level 枚举。
- 建立 `personalPromptAssets` 与 `promptAssetsUiState` 两个 versioned WXT storage item，明确 official 只读、personal 可写的本地边界。
- 新增独立 Prompt Assets options 页面入口与 Svelte 壳层，预留左侧列表 / 右侧详情编辑布局，且构建产物已生成 `options.html`。

## Task Commits

Each task was committed atomically:

1. **Task 1: 固化共享 Prompt 资产领域模型** - `d66d111` (feat)
2. **Task 2: 建立个人资产与 UI 偏好的版本化存储层** - `df88c3b` (feat)
3. **Task 3: 搭建 Prompt Assets options 页面壳层** - `26324f7` (feat)

**Plan metadata:** 待本计划元数据提交生成

## Files Created/Modified
- `packages/shared/src/prompt-assets.ts` - 定义 Pack / Level / Source 常量、PromptAsset 与 PromptAssetRecord 共享类型
- `packages/shared/src/index.ts` - 对外导出 prompt-assets barrel
- `apps/extension/src/features/prompt-assets/types.ts` - 定义 extension 侧 Prompt Assets UI / workspace 组合类型
- `apps/extension/src/features/prompt-assets/storage.ts` - 定义 personal assets 与 UI state 的 versioned storage item
- `apps/extension/src/entrypoints/options/index.html` - 声明 open-in-tab 的 Prompt Assets options 页入口
- `apps/extension/src/entrypoints/options/main.ts` - 挂载 options Svelte 应用并接入 observability
- `apps/extension/src/entrypoints/options/App.svelte` - 提供左列表 / 右详情的资产页壳层与 loading/empty placeholder
- `apps/extension/src/entrypoints/options/app.css` - 提供 options 页面布局与壳层样式
- `apps/extension/package.json` - 声明对 `@mr-cue/shared` 的 workspace 依赖

## Decisions Made
- 使用 options page 作为正式资产管理入口，因为长文预览与 CRUD 流程不应依赖 popup 生命周期。
- official catalog 本阶段不写入 storage，只为 personal assets 与 UI 偏好建立本地存储封装，保持来源边界清晰。
- options 入口沿用现有 observability 初始化模式，并补充 `options` entrypoint 类型，保证后续页面行为可追踪。

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] 补齐 extension 对 shared workspace 包的可构建依赖**
- **Found during:** Task 3（搭建 Prompt Assets options 页面壳层）
- **Issue:** `@mr-cue/shared` 仅通过 tsconfig paths 可 typecheck，通过 WXT/Vite build 时无法解析，导致 options 页面构建失败。
- **Fix:** 在 `apps/extension/package.json` 中加入 `@mr-cue/shared: workspace:*` 依赖并执行 `bun install` 更新 lockfile。
- **Files modified:** `apps/extension/package.json`, `bun.lock`
- **Verification:** `bun run --filter @mr-cue/extension build`
- **Committed in:** `26324f7` (part of task commit)

**2. [Rule 3 - Blocking] 扩展 observability entrypoint 类型以支持 options 页面**
- **Found during:** Task 3（搭建 Prompt Assets options 页面壳层）
- **Issue:** 现有 observability 类型仅允许 `popup/content/background`，导致 options 入口无法通过 typecheck。
- **Fix:** 为 `logger.ts` 与 `sentry.ts` 增加 `options` entrypoint 支持，并让 WXT 生成路径类型包含 `options.html`。
- **Files modified:** `apps/extension/src/testing/observability/logger.ts`, `apps/extension/src/testing/observability/sentry.ts`, `apps/extension/.wxt/types/paths.d.ts`
- **Verification:** `bun run --filter @mr-cue/extension typecheck` and `bun run --filter @mr-cue/extension build`
- **Committed in:** `26324f7` (part of task commit)

---

**Total deviations:** 2 auto-fixed (2 blocking)
**Impact on plan:** 两项修复都直接阻断了 options 页面落地与构建验证，属于必要基础修复，无额外范围膨胀。

## Issues Encountered
- `@mr-cue/shared` 初始仅在 TypeScript 路径别名层可见，构建阶段暴露出真实 workspace 依赖缺口；补齐包依赖后恢复正常。

## Authentication Gates
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Prompt Assets 的 schema、存储与页面入口边界已经稳定，可在下一计划中接入 official catalog 浏览与完整预览。
- 后续可继续在当前 options 壳层中挂载搜索、详情、CRUD 与官方/个人双源派生逻辑，而无需再改入口形态。

---
*Phase: 02-prompt-assets*
*Completed: 2026-03-16*

## Self-Check: PASSED
